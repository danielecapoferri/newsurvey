// CORNICE TELEFONO: da tablet in su (768 px) il survey si vede dentro un iPhone 15, con a fianco il QR per aprirlo dal telefono.
// Il survey sta in un iframe (una pagina dentro la pagina) da 393 px: così misure, modali e pannello si comportano come sul telefono.
// Indirizzo in alto e QR seguono sempre la configurazione aperta nel telefono, anche dopo "Applica".

import { h } from './core/dom.js';
import { qrSvg } from './core/qr.js';
import { createKeyboard, KB_H } from './phone-keyboard.js';
import { createChrome, CHROME_TIP } from './phone-chrome.js';
import { attachScroll } from './phone-scroll.js';

const wide = window.matchMedia('(min-width: 768px)');
const isTop = window.self === window.top;
const BODY_H = 890; // altezza del telefono con la scocca
const MARGIN = 24;
const DOMAIN = 'immobiliare.it/mutui'; // indirizzo mostrato nella barra di Chrome

/** Un telefono in orizzontale può superare i 768 px di larghezza: lì niente cornice */
export const needsFrame = () => isTop && wide.matches && Math.min(screen.width, screen.height) >= 600;

/** Passando il breakpoint la pagina si riapre nell'altra vista; le risposte già date restano */
export function watchBreakpoint() {
  if (!isTop) { document.documentElement.classList.add('in-phone'); return; }
  const framed = needsFrame();
  wide.addEventListener('change', () => { if (needsFrame() !== framed) location.reload(); });
}

const STATUS = `<span class="ph-time">9:41</span><span class="ph-icons">
<svg width="18" height="12" viewBox="0 0 18 12" fill="currentColor"><rect y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" width="3" height="12" rx="1"/></svg>
<svg width="17" height="12" viewBox="0 0 17 12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M1.5 4.2a10 10 0 0 1 14 0M4.1 7a6.3 6.3 0 0 1 8.8 0"/><circle cx="8.5" cy="10" r="1.1" fill="currentColor" stroke-width="1"/></svg>
<svg width="27" height="13" viewBox="0 0 27 13" fill="none"><rect x=".5" y=".5" width="23" height="12" rx="3.8" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="20" height="9" rx="2.5" fill="currentColor"/><path d="M25 4.5v4c.8-.3 1.4-1.1 1.4-2s-.6-1.7-1.4-2Z" fill="currentColor" opacity=".45"/></svg></span>`;

const cleanUrl = (href) => {
  const u = new URL(href);
  u.hash = '';
  u.searchParams.delete('reset');
  u.searchParams.delete('t');
  return u;
};

// cosa si sposta nel rimbalzo elastico: tutto il survey, ma nelle versioni con l'header fisso solo quello che gli sta sotto
const bouncing = (d) => {
  const header = d.querySelector('.app-header');
  const fixed = header && d.defaultView.getComputedStyle(header).position === 'fixed';
  return (fixed && d.querySelector('.stage')) || d.getElementById('app') || d.body;
};

const TUNE = '<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2 5.5h7.5M14 5.5h2M2 12.5h2M8.5 12.5H16"/><circle cx="11.75" cy="5.5" r="2.25"/><circle cx="6.25" cy="12.5" r="2.25"/></svg>';

