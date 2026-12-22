/**
 * Digits typed or pasted from any keyboard (١٢٣ or ۱۲۳) become 123 in the field itself, before anything reads it.
 * This file is loaded first, so its listeners run first.
 */
import { latinDigits } from '../lib/format.js';

const SKIP = ['date', 'file', 'checkbox', 'radio'];

/** Rewrite the field and keep the caret. The length stays the same, digit for digit. */
function useLatinDigits(field) {
  if (!field.matches?.('input, textarea') || SKIP.includes(field.type)) return false;
  const isNumber = ['decimal', 'numeric'].includes(field.inputMode),
    value = latinDigits(field.value).replace(/٫/g, isNumber ? '.' : '٫');
  if (value === field.value) return false;
  const { selectionStart, selectionEnd } = field;
  field.value = value;
  if (document.activeElement === field) field.setSelectionRange(selectionStart, selectionEnd);
  return true;
}

// Some phone keyboards compose a word before they give it. Changing the field then would break the word.
document.addEventListener('input', (e) => e.isComposing || useLatinDigits(e.target), true);
document.addEventListener(
  'compositionend',
  (e) => {
    if (useLatinDigits(e.target)) e.target.dispatchEvent(new Event('input', { bubbles: true }));
  },
  true,
);
document.addEventListener('change', (e) => useLatinDigits(e.target), true);

/** A Saudi mobile number has 10 digits: a finger that slips cannot add an eleventh. */
document.addEventListener(
  'input',
  (e) => {
    const field = e.target;
    if (field.inputMode !== 'tel' || e.isComposing) return;
    const digits = field.value.replace(/\D/g, '');
    if (/^\s*05/.test(field.value) && digits.length > 10) field.value = digits.slice(0, 10);
  },
  true,
);
