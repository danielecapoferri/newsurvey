import { h } from '../core/dom.js';
import { toNumber } from '../core/format.js';
import { intro, button } from '../components/ui.js';
import { moneyField } from '../components/fields.js';
import { RULES, MSG } from './progetto.js';

// newsurvey · Step "Qual è il prezzo della casa?" (Figma v0 15746:52571, prima metà del vecchio "Progetto").
// Stesse regole del prezzo di prima: minimo 30.000, massimo 15 milioni. "Prosegui" attivo solo con prezzo valido.
export default (copy = {}) => (ctx) => {
  const fin = ctx.get('finalita');
  const c = {
    eyebrow: fin === 'seconda' ? 'Mutuo seconda casa' : 'Mutuo prima casa',
    title: 'Qual è il prezzo della casa?',
    label: 'Prezzo casa',
    placeholder: 'Inserisci prezzo o stima',
    ...copy,
  };

  const price = moneyField({ label: c.label, placeholder: c.placeholder, maxDigits: RULES.maxDigits, value: ctx.get('prezzo') });
  const cta = button('Prosegui', () => ctx.next());
  let shown = ctx.get('prezzo') != null; // l'errore si mostra dopo il primo blur (o subito oltre il massimo)

  function evaluate() {
    const p = toNumber(price.value());
    const err = p == null ? '' : p < RULES.min ? MSG.min : p > RULES.max ? MSG.max : '';
    price.setError(err && (shown || p > RULES.max) ? err : '');
    const ok = p != null && !err;
    cta.setEnabled(ok);
    ctx.set('prezzo', p ?? undefined);
  }
  price.onInput(evaluate);
  price.onBlur((v) => { if (v) shown = true; evaluate(); });
  evaluate();

  price.el.dataset.reveal = '';
  cta.dataset.reveal = '';

  return h('section', {},
    h('div', { class: 'stack gap-32' },
      intro(c.eyebrow, c.title),
      price.el,
      cta));
};
