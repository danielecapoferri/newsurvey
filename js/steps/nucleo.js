import { h, collapsible } from '../core/dom.js';
import { firstName, capitalize } from '../core/format.js';
import { intro, button, selectGroup, infoPoint, AUTO_NEXT_MS } from '../components/ui.js';

// Nucleo familiare (1-6) + "Quanti hanno un reddito?" con tante opzioni quanti sono i componenti (solo se ≥2)
export default (copy = {}) => (ctx) => {
  const name = capitalize(firstName(ctx.get('h1_nome')));
  const c = {
    eyebrow: name ? `Ottimo ${name}!` : 'Ottimo!',
    title: 'Quanti siete nel nucleo familiare?',
    redditoLabel: 'Quanti hanno un reddito?',
    info: { title: 'Perché lo chiediamo?', text: 'Il numero di persone che abiteranno con te nella nuova casa ci serve per valutare la sostenibilità del mutuo.' },
    max: 6,
    ...copy,
  };

  const cta = button('Prosegui', () => ctx.next());
  const redditoHolder = h('div');
  const redditoBlock = h('div', { class: 'stack gap-8' }, h('p', { class: 'label' }, c.redditoLabel), redditoHolder);
  const redditoWrap = collapsible(redditoBlock, { eatGap: 24 });
  let redditoGroup = null;

  function buildReddito(n) {
    const opts = Array.from({ length: n }, (_, i) => ({ value: String(i + 1), label: String(i + 1) }));
    let current = ctx.get('reddito');
    if (current && +current > n) { current = undefined; ctx.set('reddito', undefined); }
    redditoGroup = selectGroup({ options: opts, value: current, layout: 'row', onSelect: (v) => { ctx.set('reddito', v); setTimeout(ctx.next, AUTO_NEXT_MS); } });
    redditoHolder.replaceChildren(redditoGroup.el);
  }

  function validate() {
    const n = +ctx.get('nucleo') || 0;
    cta.setEnabled(n === 1 || (n >= 2 && !!ctx.get('reddito')));
  }

  const nucleo = selectGroup({
    options: Array.from({ length: c.max }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })),
    value: ctx.get('nucleo'),
    layout: 'row',
    onSelect: (v) => {
      ctx.set('nucleo', v);
      const n = +v;
      if (n >= 2) { buildReddito(n); redditoWrap.setOpen(true); }
      else { ctx.set('reddito', '1'); redditoWrap.setOpen(false); }
      // con 1 componente lo step è completo: si va avanti da soli, senza accendere la CTA
      if (n === 1) { setTimeout(ctx.next, AUTO_NEXT_MS); return; }
      validate();
    },
  });

  const n0 = +ctx.get('nucleo') || 0;
  if (n0 >= 2) { buildReddito(n0); redditoWrap.setOpen(true); }
  validate();

  const info = infoPoint(c.info.title, c.info.text);
  [nucleo.el, info, cta].forEach((e) => (e.dataset.reveal = ''));

  return h('section', {},
    h('div', { class: 'stack gap-24' },
      h('div', { class: 'stack gap-32' },
        intro(c.eyebrow, c.title),
        h('div', { class: 'stack gap-24' }, nucleo.el, redditoWrap)),
      info,
      cta));
};
