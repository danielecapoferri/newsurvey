// SELETTORE VERSIONI (strumento interno, non fa parte del survey)
// Long press di ~0,6 s in qualsiasi punto di qualsiasi schermata → bottom sheet scura con le versioni.
// Tap su una versione = apre il suo link e riparte da zero (?reset=1). Il parametro `t` cambia a ogni tap,
// così il telefono scarica sempre la pagina appena pubblicata invece di una copia vecchia.
// Fuori da github.io (localhost, ngrok) apre le pagine locali.
// Nei campi di testo il long press resta quello del telefono (cursore, incolla): lì il selettore non si apre.

import { h } from '../core/dom.js';

const LONG_PRESS_MS = 600;
const MOVE_TOLERANCE = 10; // px: oltre, è uno scroll e non un long press

const PROD = 'https://danielecapoferri.github.io';
const VERSIONS = [
  { id: 'newsurvey', name: 'newsurvey', desc: 'Base v0', prod: `${PROD}/newsurvey/`, local: '/', group: -1 },
  { id: 'v0', name: 'v0', desc: 'Header con logo', prod: `${PROD}/newsurveyv1/v0/`, local: '/v0/', group: 0 },
  { id: 'base', name: 'v1', desc: 'Testo digitato', prod: `${PROD}/newsurveyv1/`, local: '/' , group: 1 },
  { id: 'v1-1', name: 'v1.1', desc: 'Testo normale', prod: `${PROD}/newsurveyv1/v1.1/`, local: '/v1.1/' },
  { id: 'v1-2', name: 'v1.2', desc: 'Step intermedio', prod: `${PROD}/newsurveyv1/v1.2/`, local: '/v1.2/' },
  { id: 'v2', name: 'v2', desc: 'Immo', prod: `${PROD}/newsurveyv2/`, local: '/?v=v2', group: 2 },
  { id: 'v2-1', name: 'v2.1', desc: 'Email a parte', prod: `${PROD}/newsurveyv2/v2.1/`, local: '/?v=v2-1', group: 2 },
  { id: 'v3', name: 'v3', desc: 'Intestatari in modale', prod: `${PROD}/newsurveyv1/v3/`, local: '/v3/', group: 3 },
];

function urlFor(v) {
  const base = location.hostname.endsWith('github.io') ? v.prod : location.origin + v.local;
  const u = new URL(base);
  u.searchParams.set('reset', '1');
  u.searchParams.set('t', Date.now().toString(36));
  return u.toString();
}

