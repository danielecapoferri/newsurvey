// Mascotte della schermata finale v2 animata come la versione C del Figma (15609:31178), senza i cuoricini.
// Entrata (cerchio 94%→100% + Immo che sale di 6 px) → gesto (braccio dalla spalla, mano col cuore dal polso)
// → accento (battito del cuore). Una volta sola, poi ferma: la posa finale è il disegno originale.
//
// I livelli sono esportati dal Figma (stessa inquadratura 96×96, il cerchio da 56 parte a 20,20): niente ridisegni.
// Ogni livello ha la sua trasformazione (non ci sono contenitori trasformati), così i livelli in moltiplica/scurisci
// si fondono con quelli sotto come in Figma. Tempi e curve copiati dai fotogrammi chiave del Figma (timeline 2 s).
import { h, asset } from '../core/dom.js';

const P = 'assets/img/mascotte-v2/final-c/';
// perni in coordinate dell'inquadratura (ricavati dai frame "pivot" del Figma)
const SHOULDER = [67.42, 57.77];
const WRIST = [34.07, 62.0];
const HEART = [32.07, 56.5];

// curve
function bezier(x1, y1, x2, y2) {
  return (t) => {
    if (t <= 0) return 0; if (t >= 1) return 1;
    let u = t;
    for (let i = 0; i < 8; i++) {
      const x = 3 * (1 - u) * (1 - u) * u * x1 + 3 * (1 - u) * u * u * x2 + u * u * u - t;
      const dx = 3 * (1 - u) * (1 - u) * x1 + 6 * (1 - u) * u * (x2 - x1) + 3 * u * u * (1 - x2);
      if (Math.abs(x) < 1e-5 || !dx) break;
      u = Math.min(1, Math.max(0, u - x / dx));
    }
    return 3 * (1 - u) * (1 - u) * u * y1 + 3 * (1 - u) * u * u * y2 + u * u * u;
  };
}
const ENTER = bezier(0.2, 0.8, 0.2, 1);
const GESTURE = bezier(0.42, 0, 0.2, 1);
const EASE_OUT = bezier(0, 0, 0.58, 1);
const IN_OUT = bezier(0.42, 0, 0.58, 1);

// traccia: [[ms, valore, curva verso il punto successivo], ...]
const track = (keys) => (ms) => {
  if (ms <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0, ease] = keys[i]; const [t1, v1] = keys[i + 1];
    if (ms <= t1) return v0 + (v1 - v0) * (ease || ((x) => x))((ms - t0) / (t1 - t0));
  }
  return keys[keys.length - 1][1];
};
// Figma: percentuali di una timeline da 2000 ms
const T = {
  circleScale: track([[0, 0.94, ENTER], [280, 1]]),
  circleOpacity: track([[0, 0, EASE_OUT], [160, 1]]),
  rise: track([[20, 6, ENTER], [340, 0]]),
  arm: track([[180, -14, GESTURE], [600, 1.5, IN_OUT], [880, 0]]),
  wristRot: track([[200, 6, GESTURE], [630, -0.8, IN_OUT], [900, 0]]),
  wristY: track([[200, 1.4, GESTURE], [630, -0.2, IN_OUT], [900, 0]]),
  heart: track([[220, 0.86, GESTURE], [600, 1, EASE_OUT], [720, 1.08, IN_OUT], [860, 0.98, IN_OUT], [980, 1]]),
};
export const MASCOT_C_DURATION = 980;

const about = ([x, y], t) => `translate(${x}px,${y}px) ${t} translate(${-x}px,${-y}px)`;

/** Contenuto del cerchio: i livelli nell'ordine di sovrapposizione del Figma */
export function mascotCLayers() {
  const img = (n, role, blend) => h('img', {
    src: asset(`${P}${n}.png`), alt: '', draggable: false, class: 'mc-layer',
    dataset: { role }, style: blend ? `mix-blend-mode:${blend}` : '',
  });
  // l'ombra del braccio ruota dentro la sagoma della casetta, che resta ferma (maschera)
  const shadow = h('div', { class: 'mc-layer mc-mask', style: `mix-blend-mode:multiply;-webkit-mask-image:url("${asset(P + 'K.png')}");mask-image:url("${asset(P + 'K.png')}")` },
    img('S', 'arm'));
  return h('div', { class: 'mc' },
    img('A', 'body'), shadow, img('B1', 'body', 'multiply'), img('D1', 'body', 'darken'),
    img('SP1', 'arm'), img('SP2', 'arm', 'darken'), img('C', 'body'), img('MA', 'arm'),
    img('HE', 'heart'), img('H1', 'hand', 'multiply'), img('H2', 'hand'), img('H3', 'hand', 'darken'));
}

/** Disegna la posa al tempo ms (0 = inizio entrata) */
export function poseMascotC(circle, ms) {
  const rise = `translateY(${T.rise(ms)}px)`;
  const arm = about(SHOULDER, `rotate(${T.arm(ms)}deg)`);
  const wrist = `translateY(${T.wristY(ms)}px) ` + about(WRIST, `rotate(${T.wristRot(ms)}deg)`);
  const heart = about(HEART, `scale(${T.heart(ms)})`);
  const byRole = { body: rise, arm: `${rise} ${arm}`, hand: `${rise} ${wrist}`, heart: `${rise} ${wrist} ${heart}` };
  circle.querySelectorAll('.mc [data-role]').forEach((el) => {
    // l'ombra: la maschera sale con Immo, l'ombra dentro ruota soltanto
    el.style.transform = el.parentElement.classList.contains('mc-mask') ? arm : byRole[el.dataset.role];
  });
  const mask = circle.querySelector('.mc-mask'); if (mask) mask.style.transform = rise;
  circle.style.opacity = T.circleOpacity(ms);
  circle.style.transform = `scale(${T.circleScale(ms)})`;
}

/** Avvia l'animazione dopo delay ms. Con "riduci movimento" la mascotte è già ferma nella posa finale. */
export function playMascotC(circle, delay = 0) {
  if (!circle) return;
  circle.__pose = (ms) => poseMascotC(circle, ms); // per i test a fotogrammi
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { poseMascotC(circle, MASCOT_C_DURATION); return; }
  poseMascotC(circle, 0);
  const t0 = performance.now() + delay;
  const tick = (now) => {
    if (!circle.isConnected) return;
    const ms = now - t0;
    poseMascotC(circle, Math.max(0, ms));
    if (ms < MASCOT_C_DURATION) requestAnimationFrame(tick);
    else { circle.style.opacity = ''; circle.style.transform = ''; }
  };
  requestAnimationFrame(tick);
}

