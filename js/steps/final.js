import { h, asset } from '../core/dom.js';
import { firstName, capitalize, digits } from '../core/format.js';
import { button, checkbox } from '../components/ui.js';
import { textField, phoneField } from '../components/fields.js';

// Loader "Preparazione stima..." + bottom sheet "La tua stima è pronta!".
// Tempi presi dal Figma (Flow loader 2, timeline da 12,9 s): qui l'animazione si ferma
// quando il bottom sheet è su, invece di ripartire in loop.
// Velocità: la parte di caricamento (righe con spinner) è compressa, così c'è il tempo
// di leggere le frasi e niente di più. Le transizioni finali (sheet che sale) restano come nel Figma.
export const LOADER_SPEED = {
  loading: 0.45,   // 1 = tempi Figma (~8,2 s di caricamento), 0.45 = ~3,7 s
  outro: 1,        // uscita loader + bottom sheet
};
const LOADING_END = 12900 * 63.566 / 100; // quando il titolo del loader inizia a sparire
const T = (pct) => {
  const t = 12900 * pct / 100;
  return Math.round(t <= LOADING_END
    ? t * LOADER_SPEED.loading
    : LOADING_END * LOADER_SPEED.loading + (t - LOADING_END) * LOADER_SPEED.outro);
};
const EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)';

const ROWS = ['Calcolo rata mensile', 'Calcolo importo massimo', 'Verifica fattibilità mutuo'];
// per ogni riga: ingresso, fine caricamento (check), tappe della progress ad anello
const ROW_T = [
  { in: 10.078, done: 25.581, prog: [[10.078, .02], [12.589, .22], [15.38, .41], [18.171, .47], [21.24, .86], [23.054, .94], [24.031, 1]] },
  { in: 25.581, done: 41.085, prog: [[25.581, .02], [28.651, .31], [31.86, .38], [34.233, .66], [36.465, .72], [38.419, .95], [39.535, 1]] },
  { in: 41.085, done: 56.589, prog: [[41.085, .02], [43.178, .16], [45.969, .49], [48.76, .55], [51.132, .63], [53.643, .92], [55.039, 1]] },
];

// Risposte che appartengono a questa schermata: cambiarle non fa ripartire il loader
const OWN_KEYS = ['telefono', 'email', 'termini', 'privacy'];
const snapshot = (answers) => JSON.stringify(Object.keys(answers).sort()
  .filter((k) => !OWN_KEYS.includes(k) && !k.startsWith('_'))
  .map((k) => [k, answers[k]]));

export const FINAL_LAYOUT = { sheetTop: 86, illustrationTop: 18 };

