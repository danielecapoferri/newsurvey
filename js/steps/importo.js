import { h, collapsible } from '../core/dom.js';
import { toNumber, euro } from '../core/format.js';
import { intro, button, banner } from '../components/ui.js';
import { moneyField } from '../components/fields.js';
import { animateNativeSiren } from '../components/siren-native.js';
import { RULES, MSG, sirenHTML } from './progetto.js';

// newsurvey · Step "Quanto mutuo ti serve?" (Figma v0 15746:52571, seconda metà del vecchio "Progetto").
// Occhiello con il prezzo scelto. Chip "% della casa", sirena al 100% e hint tassi come prima
// (azzurro fino all'80%, grigio con faccina meh oltre l'80% e oltre il 95%). L'hint azzurro si vede già all'arrivo.
export default (copy = {}) => (ctx) => {
  const fin = ctx.get('finalita');
  const p = ctx.get('prezzo');
  const c = {
    eyebrow: p ? `Prezzo casa: ${euro(p)}` : 'Prezzo casa',
    title: 'Quanto mutuo ti serve?',
    label: 'Importo mutuo',
    placeholder: 'Inserisci importo',
    greyIcon: 'emoji-meh',
    ...copy,
  };

  const mutuo = moneyField({ label: c.label, placeholder: c.placeholder, maxDigits: RULES.maxDigits, withChip: true, value: ctx.get('mutuo') });
  const toast = banner();
  toast.el.classList.add('is-tall');
  // L'hint entra in cascata con gli altri elementi (data-reveal): se all'arrivo deve già esserci,
  // il contenitore parte aperto e il testo si imposta senza animazione; dopo, apre/chiude e cambia animato.
  const pOk0 = p != null && p >= RULES.min && p <= RULES.max;
  const mutuo0 = ctx.get('mutuo');
  const openAtStart = pOk0 && !(mutuo0 != null && (mutuo0 > p || mutuo0 < RULES.min || (fin === 'seconda' && mutuo0 / p >= RULES.secondaCasaMax)));
  const toastWrap = collapsible(toast.el, { eatGap: 16, open: openAtStart });
  let first = true;
  const cta = button('Prosegui', () => ctx.next());
  let lastPct = null;
  let shown = ctx.get('mutuo') != null;
  const pOk = p != null && p >= RULES.min && p <= RULES.max;

  function evaluate() {
    const m = toNumber(mutuo.value());
    let err = m == null ? '' : m < RULES.min ? MSG.min : m > RULES.max ? MSG.max : '';
    let immediate = m != null && m > RULES.max;
    if (pOk && m != null && !err) {
      if (m > p) { err = MSG.mutuoOverPrice; immediate = true; }
      else if (fin === 'seconda' && m / p >= RULES.secondaCasaMax) { err = MSG.secondaCasa; immediate = true; }
    }
    const showErr = err && (shown || immediate) ? err : '';
    mutuo.setError(showErr);

    // chip "% della casa" (sirena solo quando mostra 100%)
    if (pOk && m) {
      const pct = Math.round((m / p) * 100);
      if (pct !== lastPct) {
        mutuo.setChip(`${pct === 100 ? sirenHTML(true) : ''}<b>${pct}%</b> della casa`);
        if (pct === 100) animateNativeSiren(mutuo.el.querySelector('.siren.is-new'));
      }
      lastPct = pct;
    } else { mutuo.setChip(null); lastPct = null; }

    // hint tassi: con prezzo valido e nessun errore visibile
    if (pOk && !showErr && !(m != null && m > p)) {
      const ltv = m ? m / p : 0;
      let state;
      if (ltv <= RULES.ltvGood) state = { tone: 'blue', iconName: 'check-circle', html: `Tassi vantaggiosi<b> fino a ${euro(p * RULES.ltvGood)} (80%)</b>` };
      else if (ltv < RULES.ltvFew) state = { tone: 'grey', iconName: c.greyIcon, html: `Tassi più elevati<b> oltre i ${euro(p * RULES.ltvGood)} (80%)</b>` };
      else state = { tone: 'grey', iconName: c.greyIcon, html: `Poche soluzioni<b> oltre i ${euro(p * RULES.ltvFew)} (95%)</b>` };
      toast.set(state, { animate: !first && toastWrap.isOpen() });
      toastWrap.setOpen(true);
    } else {
      toastWrap.setOpen(false);
    }

    cta.setEnabled(pOk && m != null && !err);
    ctx.set('mutuo', m ?? undefined);
    first = false;
  }
  mutuo.onInput(evaluate);
  mutuo.onBlur((v) => { if (v) shown = true; evaluate(); });
  evaluate();

  mutuo.el.dataset.reveal = '';
  toastWrap.dataset.reveal = '';
  cta.dataset.reveal = '';

  return h('section', {},
    h('div', { class: 'stack gap-32' },
      intro(c.eyebrow, c.title),
      h('div', { class: 'stack gap-16' }, mutuo.el, toastWrap),
      cta));
};
