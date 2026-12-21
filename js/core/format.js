// Formattazione numeri e testi
export const digits = (s) => String(s ?? '').replace(/\D/g, '');

// 200000 -> "200.000"
export const thousands = (n) => {
  const d = digits(n);
  if (!d) return '';
  return String(Number(d)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

export const toNumber = (s) => {
  const d = digits(s);
  return d ? Number(d) : null;
};

// "160.000€"
export const euro = (n) => `${thousands(Math.round(n))}€`;

// Data "GG/MM/AAAA" dalle sole cifre
export const dateMask = (d) => {
  d = digits(d).slice(0, 8);
  let out = d.slice(0, 2);
  if (d.length > 2) out += '/' + d.slice(2, 4);
  if (d.length > 4) out += '/' + d.slice(4, 8);
  return out;
};

// Normalizza per la ricerca (minuscolo, senza accenti)
export const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Telefono: "3487205487" -> "348 7205487"
export const phoneMask = (s) => {
  const d = digits(s).slice(0, 10);
  return d.length > 3 ? `${d.slice(0, 3)} ${d.slice(3)}` : d;
};

export const firstName = (s) => (s || '').trim().split(/\s+/)[0] || '';
export const capitalize = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
