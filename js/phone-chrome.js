// CHROME PER iOS SIMULATO: barra dell'indirizzo in basso e barra dei pulsanti, tema chiaro. Solo dentro la cornice.
// Aspetto e misure: screen di Daniele del 2026-12-22. Regole di scorrimento: codice di Chrome per iOS (Chromium, cartella fullscreen).
//
// Riutilizzabile in altri progetti: non sa nulla del survey. Servono questo file, css/phone-chrome.css e h() di js/core/dom.js.
//   const chrome = createChrome({ domain: 'esempio.it', onInset: (px) => {...} });
//   schermo.append(iframe, chrome.el);   a ogni caricamento dell'iframe: chrome.attach(iframe.contentWindow)
//   onInset riceve quanti px in basso occupa Chrome: l'iframe (stessa origine) deve finire lì sopra.
// Funzionano indietro, avanti, il tocco sul dominio e lo scorrimento. Gli altri pulsanti rispondono solo al tocco.

import { h } from './core/dom.js';

export const CHROME_OPEN = 130;  // indirizzo 62 + pulsanti 68
export const CHROME_SMALL = 54;  // solo il dominio
export const CHROME_TIP = 22;    // dominio sopra la tastiera
const TIME = 350;                // durata di apertura e chiusura, come in css

// valori di Chrome
const DISTANCE = 140, LEAVE_AT = 0.75, RETURN_AT = 0.25, MIN_RESISTANCE = 0.35;
const IDLE = 180; // ms senza eventi: il gesto è finito

const svg = (d, s = 24, w = 2) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  share: svg('<path d="M8.5 9H6.3A2.3 2.3 0 0 0 4 11.3v7.9a2.3 2.3 0 0 0 2.3 2.3h11.4a2.3 2.3 0 0 0 2.3-2.3v-7.9A2.3 2.3 0 0 0 17.7 9h-2.2M12 15V2.5M8.5 5.8 12 2.3l3.5 3.5"/>', 27, 1.7),
  menu: '<svg width="24" height="6" viewBox="0 0 24 6" fill="currentColor"><circle cx="3.3" cy="3" r="2.2"/><circle cx="12" cy="3" r="2.2"/><circle cx="20.7" cy="3" r="2.2"/></svg>',
  back: svg('<path d="M22 12H2.5M10.5 3.7 2.2 12l8.3 8.3"/>', 23, 2.3),
  forward: svg('<path d="M2 12h19.5M13.5 3.7l8.3 8.3-8.3 8.3"/>', 23, 2.3),
  plus: svg('<path d="M12 3v18M3 12h18"/>', 20, 2.7),
  tabs: '<svg width="24" height="24" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="4.8" fill="none" stroke="currentColor" stroke-width="2.2"/><text x="12" y="16" text-anchor="middle" font-size="11.5" font-weight="700" fill="currentColor">1</text></svg>',
  lens: '<svg width="28" height="26" viewBox="0 0 28 26"><path d="M13.5 3.3a8.3 8.3 0 1 0 6.3 9.4M17 17.2l6.3 6.3" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/><path d="M20.5 1c.5 3.6 1.8 4.9 5.5 5.5-3.7.6-5 1.9-5.5 5.5-.6-3.6-1.9-4.9-5.5-5.5 3.6-.6 4.9-1.9 5.5-5.5Z" fill="currentColor"/></svg>',
};

