/**
 * Trips: stops, money and status. Prices are without VAT; what customers owe includes it.
 */
import { DAY_MS, RUNNING_STATUSES, TRIP_STATUS_ORDER } from '../config/constants.js';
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
export const priceQuantity = (o) => (o.unit === 'ton' ? o.weight : o.unit === 'day' ? o.days : 1);

/** Price basis as text. */
export const rateText = (r) =>
  r.unit === 'ton'
    ? `${formatInt(r.weight)} طن × ${formatInt(r.rate)}`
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
    at: r.loadAt,
    p: r.pickup,
  },
  ...(r.loads || []).map((x) => ({
    t: 'تحميل',
    city: x.city,
    at: x.at,
    p: x.pickup,
  })),
  ...(r.more || []).map((x) => ({
    t: 'تنزيل',
    city: x.city,
    at: x.at,
    p: x.drop,
  })),
  {
    t: 'تنزيل',
    city: r.to,
    at: r.arrivedAt,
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

/** Hours beyond the free time. */
export const extraWaitHours = (r) =>
  Math.floor(stopWaits(r).reduce((s, x) => s + Math.max(0, x.h - (r.free ?? 24)), 0));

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

/** Past its delivery date and still running. */
export const isLate = (r) => ['transit', 'assigned'].includes(r.status) && r.eta && r.eta < Date.now();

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
    from: 'جدة',
    to: 'الرياض',
    cargo: 'بضاعة عامة',
    weight: 20,
    price: 5000,
    km: 950,
    empty: 950,
    days: 4,
    status: 'draft',
    bayan: '',
    created: Date.now(),
    eta: Date.now() + 4 * DAY_MS,
    prog: 0,
    ...o,
  });
  return id;
};
