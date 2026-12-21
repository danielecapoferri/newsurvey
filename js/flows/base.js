// NEWSURVEY · FLUSSO BASE (Figma v0, sezione 15746:52491 nella pagina "New survey web").
// È la base su cui si accenderanno le modifiche (moduli): ordine degli step, condizioni (`when`),
// avanzamento della barra (`progress`, in %) e testi (passati alle factory).
// Animazioni come la v1.1 (titolo intero, `titleEffect: 'block'`). Header con logo che scorre con la pagina.

import finalita from '../steps/finalita.js';
import prezzo from '../steps/prezzo.js';
import importo from '../steps/importo.js';
import comune, { comuneName } from '../steps/comune.js';
import choice from '../steps/choice.js';
import anagrafici from '../steps/anagrafici.js';
import nucleo from '../steps/nucleo.js';
import reddituali from '../steps/reddituali.js';
import aggiungi from '../steps/aggiungi.js';
import finalV2 from '../steps/final-v2.js';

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
const ANAG = { eyebrow: 'Verifica agevolazioni', agevUnder: 36, agevInline: true };

// Barra (%): passi regolari fino al finale (100). Chi salta il tempo di acquisto passa da fase a anagrafici.
export const steps = [
  { id: 'finalita', progress: 7, header: { back: false }, render: finalita({ speedMascot: false }) }, // Figma v0: occhiello "Simulazione gratuita", banner senza mascotte,
  { id: 'prezzo', progress: 14, render: prezzo() },
  { id: 'importo', progress: 21, render: importo() },
  { id: 'comune', progress: 29, render: comune({ cityProof: CITY_PROOF }) },
  {
    id: 'fase', progress: 37,
    render: choice({
      key: 'fase',
      eyebrow: (ctx) => (ctx.get('comune') ? `Cerchi a ${comuneName(ctx.get('comune'))}` : 'Perfetto!'),
      title: 'Come va la ricerca di casa?',
      options: FASI,
      info: { title: 'Perché lo chiediamo?', text: 'Ci permette di mostrarti le soluzioni di mutuo più adatte alla tua situazione' },
    }),
  },
  {
    id: 'tempo', progress: 45,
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
  { id: 'anagrafici1', progress: 55, render: anagrafici({ holder: 1, ...ANAG, title: 'Per chi calcoliamo la rata?', email: true }) },
  { id: 'nucleo', progress: 64, render: nucleo() },
  { id: 'reddituali1', progress: 74, render: reddituali({ holder: 1 }) },
  { id: 'aggiungi', progress: 82, render: aggiungi() },
  { id: 'anagrafici2', progress: 88, when: (s) => s.get('aggiungi') === 'si', render: anagrafici({ holder: 2, ...ANAG, title: 'Come si chiama?' }) },
  { id: 'reddituali2', progress: 94, when: (s) => s.get('aggiungi') === 'si', render: reddituali({ holder: 2 }) },
  // finale come pagina normale (niente loader): solo telefono + Trustpilot, consensi, "Prosegui"
  { id: 'final', progress: 100, render: finalV2({ email: false, trustpilot: true }) },
];

// id proprio: lo stato salvato non si mescola con quello delle altre repo sullo stesso dominio github.io
export default { id: 'newsurvey', name: 'Newsurvey (base v0)', titleEffect: 'block', headerLogo: true, steps };
