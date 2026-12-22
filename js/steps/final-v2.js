import { h, asset } from '../core/dom.js';
import { firstName, capitalize, digits } from '../core/format.js';
import { intro, button, checkbox } from '../components/ui.js';
import { textField, phoneField } from '../components/fields.js';

// v2 · Schermata finale (Figma 15613:92839): pagina normale, niente loader né bottom sheet.
// Due etichette separate per telefono ed email, bottone "Prosegui".
// Opzioni per la v2.1 (Figma 15674:45853): email: false = solo telefono, senza etichetta;
// trustpilot: true = box Trustpilot sotto il telefono. Senza opzioni: v2 com'era.
const TRUSTPILOT = () => h('div', { class: 'trust-box' },
  h('div', { class: 'trust-left' },
    h('img', { class: 'trust-logo', src: asset('assets/img/trustpilot/logo.svg'), alt: 'Trustpilot', width: 81, height: 20, draggable: false }),
    h('p', { class: 'trust-score', html: '<b>4.8</b> | <b>Eccellente</b>' })),
  h('img', { class: 'trust-stars', src: asset('assets/img/trustpilot/rating.svg'), alt: '5 stelle su 5', width: 96, height: 18, draggable: false }));

// v3 (Figma 15674:47188): stessa pagina della v2.1 senza mascotte (titolo stile v1) e occhiello con emojiPrefix ('🎉 ').
export default ({ email: withEmail = true, trustpilot = false, joint = false, emojiPrefix = '', ...copy } = {}) => (ctx) => {
  const name = capitalize(firstName(ctx.get('h1_nome')));
  const c = {
    eyebrow: emojiPrefix + (name ? `${name}, ci siamo` : 'Ci siamo'),
    title: 'La tua stima è pronta!',
    // joint (Modifica 7): un solo titolo per telefono ed email, 20 px tra i due campi
    phoneLabel: joint ? 'Inserisci telefono e email' : 'Inserisci il tuo numero',
    emailLabel: 'Inserisci la tua email',
    cta: 'Prosegui',
    ...copy,
  };

  const phone = phoneField({ label: withEmail ? c.phoneLabel : undefined, value: ctx.get('telefono') });
  const email = !withEmail ? null : textField({ label: joint ? undefined : c.emailLabel, placeholder: 'Indirizzo email', iconLeft: 'mail', type: 'email', inputmode: 'email', autocomplete: 'email', enterkeyhint: 'done', value: ctx.get('email') });
  const cta = button(c.cta, () => { /* per ora al tap non succede nulla */ });
  const terms = checkbox({ html: 'Confermo la presa visione dei <b>Termini del servizio</b> gratuito e dell’<b>Informativa trasparenza*</b>', checked: !!ctx.get('termini'), onChange: (v) => { ctx.set('termini', v || undefined); validate(); } });
  const privacy = checkbox({ html: 'Informativa Privacy: confermo la presa visione e acconsento al <b>Trattamento dei dati</b>*', checked: !!ctx.get('privacy'), onChange: (v) => { ctx.set('privacy', v || undefined); validate(); } });

  function validate() {
    const ph = digits(phone.value());
    ctx.set('telefono', ph || undefined);
    // v2.1: l'email è già stata chiesta nel suo step, qui non si tocca
    const emOk = !email || (() => { const em = email.value().trim(); ctx.set('email', em || undefined); return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em); })();
    const ok = ph.length >= 9 && ph.length <= 10 && emOk && terms.get() && privacy.get();
    cta.setEnabled(ok);
  }
  phone.onInput(validate); if (email) email.onInput(validate);
  validate();

  const checks = h('div', { class: 'stack gap-12' }, terms.el, privacy.el);
  const legal = h('div', { class: 'legal' },
    h('p', {}, 'Trasparenza: foglio informativo e mediazione gratuita.'),
    h('p', {}, 'Redatto in conformità a quanto previs... ', h('b', {}, 'Continua a leggere')));
  const trust = trustpilot ? TRUSTPILOT() : null;
  [phone.el, email && email.el, trust, checks, cta, legal].filter(Boolean).forEach((e) => (e.dataset.reveal = ''));
  // v2: telefono + email a 24 px; v2.1: telefono + Trustpilot a 20 px (Figma)
  const fields = withEmail ? h('div', { class: `stack ${joint ? 'gap-20' : 'gap-24'}` }, phone.el, email.el, trust) : h('div', { class: 'stack gap-20' }, phone.el, trust);

  return h('section', {},
    h('div', { class: `stack ${joint ? 'gap-32' : 'gap-24'}` },
      h('div', { class: 'stack gap-32' },
        intro(c.eyebrow, c.title),
        h('div', { class: 'stack gap-32' }, fields, checks)),
      cta,
      legal));
};
