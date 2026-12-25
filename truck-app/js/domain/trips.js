/**
 * Trips: stops, money and status. Prices are without VAT; what customers owe includes it.
 */
import { DAY_MS, KM_PER_DAY, RUNNING_STATUSES, TRIP_STATUS_ORDER } from '../config/constants.js';
import { fromName, toName } from './trip-places.js';
import { findDriver } from './drivers.js';
import { findTrailer, findTruck, fixedMonthlyCost } from './fleet.js';
import { formatInt } from '../lib/format.js';
import { state } from '../state/store.js';

/** Trip by id. */
export const findTrip = (id) => state.trips.find((t) => t.id === id);

/** Driver salary for the days of a trip. */
export const tripDriverPay = (r) =>
  ((findDriver(r.driver)?.salary || 0) / Math.max(1, state.cfg.days)) * r.days;

/** Expenses grouped by trip. Rebuilt when an expense is added or removed; amounts never change in place. */
let grouped = { list: null, length: 0, byTrip: new Map() };

/** Expenses recorded for a trip. */
export function expensesOf(id) {
  const list = state.exps;
  if (grouped.list !== list || grouped.length !== list.length) {
    grouped = { list, length: list.length, byTrip: new Map() };
    for (const e of list) {
      if (!e.trip) continue;
      const own = grouped.byTrip.get(e.trip);
      if (own) own.push(e);
      else grouped.byTrip.set(e.trip, [e]);
    }
  }
  return grouped.byTrip.get(id) || [];
}

/** Sum of the recorded expenses of a trip. */
export const tripExpenses = (id) => expensesOf(id).reduce((s, e) => s + e.amount, 0);

/** Share of fixed monthly costs for the days of a trip. */
export const tripFixedShare = (r) =>
  r.truck
    ? ((fixedMonthlyCost(findTruck(r.truck)) +
        (findTrailer(r.trailer) ? fixedMonthlyCost(findTrailer(r.trailer)) : 0)) /
        Math.max(1, state.cfg.days)) *
        r.days +
      tripDriverPay(r)
    : 0;

/** Price plus waiting fee minus discount, without VAT. */
export const tripTotal = (r) => r.price + (+r.wfee || 0) - (+r.ded || 0);

/** tripTotal with VAT. */
export const tripGross = (r) => Math.round(tripTotal(r) * (100 + (r.vat || 0))) / 100;

/** How VAT applies to a trip. */
export const vatLabel = (r) =>
  r.vat === undefined ? 'دون ضريبة' : r.vat ? 'شامل ضريبة ' + r.vat + '%' : 'نقل دولي، ضريبته صفر';

/** Payments received. */
export const paidAmount = (r) => (r.pays || []).reduce((s, x) => s + x.amount, 0);

/** Still unpaid, with VAT. */
export const tripBalance = (r) => Math.max(0, Math.round((tripGross(r) - paidAmount(r)) * 100) / 100);

/** The customer accepted the quote. */
export const isAccepted = (r) => !['draft', 'quote', 'rejected', 'canceled'].includes(r.status);

/** Advance payment not received yet. */
export const depositDue = (r) =>
  isAccepted(r) && !isDelivered(r) ? Math.max(0, Math.round(((r.dep || 0) - paidAmount(r)) * 100) / 100) : 0;

/** When payment is due. */
export const paymentDueAt = (r) => r.endAt + (r.term || 0) * DAY_MS;

/** Payment is late. */
export const isOverdue = (r) => isDelivered(r) && tripBalance(r) > 0 && Date.now() > paymentDueAt(r) + DAY_MS;

/** Trips with money to collect. */
export const tripsWithDebt = () =>
  state.trips.filter((r) => isAccepted(r) && (isDelivered(r) ? tripBalance(r) > 0 : depositDue(r) > 0));

/** Amount to collect now. */
export const amountOwed = (r) => (isDelivered(r) ? tripBalance(r) : depositDue(r));

/** Units that the rate is multiplied by. */
export const priceQuantity = (o) =>
  o.unit === 'ton' ? o.weight : o.unit === 'liter' ? o.liters : o.unit === 'day' ? o.days : 1;

