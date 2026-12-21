# newsurvey · prototipo survey mutuo (base v0)

**Link:** https://danielecapoferri.github.io/newsurvey/ · repo: https://github.com/danielecapoferri/newsurvey (pubblica)

Base con la UI nuova dal Figma v0 ("New survey web" > sezione v0, node 15746:52491). Su questa base si accenderanno le modifiche (moduli) con un configuratore nel long press: da fare.
Le versioni precedenti (v0, v1, v1.1, v1.2, v2, v2.1, v3) restano congelate nel prototipo `../prototipo-web/` e nei loro link.

## Flusso
Finalità (senza occhiello) → Prezzo casa → Importo mutuo → Comune (box città) → Fase → Tempo (solo iniziato / visitato / offerta) → Dati anagrafici 1° (con email e "Agevolazioni disponibili!" nel campo data, sotto i 36 anni) → Nucleo → Dati reddituali 1° → Aggiungi intestatario → (2° intestatario: anagrafici + reddituali) → Finale (solo telefono + Trustpilot, senza loader).

- Ordine, condizioni, barra e testi: `js/flows/base.js`
- Step nuovi: `js/steps/prezzo.js`, `js/steps/importo.js` (regole e messaggi in `js/steps/progetto.js`)
- Header con logo che scorre con la pagina: `css/header.css` + `headerLogo` in `js/core/router.js`
- Animazioni come la v1.1 (`titleEffect: 'block'`)
- Selettore versioni: long press di 0,6 s (`js/components/version-switcher.js`)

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
