/**
 * The trips of the chosen filter and search.
 */
import { RUNNING_STATUSES } from '../config/constants.js';
import { damagedStops, isLate } from '../domain/trips.js';
import { openIssues } from '../domain/workflow.js';
import { state } from '../state/store.js';
import { searchKey } from './quick-sheet.js';
import { tripLineHtml } from './trip.js';
import { isOn } from '../domain/features.js';
import { tripOnSide } from '../domain/sections.js';

const PAGE = 25;
const isRunning = (r) => RUNNING_STATUSES.includes(r.status);

/** The owner has something to do in this trip. */
const needsOwner = (r) =>
  ['draft', 'approved', 'delivered', 'arrived'].includes(r.status) ||
  isLate(r) ||
  openIssues(r).length > 0 ||
  (isRunning(r) && ((isOn('proof') && !r.bayan) || damagedStops(r).length > 0));

/** Filters of the list: key → [label, test]. */
export const TRIP_FILTERS = {
  open: ['المفتوحة', (r) => !['closed', 'rejected', 'canceled'].includes(r.status)],
  todo: ['تحتاجك', needsOwner],
  road: ['جارية', isRunning],
  quote: ['عند العميل', (r) => r.status === 'quote'],
  closed: ['المقفلة', (r) => r.status === 'closed'],
  all: ['الكل', () => true],
};

export function tripListHtml() {
  const words = searchKey(state.q).split(/\s+/).filter(Boolean),
    test = (TRIP_FILTERS[state.tf] || TRIP_FILTERS.open)[1],
    found = (r) => {
      if (!words.length) return tripOnSide(r) && test(r);
      const text = searchKey(
        [r.id, r.customer, r.from, r.to, r.fromSite, r.toSite, r.cargo, r.bayan, r.order, r.slip].join(' '),
      ); // a search looks in all trips
      return words.every((w) => text.includes(w));
    },
    R = state.trips.filter(found).sort((a, b) => b.created - a.created),
    shown = PAGE * (1 + (state.tmore || 0));
  if (!R.length) return '<p class="soft">لا توجد رحلات هنا.</p>';
  return (
    R.slice(0, shown).map(tripLineHtml).join('') +
    (R.length > shown
      ? `<button class="wide" data-act="more" data-v="tmore">عرض المزيد (${R.length - shown})</button>`
      : '')
  );
}
