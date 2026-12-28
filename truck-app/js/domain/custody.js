/**
 * Money that drivers hold for diesel and repairs (العهدة).
 * `advances[]` {id, driver, amount, at, note} is what was handed over; negative when he gave it back.
 * An expense with `cash` = driver id was paid from it. `paidBack` = id of the transfer that returned it.
 */
import { state } from '../state/store.js';
import { newId } from '../lib/id.js';

/** Who paid an expense: key → label. */
export const PAID_BY = { '': 'الشركة', cash: 'السواق من عهدته', own: 'من محطاتنا' };

const sum = (L) => Math.round(L.reduce((s, x) => s + x.amount, 0) * 100) / 100;

/** The custody of one driver. */
export function custodyOf(driverId) {
  const spent = state.exps.filter((e) => e.cash === driverId),
    given = state.advances.filter((a) => a.driver === driverId),
    open = spent.filter((e) => !e.paidBack);
  return {
    given: sum(given),
    spent: sum(spent),
    balance: Math.round((sum(given) - sum(spent)) * 100) / 100,
    waiting: open.filter((e) => e.wait),
    approved: open.filter((e) => !e.wait),
    due: sum(open.filter((e) => !e.wait)),
    moves: [...given, ...spent].sort((a, b) => b.at - a.at),
  };
}

export const hasCustody = (driverId) =>
  state.advances.some((a) => a.driver === driverId) || state.exps.some((e) => e.cash === driverId);

const addAdvance = (driver, amount, note) => {
  const id = newId('v');
  state.advances.push({ id, driver, amount, at: Date.now(), note });
  return id;
};

/** Hand money to a driver, or take it back with a negative amount. Call inside commit(). */
export const giveCustody = (driver, amount) =>
  addAdvance(driver, amount, amount < 0 ? 'أعادها السواق' : 'عهدة');

/** Transfer to a driver what his approved invoices cost, and mark them as settled. Call inside commit(). */
export function returnSpent(driver) {
  const { approved, due } = custodyOf(driver),
    id = addAdvance(driver, due, 'بدل فواتير');
  for (const e of approved) e.paidBack = id;
}
