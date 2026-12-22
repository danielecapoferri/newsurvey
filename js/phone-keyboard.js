// TASTIERA SIMULATA: solo dentro la cornice iPhone (js/phone-frame.js). Sul telefono vero c'è quella del sistema.
// Sale quando un campo è attivo e, come su iOS, copre la pagina senza ridimensionarla: è la pagina che scorre
// quanto basta per lasciare visibile il campo. Si scrive sia con la tastiera del computer sia toccando i tasti.

import { h } from './core/dom.js';

const KB_H = 335; // barra "Fine" + tasti + striscia in basso, su uno schermo da 852
const LETTERS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const SYMBOLS = ['1234567890', '-/:;()€&@"', ".,?!'"];
const PAD = [['1', ''], ['2', 'ABC'], ['3', 'DEF'], ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'], ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ']];
const RETURN = { next: 'avanti', done: 'fine', search: 'cerca' };
const FIELD = 'input:not([type=checkbox]):not([type=radio]):not([type=hidden]), textarea';

const svg = (d, w = 24, extra = '') => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
const ICON = {
  shift: svg('<path d="M12 4 4 12.5h4V19h8v-6.5h4L12 4Z"/>', 22),
  del: svg('<path d="M9 5h11a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 20 19H9l-6.5-7L9 5Zm3 4.5 5 5m0-5-5 5"/>', 24),
  up: svg('<path d="m5 15 7-7 7 7"/>', 24, 'style="stroke-width:2"'),
  down: svg('<path d="m5 9 7 7 7-7"/>', 24, 'style="stroke-width:2"'),
  emoji: svg('<circle cx="12" cy="12" r="9"/><path d="M8 14c1 1.7 2.4 2.5 4 2.5s3-.8 4-2.5M9 9.5v.01M15 9.5v.01"/>', 28),
  mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>', 28),
};

