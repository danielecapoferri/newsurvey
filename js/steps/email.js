import { h, icon } from '../core/dom.js';
import { intro, button } from '../components/ui.js';
import { textField } from '../components/fields.js';

// v2.1 · Step email da solo (Figma 15674:32225), subito dopo i dati anagrafici del 1° intestatario.
// Stessa validazione dell'email della schermata finale v2: "Prosegui" si attiva solo con un indirizzo valido.
// I testi di errore per l'email non sono ancora decisi (vedi STATE.md): per ora nessun messaggio.
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default (copy = {}) => (ctx) => {
  const c = {
    eyebrow: 'Perfetto!',
    title: 'Dove vuoi ricevere la stima?',
    label: 'Indirizzo email',
    placeholder: 'Inserisci indirizzo',
    boxTitle: 'Cosa ottieni con la stima',
    items: [
      ['callout-euro', 'La tua rata mensile'],
      ['bank', 'Offerte e agevolazioni delle banche'],
      ['speedometer-20', 'Quanto mutuo puoi ottenere'],
    ],
    check: false, // spunta blu quando l'email è valida (Figma standard; in Immo non c'è)
    ...copy,
  };

  const email = textField({
    label: c.label, placeholder: c.placeholder, iconLeft: 'mail',
    type: 'email', inputmode: 'email', autocomplete: 'email', autocapitalize: 'off', enterkeyhint: 'next',
    value: ctx.get('email'),
  });
  if (c.check) email.box.insertBefore(icon('check-valid', 24, 'tf-valid'), email.box.querySelector('.tf-clear'));
  const cta = button('Prosegui', () => ctx.next());

  function validate() {
    const v = email.value().trim();
    ctx.set('email', v || undefined);
    const ok = EMAIL_RE.test(v);
    email.el.classList.toggle('is-valid', ok);
    cta.setEnabled(ok);
  }
  email.onInput(validate);
  validate();

  const box = h('div', { class: 'gain-box' },
    h('p', { class: 'gain-title' }, c.boxTitle),
    h('div', { class: 'gain-list' },
      c.items.map(([ic, text]) => h('div', { class: 'gain-row' }, icon(ic, 20), h('p', {}, text)))));

  [email.el, box, cta].forEach((e) => (e.dataset.reveal = ''));

  return h('section', {},
    h('div', { class: 'stack gap-32' },
      intro(c.eyebrow, c.title),
      h('div', { class: 'stack gap-24' }, email.el, box),
      cta));
};
