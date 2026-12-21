// Coreografia d'ingresso degli step.
import { playMascotC } from '../components/mascot-c.js';
// Prima visita: occhiello in dissolvenza, titolo che compare parola per parola (reference Rocket),
// poi gli elementi sotto a cascata. Visite successive: comparsa rapida, nessuna attesa.

export const TIMING = {
  eyebrowDelay: 60,      // ms prima dell'occhiello
  titleDelay: 180,       // ms prima della prima parola
  wordStagger: 70,       // ms tra una parola e l'altra
  wordDuration: 520,
  itemsAfterTitle: -80,  // gli elementi partono poco prima che finisca il titolo
  itemStagger: 70,
  itemsAfterBlockTitle: 140, // titleEffect 'block': gli elementi partono poco dopo il titolo
};

function splitWords(el) {
  const text = el.textContent;
  el.textContent = '';
  const parts = text.split(/(\s+)/).filter(Boolean);
  const words = [];
  for (const p of parts) {
    if (/^\s+$/.test(p)) { el.appendChild(document.createTextNode(p)); continue; }
    const s = document.createElement('span');
    s.className = 'reveal-word';
    s.textContent = p;
    el.appendChild(s);
    words.push(s);
  }
  el.setAttribute('aria-label', text);
  return words;
}

function revealItem(el, delay) {
  el.classList.add('reveal-item');
  el.style.animationDelay = `${delay}ms`;
  el.addEventListener('animationend', () => {
    el.classList.remove('reveal-item');
    el.style.animationDelay = '';
  }, { once: true });
}

/**
 * root: lo screen. Cerca [data-eyebrow], [data-title], [data-reveal].
 * first: true se lo step non è mai stato visto.
 * titleEffect: 'words' = parola per parola (v1) · 'block' = titolo intero con lo stesso effetto degli altri elementi (v1.1)
 */
export function playIntro(root, { first, delay = 0, titleEffect = 'words', dir = 1, navigated = false } = {}) {
  const eyebrow = root.querySelector('[data-eyebrow]');
  const title = root.querySelector('[data-title]');
  const items = [...root.querySelectorAll('[data-reveal]')];

  if (titleEffect === 'v2') return playIntroV2(root, { dir, navigated });
  if (!first) return 0;

  let t = delay;
  if (eyebrow) {
    eyebrow.classList.add('reveal-fade');
    eyebrow.style.animationDelay = `${t + TIMING.eyebrowDelay}ms`;
  }
  let titleEnd = t + TIMING.titleDelay;
  if (title && titleEffect === 'block') {
    revealItem(title, titleEnd);
  } else if (title) {
    const words = splitWords(title);
    words.forEach((w, i) => {
      w.style.animationDelay = `${t + TIMING.titleDelay + i * TIMING.wordStagger}ms`;
    });
    titleEnd = t + TIMING.titleDelay + Math.max(0, words.length - 1) * TIMING.wordStagger + TIMING.wordDuration;
  }
  const start = titleEnd + (titleEffect === 'block' ? TIMING.itemsAfterBlockTitle : TIMING.itemsAfterTitle);
  items.forEach((el, i) => revealItem(el, start + i * TIMING.itemStagger));
  return start + items.length * TIMING.itemStagger + 640;
}

// ---------- v2: ingresso a cascata nella direzione di navigazione ----------
// La schermata non scorre tutta: il cerchio con la mascotte resta fermo e cambia in dissolvenza,
// testi e campi arrivano dal lato da cui si va (da destra avanti, da sinistra indietro).
export const V2_TIMING = {
  start: 110,       // ms: lascia uscire prima la schermata precedente (esce in 180 ms)
  firstLoad: 60,    // ms: al primo caricamento
  stagger: 50,      // ms tra un elemento e il successivo
  duration: 560,
  distance: 32,     // px di scorrimento orizzontale
  mascot: 380,
  ease: 'cubic-bezier(0.16, 1, 0.3, 1)',
};

function playIntroV2(root, { dir, navigated }) {
  const T = V2_TIMING;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const start = navigated ? T.start : T.firstLoad;
  const mascot = root.querySelector('[data-mascot]');
  const text = root.querySelector('[data-intro-text]');
  const items = [text, ...root.querySelectorAll('[data-reveal]')].filter(Boolean);
  const run = (el, kf, opts) => el.animate(kf, { fill: 'backwards', easing: T.ease, ...opts });
  if (reduce) {
    [mascot, ...items].filter(Boolean).forEach((el) => run(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 0 }));
    return 200;
  }
  if (mascot?.dataset.mascot === 'c') playMascotC(mascot, start - 30); // finale: entrata + gesto + accento (versione C)
  else if (mascot) run(mascot, [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'scale(1)' }], { duration: T.mascot, delay: start - 30 });
  items.forEach((el, i) => run(el,
    [{ opacity: 0, transform: `translateX(${dir * T.distance}px)`, filter: 'blur(3px)' },
     { opacity: 1, transform: 'translateX(0)', filter: 'blur(0)' }],
    { duration: T.duration, delay: start + i * T.stagger }));
  return start + items.length * T.stagger + T.duration;
}
