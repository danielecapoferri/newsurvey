// Stato del survey: risposte + step già visti.
// Resta in sessionStorage così un reload non fa perdere il punto (si azzera con ?reset=1 o chiudendo la scheda).
const KEY = 'survey-proto';

function load(variant) {
  try {
    const raw = sessionStorage.getItem(`${KEY}:${variant}`);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

export function createState(variant) {
  const blank = { answers: {}, visited: {}, history: [] };
  const data = load(variant) || blank;
  const listeners = new Set();
  const persist = () => {
    try { sessionStorage.setItem(`${KEY}:${variant}`, JSON.stringify(data)); } catch {}
  };
  return {
    get answers() { return data.answers; },
    get visited() { return data.visited; },
    get history() { return data.history; },
    set(key, value) {
      if (value === undefined) delete data.answers[key]; else data.answers[key] = value;
      persist();
      listeners.forEach((fn) => fn(key, value));
    },
    get(key) { return data.answers[key]; },
    markVisited(id) { data.visited[id] = true; persist(); },
    setHistory(h) { data.history = h; persist(); },
    reset() {
      data.answers = {}; data.visited = {}; data.history = [];
      persist();
    },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
}
