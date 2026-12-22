// TASTIERA SIMULATA: solo dentro la cornice iPhone (js/phone-frame.js). Sul telefono vero c'è quella del sistema.
// Sale quando un campo è attivo e, come su iOS, copre la pagina senza ridimensionarla: è la pagina che si sposta
// per portare il campo al centro dello spazio visibile. Si scrive sia con la tastiera del computer sia toccando i tasti.

import { h } from './core/dom.js';

export const KB_H = 385; // barra di Chrome (81) + tasti (304): misure dallo screen di Daniele del 2026-12-22
const GLIDE = 300; // ms dello spostamento della pagina
const LETTERS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const SYMBOLS = ['1234567890', '-/:;()€&@"', ".,?!'"];
const PAD = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ']];
const FIELD = 'input:not([type=checkbox]):not([type=radio]):not([type=hidden]), textarea';

const svg = (d, w = 24, extra = '') => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const ICON = {
  shift: svg('<path d="M12 4 4 12.5h4V19h8v-6.5h4L12 4Z"/>', 22),
  del: svg('<path d="M9 5h11a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 19H9l-6.5-7L9 5Zm3 4.5 5 5m0-5-5 5"/>', 24),
  enter: svg('<path d="M19 6v4.5a3 3 0 0 1-3 3H5m4-4-4 4 4 4"/>', 24),
  next: svg('<path d="M5 12h14m-5.5-5.5L19 12l-5.5 5.5"/>', 24, 'style="stroke-width:2"'),
  search: svg('<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>', 24, 'style="stroke-width:2"'),
  pass: svg('<circle cx="6.5" cy="12" r="4.7"/><circle cx="6.5" cy="12" r="1" fill="currentColor"/><path d="M11 10.5h11.5v3.5h-1.5v2h-3.5v-2H11"/>', 25, 'style="stroke-width:1.8"'),
  card: svg('<rect x="1.8" y="4" width="20.4" height="16" rx="2.6"/><path d="M2 9h20" style="stroke-width:2.6"/><path d="M6 15.5h2.5" style="stroke-width:2.6"/>', 23, 'style="stroke-width:1.9"'),
  pin: svg('<path d="M12 22.5c4.3-5 6.7-9 6.7-13a6.7 6.7 0 0 0-13.4 0c0 4 2.4 8 6.7 13Z"/><circle cx="12" cy="9.5" r="1.7" fill="currentColor"/>', 23, 'style="stroke-width:1.9"'),
  hide: svg('<rect x="1.5" y="3" width="21" height="13.5" rx="2.2"/><path d="M5.5 7h.01M8.8 7h.01M12 7h.01M15.2 7h.01M18.5 7h.01M5.5 10h.01M8.8 10h.01M12 10h.01M15.2 10h.01M18.5 10h.01M8 13.2h8M8.5 20l3.5 1.7 3.5-1.7"/>', 25, 'style="stroke-width:1.7"'),
  emoji: svg('<circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.7 2.4 2.5 4 2.5s3-.8 4-2.5M9 9.5v.01M15 9.5v.01"/>', 28),
  mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>', 28),
};

