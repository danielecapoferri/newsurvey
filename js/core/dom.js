// Mini helper per creare elementi senza framework.
// h('div', { class: 'x', on: { click: fn } }, 'testo', childEl, [altri])
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'text') el.textContent = v;
    else if (k === 'on') for (const [ev, fn] of Object.entries(v)) el.addEventListener(ev, fn);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  append(el, children);
  return el;
}

function append(el, children) {
  for (const c of children.flat(Infinity)) {
    if (c == null || c === false) continue;
    el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

// Percorso di un'immagine: nel pacchetto dist/ le immagini sono incorporate (window.__ASSETS)
export const asset = (p) => (window.__ASSETS && window.__ASSETS[p]) || p;

export const icon = (name, size = 24, cls = '') =>
  h('img', { src: asset(`assets/icons/${name}.svg`), width: size, height: size, alt: '', class: cls, draggable: false });

// Wrapper che si apre/chiude con animazione d'altezza
export function collapsible(content, { open = false, eatGap = 0 } = {}) {
  const wrap = h('div', { class: `collapse${open ? '' : ' is-collapsed'}${eatGap ? ` eat-gap-${eatGap}` : ''}` },
    h('div', { class: 'collapse-inner' }, content));
  const inner = wrap.firstChild;
  let t;
  // overflow nascosto solo durante l'animazione: da aperto non taglia l'anello di focus dei campi
  wrap.setOpen = (v) => {
    clearTimeout(t);
    const was = wrap.isOpen();
    wrap.classList.toggle('is-collapsed', !v);
    if (!v) inner.style.overflow = 'hidden';
    else if (!was) { inner.style.overflow = 'hidden'; t = setTimeout(() => { if (wrap.isOpen()) inner.style.overflow = 'visible'; }, 420); }
  };
  wrap.isOpen = () => !wrap.classList.contains('is-collapsed');
  if (!open) wrap.setAttribute('aria-hidden', 'true');
  else inner.style.overflow = 'visible';
  const obs = new MutationObserver(() => wrap.toggleAttribute('aria-hidden', wrap.classList.contains('is-collapsed')));
  obs.observe(wrap, { attributes: true, attributeFilter: ['class'] });
  return wrap;
}

export const CHECK_SVG = '<svg viewBox="0 0 16 16" fill="none"><path d="M13.3 4.5 6.4 11.4 2.7 7.7" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
