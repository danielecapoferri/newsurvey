// SCORRIMENTO DA iPHONE SIMULATO: trascinamento con il mouse come con il dito, inerzia e rimbalzo elastico. Solo dentro la cornice.
// Sul telefono vero non serve: ci pensa il sistema.
//
// Riutilizzabile in altri progetti: non sa nulla del survey e non ha dipendenze.
//   attachScroll(iframe.contentWindow, { content: (doc) => elementoDaMuovere })   a ogni caricamento dell'iframe (stessa origine)
//   content è ciò che si sposta nel rimbalzo della pagina: tutto tranne gli elementi fissi, che su iPhone restano fermi.
//   Le aree interne che scorrono (modali, elenchi) rimbalzano per conto loro.
// A ogni movimento manda alla pagina l'evento 'phone-gesture', che phone-chrome.js usa per le barre.

const SLOP = 10;          // px prima che un tocco diventi trascinamento
const RUBBER = 0.35;      // cedevolezza dell'elastico (iOS usa 0.55 con il dito; con mouse e trackpad risultava esagerato)
const SPRING = 10.9;      // molla del ritorno (risposta di circa 0,57 s, senza oscillare)
const FRICTION = 0.998;   // inerzia di iOS: velocità rimasta dopo ogni ms
const WHEEL_PULL = 110;   // oltre questa corsa rotella e trackpad non tirano più: la pagina si sposta al massimo di circa 36 px
const BOUNCE = 900;       // velocità massima (px/s) con cui l'inerzia supera il bordo: circa 30 px
const RELEASE = 300;      // idem quando si lascia la pagina già tirata
const WHEEL_IDLE = 120;   // ms senza eventi: dita staccate dal trackpad

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const rubber = (x, d) => Math.sign(x) * (1 - 1 / ((Math.abs(x) * RUBBER) / d + 1)) * d;
const unrubber = (y, d) => { const a = Math.min(Math.abs(y), d * 0.95); return Math.sign(y) * (d / RUBBER) * (1 / (1 - a / d) - 1); };

