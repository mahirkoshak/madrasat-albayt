/**
 * Phone numbers, and the call and WhatsApp buttons.
 */
import { ICON_PATHS } from '../config/constants.js';
import { escapeHtml, latinDigits } from './format.js';

/** Shown when a number is not accepted. */
export const PHONE_HELP = 'الجوال السعودي 10 أرقام تبدأ بـ 05. ولغير السعودي ابدأ بـ + ورمز الدولة';

/**
 * Any way of writing a mobile number → international digits, or empty if invalid.
 * A Saudi number is 05 and 8 more digits, also when written as +966 5… or without the 0.
 * Any other country needs + or 00 before its code.
 */
export const normalizePhone = (v) => {
  const typed = latinDigits(v).trim(),
    digits = typed.replace(/\D/g, ''),
    international = /^(\+|00)/.test(typed),
    x = digits.replace(/^00/, ''),
    saudi = x.match(/^(?:9660?|0)?(5\d{8})$/);
  if (saudi) return '966' + saudi[1];
  if (/^966/.test(x)) return '';
  return (international && /^[1-9]\d{7,14}$/.test(x)) || /^(971|973|974|965|968|962)\d{8,9}$/.test(x)
    ? x
    : '';
};

/** The number as it is kept: 05xxxxxxxx for a Saudi one, else what was typed. */
export const tidyPhone = (v) => {
  const x = normalizePhone(v);
  return /^9665/.test(x) ? '0' + x.slice(3) : x ? '+' + x : String(v ?? '').trim();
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