/** Price basis as text. */
export const rateText = (r) =>
  r.unit === 'ton'
    ? `${formatInt(r.weight)} طن × ${formatInt(r.rate)}`
    : r.unit === 'liter'
      ? `${formatInt(r.liters)} لتر × ${r.rate}`
      : r.unit === 'day'
        ? `${formatInt(r.days)} يوم × ${formatInt(r.rate)}`
        : 'الرحلة كاملة';

/** Payment term as text. */
export const paymentTermText = (r) => (r.term ? `آجل ${formatInt(r.term)} يومًا بعد التسليم` : 'عند التسليم');

/** Truck or outside carrier of a trip. */
export const tripTruckName = (r) => findTruck(r.truck)?.name || r.ext?.name || '';

/** Cost of an outside carrier. */
export const carrierCost = (r) => r.ext?.cost || 0;

/** The stop whose turn it is: loading first, then unloading. */
export function currentStop(r) {
  const p = r.status === 'assigned',
    L = (p ? r.loads : r.more) || [],
    main = p ? !r.pickup : 0,
    i = main ? -1 : L.findIndex((x) => !(p ? x.pickup : x.drop)),
    o = i < 0 ? null : L[i];
  return {
    k: p ? 'p' : 'd',
    i,
    o,
    city: o ? o.city : p ? r.from : r.to,
    place: o ? o.city : p ? fromName(r) : toName(r),
    key: r.id + (p ? 'p' : 'd') + (o ? i + 1 : ''),
    n: 1 + L.length,
    j: p ? i + 2 : i < 0 ? L.length + 1 : i + 1,
  };
}

/** Whether the truck is at the current stop. */
export const arrivedAtStop = (r, c = currentStop(r)) =>
  c.k === 'p' ? (c.o ? c.o.at : r.loadAt) : r.status === 'arrived';

/** Arrival at the current stop. */
export const arrivalTime = (r) => currentStop(r).o?.at || r.arrivedAt;

/** All stops with their proof. */
export const tripStops = (r) => [
  {
    t: 'تحميل',
    city: r.from,
    place: fromName(r),
    at: r.loadAt,
    via: r.loadVia,
    p: r.pickup,
  },
  ...(r.loads || []).map((x) => ({
    t: 'تحميل',
    city: x.city,
    place: x.city,
    at: x.at,
    via: x.via,
    p: x.pickup,
  })),
  ...(r.more || []).map((x) => ({
    t: 'تنزيل',
    city: x.city,
    place: x.city,
    at: x.at,
    via: x.via,
    p: x.drop,
  })),
  {
    t: 'تنزيل',
    city: r.to,
    place: toName(r),
    at: r.arrivedAt,
    via: r.arriveVia,
    p: r.drop,
  },
];

/** Stops with a shortage or damage. */
export const damagedStops = (r) => tripStops(r).filter((x) => x.p?.bad);

/** Hours waited at each stop. */
export const stopWaits = (r) =>
  tripStops(r)
    .filter((x) => x.at)
    .map((x) => ({
      ...x,
      h: ((x.p?.at || (isAccepted(r) && !isDelivered(r) ? Date.now() : x.at)) - x.at) / 36e5,
    }));

/** Hours waited at all stops together. */
export const totalWaitHours = (r) => stopWaits(r).reduce((s, x) => s + x.h, 0);

/** Hours beyond the free time. The free time is for all stops together, as the customer's terms say. */
export const extraWaitHours = (r) => Math.max(0, Math.floor(totalWaitHours(r) - (r.free ?? 24)));

/** Fee for the extra hours. */
export const waitingFee = (r) => extraWaitHours(r) * (r.late || 0);

/** Running trips of a truck, trailer or driver. */
export const activeTrips = (id) =>
  state.trips
    .filter(
      (r) => (r.truck === id || r.trailer === id || r.driver === id) && RUNNING_STATUSES.includes(r.status),
    )
    .sort((a, b) => TRIP_STATUS_ORDER.indexOf(b.status) - TRIP_STATUS_ORDER.indexOf(a.status));

/** Delivered or closed. */
export const isDelivered = (r) => r.status === 'closed' || r.status === 'delivered';

