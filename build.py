"""Unisce i moduli JS (js/**) e i CSS in due file in dist/, così il browser fa poche richieste.
Serve perché ngrok gratuito a volte perde qualche richiesta se sono tante in parallelo:
basta un modulo perso e la pagina resta bianca.

Uso (dalla cartella prototipo-web):  python3 build.py
"""
import os
import re
import json

ROOT = os.path.dirname(os.path.abspath(__file__))
CSS = ['css/tokens.css', 'css/base.css', 'css/components.css', 'css/motion.css', 'css/steps.css', 'css/v2.css', 'css/v3.css', 'css/header.css', 'css/version-switcher.css']
PAGES = ['index.html']  # un link solo: https://danielecapoferri.github.io/newsurvey/
# Siti pubblicati da repo separate: cartella -> riceve una copia di dist/ e il suo index.html viene aggiornato
SITES = []

IMPORT_RE = re.compile(r'^import\s+(.+?)\s+from\s+[\'"](.+?)[\'"];?\s*$', re.M)
EXPORT_DECL_RE = re.compile(r'^export\s+(const|let|function|async function|class)\s+([A-Za-z_$][\w$]*)', re.M)
EXPORT_DEFAULT_RE = re.compile(r'^export\s+default\s+', re.M)


def resolve(base, rel):
    return os.path.normpath(os.path.join(os.path.dirname(base), rel)).replace(os.sep, '/')


def convert_import(clause, path):
    clause = clause.strip()
    parts = []
    m = re.match(r'^([A-Za-z_$][\w$]*)\s*(?:,\s*(\{.*\}))?$', clause)
    if m:  # default (+ named)
        parts.append(f'default: {m.group(1)}')
        named = m.group(2)
    else:
        named = clause
    if named:
        inner = named.strip()[1:-1]
        for item in [x.strip() for x in inner.split(',') if x.strip()]:
            if ' as ' in item:
                a, b = [x.strip() for x in item.split(' as ')]
                parts.append(f'{a}: {b}')
            else:
                parts.append(item)
    return f'const {{ {", ".join(parts)} }} = __req({json.dumps(path)});'


def transform(path, src):
    deps = []

    def imp(m):
        dep = resolve(path, m.group(2))
        deps.append(dep)
        return convert_import(m.group(1), dep)

    src = IMPORT_RE.sub(imp, src)
    names = EXPORT_DECL_RE.findall(src)
    src = EXPORT_DECL_RE.sub(lambda m: f'{m.group(1)} {m.group(2)}', src)
    src = EXPORT_DEFAULT_RE.sub('__exp.default = ', src)
    tail = ''.join(f'\n__exp.{n} = {n};' for _, n in names)
    # import dinamico delle varianti: import(`./flows/${variant}.js`)
    src = src.replace('import(`./flows/${variant}.js`)', 'Promise.resolve().then(() => __req(`js/flows/${variant}.js`))')
    src = src.replace("import('./flows/base.js')", "Promise.resolve().then(() => __req('js/flows/base.js'))")
    return src + tail, deps


def collect():
    files = []
    for d in ['js', 'data']:
        for root, _, fs in os.walk(os.path.join(ROOT, d)):
            for f in sorted(fs):
                if f.endswith('.js'):
                    files.append(os.path.relpath(os.path.join(root, f), ROOT).replace(os.sep, '/'))
    return sorted(files)


ASSETS_EMBED = ['assets/icons', 'assets/banks', 'assets/img/loader-illustration.png', 'assets/img/logo-mutui.svg', 'assets/img/mascotte-dark.png',
                'assets/img/avatar', 'assets/img/cuori', 'assets/img/mascotte-cuori',
                'assets/img/cuori-v2', 'assets/img/mascotte-v2', 'assets/img/mascotte-v2/final-c', 'assets/img/trustpilot']
ASSETS_SKIP = {'assets/banks/mps.svg'}  # 1,4 MB, non usato nel carosello