export function createKeyboard() {
  const keys = h('div', { class: 'kb-keys' });
  const prevKey = h('span', { class: 'kb-nav', dataset: { act: 'prev' }, html: ICON.up });
  const nextKey = h('span', { class: 'kb-nav', dataset: { act: 'next' }, html: ICON.down });
  const el = h('div', { class: 'kb', 'aria-hidden': 'true' },
    h('div', { class: 'kb-bar' }, prevKey, nextKey, h('span', { class: 'kb-done', dataset: { act: 'close' } }, 'Fine')),
    keys);

  let doc = null, field = null, mode = '', page = 'abc', shift = false;
  let closeTimer = null, spaceTimer = null, repeat = null, recheck = null, pointerDown = false;
  let spaced = null; // elemento a cui è stato aggiunto spazio in fondo per poter scorrere

  // ---------- disegno ----------
  const key = (label, data, cls = '') => h('span', { class: `kb-k ${cls}`, dataset: data }, h('i', { html: label }));

  function draw() {
    if (mode === 'pad') {
      const tel = (field.dataset.im || field.inputMode) === 'tel';
      keys.className = 'kb-keys is-pad';
      keys.replaceChildren(
        ...PAD.map(([n, l]) => key(`${n}<small>${l}</small>`, { ch: n })),
        tel ? key('+ ✱ #', { act: 'none' }, 'is-flat is-sym') : h('span'),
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
        page === 'abc' ? key(ICON.shift, { act: 'shift' }, `is-side${shift ? ' is-on' : ' is-dark'}`) : key('#+=', { act: 'none' }, 'is-side is-dark is-word'),
        h('div', { class: 'kb-mid' }, rows[2]),
        key(ICON.del, { act: 'del' }, 'is-side is-dark')),
      h('div', { class: 'kb-row' },
        key(page === 'abc' ? '123' : 'ABC', { act: 'page' }, 'is-dark is-word is-wide'),
        key('spazio', { ch: ' ' }, 'is-word is-space'),
        email ? [key('@', { ch: '@' }), key('.', { ch: '.' })] : null,
        key(RETURN[hint] || 'invio', { act: 'close' }, `is-word is-wide ${hint === 'next' ? 'is-dark' : 'is-blue'}`)),
      h('div', { class: 'kb-foot' }, h('span', { html: ICON.emoji }), h('span', { html: ICON.mic })));
  }

  // iniziale maiuscola nei campi che la chiedono (nome, cognome, comune), come su iOS
  const autoShift = () => ['words', 'sentences', 'on'].includes(field.getAttribute('autocapitalize')) && /(^|\s)$/.test(field.value);

  // ---------- campi ----------
  const isField = (t) => !!t && t.matches?.(FIELD) && !t.readOnly && !t.disabled;
  const siblings = () => {
    const root = field.closest('.fm') || field.closest('.screen') || doc;
    return [...root.querySelectorAll(FIELD)].filter((f) => isField(f) && f.getClientRects().length && !f.closest('.is-collapsed'));
  };

  function open(target) {
    clearTimeout(closeTimer);
    field = target;
    const im = field.dataset.im || field.inputMode;
    mode = im === 'numeric' || im === 'decimal' || im === 'tel' ? 'pad' : 'text';
    page = 'abc';
    shift = mode === 'text' && autoShift();
    draw();
    const all = siblings(), i = all.indexOf(field);
    prevKey.classList.toggle('is-off', i <= 0);
    nextKey.classList.toggle('is-off', i < 0 || i === all.length - 1);
    el.classList.add('is-open');
    afterPointer(reveal);
    clearTimeout(recheck);
    recheck = setTimeout(() => afterPointer(reveal), 420); // un errore comparso sopra può averlo spinto più giù
  }

  // lascia visibile il campo sopra la tastiera
  function reveal() {
    if (!field || !field.isConnected) return;
    const view = doc.defaultView, visible = view.innerHeight - KB_H;
    const modal = field.closest('.fm-body');
    const scroller = modal || doc.scrollingElement;
    const box = (field.closest('.tf-box') || field).getBoundingClientRect();
    const top = modal ? modal.getBoundingClientRect().top : 0;
    clearTimeout(spaceTimer);
    addSpace(modal || doc.body, modal ? Math.max(0, modal.getBoundingClientRect().bottom - visible) + 32 : KB_H);
    if (box.top >= top + 8 && box.bottom + 16 <= visible) return;
    scroller.scrollBy({ top: box.top + box.height / 2 - (top + visible) / 2, behavior: 'smooth' });
  }

  function addSpace(target, px) {
    if (spaced === target) return;
    dropSpace();
    spaced = target;
    target.style.paddingBottom = `${px}px`;
  }
  function dropSpace() {
    if (spaced) spaced.style.paddingBottom = '';
    spaced = null;
  }

  function close() {
    clearTimeout(recheck);
    field = null;
    el.classList.remove('is-open');
    if (!spaced) return;
    // la pagina torna al suo fondo in modo morbido, poi si toglie lo spazio aggiunto
    const target = spaced, scroller = target === doc.body ? doc.scrollingElement : target;
    const was = scroller.scrollTop, pad = target.style.paddingBottom;
    target.style.paddingBottom = '';
    const max = scroller.scrollHeight - scroller.clientHeight;
    target.style.paddingBottom = pad;
    scroller.scrollTop = was;
    if (was > max) scroller.scrollTo({ top: max, behavior: 'smooth' });
    clearTimeout(spaceTimer);
    spaceTimer = setTimeout(dropSpace, 360);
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
    else if (data.act === 'prev' || data.act === 'next') {
      const all = siblings();
      all[all.indexOf(field) + (data.act === 'next' ? 1 : -1)]?.focus();
    }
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
    clearTimeout(closeTimer); clearTimeout(spaceTimer);
    doc = d; field = null; spaced = null; pointerDown = false;
    el.classList.remove('is-open');
    d.addEventListener('pointerdown', () => { pointerDown = true; }, true);
    ['pointerup', 'pointercancel'].forEach((t) => d.addEventListener(t, () => { pointerDown = false; }, true));
    d.addEventListener('focusin', (e) => { if (isField(e.target)) open(e.target); });
    d.addEventListener('focusout', () => {
      clearTimeout(closeTimer);
      afterPointer(() => { closeTimer = setTimeout(() => { if (doc === d && !isField(d.activeElement)) close(); }, 20); });
    });
    d.addEventListener('input', refreshShift);
    // i tasti premuti sulla tastiera del computer si accendono anche su quella simulata
    d.addEventListener('keydown', (e) => {
      if (!field) return;
      const ch = e.key.toLowerCase();
      const k = [...keys.querySelectorAll('.kb-k')].find((x) => (e.key === 'Backspace' ? x.dataset.act === 'del' : x.dataset.ch === ch));
      if (k) flash(k);
    });
    muteSystemKeyboard();
  }

  return { el, attach, refresh: muteSystemKeyboard };
}