/** Timestamp within the last 30 days. */
export const inLast30Days = (t) => t > Date.now() - 30 * DAY_MS;

/** First running trip. */
export const activeTrip = (id) => activeTrips(id)[0];

/** Midnight after a day. A date is over only when its day is. */
const endOfDay = (t) => new Date(t).setHours(24, 0, 0, 0);

/** Past its delivery date and still running. */
export const isLate = (r) =>
  ['transit', 'assigned'].includes(r.status) && !r.hold && !!r.eta && endOfDay(r.eta) < Date.now();

/** It reached the customer after the agreed day. */
export const arrivedLate = (r) => !!r.eta && r.arrivedAt > endOfDay(r.eta);

/** Time to drive a distance. */
export const driveTime = (km) => Math.ceil(km / KM_PER_DAY) * DAY_MS;

/** When a running trip should end: the agreed date, else an estimate from the distance. */
export const expectedEnd = (r) => r.eta || (r.startAt || r.loadDate || Date.now()) + driveTime(r.km);

// ---- What we know about a running trip, and what we only estimate

/** What was reported about a trip, oldest first: { text, at, by }. `by` is 'driver', 'office' or unknown. */
export function tripReports(r) {
  const L = [{ text: r.ext ? 'أُسندت إلى الناقل' : 'أُسندت إلى السواق', at: r.assignedAt, by: 'office' }];
  for (const x of tripStops(r)) {
    const loading = x.t === 'تحميل';
    if (x.p?.before) L.push({ text: `حُمّلت في ${x.place} قبل البرنامج`, at: r.created, by: 'office' });
    L.push({ text: `وصلت ${loading ? 'للتحميل في' : 'إلى'} ${x.place}`, at: x.at, by: x.via });
    if (x.p && !x.p.before)
      L.push({ text: `${loading ? 'حُمّلت' : 'سلّمت'} في ${x.place}`, at: x.p.at, by: x.p.via });
  }
  return L.filter((x) => x.at).sort((a, b) => a.at - b.at);
}

/** The newest report, or nothing. */
export const lastReport = (r) => tripReports(r).at(-1);

/**
 * How far along the road a truck is, 0 to 1. Only a stop is known for sure; between stops nobody tells us,
 * so it is estimated from the time since the last stop, and waits while a reported problem stops the truck.
 */
export function tripProgress(r) {
  if (r.status === 'assigned' || r.hold) return { share: 0, sure: true }; // `hold`: filled, but it has not left
  const more = r.more || [],
    left = more.filter((x) => x.drop).length;
  if (r.status !== 'transit')
    return { share: r.arrivedAt || isDelivered(r) ? 1 : ((left + 1) / (more.length + 1)) * 0.9, sure: true };
  const base = left ? (left / (more.length + 1)) * 0.9 : 0,
    since = left ? more[left - 1].drop.at : r.startAt,
    stopped = (r.issues || []).find((x) => x.stop && !x.done);
  if (!since || r.pickup?.before) return { share: 0.5, sure: false };
  const days = Math.max(0, (stopped ? stopped.at : Date.now()) - since) / DAY_MS;
  return { share: Math.min(0.95, base + (days * KM_PER_DAY) / Math.max(1, r.km)), sure: false };
}

/** Demo proof code. On the server it must be random and sent by SMS. */
export const proofCode = (k) =>
  String(1000 + (([...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7) >>> 0) % 9000));

/** Create a quote and return its id. */
export const addQuote = (o) => {
  const id = 'R-' + state.next++;
  state.trips.push({
    id,
    truck: '',
    trailer: '',
    driver: '',
    need: '',
    unit: 'trip',
    dep: 0,
    term: 30,
    free: state.cfg.free,
    late: state.cfg.late,
    loads: [],
    more: [],
    pays: [],
    customer: 'عميل جديد',
    from: '',
    to: '',
    cargo: '',
    weight: 0,
    price: 0,
    km: 0,
    empty: 0,
    days: 1,
    status: 'draft',
    bayan: '',
    created: Date.now(),
    eta: 0,
    prog: 0,
    ...o,
  });
  return id;
};
