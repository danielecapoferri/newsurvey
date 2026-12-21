import { h } from '../core/dom.js';
import { firstName, capitalize } from '../core/format.js';
import { intro, button, selectGroup, infoList, AUTO_NEXT_MS } from '../components/ui.js';

// "Vuoi aggiungere un secondo intestatario/garante?"
export default (copy = {}) => (ctx) => {
  const name = capitalize(firstName(ctx.get('h1_nome')));
  const c = {
    eyebrow: (name ? `${name}, ci siamo quasi` : 'Ci siamo quasi') + (copy.eyebrowSuffix || ''),
    title: 'Vuoi aggiungere un secondo intestatario/garante?',
    infoTitle: 'Con 2 intestatari i risultati migliorano!',
    items: [
      ['bank', 'Le banche sommano i due redditi'],
      ['shield-euro', 'Più possibilità di ottenere il mutuo'],
      ['users', 'In due la rata pesa meno'],
    ],
    ...copy,
  };
  const cta = button('Prosegui', () => ctx.next());
  const group = selectGroup({
    options: [{ value: 'si', label: 'Sì' }, { value: 'no', label: 'No' }],
    value: ctx.get('aggiungi'), layout: 'row', gap: 12,
    onSelect: (v) => { ctx.set('aggiungi', v); setTimeout(ctx.next, AUTO_NEXT_MS); },
  });
  cta.setEnabled(!!ctx.get('aggiungi'));
  const info = infoList(c.infoTitle, c.items);
  [group.el, info, cta].forEach((e) => (e.dataset.reveal = ''));

  return h('section', {},
    h('div', { class: 'stack gap-24' },
      h('div', { class: 'stack gap-32' }, intro(c.eyebrow, c.title), group.el),
      info,
      cta));
};
