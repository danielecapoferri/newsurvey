import { h, asset } from '../core/dom.js';
import { mascotCLayers } from './mascot-c.js';

// UI IMMO: il cerchio con la mascotte accanto a occhiello e titolo (Figma "v0 / immo" 15836:291748).
// Immagini a 4x dei cerchi del Figma in assets/img/mascotte-v2/. Uno step senza mascotte resta com'è (es. "Cosa ottieni").
const MASCOT = {
  finalita: 'finalita', prezzo: 'progetto', importo: 'importo', progetto: 'progetto', comune: 'comune', fase: 'fase', tempo: 'tempo',
  anagrafici1: 'anagrafici1', email: 'email', nucleo: 'nucleo', reddituali1: 'reddituali', aggiungi: 'aggiungi',
  anagrafici2: 'anagrafici2', reddituali2: 'reddituali', intestatari: 'anagrafici1', final: 'final',
};

export function decorateImmo(el, step) {
  const name = MASCOT[step.id];
  const introEl = el.querySelector('.intro');
  if (!name || !introEl) return;
  introEl.dataset.introText = '';
  // finale: mascotte a livelli animata (braccio, mano, battito del cuore)
  const circle = step.id === 'final'
    ? h('div', { class: 'mascot', 'data-mascot': 'c' }, mascotCLayers())
    : h('div', { class: 'mascot', 'data-mascot': '' },
      h('img', { src: asset(`assets/img/mascotte-v2/${name}.png`), alt: '', width: 56, height: 56, draggable: false }));
  const row = h('div', { class: 'intro-row' });
  introEl.replaceWith(row);
  row.append(circle, introEl);
}
