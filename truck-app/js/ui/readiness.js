/**
 * Showing who may go on a trip: lists where the unfit cannot be chosen, and the checks of the chosen ones.
 */
import { readiness } from '../domain/readiness.js';
import { escapeHtml } from '../lib/format.js';

const GROUPS = [
  ['ready', 'جاهزة'],
  ['busy', 'في رحلة، للحجز فقط'],
  ['no', 'غير متاحة'],
];

/** items: [{ value, label, group, reason }]. The unfit are listed with the reason, and cannot be chosen. */
export function readyOptionsHtml(items, chosen) {
  return GROUPS.map(([key, title]) => {
    const L = items.filter((x) => x.group === key);
    return L.length
      ? `<optgroup label="${title}">${L.map(
          (x) =>
            `<option value="${escapeHtml(x.value)}"${x.value === chosen ? ' selected' : ''}${key === 'no' ? ' disabled' : ''}>${escapeHtml(x.label)}${x.reason ? `، ${escapeHtml(x.reason)}` : ''}</option>`,
        ).join('')}</optgroup>`
      : '';
  }).join('');
}

/** One check as an item of the list. */
export const checkItem = (c, label) => ({
  value: c.x.id,
  label,
  group: readiness(c),
  reason: c.stop[0],
});

/** The chosen ones: what is valid, what stops them and what was never recorded. */
export const checksHtml = (checks) =>
  checks.length
    ? /* HTML */ `<ul class="checks" aria-live="polite">
        ${checks
          .map((c) => {
            const lines = [
              c.stop.length && `<span class="bad">${escapeHtml(c.stop.join('، '))}</span>`,
              c.valid.length && `<span class="good">سليم: ${escapeHtml(c.valid.join('، '))}</span>`,
              c.unknown.length && `<span class="soft">غير مسجّل: ${escapeHtml(c.unknown.join('، '))}</span>`,
            ].filter(Boolean);
            return lines.length
              ? `<li class="${c.stop.length ? 'no' : c.unknown.length ? 'half' : 'yes'}"><b>${escapeHtml(c.x.name)}</b>${lines.join('')}</li>`
              : '';
          })
          .join('')}
      </ul>`
    : '';
