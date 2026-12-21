import { h, icon } from '../core/dom.js';
import { digits, thousands, dateMask, phoneMask } from '../core/format.js';

/**
 * Textfield del DS.
 * opts: label, placeholder, iconLeft, value, inputmode, autocomplete, type,
 *       format(raw) -> testo mostrato, suffix, withChip, enterkeyhint
 * Ritorna { el, input, value(), setValue(), setError(), setChip(), onInput(fn), onBlur(fn) }
 */
export function textField(opts = {}) {
  const inputHandlers = [];
  const blurHandlers = [];
  const input = h('input', {
    class: 'tf-input',
    type: opts.type || 'text',
    placeholder: opts.placeholder || '',
    inputmode: opts.inputmode,
    autocomplete: opts.autocomplete || 'off',
    autocapitalize: opts.autocapitalize || 'off',
    enterkeyhint: opts.enterkeyhint || 'next',
    spellcheck: false,
    'aria-label': opts.label || opts.placeholder,
  });

  const clear = h('button', {
    class: 'tf-clear', type: 'button', tabindex: -1, 'aria-label': 'Cancella',
    on: {
      pointerdown: (e) => e.preventDefault(),
      click: () => { setValue(''); emitInput(); input.focus(); },
    },
  }, icon('cross-circle'));

  const chip = opts.withChip ? h('span', { class: 'tf-chip', style: { display: 'none' } }) : null;
  const suffix = opts.suffix ? h('span', { class: 'tf-suffix' }, opts.suffix) : null;
  const left = opts.iconLeft ? icon(opts.iconLeft, 24, 'tf-icon') : null;
  const center = opts.centerSlot || input;

  const box = h('div', { class: `tf-box${left || opts.prefixSlot ? '' : ' no-icon'}${opts.boxClass ? ' ' + opts.boxClass : ''}` },
    opts.prefixSlot || left, center, suffix, chip, clear);
  box.addEventListener('pointerdown', (e) => { if (e.target === box) { e.preventDefault(); input.focus(); } });

  const feedback = h('div', { class: 'tf-feedback', role: 'alert', 'aria-live': 'polite' });
  const label = opts.label ? h('div', { class: 'label' }, opts.label) : null;
  const el = h('div', { class: 'tf' }, label, box, feedback);

  function syncHasValue() {
    el.classList.toggle('has-value', input.value.length > 0);
    if (suffix) suffix.style.display = input.value ? '' : 'none';
    if (opts.suffix) input.placeholder = input.value ? '' : (opts.placeholder || opts.suffix);
  }

  function setValue(v) {
    input.value = opts.format ? opts.format(v ?? '') : (v ?? '');
    syncHasValue();
  }

  function emitInput() {
    syncHasValue();
    inputHandlers.forEach((fn) => fn(input.value));
  }

  input.addEventListener('input', () => {
    if (opts.format) {
      const f = opts.format(input.value);
      if (f !== input.value) {
        input.value = f;
        try { input.setSelectionRange(f.length, f.length); } catch {}
      }
    }
    emitInput();
  });
  input.addEventListener('focus', () => box.classList.add('is-focus'));
  input.addEventListener('blur', () => { box.classList.remove('is-focus'); blurHandlers.forEach((fn) => fn(input.value)); });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') input.blur(); });

  let lastError = '';
  function setError(msg) {
    msg = msg || '';
    el.classList.toggle('has-error', !!msg);
    if (msg !== lastError) {
      feedback.textContent = msg;
      feedback.classList.remove('is-new');
      if (msg) { void feedback.offsetWidth; feedback.classList.add('is-new'); }
      lastError = msg;
    }
  }

  function setChip(htmlStr) {
    if (!chip) return;
    if (!htmlStr) { chip.style.display = 'none'; return; }
    chip.innerHTML = htmlStr;
    chip.style.display = '';
  }

  if (opts.value) setValue(opts.value);
  else syncHasValue();

  return {
    el, input, box,
    value: () => input.value,
    setValue,
    setError,
    hasError: () => !!lastError,
    setChip,
    onInput: (fn) => inputHandlers.push(fn),
    onBlur: (fn) => blurHandlers.push(fn),
    focus: () => input.focus(),
  };
}

