import { h, icon, collapsible } from '../core/dom.js';
import { toNumber } from '../core/format.js';
import { intro, button, selectGroup, openSheet, banner, infoPoint, infoList } from '../components/ui.js';
import { textField, dateField, moneyField, dropdown } from '../components/fields.js';
import { openFullModal } from '../components/full-modal.js';
import { ANAG_RULES, parseDate } from './anagrafici.js';
import { SITUAZIONI, ANNI_PIVA, REDDITO_RULES } from './reddituali.js';
import { EMAIL_RE } from './email.js';

// v3 · "Per chi calcoliamo la rata?" (Figma 15674:46324): un riepilogo con le card dei due intestatari.
// Ogni card apre un modale full page con anagrafica + dati reddituali minimi (+ nucleo, solo nel 1°).
// Sostituisce gli step anagrafici, nucleo, reddituali, "aggiungi" e 2° intestatario delle altre versioni.
// Regole uguali alle altre versioni (nome/cognome da 2 caratteri, età 18-75, reddito da 500 €,
// anni di P. IVA al posto delle mensilità, rata se ci sono altri finanziamenti, "quanti con reddito" da 2 persone).
// Testi del modale aggiornati dal Figma il 2026-12-21 ("Nome e cognome", email con "Dove vuoi ricevere la stima?").
// Agevolazioni: il box compare solo sotto i 36 anni (Figma: nessun box nello stato vuoto).
// Salvataggio: "Conferma" scrive le risposte (stesse chiavi h1_/h2_ delle altre versioni) e segna l'intestatario
// come completo; la X chiude senza confermare, ma tiene la bozza per quando si riapre.

const MSG = {
  minChars: 'Minimo 2 caratteri',
  dateIncomplete: 'Completa la data di nascita',
  dateAge: 'Anno non valido l’intestatario non può avere più di 75 anni o essere minorenne',
  redditoMin: 'Il reddito minimo deve essere di 500€',
};
const AGEV_UNDER = 36;
const KEYS = ['nome', 'cognome', 'email', 'nascita', 'lavoro', 'anniPiva', 'reddito', 'mensilita', 'finanziamenti', 'rata'];
const HOUSE_KEYS = ['nucleo', 'reddito'];

const COPY = {
  eyebrow: 'Ottieni una stima realistica',
  title: 'Per chi calcoliamo la rata?',
  h1Label: '1° intestatario',
  h2LabelLocked: '2° intestatario/garante (facoltativo)', // Daniele 2026-12-21: sempre "facoltativo"
  h2Label: '2° intestatario/garante (facoltativo)',
  add: 'Aggiungi...',
  whyTitle: 'Perché queste informazioni',
  whyText: 'Basandoci su dati reali calcoliamo la sostenibilità della rata e verifichiamo bonus e agevolazioni',
  twoTitle: 'Con 2 intestatari i risultati migliorano!',
  twoItems: [['bank', 'Le banche sommano i due redditi'], ['shield-euro', 'Più possibilità di ottenere il mutuo'], ['users', 'In due la rata pesa meno']],
  modalSub: 'Inserisci dati reali per verificare agevolazioni.',
};

const fullName = (ctx, n) => [ctx.get(`h${n}_nome`), ctx.get(`h${n}_cognome`)].filter(Boolean).join(' ');

