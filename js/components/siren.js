// Sirena 🚨 ridisegnata a livelli (v2), con misure prese dall'emoji ingrandita (Figma / v1).
// Livelli: base grigia, cupola rossa traslucida svasata, fondo interno, gruppo lampada che gira
// (riflettore dietro + lente vetrosa), stella di luce sfocata, fascia rossa scura, cappello ellittico, riflessi.
// animateSiren(): la lampada fa un giro intorno all'asse verticale e torna nella posa dell'emoji.

let uid = 0;

// viewBox 100 x 131 (proporzioni dell'emoji). Asse di rotazione della lampada: x = 50
const AX = 50, LENS = { x: 39.5, y: 54, r: 27 }, REFL = { x: 70, y: 29, r: 15 };

export function sirenSVG() {
  const id = `sr${++uid}`;
  return `<svg class="siren-svg" viewBox="0 0 100 131" aria-hidden="true">
  <defs>
    <linearGradient id="${id}-dome" x1="0" x2="1">
      <stop offset="0" stop-color="#D3301F"/><stop offset=".18" stop-color="#EE4A33"/>
      <stop offset=".45" stop-color="#F65E42"/><stop offset=".78" stop-color="#EC4A33"/><stop offset="1" stop-color="#C52818"/>
    </linearGradient>
    <linearGradient id="${id}-cap" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#F7836A"/><stop offset="1" stop-color="#EE563C"/>
    </linearGradient>
    <linearGradient id="${id}-band" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#D23520" stop-opacity=".0"/><stop offset=".35" stop-color="#C02818"/><stop offset="1" stop-color="#A31A0E"/>
    </linearGradient>
    <linearGradient id="${id}-base" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#DADADA"/><stop offset=".5" stop-color="#C4C4C4"/><stop offset="1" stop-color="#959595"/>
    </linearGradient>
    <radialGradient id="${id}-lens" cx=".45" cy=".4" r=".62">
      <stop offset="0" stop-color="#FF9C88"/><stop offset=".6" stop-color="#EE5C46"/><stop offset=".92" stop-color="#C93522"/><stop offset="1" stop-color="#E9705E"/>
    </radialGradient>
    <radialGradient id="${id}-lensdark" cx=".72" cy=".72" r=".6">
      <stop offset="0" stop-color="#9E1F12" stop-opacity=".55"/><stop offset="1" stop-color="#9E1F12" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="${id}-refl" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="14" y2="66">
      <stop offset="0" stop-color="#D1402D"/><stop offset="1" stop-color="#A3200F"/>
    </linearGradient>
    <radialGradient id="${id}-cap2" cx=".4" cy=".35" r=".65">
      <stop offset="0" stop-color="#FFD3CA"/><stop offset=".6" stop-color="#F39484"/><stop offset="1" stop-color="#E26754"/>
    </radialGradient>
    <radialGradient id="${id}-core" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="${id}-glow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#FFD9CC" stop-opacity=".75"/><stop offset="1" stop-color="#FF6A4F" stop-opacity="0"/>
    </radialGradient>
    <filter id="${id}-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.2"/></filter>
    <filter id="${id}-softer" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.2"/></filter>
    <clipPath id="${id}-clip"><path d="M7 17 Q8 3 23 2.5 H77 Q92 3 93 17 L99 104 Q50 116 1 104 Z"/></clipPath>
  </defs>
  <!-- base metallica -->
  <path d="M1.5 104 L2.5 119 Q50 136 97.5 119 L98.5 104 Z" fill="url(#${id}-base)"/>
  <!-- cupola -->
  <path d="M7 17 Q8 3 23 2.5 H77 Q92 3 93 17 L99 104 Q50 116 1 104 Z" fill="url(#${id}-dome)"/>
  <g clip-path="url(#${id}-clip)">
    <!-- fondo interno -->
    <ellipse cx="50" cy="86" rx="46" ry="12" fill="#B82616" opacity=".45"/>
    <!-- lampada che gira -->
    <g class="sr-lamp">
      <g class="sr-refl-g">
        <line class="sr-arm" x1="${LENS.x}" y1="${LENS.y - 4}" x2="${REFL.x}" y2="${REFL.y + 6}" stroke="url(#${id}-refl)" stroke-width="24" stroke-linecap="round" opacity=".9"/>
        <circle class="sr-refl-cap" cx="${REFL.x}" cy="${REFL.y}" r="${REFL.r}" fill="url(#${id}-cap2)" opacity=".85"/>
      </g>
      <g class="sr-lens-g">
        <circle cx="${LENS.x}" cy="${LENS.y}" r="${LENS.r}" fill="url(#${id}-lens)" opacity=".92"/>
        <circle cx="${LENS.x + 3}" cy="${LENS.y + 3}" r="${LENS.r - 2}" fill="url(#${id}-lensdark)"/>
        <ellipse cx="${LENS.x - 9}" cy="${LENS.y - 12}" rx="7" ry="4" fill="#fff" opacity=".28" filter="url(#${id}-softer)"/>
      </g>
    </g>
    <!-- bagliore sulla cupola, segue la lente -->
    <ellipse class="sr-glow" cx="${LENS.x}" cy="${LENS.y}" rx="38" ry="34" fill="url(#${id}-glow)" opacity=".5"/>
    <!-- stella di luce sfocata (6 raggi) -->
    <g class="sr-flare" transform="translate(${LENS.x} ${LENS.y})">
      <g filter="url(#${id}-soft)" fill="#fff" opacity=".7">
        <ellipse rx="4.2" ry="33"/>
        <ellipse rx="4.2" ry="33" transform="rotate(60)"/>
        <ellipse rx="4.2" ry="33" transform="rotate(-60)"/>
      </g>
      <g filter="url(#${id}-softer)" fill="#fff" opacity=".75">
        <ellipse rx="1.8" ry="24"/>
        <ellipse rx="1.8" ry="24" transform="rotate(60)"/>
        <ellipse rx="1.8" ry="24" transform="rotate(-60)"/>
      </g>
      <circle r="16" fill="url(#${id}-core)"/>
    </g>
    <!-- fascia rossa scura in basso -->
    <path d="M0 92 Q50 104 100 92 V110 H0 Z" fill="url(#${id}-band)"/>
    <path d="M1 104 Q50 116 99 104" fill="none" stroke="#8E1709" stroke-width="1.5" opacity=".5"/>
    <!-- riflessi del vetro -->
    <path d="M9 16 Q8 55 10 92" stroke="#fff" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".1"/>
  </g>
  <!-- cappello -->
  <ellipse cx="50" cy="10" rx="41.5" ry="8.5" fill="url(#${id}-cap)"/>
  <ellipse cx="44" cy="7.5" rx="22" ry="3" fill="#fff" opacity=".22"/>
</svg>`;
}

