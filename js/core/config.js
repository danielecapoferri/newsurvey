// CONFIGURAZIONE DEL SURVEY: tutte le scelte che si possono accendere o spegnere, in un posto solo.
// - il pannello del long press (js/components/config-panel.js) si disegna da questo elenco
// - il flusso (js/flows/base.js) si costruisce dai valori scelti
// - l'indirizzo contiene solo ciò che è diverso dalla base: senza parametri = base v0
// La prima opzione di ogni scelta è la base. Un valore sconosciuto nell'indirizzo torna alla base.
//
// Email e modale stanno nella stessa scelta ("dati") apposta: così non possono convivere
// l'email spostata e la modale, che l'email ce l'ha già dentro (decisione Daniele 2026-12-22).
// Nel pannello la modale ha però un campo suo, No/Sì (`toggle`): accenderla spegne la scelta dell'email e viceversa.

export const OPTIONS = [
  {
    key: 'ui', label: 'UI',
    values: [
      { value: 'standard', label: 'Minimal' },
      { value: 'digitato', label: 'Chat' },
      { value: 'immo', label: 'Immo' },
    ],
  },
  {
    key: 'progetto', label: 'Prezzo casa e importo mutuo',
    values: [
      { value: 'separati', label: 'Due step' },
      { value: 'insieme', label: 'Insieme' },
    ],
  },
  {
    key: 'stima', label: 'Schermata value proof',
    values: [
      { value: 'no', label: 'No' },
      { value: 'si', label: 'Sì' },
    ],
  },
  {
    key: 'dati', label: 'Email', layout: 'auto',
    values: [
      { value: 'anagrafici', label: 'Negli anagrafici' },
      { value: 'email-step', label: 'Step a parte' },
      { value: 'email-finale', label: 'Nel finale' },
      { value: 'modale' }, // senza label: si accende dal campo qui sotto
    ],
    toggle: { value: 'modale', label: 'Dati anagrafici (+ email) come modale' },
  },
];

export const BASE = Object.fromEntries(OPTIONS.map((o) => [o.key, o.values[0].value]));

export function readConfig(params) {
  const cfg = {};
  for (const o of OPTIONS) {
    const v = params.get(o.key);
    cfg[o.key] = o.values.some((x) => x.value === v) ? v : BASE[o.key];
  }
  return cfg;
}

export const sameConfig = (a, b) => OPTIONS.every((o) => a[o.key] === b[o.key]);

/** Solo le scelte diverse dalla base, es. "ui=immo&dati=modale" ('' = base) */
export function configQuery(cfg) {
  const p = new URLSearchParams();
  for (const o of OPTIONS) if (cfg[o.key] !== BASE[o.key]) p.set(o.key, cfg[o.key]);
  return p.toString();
}
