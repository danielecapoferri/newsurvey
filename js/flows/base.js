// NEWSURVEY · IL FLUSSO, costruito dalla configurazione.
// Base = Figma "v0 / standard" (15836:289614). Modifiche: "v0 / standard / modifiche" (15836:295481).
// UI Immo: "v0 / immo" (15836:291748) e "v0 / immo / modifiche" (15836:297906).

import finalita from '../steps/finalita.js';
import prezzo from '../steps/prezzo.js';
import importo from '../steps/importo.js';
import comune, { comuneName } from '../steps/comune.js';
import choice from '../steps/choice.js';
import anagrafici from '../steps/anagrafici.js';
import nucleo from '../steps/nucleo.js';
import reddituali from '../steps/reddituali.js';
import aggiungi from '../steps/aggiungi.js';
import progetto from '../steps/progetto.js';
import benefici from '../steps/benefici.js';
import email from '../steps/email.js';
import intestatari from '../steps/intestatari.js';
import final from '../steps/final.js';
import finalV2 from '../steps/final-v2.js';
import { decorateImmo } from '../components/immo.js';
import { configQuery } from '../core/config.js';

export const FASI = [
  { value: 'iniziato', label: 'Ho appena iniziato', eco: 'Hai appena iniziato' },
  { value: 'visitato', label: 'Ho visitato alcuni immobili', eco: 'Hai visitato alcuni immobili' },
  { value: 'offerta', label: 'Sto per fare un’offerta', eco: 'Stai per fare un’offerta' },
  { value: 'proposta', label: 'Ho già fatto una proposta', eco: 'Hai già fatto una proposta' },
  { value: 'compromesso', label: 'Ho firmato il compromesso', eco: 'Hai firmato il compromesso' },
];

const CITY_PROOF = {
  cities: ['Torino', 'Milano', 'Roma', 'Firenze', 'Bologna', 'Venezia', 'Napoli'],
  html: 'Più di <b>50 mila</b> persone supportate qui!', // nel Figma "cercano": tenuto "supportate" (decisione 2026-12-18)
};
// UI Immo: testo del suo Figma (15836:293506), sta su una riga
const CITY_PROOF_IMMO = { ...CITY_PROOF, html: '<b>+ 50 mila</b> persone supportate qui!' };
// Anagrafici: con l'email "Agevolazioni disponibili!" sta dentro il campo data; senza email torna il box sotto (Figma, Modifica 4)
const ANAG = { eyebrow: 'Verifica agevolazioni', agevUnder: 36 };
const ANAG_CON_EMAIL = { ...ANAG, agevInline: true };
const ANAG_SENZA_EMAIL = { ...ANAG, agevSearching: 'Cerchiamo <b>agevolazioni</b> sul mutuo', agevolazioni: '<b>Agevolazioni disponibili</b> per te' };

// `weight` = quanto avanza la barra arrivando allo step. La percentuale si ricalcola da sola sul totale degli step
// presenti: nella base i pesi sommano a 100, quindi la barra è quella di sempre (7, 14, 21, 29, 37, 45, 55, 64, 74, 82, 88, 94, 100).
function withProgress(steps) {
  const total = steps.reduce((t, s) => t + s.weight, 0);
  let sum = 0;
  return steps.map((s) => { sum += s.weight; return { ...s, progress: Math.round((sum / total) * 100) }; });
}

