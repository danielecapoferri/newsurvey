import { h, icon, CHECK_SVG } from '../core/dom.js';

/** Intro dello step: occhiello + titolo (animati da core/motion.js) */
export const intro = (eyebrow, title) =>
  h('div', { class: 'intro' },
    eyebrow ? h('p', { class: 'eyebrow', 'data-eyebrow': '' }, eyebrow) : null,
    h('h1', { class: 'title', 'data-title': '' }, title));

// Pausa tra il tap su una selezione e il passaggio automatico allo step dopo (si vede la scelta evidenziata)
export const AUTO_NEXT_MS = 240;

/** Bottone primario "Prosegui" */
export function button(text = 'Prosegui', onClick) {
  const b = h('button', { class: 'btn', type: 'button', disabled: true, on: { click: () => !b.disabled && onClick?.() } }, text);
  b.setEnabled = (v) => { b.disabled = !v; };
  return b;
}

/**
 * Gruppo di selezioni (DS "Only label").
 * options: [{ value, label, disabled }]
 * layout: 'column' | 'row'
 */
export function selectGroup({ options, value, layout = 'column', gap = layout === 'row' ? 8 : 12, center = layout === 'row', onSelect }) {
  const el = h('div', { class: layout === 'row' ? `sel-row${gap === 12 ? ' gap-12' : ''}` : `stack gap-${gap}`, role: 'radiogroup' });
  let current = value;
  const items = options.map((o) => {
    const b = h('button', {
      class: `sel${center ? ' is-center' : ''}`,
      type: 'button', role: 'radio',
      'aria-checked': String(o.value === current),
      'aria-disabled': o.disabled ? 'true' : null,
      on: {
        click: () => {
          if (o.disabled) return;
          set(o.value);
          onSelect?.(o.value, o);
        },
      },
    }, o.label);
    b.dataset.value = o.value;
    return b;
  });
  el.append(...items);
  function set(v) {
    current = v;
    items.forEach((b) => {
      const on = b.dataset.value === String(v);
      b.classList.toggle('is-selected', on);
      b.setAttribute('aria-checked', String(on));
    });
  }
  set(current);
  return { el, set, get: () => current };
}

/**
 * Banner/toast a due toni (azzurro / grigio) che anima il passaggio da uno stato all'altro:
 * il colore sfuma, l'icona cambia con un piccolo pop, il testo vecchio esce e il nuovo entra.
 */
export function banner() {
  const iconBox = h('span', { class: 'banner-icon' });
  const text = h('div', { class: 'banner-text' });
  const el = h('div', { class: 'banner', role: 'status', 'aria-live': 'polite' }, iconBox, text);
  let key = null;

  function set({ tone, iconName, html }, { animate = true } = {}) {
    const k = `${tone}|${iconName}|${html}`;
    if (k === key) return;
    const firstPaint = key === null || !animate;
    const prevIcon = iconBox.dataset.icon;
    const prevHtml = text.lastElementChild?.innerHTML;
    key = k;
    el.classList.toggle('tone-blue', tone === 'blue');
    el.classList.toggle('tone-grey', tone === 'grey');

    // icona
    if (prevIcon !== iconName) {
      // un cambio nuovo chiude subito quelli ancora in corso: mai più di due icone/testi insieme
      iconBox.querySelectorAll('img.icon-swap-out').forEach((n) => n.remove());
      const oldImg = iconBox.querySelector('img:not(.icon-swap-out)');
      const img = icon(iconName);
      if (!firstPaint) {
        img.classList.add('icon-swap-in');
        if (oldImg) { oldImg.classList.remove('icon-swap-in'); oldImg.classList.add('icon-swap-out'); oldImg.addEventListener('animationend', () => oldImg.remove(), { once: true }); }
      } else if (oldImg) oldImg.remove();
      iconBox.appendChild(img);
      iconBox.dataset.icon = iconName;
    }

    // testo: se cambia solo il contenuto (es. le cifre mentre scrivi) e non il tipo di hint, nessuna animazione
    // "tipo" = messaggio senza cifre: "Tassi più elevati oltre i 160.000€" e "...170.000€" sono lo stesso tipo
    const kindOf = (s) => (s || '').replace(/[\d.,€%\s]+/g, '');
    const sameKind = !firstPaint && prevIcon === iconName && kindOf(prevHtml) === kindOf(html);
    if (sameKind) {
      text.querySelectorAll('.is-leaving').forEach((n) => n.remove());
      const cur = text.lastElementChild;
      if (cur) { cur.innerHTML = html; return; }
    }
    const span = h('span', { html });
    text.querySelectorAll('.is-leaving').forEach((n) => n.remove());
    const old = [...text.children];
    if (firstPaint) {
      text.replaceChildren(span);
    } else {
      old.forEach((o) => {
        // tolgo la classe d'entrata: altrimenti nel CSS vince su swap-out e il vecchio testo resta visibile (bug dal 2° cambio in poi)
        o.classList.remove('swap-in');
        o.classList.add('is-leaving', 'swap-out');
        o.addEventListener('animationend', () => o.remove(), { once: true });
        setTimeout(() => o.remove(), 200);
      });
      span.classList.add('swap-in');
      text.appendChild(span);
    }
  }
  return { el, set };
}

/** Info point "Perché lo chiediamo?" */
export const infoPoint = (title, body) =>
  h('div', { class: 'info' }, h('p', { class: 'info-title' }, title), h('p', {}, body));

/** Info point con lista e icone */
export const infoList = (title, items) =>
  h('div', { class: 'info is-list' },
    h('p', { class: 'info-title' }, title),
    h('div', { class: 'stack gap-8' }, items.map(([ic, txt]) => h('div', { class: 'info-item' }, icon(ic, 20), h('span', {}, txt)))));

/** Checkbox del DS */
export function checkbox({ html, checked = false, onChange }) {
  const box = h('span', { class: 'check-box', html: CHECK_SVG });
  const el = h('button', { class: `check${checked ? ' is-checked' : ''}`, type: 'button', role: 'checkbox', 'aria-checked': String(checked) },
    box, h('span', { class: 'check-text', html }));
  el.addEventListener('click', (e) => {
    if (e.target.closest('a')) return;
    checked = !checked;
    el.classList.toggle('is-checked', checked);
    el.setAttribute('aria-checked', String(checked));
    onChange?.(checked);
  });
  return { el, get: () => checked };
}

/** Bottom sheet di selezione (equivalente web dei bottom sheet dell'app) */
export function openSheet({ title, options, value, onSelect }) {
  const overlay = h('div', { class: 'sheet-overlay' });
  const close = () => {
    overlay.classList.remove('is-open');
    sheet.classList.remove('is-open');
    document.removeEventListener('keydown', onKey);
    setTimeout(() => { overlay.remove(); sheet.remove(); }, 450);
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  overlay.addEventListener('click', close);

  const group = selectGroup({
    options, value, gap: 16,
    onSelect: (v, o) => { onSelect?.(v, o); setTimeout(close, 180); },
  });
  group.el.classList.add('sheet-list');

  const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
    h('div', { class: 'sheet-head' },
      h('p', { class: 'sheet-title' }, title),
      h('button', { class: 'sheet-close', type: 'button', 'aria-label': 'Chiudi', on: { click: close } }, icon('close'))),
    h('div', { class: 'sheet-body' },
      h('p', { class: 'label' }, 'Seleziona un’opzione'),
      group.el));

  document.body.append(overlay, sheet);
  document.addEventListener('keydown', onKey);
  void sheet.offsetHeight; // forza il layout così la transizione parte
  overlay.classList.add('is-open'); sheet.classList.add('is-open');
  return { close };
}
