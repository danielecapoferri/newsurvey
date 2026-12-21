import { h, collapsible, icon } from '../core/dom.js';
import { EMAIL_RE } from './email.js';
import { intro, button, banner } from '../components/ui.js';
import { textField, dateField } from '../components/fields.js';

export const ANAG_RULES = { minChars: 2, minAge: 18, maxAge: 75, agevolazioniMaxAge: 36 };

const MSG = {
  minChars: 'Minimo 2 caratteri',
  dateIncomplete: 'Completa la data di nascita',
  dateAge: 'Anno non valido l’intestatario non può avere più di 75 anni o essere minorenne',
  dateInvalid: 'Completa la data di nascita',
};

// Età compiuta alla data di oggi
export function ageFrom(d, m, y, today = new Date()) {
  let age = today.getFullYear() - y;
  const mm = today.getMonth() + 1;
  if (mm < m || (mm === m && today.getDate() < d)) age -= 1;
  return age;
}

export function parseDate(str) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(str || '');
  if (!m) return null;
  const d = +m[1], mo = +m[2], y = +m[3];
  const dt = new Date(y, mo - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return { invalid: true };
  return { d, m: mo, y, age: ageFrom(d, mo, y) };
}

// holder: 1 = primo intestatario, 2 = secondo
export default ({ holder = 1, ...copy } = {}) => (ctx) => {
  const p = `h${holder}_`;
  const c = holder === 1
    ? { eyebrow: 'Ok! Passiamo a te', title: 'Per chi simuliamo la rata?', agevolazioni: '<b>Agevolazioni</b> disponibili per te' }
    : { eyebrow: 'Perfetto!', title: 'Come si chiama?', agevolazioni: '<b>Agevolazioni</b> disponibili' };
  // agevSearching (v1.2): il box c'è sempre. Parte con "Cerchiamo agevolazioni…" e passa a "disponibili"
  // solo con data valida e età sotto agevUnder (es. 36 = fino a 35 anni compiuti). Senza: comportamento v1/v1.1.
  // newsurvey (Figma v0 15746:53042): agevInline = "Agevolazioni disponibili!" dentro il campo data, a destra
  // (niente box); email = campo "Dove vuoi ricevere la stima?" sotto la data, con spunta quando è valida.
  const { agevSearching, agevUnder, agevInline, email: withEmail, ...texts } = copy;
  Object.assign(c, texts);
  const agevOk = (age) => (agevUnder != null ? age < agevUnder : age <= ANAG_RULES.agevolazioniMaxAge);

  const nome = textField({ label: 'Nome e Cognome', placeholder: 'Nome', autocomplete: holder === 1 ? 'given-name' : 'off', autocapitalize: 'words', value: ctx.get(p + 'nome') });
  const cognome = textField({ placeholder: 'Cognome', autocomplete: holder === 1 ? 'family-name' : 'off', autocapitalize: 'words', value: ctx.get(p + 'cognome') });
  const data = dateField({ label: 'Data di nascita', value: ctx.get(p + 'nascita') });
  const agev = banner();
  const AGEV_OK = { tone: 'blue', iconName: 'check-circle', html: c.agevolazioni };
  const AGEV_SEARCH = { tone: 'blue', iconName: 'info', html: agevSearching };
  agev.set(agevSearching ? AGEV_SEARCH : AGEV_OK, { animate: false });
  const agevWrap = agevSearching ? agev.el : collapsible(agev.el, { eatGap: 16 });
  const cta = button('Prosegui', () => ctx.next());

  // nota agevolazioni dentro il campo data (prima della X)
  const agevNote = agevInline ? h('span', { class: 'tf-note', 'aria-live': 'polite' }, c.agevolazioniInline || 'Agevolazioni disponibili!') : null;
  if (agevNote) data.box.insertBefore(agevNote, data.box.querySelector('.tf-clear'));

  const email = withEmail ? textField({
    label: c.emailLabel || 'Dove vuoi ricevere la stima?', placeholder: c.emailPh || 'Inserisci indirizzo', iconLeft: 'mail',
    type: 'email', inputmode: 'email', autocomplete: 'email', autocapitalize: 'off', enterkeyhint: 'done', value: ctx.get('email'),
  }) : null;
  if (email) email.box.insertBefore(icon('check-valid', 24, 'tf-valid'), email.box.querySelector('.tf-clear'));

  const shown = { nome: !!ctx.get(p + 'nome'), cognome: !!ctx.get(p + 'cognome'), data: !!ctx.get(p + 'nascita') };

  const nameErr = (v) => (v.trim().length < ANAG_RULES.minChars ? MSG.minChars : '');
  function dateErr(v) {
    if (!v) return { msg: '', immediate: false };
    if (v.length < 10) return { msg: MSG.dateIncomplete, immediate: false };
    const r = parseDate(v);
    if (!r || r.invalid) return { msg: MSG.dateInvalid, immediate: true };
    if (r.age < ANAG_RULES.minAge || r.age > ANAG_RULES.maxAge) return { msg: MSG.dateAge, immediate: true };
    return { msg: '', immediate: false };
  }

  function evaluate() {
    const n = nome.value(), s = cognome.value(), d = data.value();
    const nE = n ? nameErr(n) : '';
    const sE = s ? nameErr(s) : '';
    const dE = dateErr(d);
    nome.setError(shown.nome ? nE : '');
    cognome.setError(shown.cognome ? sE : '');
    data.setError(dE.msg && (shown.data || dE.immediate) ? dE.msg : '');

    const r = !dE.msg && d.length === 10 ? parseDate(d) : null;
    const ok = !!r && agevOk(r.age);
    if (agevInline) data.el.classList.toggle('has-note', ok);
    else if (agevSearching) agev.set(ok ? AGEV_OK : AGEV_SEARCH);
    else agevWrap.setOpen(ok);

    const em = email ? email.value().trim() : '';
    const emOk = !email || EMAIL_RE.test(em);
    if (email) { email.el.classList.toggle('is-valid', emOk); ctx.set('email', em || undefined); }

    ctx.set(p + 'nome', n.trim() || undefined);
    ctx.set(p + 'cognome', s.trim() || undefined);
    ctx.set(p + 'nascita', d || undefined);
    cta.setEnabled(!!n && !nE && !!s && !sE && !!r && emOk);
  }

  nome.onInput(evaluate); cognome.onInput(evaluate); data.onInput(evaluate);
  nome.onBlur((v) => { if (v) shown.nome = true; evaluate(); });
  cognome.onBlur((v) => { if (v) shown.cognome = true; evaluate(); });
  data.onBlur((v) => { if (v) shown.data = true; evaluate(); });
  if (email) email.onInput(evaluate);
  evaluate();

  [nome.el, cognome.el, data.el, agevSearching && !agevInline ? agev.el : null, email && email.el, cta].filter(Boolean).forEach((e) => (e.dataset.reveal = ''));

  return h('section', {},
    h('div', { class: 'stack gap-24' },
      h('div', { class: 'stack gap-32' },
        intro(c.eyebrow, c.title),
        h('div', { class: 'stack gap-24' },
          h('div', { class: 'stack gap-16' }, nome.el, cognome.el),
          agevInline ? data.el : h('div', { class: 'stack gap-16' }, data.el, agevWrap),
          email && email.el)),
      cta));
};
