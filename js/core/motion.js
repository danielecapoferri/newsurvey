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

  if (titleEffect === 'v2') return playIntroV2(root, { first, dir, navigated });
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

// ---------- Immo: il movimento di Minimal, con la mascotte ferma ----------
// La schermata non scorre: il cerchio con la mascotte resta al suo posto e cambia in dissolvenza.
// Prima visita: accanto a lei compaiono occhiello e titolo, poi campi e bottone salgono a cascata
// con gli stessi valori di Minimal (14 px, sfocatura 4 px, 640 ms, 70 ms tra uno e l'altro).
// Step già visto: niente cascata, tutto insieme e breve; tornando indietro arriva dall'alto.
export const V2_TIMING = {
  start: 110,       // ms: lascia uscire prima la schermata precedente (esce in 180 ms)
  firstLoad: 60,    // ms: al primo caricamento
  title: 60,        // ms tra occhiello e titolo
  itemsAfterTitle: TIMING.itemsAfterBlockTitle,
  stagger: TIMING.itemStagger,
  duration: 640,
  distance: 14,     // px dal basso
  blur: 4,
  seenDuration: 360,
  seenDistance: 8,
  mascot: 380,
  ease: 'cubic-bezier(0.16, 1, 0.3, 1)',
};

function playIntroV2(root, { first, dir, navigated }) {
  const T = V2_TIMING;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const start = navigated ? T.start : T.firstLoad;
  const mascot = root.querySelector('[data-mascot]');
  const eyebrow = root.querySelector('[data-eyebrow]');
  const title = root.querySelector('[data-title]');
  const items = [...root.querySelectorAll('[data-reveal]')];
  const all = [eyebrow, title, ...items].filter(Boolean);
  const run = (el, kf, opts) => el.animate(kf, { fill: 'backwards', easing: T.ease, ...opts });
  if (reduce) {
    [mascot, ...all].filter(Boolean).forEach((el) => run(el, [{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: 0 }));
    return 200;
  }
  if (mascot?.dataset.mascot === 'c') playMascotC(mascot, start - 30); // finale: entrata + gesto + accento (versione C)
  else if (mascot) run(mascot, [{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'scale(1)' }], { duration: T.mascot, delay: start - 30 });

  const rise = (el, y, blur, duration, delay) => run(el,
    [{ opacity: 0, transform: `translateY(${y}px)`, filter: `blur(${blur}px)` },
     { opacity: 1, transform: 'translateY(0)', filter: 'blur(0)' }], { duration, delay });

  if (!first) {
    all.forEach((el) => rise(el, dir * T.seenDistance, 2, T.seenDuration, start));
    return start + T.seenDuration;
  }
  if (eyebrow) rise(eyebrow, T.distance, T.blur, T.duration, start);
  const titleAt = start + (eyebrow ? T.title : 0);
  if (title) rise(title, T.distance, T.blur, T.duration, titleAt);
  const itemsAt = title ? titleAt + T.itemsAfterTitle : start;
  items.forEach((el, i) => rise(el, T.distance, T.blur, T.duration, itemsAt + i * T.stagger));
  return itemsAt + items.length * T.stagger + T.duration;
}
