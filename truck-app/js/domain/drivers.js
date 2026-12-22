/**
 * Drivers: availability, documents and spending. A driver belongs to a trip, not to a truck.
 */
import { DAY_MS, DRIVER_DOCS } from '../config/constants.js';
import { FOREIGN_CITIES } from '../config/roads.js';
import { findTruck } from './fleet.js';
import {
  activeTrip,
  damagedStops,
  expensesOf,
  inLast30Days,
  isDelivered,
  tripExpenses,
  tripFixedShare,
  tripTotal,
} from './trips.js';
import { daysText, escapeHtml } from '../lib/format.js';
import { contactButtonsHtml, normalizePhone } from '../lib/phone.js';
import { state } from '../state/store.js';

/** Driver by id. */
export const findDriver = (id) => state.drivers.find((d) => d.id === id);

/** Drivers who still work here. */
export const activeDrivers = () => state.drivers.filter((d) => !d.gone);

/** Driver name of a truck. */
export const driverNameOf = (t) => findDriver(t?.driver)?.name || 'بلا سواق';

/** Truck a driver is on. */
export const truckOfDriver = (d) => state.trucks.find((t) => t.driver === d.id);

/** Where a driver is. */
export const driverCity = (d) => truckOfDriver(d)?.city || d.city;

/** Mean monthly salary. */
export const averageSalary = () => {
  const L = activeDrivers();
  return L.length ? L.reduce((s, d) => s + d.salary, 0) / L.length : 0;
};

/** Put a driver on a truck; whoever was on it gets off in the same city. */
export function assignDriver(d, t) {
  if (d && d.id === t.driver) return;
  const o = findDriver(t.driver),
    h = d && truckOfDriver(d);
  if (o) {
    o.city = t.city;
    o.since = Date.now();
  }
  if (h) h.driver = '';
  t.driver = d ? d.id : '';
  if (d) d.city = t.city;
}

/** Drivers without a running trip. */
export const availableDrivers = (t) => activeDrivers().filter((d) => d.id === t?.driver || !activeTrip(d.id));

/** Driver name with where he is. */
export const driverLabel = (d, t) => {
  const h = truckOfDriver(d);
  return `${d.name}، ${h && h === t ? 'عليها الآن' : 'في ' + driverCity(d)}`;
};

/** Best free driver for a truck. */
export const suggestDriver = (t) => {
  const L = availableDrivers(t);
  return (
    L.find((d) => d.id === t?.driver) ||
    L.find((d) => !truckOfDriver(d) && d.city === t?.city) ||
    L.find((d) => !truckOfDriver(d)) ||
    L[0]
  );
};

/** Contact buttons with a message about the trip. */
export const driverContactHtml = (d, r, big) =>
  d
    ? contactButtonsHtml(
        d.phone,
        d.name,
        r ? `السلام عليكم ${d.name}، بخصوص الرحلة ${r.id} من ${r.from} إلى ${r.to}: ` : '',
        big,
        d.fake,
      )
    : '';

/** Days until a document expires, or null. */
export const docDaysLeft = (d, k) =>
  d.docs?.[k]?.exp ? Math.ceil((d.docs[k].exp - Date.now()) / DAY_MS) : null;

/** Expiry as a sentence. */
export const docExpiryText = (n, l) =>
  n < 0 ? `انتهت صلاحية ${l}` : n === 0 ? `تنتهي صلاحية ${l} اليوم` : `بقي ${daysText(n)} على انتهاء ${l}`;

/** Documents that expire soon. */
export const driverAlerts = (d, lim = 30) =>
  Object.keys(DRIVER_DOCS)
    .map((k) => [k, docDaysLeft(d, k)])
    .filter(([, n]) => n !== null && n < lim)
    .sort((a, b) => a[1] - b[1])
    .map(([k, n]) => docExpiryText(n, DRIVER_DOCS[k][0]));

/** Missing phone or main documents. */
export const missingDriverInfo = (d) => [
  ...(normalizePhone(d.phone) ? [] : ['الجوال']),
  ...['iqama', 'lic', 'card'].filter((k) => !d.docs?.[k]?.exp).map((k) => DRIVER_DOCS[k][0]),
];