export default (copy = {}) => (ctx) => {
  const c = { ...COPY, ...copy };
  const cta = button('Prosegui', () => ctx.next());

  const card = (n) => h('button', { class: 'pi-card', type: 'button', on: { click: () => openHolder(ctx, n, refresh) } });
  const card1 = card(1);
  const card2 = card(2);
  const infoSlot = h('div');

  function fillCard(el, n, label, locked) {
    const ok = !!ctx.get(`h${n}_ok`);
    el.disabled = !!locked;
    el.classList.toggle('is-empty', !ok);
    el.replaceChildren(
      h('div', { class: 'pi-copy' }, h('p', { class: 'pi-label' }, label), h('p', { class: 'pi-value' }, ok ? fullName(ctx, n) : c.add)),
      icon(ok ? 'edit-2' : (locked ? 'plus-disabled' : 'plus')));
    el.setAttribute('aria-label', `${label}: ${ok ? fullName(ctx, n) + ', modifica' : 'aggiungi'}`);
  }

  let infoMode = null;
  function refresh() {
    const ok1 = !!ctx.get('h1_ok');
    fillCard(card1, 1, c.h1Label, false);
    fillCard(card2, 2, ok1 ? c.h2Label : c.h2LabelLocked, !ok1);
    const mode = ok1 ? 'two' : 'why';
    if (mode !== infoMode) {
      infoMode = mode;
      infoSlot.replaceChildren(mode === 'two' ? infoList(c.twoTitle, c.twoItems) : infoPoint(c.whyTitle, c.whyText));
    }
    // compatibilità con le altre versioni: "aggiungi" = c'è un 2° intestatario
    ctx.set('aggiungi', ctx.get('h2_ok') ? 'si' : 'no');
    cta.setEnabled(ok1);
  }
  refresh();

  [card1, card2, infoSlot, cta].forEach((e) => (e.dataset.reveal = ''));

  return h('section', {},
    h('div', { class: 'stack gap-32' },
      h('div', { class: 'stack gap-32' },
        intro(c.eyebrow, c.title),
        h('div', { class: 'stack gap-16' }, card1, card2, infoSlot)),
      cta));
};