/** Campo importo in euro: solo cifre, separatore delle migliaia, massimo maxDigits cifre */
export function moneyField(opts = {}) {
  const max = opts.maxDigits || 8;
  return textField({
    iconLeft: 'euro',
    inputmode: 'numeric',
    enterkeyhint: 'done',
    ...opts,
    format: (v) => thousands(digits(v).slice(0, max)),
  });
}

/** Campo data con maschera GG/MM/AAAA visibile mentre scrivi (come nel video di riferimento) */
export function dateField(opts = {}) {
  const MASK = 'GG/MM/AAAA';
  const ghostTyped = h('span', { class: 'typed' });
  const ghostRest = h('span', { class: 'rest' }, MASK);
  const ghost = h('span', { class: 'tf-ghost', 'aria-hidden': 'true' }, ghostTyped, ghostRest);
  const input = h('input', {
    class: 'tf-input', type: 'text', inputmode: 'numeric', autocomplete: 'bday',
    enterkeyhint: 'done', 'aria-label': opts.label || 'Data di nascita', maxlength: 10,
  });
  const wrap = h('div', { class: 'tf-date-wrap' }, ghost, input);

  const field = textField({ ...opts, iconLeft: 'calendar', centerSlot: wrap });
  // textField ha creato il suo input: lo sostituiamo con quello della maschera
  const handlers = { input: [], blur: [] };
  let focused = false;

  function paint() {
    const v = input.value;
    ghostTyped.textContent = v;
    ghostRest.textContent = (focused || v) ? MASK.slice(v.length) : MASK;
    field.el.classList.toggle('has-value', v.length > 0);
  }
  input.addEventListener('input', () => {
    const m = dateMask(input.value);
    input.value = m;
    try { input.setSelectionRange(m.length, m.length); } catch {}
    paint();
    handlers.input.forEach((fn) => fn(m));
  });
  input.addEventListener('focus', () => { focused = true; field.box.classList.add('is-focus'); paint(); });
  input.addEventListener('blur', () => { focused = false; field.box.classList.remove('is-focus'); paint(); handlers.blur.forEach((fn) => fn(input.value)); });
  field.box.querySelector('.tf-clear').addEventListener('click', () => {
    input.value = ''; paint(); handlers.input.forEach((fn) => fn('')); input.focus();
  });
  field.box.addEventListener('pointerdown', (e) => { if (e.target === field.box) { e.preventDefault(); input.focus(); } });

  const setValue = (v) => { input.value = dateMask(v || ''); paint(); };
  if (opts.value) setValue(opts.value); else paint();

  return {
    ...field,
    input,
    value: () => input.value,
    setValue,
    onInput: (fn) => handlers.input.push(fn),
    onBlur: (fn) => handlers.blur.push(fn),
    focus: () => input.focus(),
  };
}

/** Telefono con prefisso +39 */
export function phoneField(opts = {}) {
  const prefix = h('div', { class: 'tf-prefix' }, '+39', icon('chevron-down-20', 20));
  return textField({
    placeholder: 'Numero di telefono',
    inputmode: 'tel', type: 'tel', autocomplete: 'tel-national', enterkeyhint: 'next',
    ...opts,
    prefixSlot: prefix,
    boxClass: 'phone',
    format: (v) => phoneMask(v),
  });
}

/** Dropdown che apre un bottom sheet */
export function dropdown({ label, placeholder = 'Seleziona un’opzione', value, onOpen }) {
  const val = h('span', { class: 'dd-value' });
  const btn = h('button', { class: 'dd', type: 'button', on: { click: () => onOpen?.() } }, val, icon('chevron-down'));
  const el = h('div', { class: 'tf' }, label ? h('div', { class: 'label' }, label) : null, btn);
  const set = (v) => {
    val.textContent = v || placeholder;
    val.classList.toggle('is-placeholder', !v);
  };
  set(value);
  return { el, set };
}
