// PANNELLO DI CONFIGURAZIONE (strumento interno, non fa parte del survey)
// Long press di ~0,6 s in qualsiasi punto di qualsiasi schermata → bottom sheet scura con le scelte di js/core/config.js.
// "Applica" ricarica la pagina con la nuova configurazione nell'indirizzo e il survey riparte da zero.
// Il parametro `t` cambia a ogni apertura, così il telefono scarica sempre la pagina appena pubblicata.
// Nei campi di testo il long press resta quello del telefono (cursore, incolla): lì il pannello non si apre.

import { h } from '../core/dom.js';
import { OPTIONS, BASE, sameConfig, configQuery } from '../core/config.js';

const LONG_PRESS_MS = 600;
const MOVE_TOLERANCE = 10; // px: oltre, è uno scroll e non un long press

const fresh = (url) => {
  const u = new URL(url);
  u.searchParams.set('reset', '1');
  u.searchParams.set('t', Date.now().toString(36));
  return u.toString();
};
const linkFor = (cfg) => {
  const q = configQuery(cfg);
  return location.origin + location.pathname + (q ? `?${q}` : '');
};

export function initConfigPanel(current) {
  let sheet = null;

  // ---------- bottom sheet ----------
  function open() {
    if (sheet) return;
    const pick = { ...current }; // selezione in corso, applicata solo con "Applica"

    const apply = h('button', { type: 'button', class: 'vs-apply', on: { click: () => { location.href = fresh(linkFor(pick)); } } }, 'Applica');
    const base = h('button', { type: 'button', class: 'vs-btn', on: { click: () => { Object.assign(pick, BASE); sync(); } } }, 'Flusso standard');

    const buttons = [];
    const option = (label, isOn, onPick) => {
      const b = h('button', { type: 'button', role: 'radio', class: 'vs-opt', on: { click: () => { onPick(); sync(); } } }, label);
      buttons.push([b, isOn]);
      return b;
    };
    const group = (label, items, layout) => h('div', { class: 'vs-group' },
      h('p', { class: 'vs-label' }, label),
      h('div', { class: layout === 'auto' ? 'vs-choice is-auto' : 'vs-choice', role: 'radiogroup', 'aria-label': label }, items));

    const groups = OPTIONS.flatMap((o) => {
      const t = o.toggle;
      // con il campo No/Sì: "No" torna all'ultima scelta fatta nel gruppo sopra
      let last = t && pick[o.key] !== t.value ? pick[o.key] : BASE[o.key];
      const main = group(o.label, o.values.filter((v) => v.label).map((v) =>
        option(v.label, () => pick[o.key] === v.value, () => { pick[o.key] = last = v.value; })), o.layout);
      if (!t) return [main];
      return [main, group(t.label, [
        option('No', () => pick[o.key] !== t.value, () => { if (pick[o.key] === t.value) pick[o.key] = last; }),
        option('Sì', () => pick[o.key] === t.value, () => { pick[o.key] = t.value; }),
      ])];
    });

    function sync() {
      buttons.forEach(([b, isOn]) => {
        const on = isOn();
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-checked', String(on));
      });
      apply.disabled = sameConfig(pick, current);
      base.disabled = sameConfig(pick, BASE);
    }

    const grip = h('div', { class: 'vs-grip' }, h('div', { class: 'vs-handle' }), h('h2', { class: 'vs-title', text: 'Componi il survey' }));
    const panel = h('div', { class: 'vs-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Componi il survey' },
      grip,
      h('div', { class: 'vs-body' }, groups),
      h('div', { class: 'vs-foot' }, base, apply));
    sync();

    const scrim = h('div', { class: 'vs-scrim', on: { click: close } });
    sheet = h('div', { class: 'vs-root' }, scrim, panel);
    document.body.appendChild(sheet);
    void sheet.offsetHeight; // fissa la posizione di partenza, poi parte la transizione d'entrata
    sheet.classList.add('is-open');
    dragToClose(panel, grip);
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

  // trascinando la testata verso il basso il pannello si chiude (il corpo invece scorre)
  function dragToClose(panel, grip) {
    let y0 = null, dy = 0;
    grip.addEventListener('pointerdown', (e) => { y0 = e.clientY; dy = 0; panel.style.transition = 'none'; grip.setPointerCapture(e.pointerId); });
    grip.addEventListener('pointermove', (e) => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); panel.style.transform = `translateY(${dy}px)`; });
    const end = () => { if (y0 == null) return; y0 = null; panel.style.transition = ''; if (dy > 80) close(); else panel.style.transform = ''; };
    grip.addEventListener('pointerup', end);
    grip.addEventListener('pointercancel', end);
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

  return open; // la cornice da computer lo apre anche dal suo tasto
}
