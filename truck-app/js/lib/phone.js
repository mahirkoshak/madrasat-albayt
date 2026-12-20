/**
 * Phone numbers, and the call and WhatsApp buttons.
 */
import { ICON_PATHS } from '../config/constants.js';
import { escapeHtml } from './format.js';

/** Any way of writing a number → international digits, or empty if invalid. */
export const normalizePhone = (v) => {
  let x = String(v || '')
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\D/g, '')
    .replace(/^00/, '');
  if (/^0?5\d{8}$/.test(x)) x = '966' + x.replace(/^0/, '');
  return /^[1-9]\d{9,14}$/.test(x) ? x : '';
};

/** Number as shown to people. */
export const formatPhone = (v) => {
  const x = normalizePhone(v);
  return /^9665\d{8}$/.test(x)
    ? `0${x.slice(3, 5)} ${x.slice(5, 8)} ${x.slice(8)}`
    : x
      ? '+' + x
      : String(v || '');
};

/** Inline icon. */
export const iconSvg = (k) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON_PATHS[k]}"/></svg>`;

/** Call and WhatsApp buttons for one person. */
export function contactButtonsHtml(p, name, msg, big, fake) {
  const x = normalizePhone(p);
  if (!x) return '';
  const l = (k, t) => iconSvg(k) + (big ? `<span>${t}</span>` : ''),
    n = escapeHtml(name);
  return `<span class="ct${big ? ' big' : ''}">${fake ? /* HTML */ `<button type="button" data-act="faketel" aria-label="اتصال بـ${n}">${l('tel', 'اتصال')}</button><button type="button" class="wa" data-act="faketel" aria-label="واتساب ${n}">${l('wa', 'واتساب')}</button>` : /* HTML */ `<a href="tel:+${x}" data-tel="+${x}" aria-label="اتصال بـ${n}">${l('tel', 'اتصال')}</a><a class="wa" href="https://wa.me/${x}${msg ? '?text=' + encodeURIComponent(msg) : ''}" target="_blank" rel="noopener" aria-label="واتساب ${n}">${l('wa', 'واتساب')}</a>`}</span>`;
}
