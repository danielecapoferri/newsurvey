import { h, icon } from '../core/dom.js';

// MODALE FULL PAGE (v3, Figma 15657:31856): occupa tutta la pagina come se fosse un'altra schermata,
// ma entra dal basso ed esce verso il basso con la X, come una bottom sheet.
// Testata fissa con sfocatura, contenuto che scorre, bottone fisso in basso.
// Le bottom sheet di selezione (openSheet) si aprono sopra al modale (z-index più alto).
export function openFullModal({ title, subtitle, content, ctaLabel = 'Completa i dati', ctaDoneLabel = 'Conferma', onConfirm, onClose }) {
  const cta = h('button', { class: 'btn fm-cta', type: 'button', disabled: true, on: { click: () => { if (!cta.disabled) onConfirm?.(close); } } }, ctaLabel);
  const setCtaEnabled = (v) => { cta.disabled = !v; cta.textContent = v ? ctaDoneLabel : ctaLabel; };

  const closeBtn = h('button', { class: 'fm-close', type: 'button', 'aria-label': 'Chiudi', on: { click: () => { onClose?.(); close(); } } }, icon('close'));
  const head = h('div', { class: 'fm-head' },
    h('p', { class: 'fm-title' }, title),
    subtitle ? h('p', { class: 'fm-sub' }, subtitle) : null,
    closeBtn);
  const body = h('div', { class: 'fm-body' }, content);
  const foot = h('div', { class: 'fm-foot' }, cta);
  const el = h('div', { class: 'fm', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, head, body, foot);

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    el.classList.remove('is-open');
    document.documentElement.classList.remove('fm-lock');
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('popstate', onPop);
    setTimeout(() => el.remove(), 450);
  }
  const onKey = (e) => { if (e.key === 'Escape' && !document.querySelector('.sheet.is-open')) { onClose?.(); close(); } };
  // back del browser con il modale aperto: il router cambia step, il modale si chiude senza salvare
  const onPop = () => { onClose?.(); close(); };

  document.body.appendChild(el);
  document.documentElement.classList.add('fm-lock');
  document.addEventListener('keydown', onKey);
  window.addEventListener('popstate', onPop);
  void el.offsetHeight; // posizione di partenza, poi parte la transizione d'entrata
  el.classList.add('is-open');

  return { el, body, close, setCtaEnabled };
}