export function createChrome({ domain, onInset = () => {} }) {
  const btn = (name, label, onTap) => h('button', { type: 'button', class: `cr-btn is-${name}`, tabindex: '-1', 'aria-label': label, html: ICON[name], on: { click: () => onTap?.() } });
  const back = btn('back', 'Indietro', () => go(-1));
  const forward = btn('forward', 'Avanti', () => go(1));
  const bar = h('div', { class: 'cr-address' },
    btn('share', 'Condividi'),
    h('div', { class: 'cr-pill' }, h('span', { class: 'cr-domain' }, domain)),
    btn('menu', 'Menu'));
  const el = h('div', { class: 'cr', on: { click: () => { if (settled === 0 && !keyboard) settle(1); } } },
    h('div', { class: 'cr-tools' }, back, forward, btn('plus', 'Nuova scheda'), btn('tabs', 'Schede'), btn('lens', 'Cerca')),
    bar);

  let win = null, page = null;
  let settled = 1, p = 1;     // 1 = barre aperte, 0 = solo il dominio
  let keyboard = false, endTimer = null;

  // ---------- indietro e avanti: la cronologia è quella vera della pagina ----------
  const nav = () => win?.navigation;
  function go(n) {
    if ((n < 0 ? back : forward).disabled || !win) return;
    win.history.go(n);
  }
  function refreshNav() {
    const n = nav();
    // senza Navigation API (browser vecchi) non si può sapere: i pulsanti restano attivi
    back.disabled = n ? !n.canGoBack : false;
    forward.disabled = n ? !n.canGoForward : false;
  }

  // ---------- apertura e chiusura ----------
  function paint(value, animated) {
    p = value;
    el.classList.toggle('is-moving', !!animated);
    el.style.setProperty('--p', keyboard ? 0 : p);
    el.classList.toggle('is-small', !keyboard && p === 0);
    clearTimeout(endTimer);
    // la pagina si allunga subito e si accorcia solo a barre riaperte: così non resta mai un buco
    if (p < 1) onInset(CHROME_SMALL);
    else if (animated) endTimer = setTimeout(() => onInset(CHROME_OPEN), TIME);
    else onInset(CHROME_OPEN);
  }
  function settle(to, then) {
    settled = to;
    paint(to, true);
    if (then) setTimeout(then, TIME + 30);
  }

  // ---------- scorrimento ----------
  function attach(w) {
    win = w; page = w.document;
    settled = 1; keyboard = false;
    el.classList.remove('is-keyboard');
    paint(1, false);
    refreshNav();
    nav()?.addEventListener('currententrychange', refreshNav);
    w.addEventListener('popstate', refreshNav);

    const root = page.scrollingElement;
    let lastY = w.scrollY, lastUser = 0, startedAtBottom = false, idle = null, busy = 0;
    // con una pagina corta le barre non si chiudono mai
    const fits = () => root.scrollHeight <= w.innerHeight + (p === 1 ? CHROME_OPEN - CHROME_SMALL : 0) + 1;
    const atBottom = () => w.scrollY + w.innerHeight >= root.scrollHeight - 1;
    const isUser = () => performance.now() - lastUser < IDLE;

    const gesture = () => {
      if (!isUser()) startedAtBottom = settled === 0 && atBottom();
      lastUser = performance.now();
      clearTimeout(idle);
      idle = setTimeout(release, IDLE);
    };
    function release() {
      if (keyboard || win !== w) return;
      if (startedAtBottom && atBottom() && settled === 0) {
        settle(1, () => { if (win === w) w.scrollTo(0, root.scrollHeight); });
      } else if (p !== settled) settle(settled);
      startedAtBottom = false;
    }
    ['wheel', 'touchmove', 'phone-gesture'].forEach((t) => w.addEventListener(t, gesture, { passive: true }));

    w.addEventListener('scroll', () => {
      const y = Math.max(0, w.scrollY), delta = y - lastY;
      lastY = y;
      if (keyboard || !delta || performance.now() < busy) return;
      if (settled === 1 && p === 1 && fits()) return;
      if (!isUser()) return; // spostamenti fatti dalla pagina
      gesture();
      if (y === 0 && settled === 0 && delta < 0) { settle(1); busy = performance.now() + TIME; return; }
      // un quarto della corsa segue il dito con una resistenza crescente, poi scatta
      let amount = delta;
      const away = settled === 1 ? delta > 0 : delta < 0;
      if (away) {
        const left = settled === 1 ? (p - LEAVE_AT) / (1 - LEAVE_AT) : (RETURN_AT - p) / RETURN_AT;
        amount *= MIN_RESISTANCE + (1 - MIN_RESISTANCE) * Math.min(1, Math.max(0, left));
      }
      const next = p - amount / DISTANCE;
      const v = settled === 1 ? Math.min(1, Math.max(LEAVE_AT, next)) : Math.max(0, Math.min(RETURN_AT, next));
      if (settled === 1 && v <= LEAVE_AT) { settle(0); busy = performance.now() + TIME; }
      else if (settled === 0 && v >= RETURN_AT) { settle(1); busy = performance.now() + TIME; }
      else if (v !== p) paint(v, false);
    }, { passive: true });

    // schermata nuova o contenuto accorciato: se ora ci sta tutto, le barre tornano
    new w.ResizeObserver(() => { if (settled === 0 && !keyboard && fits()) settle(1); }).observe(page.body);
  }

  /** Con la tastiera aperta resta solo il dominio, appoggiato sopra (height = altezza della tastiera, 0 = chiusa) */
  function setKeyboard(height) {
    if (!!height === keyboard) return;
    keyboard = !!height;
    el.style.setProperty('--kb', `${height}px`);
    el.classList.toggle('is-keyboard', keyboard);
    p = settled;
    el.classList.add('is-moving');
    el.style.setProperty('--p', keyboard ? 0 : p);
    el.classList.toggle('is-small', !keyboard && p === 0);
  }

  return { el, attach, setKeyboard, expand: () => { if (settled === 0 && !keyboard) settle(1); }, inset: () => (p < 1 ? CHROME_SMALL : CHROME_OPEN) };
}
