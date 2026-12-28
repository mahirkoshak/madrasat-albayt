/**
 * Customers. Trips store the customer's name; `state.clients` adds the contact details for a name.
 */
import { DAY_MS } from '../config/constants.js';
import { OWN_STATIONS } from '../config/fuel.js';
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
export const PLACEHOLDER_CUSTOMERS = ['عميل جديد', 'عميل غير مسجّل', OWN_STATIONS];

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

/** Whom to call at a customer about a subject: the person with that role, else the main one. */
export function contactFor(name, role) {
  const c = findClient(name),
    person = role && c.contacts?.find((x) => x.role === role && x.phone);
  return {
    phone: (person || c).phone,
    name: person ? person.name : c.person || name,
    fake: (person || c).fake ?? c.fake,
  };
}

/**
 * Price agreed with a customer for a road, without VAT, or undefined.
 * A price for the needed trailer comes first, then one for any trailer. When no trailer is named, a single price is enough.
 */
export function agreedPrice(name, from, to, need = '') {
  const L = (findClient(name).prices || []).filter((p) => p.from === from && p.to === to),
    any = L.find((p) => !p.need);
  return (need && L.find((p) => p.need === need)) || any || (!need && L.length === 1 ? L[0] : undefined);
}

/** Add an agreed price. A new price for the same road and trailer replaces the old one. */
export function setAgreedPrice(name, price) {
  const c = clientRecord(name);
  c.prices = [
    ...(c.prices || []).filter((p) => p.from !== price.from || p.to !== price.to || p.need !== price.need),
    price,
  ];
}

/** Saved details of a customer, made when there are none yet. */
export function clientRecord(name) {
  state.clients ??= [];
  let c = state.clients.find((x) => x.name === name);
  if (!c) state.clients.push((c = { name }));
  return c;
}

/** Save contact details. A new name is written wherever the old one stood: trips, places of delivery and quotas. */
export function saveClient(name, fields) {
  const c = clientRecord(name);
  Object.assign(c, fields);
  if (c.name !== name)
    for (const x of [...state.trips, ...state.sites, ...state.quotas])
      if (x.customer === name) x.customer = c.name;
  return c;
}
