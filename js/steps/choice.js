import { h } from '../core/dom.js';
import { intro, button, selectGroup, infoPoint, AUTO_NEXT_MS } from '../components/ui.js';

// Step generico a scelta singola + Prosegui (Fase ricerca, Tempo acquisto, ...).
// Al tap su un'opzione si passa subito allo step dopo (la CTA resta per chi torna indietro).
// eyebrow può essere una funzione (ctx) => testo, per gli occhielli che usano le risposte precedenti.
export default (cfg) => (ctx) => {
  const eyebrow = typeof cfg.eyebrow === 'function' ? cfg.eyebrow(ctx) : cfg.eyebrow;
  const cta = button('Prosegui', () => ctx.next());
  const group = selectGroup({
    options: cfg.options,
    value: ctx.get(cfg.key),
    // niente CTA che si accende prima del passaggio: torna abilitata solo se l'utente rientra nello step
    onSelect: (v) => { ctx.set(cfg.key, v); setTimeout(ctx.next, AUTO_NEXT_MS); },
  });
  cta.setEnabled(ctx.get(cfg.key) != null);

  [...group.el.children].forEach((b) => (b.dataset.reveal = ''));
  const info = cfg.info ? infoPoint(cfg.info.title, cfg.info.text) : null;
  if (info) info.dataset.reveal = '';
  cta.dataset.reveal = '';

  return h('section', {},
    h('div', { class: 'stack gap-24' },
      h('div', { class: 'stack gap-32' }, intro(eyebrow, cfg.title), group.el),
      info,
      cta));
};