export default (copy = {}) => (ctx) => {
  const name = capitalize(firstName(ctx.get('h1_nome')));
  const c = {
    loaderTitle: 'Preparazione stima...',
    eyebrow: name ? `${name}, ci siamo` : 'Ci siamo',
    title: 'La tua stima è pronta!',
    cta: 'Vai alla stima',
    ...copy,
  };

  // ---------- loader ----------
  const badge = h('img', { class: 'ill-badge', src: asset('assets/icons/verified-anim.svg'), alt: '' });
  const illustration = h('div', { class: 'ill' },
    h('div', { class: 'ill-img' }, h('img', { src: asset('assets/img/loader-illustration.png'), alt: '' })),
    h('div', { class: 'ill-card' },
      h('div', { class: 'ill-card-inner' },
        h('img', { src: asset('assets/icons/pie-chart.svg'), alt: '', class: 'ill-pie' }),
        h('img', { src: asset('assets/icons/ill-lines.svg'), alt: '', class: 'ill-lines' })),
      badge));
  const loaderTitle = h('p', { class: 'loader-title' }, c.loaderTitle);
  const rows = ROWS.map((txt) => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'M9.10302 0.75C11.3131 0.75 13.4326 1.62794 14.9953 3.19068C16.5581 4.75342 17.436 6.87295 17.436 9.083C17.436 11.293 16.5581 13.4126 14.9953 14.9753C13.4326 16.5381 11.3131 17.416 9.10302 17.416C6.89298 17.4213 4.77134 16.5485 3.20485 14.9895C1.63835 13.4305 0.755328 11.313 0.750024 9.103C0.74472 6.89295 1.61757 4.77131 3.17656 3.20482C4.73555 1.63833 6.85298 0.755304 9.06302 0.75');
    path.setAttribute('pathLength', '1');
    path.setAttribute('stroke', '#0074C1'); path.setAttribute('stroke-width', '1.5'); path.setAttribute('stroke-linecap', 'round'); path.setAttribute('fill', 'none');
    path.style.strokeDasharray = '0.02 1';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 18.186 18.166'); svg.classList.add('ring-progress');
    svg.appendChild(path);
    const spinner = h('span', { class: 'ring' }, h('img', { src: asset('assets/icons/loader-track.svg'), alt: '', class: 'ring-track' }), svg);
    const check = h('img', { class: 'row-check', src: asset('assets/icons/loader-check.svg'), alt: '' });
    const done = h('span', { class: 'row-text done' }, txt);
    const active = h('span', { class: 'row-text active' }, txt);
    const row = h('div', { class: 'loader-row' }, check, done, active, spinner);
    return { row, spinner, path, check, done, active };
  });
  const list = h('div', { class: 'loader-list' }, rows.map((r) => r.row));
  const loader = h('div', { class: 'loader' }, h('div', { class: 'loader-head' }, illustration, loaderTitle), list);

  // ---------- bottom sheet ----------
  const phone = phoneField({ label: 'Inserisci telefono e email', value: ctx.get('telefono') });
  phone.input.setAttribute('aria-label', 'Numero di telefono'); // il titolo visibile vale per entrambi i campi
  const email = textField({ placeholder: 'Indirizzo email', iconLeft: 'mail', type: 'email', inputmode: 'email', autocomplete: 'email', enterkeyhint: 'done', value: ctx.get('email') });
  const cta = button(c.cta, () => { /* per ora al tap non succede nulla */ });
  const terms = checkbox({ html: 'Confermo la presa visione dei <b>Termini del servizio</b> gratuito e dell’<b>Informativa trasparenza*</b>', checked: !!ctx.get('termini'), onChange: (v) => { ctx.set('termini', v || undefined); validate(); } });
  const privacy = checkbox({ html: 'Informativa Privacy: confermo la presa visione e acconsento al <b>Trattamento dei dati</b>*', checked: !!ctx.get('privacy'), onChange: (v) => { ctx.set('privacy', v || undefined); validate(); } });

  function validate() {
    const ph = digits(phone.value());
    const em = email.value().trim();
    ctx.set('telefono', ph || undefined);
    ctx.set('email', em || undefined);
    const ok = ph.length >= 9 && ph.length <= 10 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(em) && terms.get() && privacy.get();
    cta.setEnabled(ok);
  }
  phone.onInput(validate); email.onInput(validate);
  validate();

  const sheetIntro = h('div', { class: 'intro' }, h('p', { class: 'eyebrow' }, c.eyebrow), h('h1', { class: 'title' }, c.title));
  const checks = h('div', { class: 'stack gap-12' }, terms.el, privacy.el);
  const legal = h('div', { class: 'legal' },
    h('p', {}, 'Trasparenza: foglio informativo e mediazione gratuita.'),
    h('p', {}, 'Redatto in conformità a quanto previs... ', h('b', {}, 'Continua a leggere')));
  const sheetItems = [sheetIntro, phone.el, email.el, checks, cta, legal];
  // Figma 15402:82409 (vuota) e 15445:21895 (compilata): un solo titolo per i due campi (20 tra loro), 32 tra campi e consensi
  const sheet = h('div', { class: 'final-sheet' },
    sheetIntro,
    h('div', { class: 'stack gap-32' }, h('div', { class: 'stack gap-20' }, phone.el, email.el), checks),
    cta, legal);

  const bg2 = h('div', { class: 'final-bg2' });
  const el = h('section', { class: 'screen is-final' }, bg2, loader, sheet);

  // Loader di nuovo se è la prima volta o se da allora è cambiata almeno una risposta del survey
  const snap = snapshot(ctx.state.answers);
  const replay = ctx.first || ctx.get('_finalSnap') !== snap;
  el.onEnterFinal = () => { ctx.set('_finalSnap', snap); run(replay); };

  function run(first) {
    // Fisso il loader in px all'altezza dello schermo, poi allungo la pagina quanto serve al bottom sheet
    const H0 = el.getBoundingClientRect().height;
    loader.style.top = `${Math.round(H0 / 2 - 32)}px`;
    el.style.minHeight = `${Math.max(H0, FINAL_LAYOUT.sheetTop + sheet.offsetHeight)}px`;
    // posizione finale dell'illustrazione: sopra il bottom sheet
    const ill = illustration.getBoundingClientRect();
    const host = el.getBoundingClientRect();
    const dy = FINAL_LAYOUT.illustrationTop - (ill.top - host.top);

    if (!first) {
      // già visto: niente attesa, tutto al suo posto
      el.classList.add('is-done');
      illustration.style.transform = `translateY(${dy}px)`;
      return;
    }
    const A = (node, kf, opt) => node.animate(kf, { fill: 'both', ...opt });
    const OUT = (node, kf, opt) => node.animate(kf, { fill: 'forwards', ...opt });

    A(bg2, [{ opacity: 0 }, { opacity: 1 }], { delay: T(64.729), duration: T(70.543) - T(64.729), easing: 'ease-in-out' });
    A(illustration, [{ opacity: 0 }, { opacity: 1 }], { delay: T(1.163), duration: T(5.814) - T(1.163) , easing: 'ease-in-out' });
    A(illustration, [{ transform: 'translateY(0)' }, { transform: `translateY(${dy}px)` }], { delay: T(65.504), duration: T(72.093) - T(65.504), easing: 'cubic-bezier(0.6, 0, 0.2, 1)' });
    A(badge, [{ opacity: 0, transform: 'rotate(-18deg) scale(.3)' }, { opacity: 1, transform: 'rotate(0) scale(1)' }], { delay: T(73.643), duration: T(77.519) - T(73.643), easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)' });

    A(loaderTitle, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], { delay: T(4.264), duration: T(8.915) - T(4.264), easing: EXPO });
    OUT(loaderTitle, [{ opacity: 1, transform: 'translateY(0)', filter: 'blur(0)' }, { opacity: 0, transform: 'translateY(-8px)', filter: 'blur(6px)' }], { delay: T(63.566), duration: T(66.279) - T(63.566), easing: 'cubic-bezier(0.4, 0, 1, 1)' });
    OUT(list, [{ opacity: 1, transform: 'translateY(0)', filter: 'blur(0)' }, { opacity: 0, transform: 'translateY(-8px)', filter: 'blur(6px)' }], { delay: T(63.876), duration: T(66.589) - T(63.876), easing: 'cubic-bezier(0.4, 0, 1, 1)' });

    rows.forEach((r, i) => {
      const t = ROW_T[i];
      A(r.row, [{ opacity: 0, transform: 'translateY(8px)', filter: 'blur(4px)' }, { opacity: 1, transform: 'translateY(0)', filter: 'blur(0)' }], { delay: T(t.in), duration: T(t.in + 4.651) - T(t.in), easing: EXPO });
      // anello di caricamento
      const start = T(t.prog[0][0]), end = T(t.prog[t.prog.length - 1][0]);
      const frames = t.prog.map(([pct, v]) => ({ strokeDasharray: `${v} 1`, offset: (T(pct) - start) / (end - start), easing: 'ease-in-out' }));
      A(r.path, frames, { delay: start, duration: end - start });
      OUT(r.spinner, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.75)' }], { delay: T(t.done), duration: T(t.done + 1.551) - T(t.done), easing: 'cubic-bezier(0.5, 0, 0.75, 0)' });
      A(r.check, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], { delay: T(t.done + 0.621), duration: T(t.done + 3.489) - T(t.done + 0.621), easing: 'cubic-bezier(0.34, 1.4, 0.64, 1)' });
      OUT(r.done, [{ opacity: 0 }, { opacity: 1 }], { delay: T(t.done + 0.388), duration: T(t.done + 2.714) - T(t.done + 0.388), easing: 'ease-in-out' });
      OUT(r.active, [{ opacity: 1 }, { opacity: 0 }], { delay: T(t.done + 0.388), duration: T(t.done + 2.714) - T(t.done + 0.388), easing: 'ease-in-out' });
    });

    A(sheet, [{ transform: 'translateY(100dvh)' }, { transform: 'translateY(0)' }], { delay: T(66.667), duration: T(73.256) - T(66.667), easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
    const starts = [69.38, 69.845, 70.31, 70.775, 71.24, 71.705];
    sheetItems.forEach((node, i) => {
      A(node, [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'translateY(0)' }], { delay: T(starts[i]), duration: T(starts[i] + 4.651) - T(starts[i]), easing: EXPO });
    });
    setTimeout(() => el.classList.add('is-done'), T(77.907));
  }

  return el;
};