// Un giro della lampada intorno all'asse verticale. Parte e arriva nella posa dell'emoji
// (lente a sinistra rivolta verso di noi, riflettore dietro a destra).
export const SIREN_SPIN = { delay: 380, duration: 1150 };

export function animateSiren(svg) {
  if (!svg || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const lamp = svg.querySelector('.sr-lamp');
  const lensG = svg.querySelector('.sr-lens-g');
  const reflG = svg.querySelector('.sr-refl-g');
  const arm = svg.querySelector('.sr-arm');
  const cap = svg.querySelector('.sr-refl-cap');
  const flare = svg.querySelector('.sr-flare');
  const glow = svg.querySelector('.sr-glow');
  const R = 15;                                         // raggio del giro della lente
  const th0 = Math.asin((LENS.x - AX) / R);             // posa iniziale = quella dell'emoji
  const RB = (REFL.x - AX) / -Math.sin(th0);            // il riflettore sta dalla parte opposta
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const set = (th) => {
    const x = AX + R * Math.sin(th);
    const z = Math.cos(th);                             // > 0: lente verso di noi
    const front = Math.max(0, z);
    const sx = 0.28 + 0.72 * Math.abs(z);               // lente vista di taglio quando è di lato
    lensG.setAttribute('transform', `translate(${x.toFixed(2)} ${LENS.y}) scale(${sx.toFixed(3)} 1) translate(${-LENS.x} ${-LENS.y})`);
    lensG.style.opacity = (0.5 + 0.5 * front).toFixed(3);
    const bx = AX - RB * Math.sin(th);
    const bs = 0.35 + 0.65 * Math.abs(z);
    // calotta del riflettore dalla parte opposta; il braccio collega sempre lente e calotta
    cap.setAttribute('transform', `translate(${bx.toFixed(2)} 0) scale(${bs.toFixed(3)} 1) translate(${-REFL.x} 0)`);
    arm.setAttribute('x1', x.toFixed(2));
    arm.setAttribute('x2', bx.toFixed(2));
    reflG.style.opacity = (0.5 + 0.5 * (1 - front * 0.4)).toFixed(3);
    if (z >= 0) lamp.appendChild(lensG); else lamp.appendChild(reflG); // chi è davanti si disegna sopra
    flare.setAttribute('transform', `translate(${x.toFixed(2)} ${LENS.y}) scale(${(0.35 + 0.65 * front).toFixed(3)})`);
    flare.style.opacity = Math.pow(front, 1.5).toFixed(3);
    glow.setAttribute('cx', x.toFixed(2));
    glow.style.opacity = (0.1 + 0.7 * front * front).toFixed(3);
  };
  set(th0);
  const t0 = performance.now() + SIREN_SPIN.delay;
  const tick = (now) => {
    if (!svg.isConnected) return;
    const p = Math.min(1, Math.max(0, (now - t0) / SIREN_SPIN.duration));
    set(th0 + 2 * Math.PI * ease(p));
    if (p < 1) requestAnimationFrame(tick); else set(th0);
  };
  requestAnimationFrame(tick);
}