// covered: quanti px in basso della pagina finiscono sotto la tastiera · onToggle: altezza della tastiera quando sale, 0 quando scende
// onPan: di quanti px sale tutta la schermata (campi dentro una modale fissa)
export function createKeyboard({ covered = () => KB_H, onToggle = () => {}, onPan = () => {} } = {}) {
  const keys = h('div', { class: 'kb-keys' });
  const el = h('div', { class: 'kb', 'aria-hidden': 'true' },
    // barra di Chrome: password, carte e indirizzi sono solo grafica, a destra si chiude la tastiera
    h('div', { class: 'kb-bar' },
      h('div', { class: 'kb-fill' }, ['pass', 'card', 'pin'].map((n) => h('span', { html: ICON[n] }))),
      h('span', { class: 'kb-hide', dataset: { act: 'close' }, html: ICON.hide })),
    keys);

  let doc = null, field = null, mode = '', page = 'abc', shift = false;
  let closeTimer = null, repeat = null, recheck = null, pointerDown = false;
  let spaced = false; // spazio aggiunto in fondo alla pagina per poter scorrere
  let pan = 0, moving = 0;

  // ---------- disegno ----------
  const key = (label, data, cls = '') => h('span', { class: `kb-k ${cls}`, dataset: data }, h('i', { html: label }));

  function draw() {
    if (mode === 'pad') {
      const tel = (field.dataset.im || field.inputMode) === 'tel';
      keys.className = 'kb-keys is-pad';
      keys.replaceChildren(
        ...PAD.map(([n, l]) => key(`${n}<small>${l}</small>`, { ch: n })),
        tel ? key('+*#', { act: 'none' }, 'is-flat is-sym') : h('span'),
        key('0<small></small>', { ch: '0' }), key(ICON.del, { act: 'del' }, 'is-flat'));
      return;
    }
    keys.className = 'kb-keys';
    const rows = (page === 'abc' ? LETTERS : SYMBOLS).map((r) => [...r].map((c) => key(shift && page === 'abc' ? c.toUpperCase() : c, { ch: c })));
    const email = field.type === 'email';
    const hint = field.getAttribute('enterkeyhint');
    keys.replaceChildren(
      h('div', { class: 'kb-row' }, rows[0]),
      h('div', { class: 'kb-row' }, rows[1]),
      h('div', { class: `kb-row is-third${page === 'abc' ? '' : ' is-symbols'}` },
        page === 'abc' ? key(ICON.shift, { act: 'shift' }, `is-side${shift ? ' is-on' : ''}`) : key('#+=', { act: 'none' }, 'is-side is-word'),
        h('div', { class: 'kb-mid' }, rows[2]),
        key(ICON.del, { act: 'del' }, 'is-side')),
      h('div', { class: 'kb-row' },
        key(page === 'abc' ? '123' : 'ABC', { act: 'page' }, 'is-word is-wide'),
        key('', { ch: ' ' }, 'is-space'),
        email ? [key('@', { ch: '@' }, 'is-punct'), key('.', { ch: '.' }, 'is-punct')] : null,
        key(ICON[hint] || ICON.enter, { act: 'enter' }, `is-wide${ICON[hint] ? ' is-blue' : ''}`)),
      h('div', { class: 'kb-foot' }, h('span', { html: ICON.emoji }), h('span', { html: ICON.mic })));
  }

  // iniziale maiuscola nei campi che la chiedono (nome, cognome, comune), come su iOS
  const autoShift = () => ['words', 'sentences', 'on'].includes(field.getAttribute('autocapitalize')) && /(^|\s)$/.test(field.value);

  // ---------- campi ----------
  const isField = (t) => !!t && t.matches?.(FIELD) && !t.readOnly && !t.disabled;

  function open(target) {
    clearTimeout(closeTimer);
    field = target;
    const im = field.dataset.im || field.inputMode;
    mode = im === 'numeric' || im === 'decimal' || im === 'tel' ? 'pad' : 'text';
    page = 'abc';
    shift = mode === 'text' && autoShift();
    draw();
    el.classList.add('is-open');
    onToggle(KB_H);
    afterPointer(reveal);
    clearTimeout(recheck);
    recheck = setTimeout(() => afterPointer(keepVisible), 480); // campo toccato mentre la schermata stava ancora entrando
  }

  // ---------- la pagina accompagna il campo, con la regola di iOS (WebKit, _zoomToFocusRect) ----------
  // Appena si tocca un campo, il campo va al centro dello spazio rimasto sopra la tastiera, anche se si vedeva già;
  // ci si ferma solo in cima o in fondo alla pagina. In una modale fissa si sposta tutta la schermata, testata compresa.
  const fixedRoot = () => { for (let n = field; n && n !== doc.body; n = n.parentElement) if (doc.defaultView.getComputedStyle(n).position === 'fixed') return n; return null; };
  // posizione del campo; se la modale sta ancora entrando vale già quella d'arrivo
  function fieldBox(root) {
    const b = (field.closest('.tf-box') || field).getBoundingClientRect();
    const shift = root ? root.offsetTop - root.getBoundingClientRect().top : 0;
    return { top: b.top + shift, bottom: b.bottom + shift, height: b.height };
  }

  function reveal() {
    if (!field || !field.isConnected) return;
    const hidden = covered(), visible = doc.defaultView.innerHeight - hidden;
    const root = fixedRoot(), box = fieldBox(root), wanted = box.top + box.height / 2 - visible / 2;
    if (root) { glide(() => pan, setPan, Math.min(hidden, Math.max(0, wanted))); return; }
    const page = doc.scrollingElement;
    doc.body.style.paddingBottom = `${hidden}px`; // la tastiera copre la pagina: serve spazio per scorrere fino in fondo
    spaced = true;
    const max = page.scrollHeight - doc.defaultView.innerHeight;
    glide(() => page.scrollTop, (v) => { page.scrollTop = v; }, Math.min(max, Math.max(0, page.scrollTop + wanted)));
  }

  /** Scrivendo, la pagina si muove di nuovo solo se il campo è finito fuori vista */
  function keepVisible() {
    if (!field || !field.isConnected) return;
    const box = fieldBox(fixedRoot()), visible = doc.defaultView.innerHeight - covered();
    if (box.top - pan < 0 || box.bottom - pan > visible) reveal();
  }

  function setPan(v) { pan = v; onPan(v); }

  function glide(get, set, to, done) {
    const w = doc.defaultView, from = get();
    w.cancelAnimationFrame(moving);
    if (Math.abs(to - from) < 1) { done?.(); return; }
    let t0 = null;
    const step = (now) => {
      t0 ??= now;
      const k = Math.min(1, (now - t0) / GLIDE), e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
      set(from + (to - from) * e);
      if (k < 1) moving = w.requestAnimationFrame(step); else done?.();
    };
    moving = w.requestAnimationFrame(step);
  }

  function dropSpace() {
    if (spaced && !field) { doc.body.style.paddingBottom = ''; spaced = false; }
  }

  function close() {
    clearTimeout(recheck);
    field = null;
    el.classList.remove('is-open');
    onToggle(0);
    if (pan) glide(() => pan, setPan, 0);
    if (!spaced) return;
    // la pagina resta dov'è; se era oltre il suo fondo ci torna in modo morbido, poi si toglie lo spazio aggiunto
    const page = doc.scrollingElement, was = page.scrollTop, pad = doc.body.style.paddingBottom;
    doc.body.style.paddingBottom = '';
    const max = page.scrollHeight - doc.defaultView.innerHeight;
    doc.body.style.paddingBottom = pad;
    page.scrollTop = was;
    glide(() => page.scrollTop, (v) => { page.scrollTop = v; }, Math.min(was, max), dropSpace);
  }

  // Con il tasto del mouse ancora giù la pagina non deve muoversi, o il click cadrebbe su un altro elemento
  function afterPointer(fn) {
    if (!pointerDown) { fn(); return; }
    const d = doc;
    const up = () => { d.removeEventListener('pointerup', up, true); d.removeEventListener('pointercancel', up, true); setTimeout(fn, 30); };
    d.addEventListener('pointerup', up, true);
    d.addEventListener('pointercancel', up, true);
  }

  // ---------- tasti ----------
  function type(ch) {
    doc.execCommand('insertText', false, shift && page === 'abc' ? ch.toUpperCase() : ch);
    refreshShift();
  }
  function refreshShift() {
    if (!field || mode !== 'text' || page !== 'abc') return;
    const s = autoShift();
    if (s !== shift) { shift = s; draw(); }
  }
  function act(data) {
    if (!field) return;
    if (data.ch) type(data.ch);
    else if (data.act === 'del') { doc.execCommand('delete'); refreshShift(); }
    else if (data.act === 'shift') { shift = !shift; draw(); }
    else if (data.act === 'page') { page = page === 'abc' ? 'sym' : 'abc'; draw(); }
    else if (data.act === 'close') field.blur();
    // come il tasto Invio del computer: ci pensa la pagina (js/core/enter.js)
    else if (data.act === 'enter') field.dispatchEvent(new (doc.defaultView.KeyboardEvent)('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  }
  const stopRepeat = () => { clearTimeout(repeat); clearInterval(repeat); repeat = null; };
  el.addEventListener('pointerdown', (e) => {
    const k = e.target.closest('[data-ch], [data-act]');
    if (!k || e.button > 0) return;
    flash(k);
    const data = { ...k.dataset };
    act(data);
    stopRepeat();
    if (data.act === 'del') repeat = setTimeout(() => { repeat = setInterval(() => act(data), 90); }, 450);
  });
  window.addEventListener('pointerup', stopRepeat);
  window.addEventListener('pointercancel', stopRepeat);

  function flash(k) {
    k.classList.add('is-down');
    setTimeout(() => k.classList.remove('is-down'), 130);
  }

  // ---------- collegamento alla pagina dentro il telefono (di nuovo a ogni caricamento) ----------
  // Su tablet la tastiera di sistema non deve aprirsi sopra quella simulata
  const touch = window.matchMedia('(pointer: coarse)').matches;
  function muteSystemKeyboard() {
    if (!touch) return;
    doc.querySelectorAll(FIELD).forEach((f) => {
      if (f.dataset.im != null) return;
      f.dataset.im = f.inputMode || 'text';
      f.inputMode = 'none';
    });
  }

  function attach(d) {
    clearTimeout(closeTimer); clearTimeout(recheck);
    doc = d; field = null; spaced = false; pointerDown = false;
    setPan(0);
    // se si scorre a mano, comanda la mano
    ['wheel', 'phone-gesture'].forEach((t) => d.defaultView.addEventListener(t, () => { if (field) d.defaultView.cancelAnimationFrame(moving); }, { passive: true }));
    el.classList.remove('is-open');
    d.addEventListener('pointerdown', () => { pointerDown = true; }, true);
    ['pointerup', 'pointercancel'].forEach((t) => d.addEventListener(t, () => { pointerDown = false; }, true));
    d.addEventListener('focusin', (e) => { if (isField(e.target)) open(e.target); });
    d.addEventListener('focusout', () => {
      clearTimeout(closeTimer);
      afterPointer(() => { closeTimer = setTimeout(() => { if (doc === d && !isField(d.activeElement)) close(); }, 20); });
    });
    d.addEventListener('input', () => { refreshShift(); keepVisible(); });
    // i tasti premuti sulla tastiera del computer si accendono anche su quella simulata
    d.addEventListener('keydown', (e) => {
      if (!field) return;
      const ch = e.key.toLowerCase();
      const k = [...keys.querySelectorAll('.kb-k')].find((x) => (e.key === 'Backspace' ? x.dataset.act === 'del' : e.key === 'Enter' ? x.dataset.act === 'enter' : x.dataset.ch === ch));
      if (k) flash(k);
    });
    muteSystemKeyboard();
  }

  return { el, attach, refresh: muteSystemKeyboard };
}
