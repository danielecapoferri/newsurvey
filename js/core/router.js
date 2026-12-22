import { h, icon, asset } from './dom.js';
import { playIntro } from './motion.js';

// Navigazione tra step: ordine e condizioni arrivano dal flow (js/flows/*.js).
// Usa la history del browser, quindi funzionano anche il back di Safari e lo swipe indietro.
// Attesa massima per la chiusura della tastiera prima della transizione (ms)
const KEYBOARD_WAIT_MAX = 320;

export function createRouter({ flow, state, mount }) {
  const header = buildHeader(() => history.back(), { logo: flow.headerLogo });
  const stage = h('main', { class: 'stage' });
  mount.append(header.el, stage);

  let current = null;     // { step, el }
  let idx = -1;           // posizione nella nostra history
  let navLock = false;

  const isActive = (s) => !s.when || s.when(state);
  const byId = (id) => flow.steps.find((s) => s.id === id);

  function nextStepAfter(id) {
    const i = flow.steps.findIndex((s) => s.id === id);
    return flow.steps.slice(i + 1).find(isActive) || null;
  }

  const ctxFor = (step) => ({
    state,
    flow,
    get: state.get,
    set: state.set,
    first: !state.visited[step.id],
    next: () => go(nextStepAfter(step.id)),
    restart: () => { state.reset(); location.replace(location.pathname + location.search.replace(/[?&]reset=1/, '')); },
  });

  function render(step, dir) {
    const first = !state.visited[step.id];
    const ctx = ctxFor(step);
    const el = step.render(ctx);
    el.classList.add('screen');
    el.dataset.step = step.id;
    // le varianti possono arricchire lo step (es. v2: mascotte nel cerchio accanto al titolo)
    flow.decorate?.(el, step, ctx);

    header.update(step, state);

    const prev = current;
    current = { step, el };
    // Se la pagina era scrollata, la schermata che esce resta ferma dov'era (si sposta solo a sinistra)
    // mentre la pagina torna in cima per quella che entra: niente salto verso l'alto percepito.
    const sy = window.scrollY || 0;
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();

    if (prev && dir) {
      const dx = dir > 0 ? '28%' : '-28%';
      prev.el.style.setProperty('--dx', dx);
      prev.el.style.setProperty('--dir', dir > 0 ? '1' : '-1');
      prev.el.style.setProperty('--sy', `${-sy}px`);
      el.style.setProperty('--dx', dx);
      el.style.setProperty('--dir', dir > 0 ? '1' : '-1');
      prev.el.classList.add('is-leaving');
      el.classList.add('is-entering');
      stage.appendChild(el);
      prev.el.addEventListener('animationend', () => prev.el.remove(), { once: true });
      setTimeout(() => prev.el.isConnected && prev.el.remove(), 600);
      el.addEventListener('animationend', (e) => { if (e.target === el) el.classList.remove('is-entering'); });
    } else {
      if (prev) prev.el.remove();
      stage.appendChild(el);
    }

    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    playIntro(el, { first, delay: prev && dir ? 140 : 0, titleEffect: flow.titleEffect, dir: dir || 1, navigated: !!(prev && dir) });
    state.markVisited(step.id);
    step.onEnter?.(el, ctx);
    document.title = step.docTitle || 'Simulazione mutuo';
  }

  // Se un campo ha la tastiera aperta, la chiudo e aspetto che iOS rimetta a posto la pagina
  // prima di far partire lo scorrimento a sinistra: così non si somma il salto della tastiera.
  function settleKeyboard() {
    const a = document.activeElement;
    const typing = a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA');
    if (!typing) return Promise.resolve();
    a.blur();
    return new Promise((resolve) => {
      const vv = window.visualViewport;
      let done = false;
      const finish = () => { if (done) return; done = true; vv?.removeEventListener('resize', onResize); setTimeout(resolve, 60); };
      let t;
      const onResize = () => { clearTimeout(t); t = setTimeout(finish, 80); };
      vv?.addEventListener('resize', onResize);
      setTimeout(finish, KEYBOARD_WAIT_MAX);
    });
  }

  async function go(step) {
    if (!step || navLock) return;
    navLock = true; setTimeout(() => (navLock = false), 350 + KEYBOARD_WAIT_MAX);
    await settleKeyboard();
    const hist = state.history.slice(0, idx + 1);
    hist.push(step.id);
    idx = hist.length - 1;
    state.setHistory(hist);
    history.pushState({ idx }, '', `#${step.id}`);
    render(step, +1);
  }

  window.addEventListener('popstate', async (e) => {
    await settleKeyboard();
    const target = e.state?.idx;
    if (typeof target !== 'number') return;
    const id = state.history[target];
    const step = id && byId(id);
    if (!step) return;
    const dir = target < idx ? -1 : +1;
    idx = target;
    render(step, dir);
  });

  function start() {
    const hist = state.history;
    const hashId = location.hash.slice(1);
    const pos = hist.lastIndexOf(hashId);
    if (hist.length && pos >= 0 && byId(hashId)) {
      // reload a metà flusso: riparto dallo stesso step
      idx = pos;
      history.replaceState({ idx }, '', `#${hashId}`);
      render(byId(hashId), 0);
    } else {
      state.reset();
      const first = flow.steps.find(isActive);
      state.setHistory([first.id]);
      idx = 0;
      history.replaceState({ idx }, '', `#${first.id}`);
      render(first, 0);
    }
  }

  return { start, go, header };
}

function buildHeader(onBack, { logo = false } = {}) {
  const back = h('button', { class: 'hdr-back', 'aria-label': 'Indietro', on: { click: onBack } }, icon('arrow-left', 20));
  const fill = h('div', { class: 'progress-fill' });
  const bar = h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100 }, fill);
  // logo sopra la barra (header non fisso: scorre con la pagina, css/header.css)
  const LOGOS = { mutui: ['logo-mutui', 92, 40], esteso: ['logo-immobiliare-mutui', 168.75, 30] };
  const lg = LOGOS[logo];
  const logoEl = lg && h('div', { class: 'hdr-logo' },
    h('img', { src: asset(`assets/img/${lg[0]}.svg`), alt: 'Immobiliare.it Mutui', draggable: false, style: { width: `${lg[1]}px`, height: `${lg[2]}px` } }));
  const el = h('header', { class: 'app-header' }, logoEl, h('div', { class: 'hdr' }, back, bar));
  return {
    el,
    update(step, state) {
      const cfg = step.header ?? {};
      el.classList.toggle('is-hidden', cfg === false);
      back.style.display = cfg.back === false ? 'none' : '';
      // progress può essere un numero o una funzione delle risposte (es. percorsi con step saltati)
      const p = (typeof step.progress === 'function' ? step.progress(state) : step.progress) ?? 0;
      fill.style.width = `${p}%`;
      bar.setAttribute('aria-valuenow', p);
    },
  };
}