export function initVersionSwitcher(current) {
  let sheet = null;

  // ---------- bottom sheet ----------
  function open() {
    if (sheet) return;
    const rows = [];
    let lastGroup = VERSIONS[0].group ?? 1;
    for (const v of VERSIONS) {
      if ((v.group ?? 1) !== lastGroup) { rows.push(h('div', { class: 'vs-sep', role: 'presentation' })); lastGroup = v.group ?? 1; }
      const isCur = v.id === current;
      rows.push(h('button', {
        type: 'button', class: `vs-row${isCur ? ' is-current' : ''}`,
        on: { click: (e) => { e.currentTarget.classList.add('is-going'); location.href = urlFor(v); } },
      },
      h('span', { class: 'vs-name', text: v.name }),
      h('span', { class: 'vs-desc', text: v.desc }),
      isCur ? h('span', { class: 'vs-tag', text: 'In uso' }) : h('span', { class: 'vs-arrow', html: '<svg viewBox="0 0 16 16" width="16" height="16" fill="none"><path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' })));
    }

    const panel = h('div', { class: 'vs-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Scegli la versione' },
      h('div', { class: 'vs-handle' }),
      h('p', { class: 'vs-eyebrow', text: 'Prototipo survey' }),
      h('h2', { class: 'vs-title', text: 'Scegli la versione' }),
      h('div', { class: 'vs-list' }, rows),
      h('p', { class: 'vs-note', text: 'Il survey riparte dall’inizio, con l’ultima versione pubblicata.' }));
    const scrim = h('div', { class: 'vs-scrim', on: { click: close } });
    sheet = h('div', { class: 'vs-root' }, scrim, panel);
    document.body.appendChild(sheet);
    void sheet.offsetHeight; // fissa la posizione di partenza, poi parte la transizione d'entrata
    sheet.classList.add('is-open');
    dragToClose(panel);
    document.addEventListener('keydown', onKey);
  }

  function close() {
    if (!sheet) return;
    const el = sheet;
    sheet = null;
    el.classList.remove('is-open');
    el.querySelector('.vs-sheet').style.transform = '';
    document.removeEventListener('keydown', onKey);
    setTimeout(() => el.remove(), 320);
  }
  const onKey = (e) => { if (e.key === 'Escape') close(); };

  // trascinando la sheet verso il basso si chiude
  function dragToClose(panel) {
    let y0 = null, dy = 0;
    panel.addEventListener('pointerdown', (e) => { if (e.target.closest('.vs-row')) return; y0 = e.clientY; dy = 0; panel.style.transition = 'none'; panel.setPointerCapture(e.pointerId); });
    panel.addEventListener('pointermove', (e) => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); panel.style.transform = `translateY(${dy}px)`; });
    const end = () => { if (y0 == null) return; y0 = null; panel.style.transition = ''; if (dy > 80) close(); else panel.style.transform = ''; };
    panel.addEventListener('pointerup', end);
    panel.addEventListener('pointercancel', end);
  }

  // ---------- long press ----------
  // fired: il long press è scattato e il dito non si è ancora staccato.
  // suppressUntil: finestra brevissima dopo quel rilascio in cui si scarta il click "fantasma" del gesto.
  // Ogni nuovo tocco azzera tutto, così il primo tap su una riga della sheet funziona sempre
  // (prima si bloccava 1 s dal long press: su iPhone il rilascio non genera click e il blocco si mangiava il tap).
  let timer = null, start = null, ring = null, fired = false, suppressUntil = 0;

  const isField = (t) => t.closest && t.closest('input, textarea, select, [contenteditable="true"]');

  function cancel() {
    clearTimeout(timer); timer = null; start = null;
    if (ring) { const r = ring; ring = null; r.classList.add('is-out'); setTimeout(() => r.remove(), 200); }
  }

  document.addEventListener('pointerdown', (e) => {
    fired = false;
    suppressUntil = 0;
    if (sheet || !e.isPrimary || e.button > 0 || isField(e.target)) return;
    start = { x: e.clientX, y: e.clientY };
    // anello che si riempie: fa capire che sta per aprirsi qualcosa (compare dopo un attimo, non a ogni tap)
    ring = h('div', { class: 'vs-ring', style: { left: `${e.clientX}px`, top: `${e.clientY}px`, animationDuration: `${LONG_PRESS_MS - 120}ms` } });
    const r = ring;
    setTimeout(() => { if (ring === r) document.body.appendChild(r); }, 120);
    timer = setTimeout(() => {
      fired = true;
      cancel();
      if (navigator.vibrate) navigator.vibrate(10);
      open();
    }, LONG_PRESS_MS);
  }, true);

  document.addEventListener('pointermove', (e) => {
    if (!start) return;
    if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > MOVE_TOLERANCE) cancel();
  }, true);
  const release = () => {
    if (fired) { fired = false; suppressUntil = Date.now() + 400; }
    cancel();
  };
  document.addEventListener('pointerup', release, true);
  document.addEventListener('pointercancel', release, true);
  window.addEventListener('blur', cancel);

  // il dito che si stacca dopo il long press non deve selezionare l'opzione sotto, né una riga della sheet appena aperta
  document.addEventListener('click', (e) => {
    if (fired || Date.now() < suppressUntil) { e.preventDefault(); e.stopPropagation(); suppressUntil = 0; }
  }, true);
  // Android apre il menu contestuale sul long press
  document.addEventListener('contextmenu', (e) => { if (!isField(e.target)) e.preventDefault(); }, true);
}
