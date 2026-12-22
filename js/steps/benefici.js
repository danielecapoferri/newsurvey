import { h, icon } from '../core/dom.js';
import { usersProof } from './finalita.js';
import { heartBanner } from '../components/heart-banner.js';
import { intro, button } from '../components/ui.js';

// v1.2 · "Cosa ottieni con la stima": dopo il tempo di acquisto (o dopo la fase, se il tempo non c'è).
// Contenuti per fase dal Figma "Social proof" (node 15577:74186): 5 occhielli, 3 set di benefici.

const INIZIO = [
  ['speedometer', 'Importo massimo', 'Orienta al meglio la tua ricerca'],
  ['calculator', 'Rata mensile', 'Scopri se è sostenibile'],
  ['emoji-smile', 'Supporto gratuito', 'Senza andare in banca'],
];
const OFFERTA = [
  ['speedometer', 'Importo massimo', 'Fai un’offerta in sicurezza'],
  INIZIO[1],
  INIZIO[2],
];
const AVANZATA = [
  ['calculator', 'Rata mensile', 'Basata sul tuo reddito'],
  ['offer', 'Migliori offerte di mutuo', 'Confronta i tassi più bassi'],
  ['headphone', 'Esperto dedicato', 'Servizio 100% gratuito'],
];

export const BENEFICI = {
  iniziato: { eyebrow: 'Hai appena iniziato a cercare!', items: INIZIO },
  visitato: { eyebrow: 'Hai visitato alcuni immobili!', items: INIZIO },
  offerta: { eyebrow: 'Stai per fare un’offerta!', items: OFFERTA },
  proposta: { eyebrow: 'Hai già fatto una proposta!', items: AVANZATA },
  compromesso: { eyebrow: 'Hai firmato il compromesso!', items: AVANZATA },
};

// Design del 2026-12-21 (Figma 15726:114735): titolo e benefici dentro una card con bordo,
// in basso la pillola rosa con cuore e cuoricini (stesso componente della Finalità v2). Testi e logiche invariati.
// La versione precedente (banner azzurro con la mascotte) è nella storia git, commit prima di questo.

export default (copy = {}) => (ctx) => {
  const c = {
    title: 'Cosa ottieni con la stima',
    bannerTitle: 'Più di 500 mila persone supportate', // Daniele 2026-12-21: come nel Figma
    // UI Immo: banner con la mascotte e testi del suo Figma ("500k" confermato da Daniele 2026-12-22)
    immo: false,
    immoTitle: 'Più di 500k persone supportate',
    immoText: 'Nella scelta del mutuo giusto',
    ...copy,
  };
  const fase = BENEFICI[ctx.get('fase')] || BENEFICI.iniziato;

  const list = h('div', { class: 'benefici' },
    fase.items.map(([ic, title, sub]) =>
      h('div', { class: 'beneficio' },
        h('div', { class: 'beneficio-icon' }, icon(ic)),
        h('div', {}, h('p', { class: 'beneficio-title' }, title), h('p', { class: 'beneficio-sub' }, sub)))));

  const banner = c.immo ? heartBanner(c.immoTitle, c.immoText) : h('div', { class: 'gp-pill' }, usersProof(c.bannerTitle));
  banner.dataset.reveal = '';

  const cta = button('Prosegui', () => ctx.next());
  cta.setEnabled(true);
  cta.dataset.reveal = '';

  // Dentro la card niente animazioni d'ingresso (Daniele 2026-12-21): l'intro perde gli attributi che le attivano
  // e la card intera compare con la dissolvenza più lieve del prototipo (quella degli occhielli: 4 px, 420 ms), solo alla prima visita
  const cardIntro = intro(fase.eyebrow, c.title);
  cardIntro.querySelector('[data-eyebrow]')?.removeAttribute('data-eyebrow');
  cardIntro.querySelector('[data-title]')?.removeAttribute('data-title');
  const card = h('div', { class: 'gain-card' }, h('div', { class: 'stack gap-32' }, cardIntro, list));
  if (c.immo) card.dataset.reveal = ''; // Immo ha il suo passaggio a cascata tra gli step
  else if (ctx.first) { card.classList.add('reveal-fade'); card.style.animationDelay = '60ms'; }

  return h('section', { class: 'screen is-benefici' },
    card,
    h('div', { class: 'stack gap-24' }, h('div', { class: 'gp-row' }, banner), cta));
};