export function attachScroll(win, { content = (d) => d.body } = {}) {
  const doc = win.document, root = doc.scrollingElement;
  // il dito lo gestiamo noi anche sui tablet; il browser non deve aggiungere il suo rimbalzo
  doc.head.appendChild(doc.createElement('style')).textContent = 'html{overscroll-behavior:none}html,body,body *{touch-action:none}';

  let area = null;                  // area che si sta muovendo
  let offset = 0, moved = [];       // spostamento elastico: positivo = tirata verso il basso
  let mode = null, raf = 0, last = 0;
  let speed = 0, pos = 0;           // velocità in px/s (positiva = si va verso il fondo) e posizione dell'inerzia

  const size = (a) => (a === root ? win.innerHeight : a.clientHeight);
  const limit = (a) => Math.max(0, a.scrollHeight - (a === area ? Math.max(0, offset) : 0) - size(a));
  const atEdge = (a, dir) => (dir < 0 ? a.scrollTop <= 0.5 : a.scrollTop >= limit(a) - 1);
  const signal = () => win.dispatchEvent(new win.Event('phone-gesture'));

  function setOffset(v) {
    if (!v) { moved.forEach((el) => { el.style.translate = ''; }); moved = []; offset = 0; return; }
    if (!moved.length) moved = area === root ? [content(doc)] : [...area.children];
    offset = v;
    moved.forEach((el) => { el.style.translate = `0 ${v.toFixed(2)}px`; });
  }

  /** L'area che scorre sotto il dito, come su iOS: la più interna; se è già a fine corsa passa a quella che la contiene */
  function pick(target, dir) {
    for (let el = target; el && el !== doc.body && el !== root; el = el.parentElement) {
      const s = win.getComputedStyle(el);
      if (/auto|scroll/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 1 && (s.overscrollBehaviorY !== 'auto' || !atEdge(el, dir))) return el;
      if (s.position === 'fixed') return null; // modale o pannello senza niente da scorrere
    }
    return root;
  }

  // ---------- movimento ----------
  function use(a) { if (a !== area) { stop(); setOffset(0); area = a; } }
  function stop() { mode = null; win.cancelAnimationFrame(raf); raf = 0; }
  function play(m) { mode = m; if (!raf) { last = win.performance.now(); raf = win.requestAnimationFrame(tick); } }

  function tick(now) {
    raf = 0;
    const ms = clamp(now - last, 1, 40), dt = ms / 1000;
    last = now;
    if (mode === 'follow') {
      const to = rubber(pull, size(area));
      setOffset(offset + (to - offset) * (1 - Math.exp(-ms / 38)) || 0.01);
      if (win.performance.now() - lastWheel > WHEEL_IDLE) { speed = 0; mode = 'spring'; }
    } else if (mode === 'spring') {
      // molla con smorzamento critico; speed ha il segno dello scorrimento, offset quello opposto
      const v = -speed, b = v + SPRING * offset, e = Math.exp(-SPRING * dt);
      const next = (offset + b * dt) * e;
      speed = -(b - SPRING * (offset + b * dt)) * e;
      if (Math.abs(next) < 0.4 && Math.abs(speed) < 20) { setOffset(0); stop(); return; }
      setOffset(next || 0.01);
    } else if (mode === 'coast') {
      if (Math.abs(area.scrollTop - pos) > 3) { stop(); return; } // la pagina si è spostata da sola: comanda lei
      const max = limit(area), to = pos + speed * dt;
      speed *= FRICTION ** ms;
      signal();
      area.scrollTop = pos = clamp(to, 0, max);
      if (to < 0 || to > max) { speed = clamp(speed, -BOUNCE, BOUNCE); mode = 'spring'; }
      else if (Math.abs(speed) < 13) { stop(); return; }
    } else return;
    raf = win.requestAnimationFrame(tick);
  }

  // ---------- dito o mouse ----------
  let drag = null, eatUntil = 0;
  const isField = (t) => !!t.closest('input, textarea, select, [contenteditable="true"]');

  win.addEventListener('pointerdown', (e) => {
    eatUntil = 0;
    if (!e.isPrimary || e.button > 0) return;
    // toccando una pagina in movimento la si ferma, senza premere quello che c'è sotto
    const caught = (mode === 'coast' && Math.abs(speed) > 100) || (mode === 'spring' && Math.abs(offset) > 12);
    if (mode) stop();
    // col mouse, dentro un campo si seleziona il testo
    drag = { id: e.pointerId, y: e.clientY, x: e.clientX, target: e.target, field: e.pointerType === 'mouse' && isField(e.target), caught, on: false, trail: [] };
  }, true);

  win.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || drag.field) return;
    if (e.pointerType === 'mouse' && !e.buttons) { end(e); return; }
    const y = e.clientY;
    if (!drag.on) {
      const dy = y - drag.y;
      if (Math.abs(dy) < SLOP || Math.abs(dy) < Math.abs(e.clientX - drag.x)) return;
      const a = offset ? area : pick(drag.target, -dy);
      if (!a) { drag = null; return; }
      use(a);
      drag.on = true;
      drag.y0 = y;
      drag.from = area.scrollTop - unrubber(offset, size(area));
    }
    const to = drag.from + drag.y0 - y, max = limit(area);
    signal();
    const inside = clamp(to, 0, max);
    if (Math.abs(area.scrollTop - inside) > 0.5) area.scrollTop = inside;
    setOffset(to === inside ? 0 : rubber(inside - to, size(area)));
    drag.trail.push([e.timeStamp, y]);
    while (drag.trail.length > 2 && e.timeStamp - drag.trail[0][0] > 90) drag.trail.shift();
  }, true);

  function end(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const d = drag;
    drag = null;
    if (d.on || d.caught) eatUntil = win.performance.now() + 60; // il click che segue non deve premere niente
    if (!d.on) { if (offset) { speed = 0; play('spring'); } return; }
    const a = d.trail[0], b = d.trail[d.trail.length - 1];
    const fresh = e && b && e.timeStamp - b[0] < 60 && b[0] > a[0]; // dito fermo prima di staccarsi: niente inerzia
    speed = fresh ? clamp((-(b[1] - a[1]) / (b[0] - a[0])) * 1000, -5000, 5000) : 0;
    if (offset) { speed = clamp(speed, -RELEASE, RELEASE); play('spring'); }
    else if (Math.abs(speed) > 50) { pos = area.scrollTop; play('coast'); }
  }
  win.addEventListener('pointerup', end, true);
  win.addEventListener('pointercancel', end, true);
  win.addEventListener('blur', () => end());
  win.addEventListener('dragstart', (e) => e.preventDefault(), true);
  win.addEventListener('click', (e) => {
    if (win.performance.now() < eatUntil) { e.preventDefault(); e.stopImmediatePropagation(); }
    eatUntil = 0;
  }, true);

  // ---------- rotella e trackpad: dentro la pagina scorre il browser, a fine corsa parte l'elastico ----------
  let pull = 0, lastWheel = -1e9, sizes = [], spent = false;

  win.addEventListener('wheel', (e) => {
    if (e.ctrlKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY) || drag?.on) return;
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 600 : 1), abs = Math.abs(dy);
    const now = win.performance.now(), gap = now - lastWheel;
    lastWheel = now;
    if (gap > WHEEL_IDLE) { sizes = []; spent = false; }
    // dopo il rimbalzo il trackpad manda ancora la coda dell'inerzia: si ignora finché non c'è una spinta nuova
    if (spent) {
      if (Math.sign(dy) === Math.sign(sizes.dir) && abs <= sizes[sizes.length - 1] * 1.3 + 2) { sizes.push(abs); if (offset) e.preventDefault(); return; }
      spent = false; sizes = [];
    }
    if (sizes.dir && Math.sign(dy) !== sizes.dir) sizes = [];
    sizes.dir = Math.sign(dy);
    sizes.push(abs);
    if (sizes.length > 5) sizes.splice(0, sizes.length - 5);

    if (mode === 'coast') stop();
    const a = offset ? area : pick(e.target, dy);
    if (!a || (!offset && !atEdge(a, dy))) return;
    e.preventDefault();
    use(a);
    // cinque valori in calo di fila: le dita sono già staccate, è solo inerzia
    const coasting = sizes.length === 5 && sizes.every((v, i) => !i || v <= sizes[i - 1]) && sizes[4] < sizes[0] * 0.85;
    if (coasting) {
      if (!offset) speed = clamp((dy / clamp(gap, 8, 40)) * 1000, -BOUNCE, BOUNCE);
      else if (mode !== 'spring') speed = 0;
      spent = true;
      play('spring');
      return;
    }
    if (mode !== 'follow') pull = unrubber(offset, size(area));
    const before = Math.sign(pull);
    pull = clamp(pull - dy, -WHEEL_PULL, WHEEL_PULL);
    if (before && Math.sign(pull) !== before) { stop(); setOffset(0); return; } // tornato al bordo: da qui scorre il browser
    signal();
    play('follow');
  }, { passive: false });
}
