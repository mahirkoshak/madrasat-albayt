/**
 * Customers. Trips store the customer's name; `state.clients` adds the contact details for a name.
 */
import { DAY_MS } from '../config/constants.js';
import {
  carrierCost,
  isAccepted,
  isDelivered,
  isOverdue,
  amountOwed,
  tripBalance,
  tripExpenses,
  tripFixedShare,
  tripTotal,
} from './trips.js';
import { state } from '../state/store.js';

/** Names that stand for "not written yet". */
export const PLACEHOLDER_CUSTOMERS = ['عميل جديد', 'عميل غير مسجّل'];

/** Contact details of a customer; empty when none were saved. */
export const findClient = (name) => (state.clients || []).find((c) => c.name === name) || { name };

/** Trips of a customer, newest first. */
export const clientTrips = (name) =>
  state.trips.filter((r) => r.customer === name).sort((a, b) => b.created - a.created);

/** Every customer with a trip or saved details. */
export const clientNames = () =>
  [...new Set([...state.trips.map((r) => r.customer), ...(state.clients || []).map((c) => c.name)])].filter(
    (n) => n && !PLACEHOLDER_CUSTOMERS.includes(n),
  );

/** Totals of a customer. */
export function clientStats(name) {
  const all = clientTrips(name),
    done = all.filter((r) => isDelivered(r)),
    owed = all.filter((r) => isAccepted(r)).reduce((s, r) => s + amountOwed(r), 0),
    late = all.filter(isOverdue).reduce((s, r) => s + tripBalance(r), 0),
    paid = done.filter((r) => !tripBalance(r) && r.pays?.length),
    delay = paid.reduce((s, r) => s + Math.max(...r.pays.map((p) => p.at)) - r.endAt, 0);
  return {
    all,
    trips: done.length,
    open: all.filter((r) => !isDelivered(r) && !['rejected', 'canceled'].includes(r.status)).length,
    income: done.reduce((s, r) => s + tripTotal(r), 0),
    profit: done.reduce(
      (s, r) => s + tripTotal(r) - tripExpenses(r.id) - carrierCost(r) - tripFixedShare(r),
      0,
    ),
    owed,
    late,
    payDays: paid.length ? Math.max(0, Math.round(delay / paid.length / DAY_MS)) : null,
    last: all[0]?.created || 0,
  };
}

/** Save contact details. A new name is written on the customer's trips too. */
export function saveClient(name, fields) {
  state.clients ??= [];
  let c = state.clients.find((x) => x.name === name);
  if (!c) state.clients.push((c = { name }));
  Object.assign(c, fields);
  if (c.name !== name) for (const r of state.trips) if (r.customer === name) r.customer = c.name;
  return c;
}
