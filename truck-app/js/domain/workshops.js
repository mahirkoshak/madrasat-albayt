/**
 * What each workshop takes, and what a job usually costs. Most of their invoices are written by hand,
 * so the only check is a comparison with the earlier ones.
 */
import { DAY_MS } from '../config/constants.js';
import { nameKey } from '../lib/arabic.js';
import { state } from '../state/store.js';

/** A price is worth a question from this ratio to the usual one. */
const HIGH_RATIO = 1.3;
const MIN_EARLIER = 2;

/** Kinds of expenses that name a workshop and a job. */
export const WORKSHOP_KINDS = ['صيانة', 'كفرات'];

const median = (L) => {
  const s = [...L].sort((a, b) => a - b),
    m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Earlier invoices of the same job, in any workshop. */
const sameJob = (e) =>
  nameKey(e.job)
    ? state.exps.filter(
        (x) => x.id !== e.id && x.at <= (e.at || Date.now()) && nameKey(x.job) === nameKey(e.job),
      )
    : [];

/** { usual, ratio } when an amount is clearly above what the job cost before, else null. */
export function highPrice(e) {
  const earlier = sameJob(e);
  if (!(e.amount > 0) || earlier.length < MIN_EARLIER) return null;
  const usual = median(earlier.map((x) => x.amount)),
    ratio = e.amount / usual;
  return ratio >= HIGH_RATIO ? { usual, ratio } : null;
}

/** Names already used, the most frequent first, so that a workshop is written once. */
export function usedNames(field) {
  const seen = new Map();
  for (const e of state.exps) {
    const key = WORKSHOP_KINDS.includes(e.kind) && nameKey(e[field]);
    if (key) seen.set(key, { name: seen.get(key)?.name || e[field], n: (seen.get(key)?.n || 0) + 1 });
  }
  return [...seen.values()].sort((a, b) => b.n - a.n).map((x) => x.name);
}

/** Every workshop in a period, the one that takes most first. Invoices without a name come together, last. */
export function workshopTotals(days = 30, now = Date.now()) {
  const groups = new Map();
  for (const e of state.exps) {
    if (!WORKSHOP_KINDS.includes(e.kind) || e.at < now - days * DAY_MS) continue;
    const key = nameKey(e.shop);
    if (!groups.has(key)) groups.set(key, { name: e.shop || '', total: 0, list: [] });
    const g = groups.get(key);
    g.total += e.amount;
    g.list.push(e);
  }
  return [...groups.values()]
    .map((g) => ({ ...g, list: g.list.sort((a, b) => b.at - a.at), high: g.list.filter(highPrice).length }))
    .sort((a, b) => !a.name - !b.name || b.total - a.total);
}

/** Prices of the jobs that were done more than once: [{ job, n, low, usual, high }]. */
export function jobPrices() {
  const jobs = new Map();
  for (const e of state.exps) {
    const key = WORKSHOP_KINDS.includes(e.kind) && nameKey(e.job);
    if (key) jobs.set(key, [...(jobs.get(key) || []), e]);
  }
  return [...jobs.values()]
    .filter((L) => L.length > 1)
    .map((L) => {
      const amounts = L.map((e) => e.amount);
      return {
        job: L[0].job,
        n: L.length,
        low: Math.min(...amounts),
        usual: median(amounts),
        high: Math.max(...amounts),
      };
    })
    .sort((a, b) => b.high / b.low - a.high / a.low);
}
