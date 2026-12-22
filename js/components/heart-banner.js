import { h, asset } from '../core/dom.js';

// Banner "Più di 500k persone supportate" con la mascotte e i cuoricini (UI Immo, Figma 15836:298324).
// Mascotte con i cuori: layer del Figma (istanza "Mascotte Immo" 15559:69960), posizioni in % del riquadro 100x100.
// [file, inset, { inner: inset del wrapper interno, blend, mask: posizione della maschera }]
const MASK = 'assets/img/mascotte-cuori/vector.svg';
const LAYERS = [
  ['group', '64.85% 50.21% 17.81% 35.3%'],
  ['group1', '64.87% 30.95% 17.79% 52.2%'],
  ['group2', '65.55% 41.33% 29.06% 52.9%', { blend: 'darken' }],
  ['group3', '65.14% 50.98% 18.47% 42.76%', { blend: 'darken' }],
  ['group4', '46.84% 61.4% 42.28% 33.66%', { inner: '-28.46% -62.7% -28.45% -62.7%' }],
  ['group5', '18.77% 25.8% 31.89% 31.68%', { inner: '-1.93% -2.24%' }],
  ['vector1', '49.02% 28.29% 40.89% 48.03%', { blend: 'multiply', mask: '-17.367px -31.233px' }],
  ['vector2', '44% 48.87% 50.64% 45.72%', { blend: 'multiply', mask: '-15.053px -26.215px' }],
  ['vector3', '36.98% 55.48% 34.06% 28.51%', { blend: 'multiply', mask: '2.155px -19.2px' }],
  ['vector4', '54.74% 62.77% 39.65% 32.59%', { blend: 'darken' }],
  ['group6', '49.05% 30.88% 45.49% 55.75%', { inner: '-56.66% -23.13% -56.65% -23.16%' }],
  ['vector5', '47.01% 29.41% 48.14% 66.64%', { blend: 'darken' }],
  ['vector6', '44.38% 32.79% 47.42% 62.5%'],
  ['vector7', '43.88% 31.56% 48.38% 65.44%'],
  ['group7', '43.11% 31.33% 44.79% 45.3%'],
  ['group8', '29.89% 55.5% 50.24% 24.85%'],
  ['vector8', '44.76% 62.39% 50.51% 34.56%', { blend: 'multiply' }],
  ['vector9', '44.5% 63.36% 51.7% 31.21%', { inner: '-7.85% -5.49%' }],
  ['group9', '45.76% 61.97% 44.67% 30.59%'],
  ['vector10', '48.13% 62.38% 50.51% 36.76%'],
  ['vector11', '48.32% 63.38% 50.79% 36.04%', { inner: '-33.39% -51.09% -33.38% -51.1%' }],
  ['vector12', '48.05% 63.58% 49.17% 32.5%', { inner: '-9.91% -7.06% -9.34% -3.27%' }],
  ['vector13', '49.66% 63.11% 46.24% 33%'],
  ['vector14', '48.25% 66.29% 48.85% 31.87%'],
  ['vector15', '46.15% 62.22% 44.67% 33.17%', { blend: 'darken' }],
];

function mascotte() {
  const layers = LAYERS.map(([file, inset, o = {}]) => {
    const img = h('img', { src: asset(`assets/img/mascotte-cuori/${file}.svg`), alt: '', draggable: false });
    const el = h('div', { class: `sp-l${o.blend ? ` is-${o.blend}` : ''}${o.mask ? ' is-masked' : ''}`, style: { inset } },
      o.inner ? h('div', { class: 'sp-in', style: { inset: o.inner } }, img) : img);
    if (o.mask) {
      const url = `url("${asset(MASK)}")`;
      el.style.webkitMaskImage = url; el.style.maskImage = url;
      el.style.webkitMaskPosition = o.mask; el.style.maskPosition = o.mask;
    }
    return el;
  });
  return h('div', { class: 'sp-immo', 'aria-hidden': 'true' }, h('div', { class: 'sp-immo-m' }, layers));
}

const hearts = () =>
  h('div', { class: 'sp-hearts', 'aria-hidden': 'true' },
    ['a', 'b', 'c', 'd', 'e'].map((k) => h('img', { class: `sp-heart ${k}`, src: asset(`assets/img/cuori/${k}.svg`), alt: '', draggable: false })));

export const heartBanner = (title, text) =>
  h('div', { class: 'sp-banner' }, hearts(), mascotte(),
    h('div', {}, h('p', { class: 'sp-title' }, title), h('p', { class: 'sp-text' }, text)));
