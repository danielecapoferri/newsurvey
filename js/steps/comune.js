import { h, asset, collapsible } from '../core/dom.js';
import { norm } from '../core/format.js';
import { intro, button } from '../components/ui.js';
import { textField } from '../components/fields.js';
import { COMUNI } from '../../data/comuni.js';

// Indice di ricerca costruito una volta sola
const INDEX = COMUNI.map((label) => ({ label, key: norm(label) }));
export const COMUNE_RULES = { minChars: 2, maxResults: 50 };

export default (copy = {}) => (ctx) => {
  const c = {
    eyebrow: 'Perfetto!',
    title: 'Dove vuoi comprare casa?',
    label: 'Comune immobile',
    placeholder: 'Inizia a scrivere...',
    // cityProof (v1.2): box "Più di 50 mila persone supportate qui!" solo per alcune città. Senza: niente box (v1/v1.1)
    cityProof: null,
    ...copy,
  };

  let proof = null;
  if (c.cityProof) {
    const avatars = h('div', { class: 'proof-avatars', 'aria-hidden': 'true' },
      ['1', '2'].map((n) => h('span', { class: 'proof-av' }, h('img', { src: asset(`assets/img/avatar/${n}.png`), alt: '' }))),
      h('span', { class: 'proof-av is-last' }, h('img', { src: asset('assets/img/avatar/3.png'), alt: '' })));
    const box = h('div', { class: 'proof' }, avatars, h('p', { class: 'proof-text', html: c.cityProof.html }));
    const wrap = collapsible(box, { eatGap: 16 });
    const cities = new Set(c.cityProof.cities);
    let shown = false;
    proof = {
      el: wrap,
      // animate: false quando si rientra nello step con la città già scelta
      sync(label, { animate = true } = {}) {
        const on = !!label && cities.has(comuneName(label));
        if (on === shown) return;
        shown = on;
        wrap.setOpen(on);
        box.classList.remove('is-playing');
        if (on && animate) { void box.offsetWidth; box.classList.add('is-playing'); }
      },
    };
  }

  const field = textField({ label: c.label, placeholder: c.placeholder, iconLeft: 'map-pin', autocapitalize: 'words', enterkeyhint: 'search', value: ctx.get('comune') });
  field.input.setAttribute('role', 'combobox');
  field.input.setAttribute('aria-autocomplete', 'list');
  const cta = button('Prosegui', () => ctx.next());
  let list = null;

  const selected = () => ctx.get('comune');

  function closeList() { list?.remove(); list = null; field.input.setAttribute('aria-expanded', 'false'); }

  function openList(q) {
    const nq = norm(q.trim());
    const results = INDEX.filter((x) => x.key.startsWith(nq)).slice(0, COMUNE_RULES.maxResults);
    closeList();
    if (!results.length) return;
    list = h('div', { class: 'ac-list', role: 'listbox' },
      results.map((r) => h('button', {
        class: 'ac-item', type: 'button', role: 'option',
        on: {
          pointerdown: (e) => e.preventDefault(), // non far perdere il focus prima del click
          click: () => choose(r.label),
        },
      }, r.label)));
    field.box.after(list);
    field.input.setAttribute('aria-expanded', 'true');
  }

  function choose(label) {
    field.setValue(label);
    ctx.set('comune', label);
    closeList();
    field.input.blur();
    cta.setEnabled(true);
    proof?.sync(label);
  }

  field.onInput((v) => {
    // se modifico il testo dopo aver scelto, la scelta non vale più
    if (selected() && v !== selected()) { ctx.set('comune', undefined); proof?.sync(null); }
    cta.setEnabled(!!selected() && v === selected());
    if (v.trim().length >= COMUNE_RULES.minChars) openList(v); else closeList();
  });
  field.onBlur(() => setTimeout(closeList, 120));
  field.input.addEventListener('focus', () => {
    const v = field.value();
    if (!selected() && v.trim().length >= COMUNE_RULES.minChars) openList(v);
  });
  cta.setEnabled(!!selected());
  proof?.sync(selected(), { animate: false });

  field.el.dataset.reveal = '';
  cta.dataset.reveal = '';

  return h('section', {},
    h('div', { class: 'stack gap-32' },
      intro(c.eyebrow, c.title),
      proof ? h('div', { class: 'stack gap-16' }, field.el, proof.el) : field.el,
      cta));
};

// "Roma (RM)" -> "Roma"
export const comuneName = (label) => (label || '').replace(/\s*\([A-Z]{2}\)\s*$/, '');