export function showPhone(mount) {
  document.documentElement.classList.add('has-phone');
  const frame = h('iframe', { class: 'ph-view', title: 'Survey mutuo' });
  const qr = h('div', { class: 'ph-qr' });
  // il telefono mostra il survey dentro Chrome per iOS: la pagina finisce dove iniziano le sue barre
  const chrome = createChrome({ domain: DOMAIN, onInset: (px) => frame.style.setProperty('--below', `${px}px`) });
  const keyboard = createKeyboard({ covered: () => KB_H + CHROME_TIP - chrome.inset(), onToggle: chrome.setKeyboard, onPan: (px) => { frame.style.transform = px ? `translateY(${-px}px)` : ''; } });
  const status = h('div', { class: 'ph-status', 'aria-hidden': 'true', html: STATUS, on: { click: () => { frame.contentWindow.scrollTo({ top: 0, behavior: 'smooth' }); chrome.expand(); } } }); // tocco sull'orologio: torna in cima
  const phone = h('div', { class: 'ph-body' },
    ['mute', 'up', 'down', 'power'].map((b) => h('i', { class: `ph-key is-${b}` })),
    h('div', { class: 'ph-screen' },
      status,
      frame,
      chrome.el,
      keyboard.el,
      h('i', { class: 'ph-island' }),
      h('i', { class: 'ph-home' })));

  // quando si apre una bottom sheet il velo scuro copre anche la fascia dell'orologio, come sul telefono:
  // stesso colore e stessi tempi del velo che c'è nella pagina
  function shadeStatus(d) {
    const veil = d.querySelector('.vs-root.is-open .vs-scrim, .sheet-overlay.is-open');
    if (veil) {
      const s = d.defaultView.getComputedStyle(veil);
      status.style.setProperty('--veil', s.backgroundColor);
      status.style.setProperty('--veil-time', s.transitionDuration);
    }
    status.classList.toggle('is-veiled', !!veil);
  }

  const drawQr = (u) => { qr.innerHTML = qrSvg(u.toString()); };
  drawQr(cleanUrl(location.href));

  frame.addEventListener('load', () => {
    try {
      const inside = frame.contentWindow.location;
      if (!inside.href.startsWith('http')) return;
      const u = cleanUrl(inside.href);
      drawQr(u);
      if (u.pathname === location.pathname) history.replaceState(history.state, '', u.pathname + u.search);
      // vale anche per le versioni precedenti, che non conoscono la cornice: sul telefono la barra di scorrimento non c'è
      const d = frame.contentDocument;
      d.head.appendChild(d.createElement('style')).textContent = 'html{scrollbar-width:none}::-webkit-scrollbar{display:none}';
      chrome.attach(frame.contentWindow);
      attachScroll(frame.contentWindow, { content: bouncing });
      keyboard.attach(d);
      shadeStatus(d);
      new MutationObserver(() => shadeStatus(d)).observe(d.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
      frame.contentWindow.addEventListener('pagehide', () => status.classList.remove('is-veiled'));
      new MutationObserver(keyboard.refresh).observe(d.body, { subtree: true, childList: true });
    } catch { /* pagina di un altro sito: il QR resta l'ultimo valido */ }
  });

  const fit = () => {
    const s = Math.min(1, (window.innerHeight - MARGIN * 2) / BODY_H);
    document.documentElement.style.setProperty('--ph-scale', Math.max(0.4, s).toFixed(4));
  };
  fit();
  window.addEventListener('resize', fit);

  // apre nel telefono lo stesso pannello del long press
  function openVersions() {
    const w = frame.contentWindow, d = frame.contentDocument;
    if (!d) return;
    d.activeElement?.blur(); // la tastiera coprirebbe il pannello
    if (w.__survey?.openPanel) { w.__survey.openPanel(); return; }
    // le versioni precedenti conoscono solo il long press: lo si simula
    const press = (type) => d.body.dispatchEvent(new w.PointerEvent(type, { bubbles: true, isPrimary: true, pointerId: 99, button: 0, clientX: -100, clientY: -100 }));
    press('pointerdown');
    setTimeout(() => press('pointerup'), 650);
  }
  const versions = h('button', { type: 'button', class: 'ph-versions', on: { click: openVersions } }, h('span', { html: TUNE }), 'Cambia versione');

  // un click sulla cornice, sui tasti o sullo sfondo non deve togliere il cursore dal campo
  const keepFocus = { mousedown: (e) => e.preventDefault() };
  mount.replaceWith(h('main', { class: 'ph-stage', on: keepFocus },
    h('div', { class: 'ph-fit' }, phone),
    h('aside', { class: 'ph-aside' }, versions, qr, h('p', {}, 'Aprilo dal telefono'))));
  frame.src = location.href;
}
