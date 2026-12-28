/**
 * Pure helpers: escaping, numbers, money, dates and text clean-up. No state and no DOM.
 */
import { DAY_MS } from '../config/constants.js';

/** Escape a value before it joins an HTML string. Every value that a person or a service can write must pass through this. */
export const escapeHtml = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c],
  );

/** 1234.5 → "1,235". */
export const formatInt = (v) => Math.round(v).toLocaleString('en-US');

/** U+20C1; drawn by the embedded SR font. */
const RIYAL_SIGN = '\u20C1';

/** Up to two decimals, only when needed. */
export const formatDecimal = (v) => {
  const x = Math.round(v * 100) / 100;
  return x % 1
    ? x.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    : formatInt(x);
};

/** Money as plain text with the riyal sign (toasts, alerts). */
export const moneyText = (v) => `\u2066${RIYAL_SIGN}\u00A0${formatDecimal(v)}\u2069`;

/** Money as HTML from a ready-made text. */
const moneyHtml = (v, t) => `<span class="num" dir="ltr">${v < 0 ? '−' : ''}${RIYAL_SIGN}&nbsp;${t}</span>`;

/** Money as HTML, rounded to the riyal. */
export const money = (v) => moneyHtml(v, formatInt(Math.abs(v)));

/** Money as HTML with halalas. */
export const moneyExact = (v) => moneyHtml(v, formatDecimal(Math.abs(v)));

/** Arabic and Urdu digits → Latin digits. */
export const latinDigits = (v) => String(v ?? '').replace(/[٠-٩۰-۹]/g, (d) => d.charCodeAt(0) & 15);

/**
 * Read a number typed with Arabic or Latin digits; never negative or NaN.
 * The number pad of a phone may offer a comma as its decimal sign: 1,79 is 1.79, while 1,790 is a thousand.
 */
export const parseNumber = (v) => {
  const x = parseFloat(
    latinDigits(v)
      .replace(/٫/g, '.')
      .replace(/^(\s*\d+)[,،](\d{1,2})\s*$/, '$1.$2')
      .replace(/[,،٬]/g, ''),
  );
  return isFinite(x) ? Math.max(0, x) : 0;
};

/** Day, month and time. */
export const formatDateTime = (t) =>
  new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  }).format(t);

/** Day and month. */
export const formatDate = (t) =>
  new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
    day: 'numeric',
    month: 'short',
  }).format(t);

/** Number of days in correct Arabic grammar. */
export const daysText = (n) =>
  n <= 0 ? 'اليوم' : n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n <= 10 ? n + ' أيام' : n + ' يومًا';

/** A number with its noun in correct Arabic grammar: one, two, 3 to 10, and more. */
export const countText = (n, one, two, few, many) =>
  n === 1 ? one : n === 2 ? two : n > 2 && n <= 10 ? `${n} ${few}` : `${n} ${many}`;

/** Number of invoices. */
export const invoiceCountText = (n) => countText(n, 'فاتورة واحدة', 'فاتورتان', 'فواتير', 'فاتورة');

/** Months as years and months in words. */
export const monthsText = (n) => {
  const years = Math.floor(n / 12),
    months = n % 12;
  return [
    years && countText(years, 'سنة', 'سنتين', 'سنوات', 'سنة'),
    months && countText(months, years ? 'شهر' : 'شهر واحد', 'شهرين', 'أشهر', 'شهرًا'),
  ]
    .filter(Boolean)
    .join(' و');
};

/** Name of the month that comes after n months. */
export const formatMonth = (n) => {
  const now = new Date();
  return new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', { month: 'long', year: 'numeric' }).format(
    new Date(now.getFullYear(), now.getMonth() + n, 1),
  );
};

/** SVG text → data URL. */
export const svgDataUrl = (s) => 'data:image/svg+xml,' + encodeURIComponent(s);

/** Values → Map of how often each occurs. */
export const countValues = (L) => {
  const n = new Map();
  for (const x of L) if (x) n.set(x, (n.get(x) || 0) + 1);
  return n;
};

/** Number of hours in correct Arabic grammar. */
export const hoursText = (h) => {
  h = Math.floor(h);
  return h < 1
    ? 'أقل من ساعة'
    : h === 1
      ? 'ساعة'
      : h === 2
        ? 'ساعتين'
        : formatInt(h) + (h < 11 ? ' ساعات' : ' ساعة');
};

/** How long something has lasted: hours at first, days after two days. */
export const lastedText = (h) => (h < 48 ? hoursText(h) : daysText(Math.floor(h / 24)));

/** Timestamp → YYYY-MM-DD in local time. */
export const isoDate = (t) => {
  const y = new Date(t);
  return `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
};

/** Date and time as a datetime-local field holds them, in the clock of this device. */
export const localDateTime = (t) =>
  new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

/** The Hijri date that matches a Gregorian one. */
export const hijriText = (v) => {
  const d = new Date(v + 'T12:00');
  return isNaN(d)
    ? ''
    : 'يوافق ' +
        new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura-nu-latn', {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }).format(d);
};

/** Like isoDate, but empty for no date. */
export const isoDateOrEmpty = (t) => (t ? isoDate(t) : '');

/** Number of trips in correct Arabic grammar. */
export const tripCountText = (n) => countText(n, 'رحلة واحدة', 'رحلتان', 'رحلات', 'رحلة');

/** Untrusted text (AI or invoice) → short plain text without control characters or tags. */
export const cleanText = (v, n = 60) =>
  typeof v === 'string' || typeof v === 'number'
    ? String(v)
        .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, n)
    : '';

/** Untrusted number → number inside a range, or null. */
export const numberInRange = (v, a, b) => {
  const x = typeof v === 'number' ? v : typeof v === 'string' && /[\d٠-٩]/.test(v) ? parseNumber(v) : NaN;
  return isFinite(x) && x >= a && x <= b ? x : null;
};

/** YYYY-MM-DD within about a year of today → timestamp, or 0. */
export const parseDay = (v) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return 0;
  const t = +new Date(v + 'T12:00');
  return t > Date.now() - 400 * DAY_MS && t < Date.now() + 400 * DAY_MS ? t : 0;
};

/** Arabic text folded for comparison. */
export const normalizeText = (v) =>
  cleanText(v, 80)
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ًٌٍَُِّْ]/g, '')
    .toLowerCase();

/** Loose Arabic text match. */
export const textMatches = (a, q) => !q || normalizeText(a).includes(normalizeText(q));

/** Round, treating no value as 0. */
export const roundOrZero = (v) => Math.round(v || 0);

/** Like isoDate, but null for no date. */
export const isoDateOrNull = (t) => (t ? isoDate(t) : null);
