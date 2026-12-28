/**
 * Small DOM helpers and form building blocks.
 */
import { escapeHtml } from './format.js';
import { toast } from '../ui/toast.js';

/** querySelector shortcut. */
export const $ = (s, r = document) => r.querySelector(s);

/** [[value, label]] → <option> list. */
export const optionsHtml = (a, v) =>
  a
    .map(
      ([k, l]) => `<option value="${escapeHtml(k)}"${k === v ? ' selected' : ''}>${escapeHtml(l)}</option>`,
    )
    .join('');

/** A labelled text input. */
export const fieldHtml = (id, l, v, x = '') =>
  `<label>${l}<input id="${id}" value="${escapeHtml(v)}" ${x}></label>`;

/** What every field that holds riyals has: the number pad, and the riyal sign that css/base.css draws in it. */
export const MONEY = 'inputmode="decimal" autocomplete="off" data-money';

/** A labelled field for an amount. */
export const moneyField = (id, l, v, x = '') => fieldHtml(id, l, v, `${MONEY} ${x}`);

/** Image file → JPEG blob for the AI. */
export const imageToBlob = (f, M = 1500) =>
  new Promise((y, n) => {
    const u = URL.createObjectURL(f),
      i = new Image();
    i.onload = () => {
      const s = Math.min(1, M / Math.max(i.width, i.height)),
        c = document.createElement('canvas');
      c.width = i.width * s;
      c.height = i.height * s;
      c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u);
      c.toBlob((b) => (b ? y(b) : n()), 'image/jpeg', 0.85);
    };
    i.onerror = () =>
      n({
        code: 'img',
      });
    i.src = u;
  });

/** Set an input or select, adding the option if it is missing. */
export const setFieldValue = (id, v) => {
  const q = $('#' + id);
  if (!v || !q) return;
  if (q.tagName === 'SELECT' && ![...q.options].some((o) => o.value === v)) q.add(new Option(v, v), 1);
  q.value = v;
  clearFieldError(q);
};

/** Image file → small JPEG data URL, to fit browser storage. */
export function shrinkImage(file, cb, M = 520, Q = 0.6) {
  const u = URL.createObjectURL(file),
    i = new Image();
  i.onload = () => {
    const s = Math.min(1, M / Math.max(i.width, i.height)),
      c = document.createElement('canvas');
    c.width = i.width * s;
    c.height = i.height * s;
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
    URL.revokeObjectURL(u);
    cb(c.toDataURL('image/jpeg', Q));
  };
  i.onerror = () => toast('تعذّرت قراءة الصورة، جرّب صورة أخرى');
  i.src = u;
}

/** Copy text and tell the user. */
export const copyText = (m, ok) =>
  navigator.clipboard?.writeText(m).then(
    () => (toast(ok), true),
    () => (toast('منع المتصفح النسخ'), false),
  );

/** The option made by "other city / new customer". */
export const customOption = (t) =>
  [...t.closest('label').querySelector('select').options].find((o) => o.dataset.o);

/** Remove the red message of a field. */
export const clearFieldError = (t) => {
  t.removeAttribute('aria-invalid');
  t.closest('label')?.querySelector('.err')?.remove();
};