def embed_assets():
    import base64, urllib.parse
    files = []
    for a in ASSETS_EMBED:
        full = os.path.join(ROOT, a)
        if os.path.isdir(full):
            files += [f'{a}/{f}' for f in sorted(os.listdir(full)) if f.endswith(('.svg', '.png'))]
        else:
            files.append(a)
    data = {}
    for f in files:
        if f in ASSETS_SKIP:
            continue
        raw = open(os.path.join(ROOT, f), 'rb').read()
        if f.endswith('.svg'):
            data[f] = 'data:image/svg+xml;charset=utf-8,' + urllib.parse.quote(raw.decode('utf-8'), safe=" /=:;,'")
        else:
            data[f] = 'data:image/png;base64,' + base64.b64encode(raw).decode()
    return 'window.__ASSETS = ' + json.dumps(data) + ';'


def main():
    out = ['/* Generato da build.py: non modificare, si rigenera. */', embed_assets(), '(() => {',
           'const __defs = {}, __cache = {};',
           'function __req(p) {',
           '  if (__cache[p]) return __cache[p];',
           '  if (!__defs[p]) throw new Error("Modulo non trovato: " + p);',
           '  const e = __cache[p] = {}; __defs[p](e); return e;',
           '}']
    for path in collect():
        with open(os.path.join(ROOT, path), encoding='utf-8') as fh:
            code, _ = transform(path, fh.read())
        out.append(f'__defs[{json.dumps(path)}] = (__exp) => {{\n{code}\n}};')
    out.append('__req("js/app.js");')
    out.append('})();')
    os.makedirs(os.path.join(ROOT, 'dist'), exist_ok=True)
    with open(os.path.join(ROOT, 'dist/app.js'), 'w', encoding='utf-8') as fh:
        fh.write('\n'.join(out) + '\n')
    css = []
    for c in CSS:
        with open(os.path.join(ROOT, c), encoding='utf-8') as fh:
            css.append(f'/* {c} */\n' + fh.read())
    with open(os.path.join(ROOT, 'dist/app.css'), 'w', encoding='utf-8') as fh:
        fh.write('\n'.join(css))
    # Versione nei link di index.html: il telefono scarica sempre i file nuovi invece di quelli in cache
    import hashlib, re as _re
    ver = hashlib.md5((open(os.path.join(ROOT, 'dist/app.js'), 'rb').read() + open(os.path.join(ROOT, 'dist/app.css'), 'rb').read())).hexdigest()[:8]
    for page in PAGES:
        ip = os.path.join(ROOT, page)
        html = open(ip, encoding='utf-8').read()
        html = _re.sub(r'dist/app\.(css|js)(\?v=[0-9a-f]+)?', lambda m: f'dist/app.{m.group(1)}?v={ver}', html)
        open(ip, 'w', encoding='utf-8').write(html)
    import shutil
    for site in SITES:
        sd = os.path.normpath(os.path.join(ROOT, site))
        os.makedirs(os.path.join(sd, 'dist'), exist_ok=True)
        for f in ('app.js', 'app.css'):
            shutil.copyfile(os.path.join(ROOT, 'dist', f), os.path.join(sd, 'dist', f))
        # tutte le pagine del sito (index.html e sottocartelle come v2.1/index.html)
        for root, _, fs in os.walk(sd):
            if '.git' in root or 'index.html' not in fs:
                continue
            ip = os.path.join(root, 'index.html')
            html = open(ip, encoding='utf-8').read()
            html = _re.sub(r'dist/app\.(css|js)(\?v=[0-9a-f]+)?', lambda m: f'dist/app.{m.group(1)}?v={ver}', html)
            open(ip, 'w', encoding='utf-8').write(html)
    print('ok: dist/app.js, dist/app.css, versione', ver, '· siti:', ', '.join(SITES))


if __name__ == '__main__':
    main()