// ---------- modale di un intestatario ----------
function openHolder(ctx, n, onDone) {
  const p = `h${n}_`;
  const isFirst = n === 1;
  // bozza: risposte confermate + eventuale bozza lasciata con la X
  const saved = ctx.get(`_draft_h${n}`) || {};
  const d = {};
  KEYS.forEach((k) => { d[k] = saved[k] !== undefined ? saved[k] : ctx.get(p + k); });
  if (isFirst) HOUSE_KEYS.forEach((k) => { d['_' + k] = saved['_' + k] !== undefined ? saved['_' + k] : ctx.get(k); });
  const labelOf = (list, v) => list.find((o) => o.value === v)?.label;

  // etichetta con freccetta (sparisce quando la sezione è completa)
  const label = (text, small) => {
    const el = h('div', { class: `hf-label${small ? ' is-small' : ''}` }, h('span', { class: 'hf-chev', 'aria-hidden': 'true' }, icon('chevron-right-20', 20)), h('span', {}, text));
    return el;
  };

  // Nome, cognome (ed email solo per il 1°)
  // stessa misura delle altre etichette (16/26), su richiesta di Daniele: nel Figma sono a 14
  const lNames = label('Nome e cognome');
  const lEmail = isFirst ? label('Dove vuoi ricevere la stima?') : null;
  const nome = textField({ placeholder: 'Nome', autocomplete: isFirst ? 'given-name' : 'off', autocapitalize: 'words', value: d.nome });
  const cognome = textField({ placeholder: 'Cognome', autocomplete: isFirst ? 'family-name' : 'off', autocapitalize: 'words', value: d.cognome });
  const email = isFirst ? textField({ placeholder: 'Email', iconLeft: 'mail', type: 'email', inputmode: 'email', autocomplete: 'email', value: d.email }) : null;
  if (email) email.box.appendChild(h('img', { class: 'tf-valid', src: icon('check-valid').src, alt: '', width: 24, height: 24 }));
  const shown = { nome: !!d.nome, cognome: !!d.cognome, nascita: !!d.nascita, reddito: d.reddito != null };

  // Data di nascita + agevolazioni
  const lData = label('Data di nascita');
  const data = dateField({ value: d.nascita });
  data.input.setAttribute('aria-label', 'Data di nascita');
  const agev = banner();
  agev.set({ tone: 'blue', iconName: 'check-circle', html: '<b>Agevolazioni disponibili</b> per te' }, { animate: false });
  const agevWrap = collapsible(agev.el, { eatGap: 16 });

  // Dati reddituali minimi
  const lLavoro = label('Situazione lavorativa');
  const situazione = dropdown({
    placeholder: 'Seleziona', value: labelOf(SITUAZIONI, d.lavoro),
    onOpen: () => openSheet({ title: 'Situazione lavorativa', options: SITUAZIONI, value: d.lavoro, onSelect: (v, o) => { d.lavoro = v; situazione.set(o.label); sync(); } }),
  });
  const lAnni = label('P. IVA da quanti anni?');
  const anni = dropdown({
    placeholder: 'Seleziona un valore', value: labelOf(ANNI_PIVA, d.anniPiva),
    onOpen: () => openSheet({ title: 'P. IVA da quanti anni?', options: ANNI_PIVA, value: d.anniPiva, onSelect: (v, o) => { d.anniPiva = v; anni.set(o.label); sync(); } }),
  });
  const anniWrap = collapsible(h('div', { class: 'hf-group' }, lAnni, anni.el), { eatGap: 24 });

  const lReddito = label('Reddito mensile netto');
  const reddito = moneyField({ suffix: '/mese', maxDigits: REDDITO_RULES.maxDigits, value: d.reddito != null ? String(d.reddito) : '' });
  reddito.input.setAttribute('aria-label', 'Reddito mensile netto');

  const lMens = label('Numero di mensilità');
  const mens = selectGroup({ options: ['12', '13', '14'].map((v) => ({ value: v, label: v })), value: d.mensilita, layout: 'row', onSelect: (v) => { d.mensilita = v; sync(); } });
  mens.el.classList.add('gap-16');
  const mensWrap = collapsible(h('div', { class: 'hf-group' }, lMens, mens.el), { open: true, eatGap: 24 });

  const lFin = label(isFirst ? 'Hai altri finanziamenti attivi?' : 'Ha altri finanziamenti attivi?');
  const fin = selectGroup({ options: [{ value: 'si', label: 'Sì' }, { value: 'no', label: 'No' }], value: d.finanziamenti, layout: 'row', onSelect: (v) => { d.finanziamenti = v; sync(); } });
  fin.el.classList.add('gap-16');
  const rata = moneyField({ suffix: '/mese', maxDigits: REDDITO_RULES.maxDigits, value: d.rata != null ? String(d.rata) : '' });
  rata.input.setAttribute('aria-label', 'Importo rata mensile');
  const rataWrap = collapsible(rata.el, { eatGap: 16 });

  // Nucleo familiare (solo 1° intestatario: riguarda tutta la famiglia)
  let lNucleo = null, nucleo = null, lQuanti = null, quantiHolder = null, quantiWrap = null;
  if (isFirst) {
    lNucleo = label('Quanti siete nel nucleo familiare?');
    nucleo = selectGroup({
      options: Array.from({ length: 6 }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })), value: d._nucleo, layout: 'row',
      onSelect: (v) => { d._nucleo = v; if (+v === 1) d._reddito = '1'; else if (d._reddito && +d._reddito > +v) d._reddito = undefined; buildQuanti(); sync(); },
    });
    lQuanti = label('Quanti con reddito?');
    quantiHolder = h('div');
    quantiWrap = collapsible(h('div', { class: 'hf-group' }, lQuanti, quantiHolder), { eatGap: 24 });
  }
  function buildQuanti() {
    if (!isFirst) return;
    const nn = +d._nucleo || 0;
    if (nn >= 2) {
      const g = selectGroup({ options: Array.from({ length: nn }, (_, i) => ({ value: String(i + 1), label: String(i + 1) })), value: d._reddito, layout: 'row', onSelect: (v) => { d._reddito = v; sync(); } });
      quantiHolder.replaceChildren(g.el);
    }
    quantiWrap.setOpen(nn >= 2);
  }

  // ---------- validazione ----------
  const nameErr = (v) => (v && v.trim().length < ANAG_RULES.minChars ? MSG.minChars : '');
  function dateState(v) {
    if (!v) return { msg: '', immediate: false, ok: false };
    if (v.length < 10) return { msg: MSG.dateIncomplete, immediate: false, ok: false };
    const r = parseDate(v);
    if (!r || r.invalid) return { msg: MSG.dateIncomplete, immediate: true, ok: false };
    if (r.age < ANAG_RULES.minAge || r.age > ANAG_RULES.maxAge) return { msg: MSG.dateAge, immediate: true, ok: false };
    return { msg: '', ok: true, age: r.age };
  }

  let modal;
  function sync() {
    d.nome = nome.value().trim() || undefined;
    d.cognome = cognome.value().trim() || undefined;
    if (email) d.email = email.value().trim() || undefined;
    d.nascita = data.value() || undefined;
    d.reddito = toNumber(reddito.value()) ?? undefined;
    d.rata = toNumber(rata.value()) ?? undefined;

    const nE = nameErr(d.nome || ''), sE = nameErr(d.cognome || '');
    nome.setError(shown.nome ? nE : ''); cognome.setError(shown.cognome ? sE : '');
    const emailOk = !email || EMAIL_RE.test(d.email || '');
    if (email) email.el.classList.toggle('is-valid', emailOk);
    const namesOk = !!d.nome && !nE && !!d.cognome && !sE;

    const ds = dateState(d.nascita || '');
    data.setError(ds.msg && (shown.nascita || ds.immediate) ? ds.msg : '');
    agevWrap.setOpen(ds.ok && ds.age < AGEV_UNDER);

    const isPiva = d.lavoro === 'piva';
    anniWrap.setOpen(isPiva);
    mensWrap.setOpen(!isPiva);
    rataWrap.setOpen(d.finanziamenti === 'si');
    const rErr = d.reddito != null && d.reddito < REDDITO_RULES.min ? MSG.redditoMin : '';
    reddito.setError(shown.reddito ? rErr : '');

    const done = {
      names: namesOk,
      email: emailOk,
      data: ds.ok,
      lavoro: !!d.lavoro,
      anni: !isPiva || d.anniPiva != null,
      reddito: d.reddito != null && !rErr,
      mens: isPiva || !!d.mensilita,
      fin: d.finanziamenti === 'no' || (d.finanziamenti === 'si' && d.rata > 0),
      nucleo: !isFirst || !!d._nucleo,
      quanti: !isFirst || +d._nucleo === 1 || (+d._nucleo >= 2 && !!d._reddito),
    };
    const labels = [[lNames, done.names], ...(lEmail ? [[lEmail, done.email]] : []), [lData, done.data], [lLavoro, done.lavoro], [lAnni, done.anni], [lReddito, done.reddito], [lMens, done.mens], [lFin, done.fin]];
    if (isFirst) labels.push([lNucleo, done.nucleo], [lQuanti, done.quanti]);
    // freccette: tutte animate finché la sezione non è completa, poi spariscono (Daniele 2026-12-21)
    labels.forEach(([l, ok]) => l.classList.toggle('is-done', !!ok));
    modal?.setCtaEnabled(Object.values(done).every(Boolean));
  }

  [nome, cognome, email, data, reddito, rata].filter(Boolean).forEach((f) => f.onInput(sync));
  nome.onBlur((v) => { if (v) shown.nome = true; sync(); });
  cognome.onBlur((v) => { if (v) shown.cognome = true; sync(); });
  data.onBlur((v) => { if (v) shown.nascita = true; sync(); });
  reddito.onBlur((v) => { if (v) shown.reddito = true; sync(); });
  buildQuanti();

  const content = h('div', { class: 'hf' },
    h('div', { class: 'hf-names' },
      h('div', { class: 'hf-group' }, lNames, nome.el), cognome.el, email && h('div', { class: 'hf-group' }, lEmail, email.el)),
    h('div', { class: 'hf-group' }, lData, h('div', { class: 'stack gap-16' }, data.el, agevWrap)),
    h('div', { class: 'hf-divider' }),
    h('div', {}, h('p', { class: 'hf-chapter-title' }, 'Dati reddituali minimi'), h('p', { class: 'hf-chapter-sub' }, 'Ci aiutano a capire se potresti sostenere la rata.')),
    h('div', { class: 'hf-group' }, lLavoro, situazione.el),
    anniWrap,
    h('div', { class: 'hf-group' }, lReddito, reddito.el),
    mensWrap,
    h('div', { class: 'hf-group' },
      h('div', {}, lFin, h('p', { class: 'hf-sub' }, 'Es. Auto, prestiti, altri mutui, ecc.')),
      h('div', { class: 'stack gap-16' }, fin.el, rataWrap)),
    isFirst && h('div', { class: 'hf-group' }, lNucleo, nucleo.el),
    quantiWrap);

  modal = openFullModal({
    title: isFirst ? '1° intestatario' : '2° intestatario',
    subtitle: COPY.modalSub,
    content,
    onConfirm: (close) => {
      KEYS.forEach((k) => ctx.set(p + k, d[k] ?? undefined));
      if (isFirst) { ctx.set('nucleo', d._nucleo); ctx.set('reddito', d._reddito); ctx.set('email', d.email); } // email: stessa chiave delle altre configurazioni
      ctx.set(`h${n}_ok`, true);
      ctx.set(`_draft_h${n}`, undefined);
      close();
      onDone();
    },
    onClose: () => { sync(); ctx.set(`_draft_h${n}`, { ...d }); },
  });
  sync();
}
