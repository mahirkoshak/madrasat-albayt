/**
 * Monthly quota of tankers at the loading plant. What is not loaded before the month ends is lost.
 * A quota is for the whole company, or for one customer: `quotas[]` {id, n, customer}.
 */
import { DAY_MS } from '../config/constants.js';
import { state } from '../state/store.js';
import { isFuelRun } from './fuel.js';

/** When a run was filled, or 0. */
export const filledAt = (r) => r.pickup?.at || r.startAt || 0;

export const monthStart = (now = Date.now()) => new Date(new Date(now).setDate(1)).setHours(0, 0, 0, 0);
const monthEnd = (now) => {
  const d = new Date(now);
  return +new Date(d.getFullYear(), d.getMonth() + 1, 1);
};

/** Days left with today, so on the last day it is 1. */
export const daysLeftInMonth = (now = Date.now()) =>
  Math.round((monthEnd(now) - new Date(now).setHours(0, 0, 0, 0)) / DAY_MS);

/** From this many days before the end an unused quota is urgent; the more tankers are left, the earlier. */
const warnDays = (left) => Math.max(5, left * 2);

export function quotaStatus(q, now = Date.now()) {
  const runs = state.trips.filter(
      (r) =>
        isFuelRun(r) &&
        !['canceled', 'rejected'].includes(r.status) &&
        (!q.customer || r.customer === q.customer),
    ),
    used = runs.filter((r) => filledAt(r) >= monthStart(now) && filledAt(r) < monthEnd(now)).length,
    planned = runs.filter(
      (r) =>
        !filledAt(r) &&
        ['approved', 'booked', 'assigned'].includes(r.status) &&
        (r.loadDate || now) < monthEnd(now),
    ).length,
    left = Math.max(0, q.n - used),
    days = daysLeftInMonth(now);
  return {
    used,
    planned,
    left,
    days,
    over: Math.max(0, used - q.n),
    urgent: left > 0 && days <= warnDays(left),
  };
}

export const quotaName = (q) => q.customer || 'كل الشركة';