// Costruisce il flusso dalla configurazione (js/core/config.js)
export default function buildFlow(cfg) {
  const immo = cfg.ui === 'immo';
  const modale = cfg.dati === 'modale';
  const emailAnag = cfg.dati === 'anagrafici';
  const emailFinale = cfg.dati === 'email-finale';
  const anag = emailAnag ? ANAG_CON_EMAIL : ANAG_SENZA_EMAIL;
  const conSecondo = (s) => s.get('aggiungi') === 'si';

  const steps = [
    { id: 'finalita', weight: 7, header: { back: false }, render: finalita({ speedMascot: false }) },

    // Modifica 1: prezzo e importo nello stesso step
    ...(cfg.progetto === 'insieme'
      ? [{ id: 'progetto', weight: 10, render: progetto({ pricePh: 'Inserisci prezzo o stima' }) }]
      : [{ id: 'prezzo', weight: 7, render: prezzo() }, { id: 'importo', weight: 7, render: importo() }]),

    { id: 'comune', weight: 8, render: comune({ cityProof: immo ? CITY_PROOF_IMMO : CITY_PROOF }) },
    {
      id: 'fase', weight: 8,
      render: choice({
        key: 'fase',
        eyebrow: (ctx) => (ctx.get('comune') ? `Cerchi a ${comuneName(ctx.get('comune'))}` : 'Perfetto!'),
        title: 'Come va la ricerca di casa?',
        options: FASI,
        info: { title: 'Perché lo chiediamo?', text: 'Ci permette di mostrarti le soluzioni di mutuo più adatte alla tua situazione' },
      }),
    },
    {
      id: 'tempo', weight: 8,
      // solo chi ha appena iniziato, ha visitato o sta per fare un'offerta
      when: (s) => ['iniziato', 'visitato', 'offerta'].includes(s.get('fase')),
      render: choice({
        key: 'tempo',
        eyebrow: (ctx) => FASI.find((f) => f.value === ctx.get('fase'))?.eco || '',
        title: 'Tra quanto pensi di comprare casa?',
        options: [
          { value: '0-3', label: '0-3 mesi' },
          { value: '3-6', label: '3-6 mesi' },
          { value: '6-12', label: '6-12 mesi' },
          { value: '12+', label: 'Oltre 12 mesi' },
        ],
      }),
    },

    // Modifica 2: dopo il tempo di acquisto (o dopo la fase, se il tempo non c'è)
    ...(cfg.stima === 'si' ? [{ id: 'benefici', weight: 6, render: benefici({ immo }) }] : []),

    // Modifica 5: riepilogo + modale (email compresa) al posto di anagrafici, nucleo, reddituali e 2° intestatario
    ...(modale
      ? [{ id: 'intestatari', weight: 10, render: intestatari() }]
      : [
        { id: 'anagrafici1', weight: 10, render: anagrafici({ holder: 1, ...anag, title: 'Per chi calcoliamo la rata?', email: emailAnag }) },
        // Modifica 3: email in uno step suo
        ...(cfg.dati === 'email-step' ? [{ id: 'email', weight: 6, render: email({ check: !immo }) }] : []),
        { id: 'nucleo', weight: 9, render: nucleo() },
        { id: 'reddituali1', weight: 10, render: reddituali({ holder: 1 }) },
        { id: 'aggiungi', weight: 8, render: aggiungi() },
        { id: 'anagrafici2', weight: 6, when: conSecondo, render: anagrafici({ holder: 2, ...anag, title: 'Come si chiama?' }) },
        { id: 'reddituali2', weight: 6, when: conSecondo, render: reddituali({ holder: 2 }) },
      ]),

    // Finale. Il loader c'è solo con l'email nel finale e UI non Immo (Modifica 6, conferma Daniele 2026-12-22)
    emailFinale && !immo
      ? { id: 'final', weight: 6, header: false, render: final(), onEnter: (el) => el.onEnterFinal() }
      : { id: 'final', weight: modale ? 12 : 6, render: finalV2(emailFinale ? { email: true, joint: true } : { email: false, trustpilot: true }) },
  ];

  const query = configQuery(cfg);
  return {
    // stato salvato separato per ogni configurazione (e dalle altre repo sullo stesso dominio github.io)
    id: query ? `newsurvey:${query}` : 'newsurvey',
    config: cfg,
    titleEffect: { standard: 'block', digitato: 'words', immo: 'v2' }[cfg.ui],
    headerLogo: immo ? 'esteso' : 'mutui',
    decorate: immo ? decorateImmo : undefined,
    steps: withProgress(steps),
  };
}
