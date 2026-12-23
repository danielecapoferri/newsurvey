# newsurvey · prototipo survey mutuo (base v0)

**Link:** https://danielecapoferri.github.io/newsurvey/ · repo: https://github.com/danielecapoferri/newsurvey (pubblica)

Un link solo, modulare: **long press** (0,6 s) su una schermata apre il pannello "Componi il survey". Il link senza parametri è la base v0.
Le versioni precedenti (v0, v1, v1.1, v1.2, v2, v2.1, v3) restano congelate nel prototipo `../prototipo-web/` e nei loro link (non sono più nel pannello).

## Moduli
La configurazione sta nel link; le scelte di base non compaiono. Un valore sconosciuto torna alla base.

| Scelta | Parametro | Valori (il primo è la base) |
|---|---|---|
| UI | `ui` | `standard` ("Minimal" nel pannello) · `digitato` ("Chat", titolo parola per parola) · `immo` (mascotte e logo esteso) |
| Prezzo casa e importo mutuo | `progetto` | `separati` (due step) · `insieme` |
| Schermata value proof | `stima` | `no` · `si` (dopo tempo, o dopo fase se tempo non c'è) |
| Email | `dati` | `anagrafici` · `email-step` · `email-finale` |
| Dati anagrafici (+ email) come modale | `dati` | No = la scelta di "Email" · Sì = `modale` |

Esempio: `?ui=immo&progetto=insieme&stima=si&dati=modale`

- "Email" e "come modale" sono due campi nel pannello ma una scelta sola (`dati`): accendere uno spegne l'altro, modale ed email altrove non possono convivere
- Loader "Preparazione stima" solo con email nel finale e UI non Immo
- La barra di avanzamento si ricalcola da sola
- Opzioni: `js/core/config.js` · flusso: `js/flows/base.js` · pannello: `js/components/config-panel.js` · UI Immo: `css/immo.css`, `js/components/immo.js`

Figma (file Survey Web): base 15836:289614, modifiche 15836:295481, Immo 15836:291748, modifiche Immo 15836:297906.

## Da tablet in su
Da 768 px il survey si vede dentro un iPhone 15 (393 x 852) centrato nello schermo, con a destra il QR per aprirlo dal telefono e, sopra, il tasto "Cambia versione" (apre lo stesso pannello del long press). Indirizzo e QR seguono la configurazione aperta. Sotto i 768 px, e sui telefoni in orizzontale, niente cornice.
File: `js/phone-frame.js`, `css/phone-frame.css`, `js/core/qr.js` (QR generato nella pagina, senza servizi esterni).

Nella cornice il survey è mostrato dentro **Chrome per iOS** (tema chiaro, indirizzo in basso):
- Indietro e avanti usano la cronologia vera della pagina e si spengono quando non c'è dove andare. Gli altri pulsanti sono solo grafica.
- Scorrendo le barre si riducono al dominio, con le regole del codice di Chrome: resistenza e poi scatto, risalita per riaprire, tocco sul dominio, mai sulle pagine corte. Con la tastiera aperta il dominio sale sopra di lei.
- Il dominio mostrato è `DOMAIN` in `js/phone-frame.js`.
- Scorrimento da iPhone: si trascina con il mouse come con il dito, con inerzia e rimbalzo elastico, anche con rotella e trackpad e dentro modali ed elenchi. File: `js/phone-scroll.js`, riutilizzabile da solo.
- Per riusare Chrome in un altro progetto: `js/phone-chrome.js`, `css/phone-chrome.css` e la funzione `h()` di `js/core/dom.js`. Istruzioni in cima al file js. La pagina nell'iframe deve stare sullo stesso sito della cornice.

Quando si scrive sale una tastiera iOS simulata (lettere, email o tastierino secondo il campo): si usa cliccando i tasti o con la tastiera del computer. Ha l'aspetto dell'ultima iOS (Liquid Glass), con misure e colori dalle immagini ufficiali Apple. File: `js/phone-keyboard.js`, `css/phone-keyboard.css`.

Con la tastiera la pagina si sposta come su iPhone (regola del codice di WebKit): il campo toccato va al centro dello spazio visibile, anche se si vedeva già, fermandosi solo in cima o in fondo alla pagina. In una modale sale tutta la schermata. Sopra i tasti c'è la barra di Chrome, dallo screen di Daniele.

Invio (tasto del computer o tasto blu della tastiera simulata) vale come un tocco sulla CTA della schermata o della modale; se la CTA è spenta il cursore resta nel campo. Sul telefono vero Invio chiude la tastiera. File: `js/core/enter.js`.

## Flusso della base
Finalità (senza occhiello) → Prezzo casa → Importo mutuo → Comune (box città) → Fase → Tempo (solo iniziato / visitato / offerta) → Dati anagrafici 1° (con email e "Agevolazioni disponibili!" nel campo data, sotto i 36 anni) → Nucleo → Dati reddituali 1° → Aggiungi intestatario → (2° intestatario: anagrafici + reddituali) → Finale (solo telefono + Trustpilot, senza loader).

- Ordine, condizioni, barra e testi: `js/flows/base.js`
- Step nuovi: `js/steps/prezzo.js`, `js/steps/importo.js` (regole e messaggi in `js/steps/progetto.js`)
- Header con logo che scorre con la pagina: `css/header.css` + `headerLogo` in `js/core/router.js`
- Animazioni come la v1.1 (`titleEffect: 'block'`)
- Animazioni di Immo: stesso movimento di Minimal, ma la mascotte resta ferma e la schermata non scorre di lato (`playIntroV2` in `js/core/motion.js`, uscita in `css/immo.css`)

## In locale
```bash
python3 serve.py
```
Poi http://localhost:8080 (`?reset=1` riparte da zero). `dev.html` carica i file separati.

## Pubblicare
```bash
python3 build.py
git add -A && git commit -m "Descrizione"
git push
```
