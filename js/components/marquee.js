import { h, asset } from '../core/dom.js';

// Loghi banche (marchi del DS, Design System > Banche partner).
// Altezza scelta logo per logo per un peso visivo simile (riferimento: carosello del Figma,
// BNL 20px, Banco BPM 19px, CheBanca 15px). w/h = proporzioni originali dell'SVG.
export const BANKS = [
  { id: 'bnl', w: 103, h: 22, height: 21 },
  { id: 'bpm', w: 95, h: 24, height: 19 },
  { id: 'che', w: 100, h: 17, height: 15 },
  { id: 'isp', w: 170, h: 19, height: 16 },
  { id: 'ing', w: 83, h: 21, height: 18 },
  { id: 'bper', w: 69, h: 18, height: 14 },
  { id: 'cra', w: 178, h: 20, height: 17 },
  { id: 'avv', w: 80, h: 26, height: 24 },
  { id: 'bds', w: 122, h: 29, height: 26 },
  { id: 'bbva', w: 69, h: 21, height: 15 },
  { id: 'sll', w: 55, h: 31, height: 26 },
];

export const MARQUEE = {
  gap: 24,           // spazio tra un logo e l'altro (come nel Figma)
  speed: 28,         // px al secondo (era 40, rallentato su richiesta di Daniele)
};

function size(b) {
  return { width: Math.round(b.height * b.w / b.h), height: b.height };
}

export function banksMarquee() {
  const makeSet = () => BANKS.map((b) => {
    const s = size(b);
    return h('img', { src: asset(`assets/banks/${b.id}.svg`), alt: '', width: s.width, height: s.height, draggable: false, style: { width: `${s.width}px`, height: `${s.height}px` } });
  });
  const track = h('div', { class: 'banks-track', style: { gap: `${MARQUEE.gap}px`, paddingRight: `${MARQUEE.gap}px` } }, makeSet(), makeSet());
  const el = h('div', { class: 'banks', 'aria-label': 'Banche partner' },
    track, h('div', { class: 'banks-fade l' }), h('div', { class: 'banks-fade r' }));

  // Loop infinito: due copie identiche, si sposta di metà traccia e riparte
  let x = 0, last = 0, setW = 0, raf;
  const measure = () => { setW = track.scrollWidth / 2; };
  const tick = (t) => {
    if (!el.isConnected) { cancelAnimationFrame(raf); return; }
    if (!setW) measure();
    const dt = last ? Math.min(64, t - last) : 0;
    last = t;
    x -= (MARQUEE.speed * dt) / 1000;
    if (setW && -x >= setW) x += setW;
    track.style.transform = `translate3d(${x}px, -50%, 0)`;
    raf = requestAnimationFrame(tick);
  };
  requestAnimationFrame(() => { measure(); raf = requestAnimationFrame(tick); });
  window.addEventListener('resize', measure);
  return el;
}
