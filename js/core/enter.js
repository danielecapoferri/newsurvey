// TASTO INVIO in un campo di testo.
// Da computer (e nella cornice iPhone) vale come un tocco sulla CTA della schermata o della modale: se è attiva si va avanti,
// se è spenta non succede nulla e il cursore resta nel campo. Sul telefono vero chiude la tastiera, come prima.

export function initEnterKey() {
  const desktop = () => document.documentElement.classList.contains('in-phone')
    || window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  document.addEventListener('keydown', (e) => {
    const field = e.target;
    if (e.key !== 'Enter' || e.isComposing || !field.matches?.('input.tf-input')) return;
    e.preventDefault();
    if (!desktop()) { field.blur(); return; }
    if (e.repeat) return;
    const cta = (field.closest('.fm') || field.closest('.screen'))?.querySelector('.fm-cta, .btn');
    if (!cta || cta.disabled) return;
    field.blur(); // come con un click vero: prima il campo si chiude, poi parte la CTA
    cta.click();
  });
}
