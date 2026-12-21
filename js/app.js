import { createState } from './core/state.js';
import { createRouter } from './core/router.js';
import { initVersionSwitcher } from './components/version-switcher.js';

// Variante scelta dall'indirizzo (?v=<nome file in js/flows/>) o dalla pagina (<html data-variant>, es. v1.1/index.html). Default: base
const params = new URLSearchParams(location.search);
const variant = (params.get('v') || document.documentElement.dataset.variant || 'base').replace(/[^a-z0-9-]/gi, '');

// la variante attiva è anche un attributo di <html>, così gli stili di una variante restano confinati
document.documentElement.dataset.variant = variant;

async function boot() {
  let flow;
  try {
    flow = (await import(`./flows/${variant}.js`)).default;
  } catch (e) {
    console.warn(`Variante "${variant}" non trovata, uso il flusso base`, e);
    flow = (await import('./flows/base.js')).default;
  }
  if (flow.styleAs) document.documentElement.dataset.variant = flow.styleAs; // es. v2.1 usa gli stili della v2
  const state = createState(flow.id);
  if (params.get('reset') === '1' || params.has('t')) {
    if (params.get('reset') === '1') state.reset();
    params.delete('reset');
    params.delete('t'); // `t` arriva dal selettore versioni: serve solo a non usare la pagina in cache
    const q = params.toString();
    history.replaceState(null, '', location.pathname + (q ? `?${q}` : ''));
  }
  const router = createRouter({ flow, state, mount: document.getElementById('app') });
  router.start();
  initVersionSwitcher(flow.id); // long press ovunque → bottom sheet per cambiare versione
  window.__survey = { flow, state, router }; // comodo per il debug da console
}

boot();