/** Documents that do not cover a trip. */
export function driverDocWarning(r, m, d) {
  const w = [],
    end = Math.max(r.days || 1, (r.eta - Date.now()) / DAY_MS || 0),
    out = [r.from, r.to, ...(r.loads || []), ...(r.more || [])].some((x) => FOREIGN_CITIES[x?.city || x]);
  for (const k of [
    'iqama',
    'lic',
    'card',
    ...(out ? ['pass'] : []),
    ...(m?.type === 'تانك وقود' ? ['haz'] : []),
  ]) {
    const n = docDaysLeft(d, k),
      l = DRIVER_DOCS[k][0];
    if (n !== null && n < end)
      w.push(`${d.name}: ${n <= 0 ? docExpiryText(n, l) : `تنتهي صلاحية ${l} قبل نهاية الرحلة`}.`);
    else if (n === null && (k === 'pass' || k === 'haz'))
      w.push(`${d.name}: لم تُسجَّل صلاحية ${l}، وهذه الرحلة ${k === 'pass' ? 'خارج المملكة' : 'بتانك وقود'}.`);
  }
  return w.map(escapeHtml).join(' ');
}

/** Timestamp within the period chosen on screen. */
export const inSelectedPeriod = (t) => state.dp !== '30' || inLast30Days(t);

/** All trips of a driver. */
export const driverTrips = (d) =>
  state.trips.filter((r) => r.driver === d.id && !r.ext && !['rejected', 'canceled'].includes(r.status));

/** Expenses of his trips and those booked on him. */
export const driverExpenses = (d) => [
  ...state.trips.filter((r) => r.driver === d.id).flatMap((r) => expensesOf(r.id)),
  ...state.exps.filter((e) => !e.trip && e.driver === d.id),
];

/** Loaded and empty km. */
export const tripKm = (r) => r.km + r.empty;

/** Litres on the recorded invoices. */
export const tripLitresRecorded = (r) => expensesOf(r.id).reduce((s, e) => s + (e.liters || 0), 0);

/** Totals of a driver in the chosen period. */
export function driverStats(d) {
  const R = driverTrips(d).filter((r) => isDelivered(r) && inSelectedPeriod(r.endAt)),
    X = driverExpenses(d).filter((e) => inSelectedPeriod(e.at)),
    ids = new Set(R.map((r) => r.id)),
    km = R.reduce((s, r) => s + tripKm(r), 0),
    tx = X.filter((e) => ids.has(e.trip) && e.kind !== 'رسوم وجمارك').reduce((s, e) => s + e.amount, 0),
    fee = X.filter((e) => ids.has(e.trip) && e.kind === 'رسوم وجمارك').reduce((s, e) => s + e.amount, 0),
    L = R.filter(tripLitresRecorded),
    lk = L.reduce((s, r) => s + tripKm(r), 0),
    norm = L.reduce((s, r) => s + tripKm(r) * (findTruck(r.truck)?.norm || 40), 0);
  return {
    d,
    R,
    X,
    km,
    tx,
    fee,
    all: X.reduce((s, e) => s + e.amount, 0),
    per: km ? (tx / km) * 100 : null,
    l100: lk ? (L.reduce((s, r) => s + tripLitresRecorded(r), 0) / lk) * 100 : null,
    norm: lk ? norm / lk : null,
    fine: X.filter((e) => e.kind === 'غرامة').reduce((s, e) => s + e.amount, 0),
    late: R.filter((r) => r.eta && r.arrivedAt > r.eta + DAY_MS / 4).length,
    bad: R.filter((r) => damagedStops(r).length).length,
    net: R.reduce((s, r) => s + tripTotal(r) - tripExpenses(r.id) - tripFixedShare(r), 0),
  };
}

/** Spending of a trip against other drivers on the same route. */
export function compareTrip(r) {
  const e = tripExpenses(r.id),
    k = tripKm(r);
  if (!isDelivered(r) || !e || !k) return null;
  const O = state.trips.filter(
    (x) =>
      isDelivered(x) &&
      !x.ext &&
      !x.run &&
      x.driver &&
      x.driver !== r.driver &&
      x.from === r.from &&
      x.to === r.to &&
      tripExpenses(x.id) &&
      tripKm(x),
  );
  if (!O.length) return null;
  const a = (O.reduce((s, x) => s + tripExpenses(x.id), 0) / O.reduce((s, x) => s + tripKm(x), 0)) * k;
  return {
    a,
    v: e - a,
    p: Math.round((e / a - 1) * 100),
  };
}
