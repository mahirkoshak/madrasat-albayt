/**
 * Showing who may go on a trip: lists with the ready ones first, and the checks of the chosen ones.
 */
import { readiness } from '../domain/readiness.js';
import { requestButtonHtml } from './requests.js';
import { isAccepted } from './settle.js';
import { escapeHtml } from '../lib/format.js';

const GROUPS = [
  ['ready', 'جاهزة'],
  ['busy', 'في رحلة، للحجز فقط'],
  ['no', 'تحتاج إلى مراجعة'],
  ['closed', 'لا يمكن اختيارها'],
];

/** items: [{ value, label, group, reason }]. Only what is 'closed' (busy, or no fitting trailer) cannot be chosen. */
export function readyOptionsHtml(items, chosen) {
  return GROUPS.map(([key, title]) => {
    const L = items.filter((x) => x.group === key);
    return L.length
      ? `<optgroup label="${title}">${L.map(
          (x) =>
            `<option value="${escapeHtml(x.value)}"${x.value === chosen ? ' selected' : ''}${key === 'closed' ? ' disabled' : ''}>${escapeHtml(x.label)}${x.reason ? `، ${escapeHtml(x.reason)}` : ''}</option>`,
        ).join('')}</optgroup>`
      : '';
  }).join('');
}

/** Busy on another trip, so it cannot be taken. */
export const busyItem = (c, label) => ({ ...checkItem(c, label), group: 'closed', reason: 'في رحلة أخرى' });

/** One check as an item of the list. */
export const checkItem = (c, label) => ({
  value: c.x.id,
  label,
  group: readiness(c),
  reason: c.stop[0],
});

/** The chosen ones: what is valid, what stops them and what was never recorded. */
export const checksHtml = (checks, form = '') =>
  checks.length
    ? /* HTML */ `<ul class="checks" aria-live="polite">
        ${checks
          .map((c) => {
            const lines = [
              ...c.issues.map(
                (i) =>
                  `<span class="bad">${escapeHtml(i.text)}${isAccepted(form, c, i) ? '، على مسؤوليتك' : ''}</span>`,
              ),
              c.valid.length && `<span class="good">سليم: ${escapeHtml(c.valid.join('، '))}</span>`,
              c.soon.length && `<span class="soon">تنتهي قريبًا: ${escapeHtml(c.soon.join('، '))}</span>`,
              c.unknown.length && `<span class="soft">غير مسجّل: ${escapeHtml(c.unknown.join('، '))}</span>`,
            ].filter(Boolean);
            return lines.length
              ? `<li class="${c.stop.length ? 'no' : c.unknown.length || c.soon.length ? 'half' : 'yes'}"><b>${escapeHtml(c.x.name)}</b>${lines.join('')}${requestButtonHtml(c.x, c.asked)}</li>`
              : '';
          })
          .join('')}
      </ul>`
    : '';
