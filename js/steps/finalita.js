import { h, asset } from '../core/dom.js';
import { intro, selectGroup, AUTO_NEXT_MS } from '../components/ui.js';
import { banksMarquee } from '../components/marquee.js';

// Step 1: "Che mutuo cerchi?". Al tap su prima/seconda casa si va avanti, surroga non è cliccabile.
export default (copy = {}) => (ctx) => {
  const c = {
    eyebrow: 'Simulazione gratuita',
    title: 'Che mutuo cerchi?',
    options: [
      { value: 'prima', label: 'Mutuo prima casa' },
      { value: 'seconda', label: 'Mutuo seconda casa' },
      { value: 'surroga', label: 'Surroga', disabled: true },
    ],
    speedTitle: 'Fai tutto in 3 minuti',
    speedText: 'Calcola la tua rata mensile e scopri il tuo importo massimo',
    // v2: banner senza mascotte e, in basso, "Più di 500 mila utenti supportati" con i cuori al posto delle banche
    speedMascot: true,
    bottom: 'banks', // 'banks' | 'proof'
    proofText: 'Più di 500 mila utenti supportati',
    ...copy,
  };

  const group = selectGroup({
    options: c.options,
    value: ctx.get('finalita'),
    onSelect: (v) => {
      // se cambia finalità, il progetto va ricontrollato (seconda casa ha il limite al 95%)
      ctx.set('finalita', v);
      setTimeout(ctx.next, AUTO_NEXT_MS);
    },
  });

  const speed = h('div', { class: `speed${c.speedMascot ? '' : ' no-mascot'}` },
    c.speedMascot ? h('div', { class: 'speed-immo' },
      h('div', { class: 'speed-immo-inner' }, h('img', { src: asset('assets/img/mascotte-dark.png'), alt: '' }))) : null,
    h('div', {},
      h('p', { class: 'speed-title' }, c.speedTitle),
      h('p', { class: 'speed-text' }, c.speedText)));

  group.el.dataset.reveal = '';
  speed.dataset.reveal = '';
  const banks = c.bottom === 'proof' ? usersProof(c.proofText) : banksMarquee();
  banks.dataset.reveal = '';

  return h('section', { class: 'screen is-finalita' },
    h('div', { class: 'stack gap-32' },
      intro(c.eyebrow, c.title),
      h('div', { class: 'stack gap-24' }, group.el, speed)),
    h('div', { class: 'finalita-bottom' }, banks));
};

// v2 (Figma 15469:32526): cuore + testo, con i cuoricini in loop che salgono da dietro il cuore.
// Cuori con lo stesso ritmo di "Social proof / Cuori più bassi" (15567:72695): 13,9 s, 2-3 visibili.
export function usersProof(text) {
  const hearts = h('div', { class: 'up-hearts', 'aria-hidden': 'true' },
    ['a', 'b', 'c', 'd', 'e'].map((k) => h('img', { class: `sp-heart up-heart ${k}`, src: asset(`assets/img/cuori-v2/${k}.svg`), alt: '', draggable: false })));
  return h('div', { class: 'users-proof' },
    h('span', { class: 'up-icon' },
      h('img', { src: asset('assets/icons/heart.svg'), alt: '', width: 24, height: 24 }),
      hearts,
      h('img', { class: 'up-badge', src: asset('assets/img/cuori-v2/badge.svg'), alt: '', width: 24, height: 24 })),
    h('p', { class: 'up-text' }, text));
}
