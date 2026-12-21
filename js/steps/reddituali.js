import { h, collapsible } from '../core/dom.js';
import { toNumber } from '../core/format.js';
import { intro, button, selectGroup, openSheet } from '../components/ui.js';
import { moneyField, dropdown } from '../components/fields.js';

export const REDDITO_RULES = { min: 500, maxDigits: 6 };

export const SITUAZIONI = [
  { value: 'indeterminato', label: 'Dipendente a tempo indeterminato' },
  { value: 'determinato', label: 'Dipendente a tempo determinato' },
  { value: 'apprendistato', label: 'Apprendistato' },
  { value: 'piva', label: 'Partita IVA' },
  { value: 'pensionato', label: 'Pensionato' },
];
export const ANNI_PIVA = [
  { value: '0', label: 'Meno di un anno' },
  { value: '1', label: '1 anno' },
  { value: '2', label: '2 anni' },
  { value: '3', label: '3 anni' },
  { value: '4', label: '4 anni' },
  { value: '5', label: 'Più di 4 anni' },
];

const MSG = { min: 'Il reddito minimo deve essere di 500€' };

export default ({ holder = 1, ...copy } = {}) => (ctx) => {
  const p = `h${holder}_`;
  const c = holder === 1
    ? { eyebrow: 'Per una stima personalizzata', title: 'Inserisci i tuoi dati reddituali', finTitle: 'Hai altri finanziamenti attivi?' }
    : { eyebrow: 'Per una stima personalizzata', title: 'Inserisci i suoi dati reddituali', finTitle: 'Ha altri finanziamenti attivi?' };
  Object.assign(c, { finSub: 'Es. Auto, prestiti, altri mutui, ecc.', ...copy });

  const labelOf = (list, v) => list.find((o) => o.value === v)?.label;
  const cta = button('Prosegui', () => ctx.next());

  // Situazione lavorativa (bottom sheet)
  const situazione = dropdown({
    label: 'Situazione lavorativa',
    value: labelOf(SITUAZIONI, ctx.get(p + 'lavoro')),
    onOpen: () => openSheet({
      title: 'Situazione lavorativa', options: SITUAZIONI, value: ctx.get(p + 'lavoro'),
      onSelect: (v, o) => { ctx.set(p + 'lavoro', v); situazione.set(o.label); sync(); },
    }),
  });

  // P. IVA da quanti anni (solo Partita IVA)
  const anni = dropdown({
    label: 'P. IVA da quanti anni?', placeholder: 'Seleziona un valore',
    value: labelOf(ANNI_PIVA, ctx.get(p + 'anniPiva')),
    onOpen: () => openSheet({
      title: 'P. IVA da quanti anni?', options: ANNI_PIVA, value: ctx.get(p + 'anniPiva'),
      onSelect: (v, o) => { ctx.set(p + 'anniPiva', v); anni.set(o.label); sync(); },
    }),
  });
  const anniWrap = collapsible(anni.el, { eatGap: 24 });

  // Reddito
  const reddito = moneyField({ label: 'Reddito mensile netto', suffix: '/mese', maxDigits: REDDITO_RULES.maxDigits, value: ctx.get(p + 'reddito') });
  let redditoShown = ctx.get(p + 'reddito') != null;

  // Mensilità (non per Partita IVA)
  const mensilita = selectGroup({
    options: ['12', '13', '14'].map((v) => ({ value: v, label: v })),
    value: ctx.get(p + 'mensilita'), layout: 'row', gap: 12,
    onSelect: (v) => { ctx.set(p + 'mensilita', v); sync(); },
  });
  const mensWrap = collapsible(h('div', { class: 'stack gap-8' }, h('p', { class: 'label' }, 'Numero di mensilità'), mensilita.el), { open: true, eatGap: 24 });

  // Altri finanziamenti
  const rata = moneyField({ suffix: '/mese', maxDigits: REDDITO_RULES.maxDigits, value: ctx.get(p + 'rata') });
  rata.input.setAttribute('aria-label', 'Importo rata mensile');
  const rataWrap = collapsible(rata.el, { eatGap: 16 });
  const fin = selectGroup({
    options: [{ value: 'si', label: 'Sì' }, { value: 'no', label: 'No' }],
    value: ctx.get(p + 'finanziamenti'), layout: 'row', gap: 12,
    // niente focus automatico: su iOS darebbe il bordo scuro senza aprire la tastiera
    onSelect: (v) => { ctx.set(p + 'finanziamenti', v); sync(); },
  });
  const finBlock = h('div', { class: 'stack gap-8' },
    h('div', {}, h('p', { class: 'label' }, c.finTitle), h('p', { class: 'sublabel' }, c.finSub)),
    h('div', { class: 'stack gap-16' }, fin.el, rataWrap));

  function sync() {
    const lavoro = ctx.get(p + 'lavoro');
    const isPiva = lavoro === 'piva';
    anniWrap.setOpen(isPiva);
    mensWrap.setOpen(!isPiva);
    rataWrap.setOpen(ctx.get(p + 'finanziamenti') === 'si');

    const r = toNumber(reddito.value());
    const rErr = r != null && r < REDDITO_RULES.min ? MSG.min : '';
    reddito.setError(redditoShown ? rErr : '');
    ctx.set(p + 'reddito', r ?? undefined);

    const rt = toNumber(rata.value());
    ctx.set(p + 'rata', rt ?? undefined);

    const ok = !!lavoro
      && (!isPiva || ctx.get(p + 'anniPiva') != null)
      && r != null && !rErr
      && (isPiva || !!ctx.get(p + 'mensilita'))
      && !!ctx.get(p + 'finanziamenti')
      && (ctx.get(p + 'finanziamenti') !== 'si' || (rt != null && rt > 0));
    cta.setEnabled(ok);
  }

  reddito.onInput(sync);
  reddito.onBlur((v) => { if (v) redditoShown = true; sync(); });
  rata.onInput(sync);
  sync();

  [situazione.el, reddito.el, mensWrap, finBlock, cta].forEach((e) => (e.dataset.reveal = ''));

  return h('section', {},
    h('div', { class: 'stack gap-24' },
      h('div', { class: 'stack gap-32' },
        intro(c.eyebrow, c.title),
        h('div', { class: 'stack gap-24' }, situazione.el, anniWrap, reddito.el, mensWrap, finBlock)),
      cta));
};
