import { createState } from './core/state.js';
import { createRouter } from './core/router.js';
import { readConfig } from './core/config.js';
import buildFlow from './flows/base.js';
import { initConfigPanel } from './components/config-panel.js';
import { initEnterKey } from './core/enter.js';
import { needsFrame, showPhone, watchBreakpoint } from './phone-frame.js';

function startSurvey() {
  // La configurazione arriva dall'indirizzo (es. ?ui=immo&dati=modale). Senza parametri: base v0.
  const params = new URLSearchParams(location.search);
  const config = readConfig(params);
  const flow = buildFlow(config);
  document.documentElement.dataset.ui = config.ui; // gli stili di Immo stanno sotto html[data-ui="immo"]

  const state = createState(flow.id);
  if (params.has('reset') || params.has('t')) {
    if (params.get('reset') === '1') state.reset();
    params.delete('reset');
    params.delete('t'); // `t` arriva dal pannello: serve solo a non usare la pagina in cache
    const q = params.toString();
    history.replaceState(null, '', location.pathname + (q ? `?${q}` : ''));
  }
  const router = createRouter({ flow, state, mount: document.getElementById('app') });
  router.start();
  initEnterKey(); // Invio = CTA (da computer)
  const openPanel = initConfigPanel(config); // long press ovunque → pannello per comporre il survey
  window.__survey = { flow, state, router, openPanel }; // comodo per il debug da console
}

watchBreakpoint();
if (needsFrame()) showPhone(document.getElementById('app')); // da tablet in su: il survey dentro un iPhone 15
else startSurvey();
