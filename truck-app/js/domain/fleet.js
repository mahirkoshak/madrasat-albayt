/**
 * Truck heads and trailers: lookup, coupling, state and monthly result.
 */
import { DAY_MS, KM_PER_DAY } from '../config/constants.js';
import { TRAILER_PARTS } from '../config/vehicles.js';
import { activeDrivers } from './drivers.js';
import {
  activeTrip,
  carrierCost,
  findTrip,
  inLast30Days,
  isDelivered,
  tripDriverPay,
  tripExpenses,
  tripTotal,
} from './trips.js';
import { currentView, state } from '../state/store.js';

/** An empty truck uses about this part of what a loaded one uses. */
export const EMPTY_FUEL = 0.7;

/** Trailer by id. */
export const findTrailer = (id) => state.trailers.find((t) => t.id === id);

/** Truck head or trailer by id. */
export const findVehicle = (id) => findTruck(id) || findTrailer(id);

/** Trailer ids start with "m". */
export const isTrailer = (o) => o.id[0] === 'm';

/** Truck head a trailer is coupled to. */
export const headOfTrailer = (m) => state.trucks.find((t) => t.trailer === m.id);

/** The number plate a vehicle shows. A trailer carries the plate of the head that pulls it, and none when it stands alone. */
export const plateOf = (x) => (isTrailer(x) ? headOfTrailer(x)?.plate : x?.plate);

/** Where a trailer is. */
export const trailerCity = (m) => headOfTrailer(m)?.city || m.city;

/** "Truck with trailer". */
export const pairName = (t, m) => t.name + (m ? ' مع ' + m.name : '');

/** Couple a trailer to a head. The head goes to the trailer; the old trailer stays where it is. */
export function coupleTrailer(m, t) {
  if (m && t && t.trailer === m.id) return;
  const old = t && findTrailer(t.trailer),
    h = m && headOfTrailer(m);
  if (old) {
    old.city = t.city;
    old.since = Date.now();
  }
  if (h) {
    m.city = h.city;
    h.trailer = '';
    m.since = Date.now();
  }
  if (t) {
    t.trailer = m ? m.id : '';
    if (m?.city) t.city = m.city;
  }
}

/** Trailers a head can take now. */
export const availableTrailers = (t) =>
  state.trailers.filter(
    (m) =>
      m.id === t?.trailer ||
      (!activeTrip(m.id) && !m.shop && (!headOfTrailer(m) || !activeTrip(headOfTrailer(m).id))),
  );

/** Trailer name with where it is. */
export const trailerLabel = (m, t) => {
  const h = headOfTrailer(m);
  return `${m.name}، ${h === t && t ? 'مقترنة بها' : h ? 'مع ' + h.name + ' في ' + h.city : 'متوقفة في ' + m.city}`;
};

/** Best trailer for a needed type. */
export function suggestTrailer(t, need) {
  const L = availableTrailers(t).filter((m) => !m.shop),
    own = L.find((m) => m.id === t?.trailer);
  if (own && (!need || own.type === need)) return own;
  const F = L.filter((m) => m.type === need);
  return F.find((m) => !headOfTrailer(m)) || F[0] || own || L.find((m) => !headOfTrailer(m)) || L[0];
}

/** Truck head by id. */
export const findTruck = (id) => state.trucks.find((t) => t.id === id);

/** Depreciation, insurance and fees per month. */
export const fixedMonthlyCost = (t) =>
  Math.max(0, t.buy - t.resale) / (Math.max(1, t.years) * 12) + (t.ins || 0) / 12 + t.permits / 12;

/**
 * Part of the last 30 days that a vehicle or driver has been in the ledger, 0 to 1. Without it a new user
 * would see a whole month of costs against a few days of trips.
 */
export const monthShare = (x) =>
  x.added ? Math.min(1, Math.max(1, (Date.now() - x.added) / DAY_MS) / 30) : 1;

/** Fixed cost of a vehicle within the last 30 days. */
const fixedSoFar = (t) => fixedMonthlyCost(t) * monthShare(t);

/** Salaries within the last 30 days. */
export const salariesSoFar = () => activeDrivers().reduce((s, d) => s + (d.salary || 0) * monthShare(d), 0);

/** Litres a truck should use on a trip: `norm` is for the loaded way, the empty way takes less. */
export const expectedLitres = (r, norm = findTruck(r.truck)?.norm || 40) =>
  ((r.km + r.empty * EMPTY_FUEL) * norm) / 100;

/** State of a truck, trailer or driver: trip status, shop or empty with idle days. */
export function vehicleState(t) {
  const r = activeTrip(t.id);
  if (r)
    return {
      k: r.status,
      r,
    };
  if (t.shop)
    return {
      k: 'shop',
    };
  const last = state.trips
    .filter((x) => (x.truck === t.id || x.trailer === t.id || x.driver === t.id) && x.endAt)
    .sort((a, b) => b.endAt - a.endAt)[0];
  // The empty way back of the last trip is work, not idle time
  const free = last ? last.endAt + ((last.returnedBy ? 0 : last.empty || 0) / KM_PER_DAY) * DAY_MS : 0,
    from = Math.max(free, t.since || 0);
  return { k: 'empty', idle: from ? Math.max(0, Math.floor((Date.now() - from) / DAY_MS)) : 0 };
}

/** Spending on a canceled trip has no trip to count with, so it counts by its date. */
const countsWithTrip = (e) => e.trip && findTrip(e.trip)?.status !== 'canceled';

/** Income, costs and net of a vehicle in the last 30 days. */
export function monthStats(t) {
  const M = isTrailer(t),
    R = state.trips.filter(
      (r) => (M ? r.trailer : r.truck) === t.id && isDelivered(r) && inLast30Days(r.endAt),
    ),
    ids = new Set(R.map((r) => r.id));
  const E = state.exps.filter((e) =>
      M
        ? e.trip
          ? ids.has(e.trip)
          : e.truck === t.id && inLast30Days(e.at)
        : e.truck === t.id && (countsWithTrip(e) ? ids.has(e.trip) : inLast30Days(e.at)),
    ),
    sum = (f) => E.filter(f).reduce((s, e) => s + e.amount, 0),
    pair = R.reduce((s, r) => {
      const o = M ? findTruck(r.truck) : findTrailer(r.trailer);
      return s + (o ? (fixedMonthlyCost(o) / Math.max(1, state.cfg.days)) * r.days : 0);
    }, 0),
    pay = R.reduce((s, r) => s + tripDriverPay(r), 0);
  const rev = R.reduce((s, r) => s + tripTotal(r), 0),
    fuel = sum((e) => e.kind === 'ديزل'),
    fix = sum((e) => e.kind === 'صيانة' || e.kind === 'كفرات'),
    oth = sum(() => true) - fuel - fix,
    fixed = fixedSoFar(t);
  const km = R.reduce((s, r) => s + r.km + r.empty, 0),
    emp = R.reduce((s, r) => s + r.empty, 0),
    lit = E.reduce((s, e) => s + (e.liters || 0), 0);
  return {
    rev,
    fuel,
    fix,
    oth,
    fixed,
    pair,
    pay,
    days: R.reduce((s, r) => s + r.days, 0),
    net: rev - fuel - fix - oth - fixed - pair - pay,
    km,
    emp,
    l100: km ? (lit / km) * 100 : 0,
    norm: km && !M ? (R.reduce((s, r) => s + expectedLitres(r, t.norm), 0) / km) * 100 : 0,
    trips: R.length,
  };
}

/** Company result of the last 30 days. */
export const companyNet = () =>
  state.trucks.reduce((s, t) => {
    const m = monthStats(t);
    return s + m.net + m.pair + m.pay;
  }, 0) +
  state.trips
    .filter((r) => r.ext && isDelivered(r) && inLast30Days(r.endAt))
    .reduce((s, r) => s + tripTotal(r) - carrierCost(r) - tripExpenses(r.id), 0) -
  salariesSoFar() -
  state.trailers.reduce((s, m) => s + fixedSoFar(m), 0) -
  state.exps
    .filter((e) => e.truck[0] === 'm' && !e.trip && inLast30Days(e.at))
    .reduce((s, e) => s + e.amount, 0);

/** Choose the truck of the price calculator. */
export const selectCalcTruck = (v) => {
  const t = findTruck(v);
  state.calc.truck = v;
  state.calc.trailer = t.trailer || state.calc.trailer;
  state.calc.l100 = t.norm;
  state.calc.l100e = Math.round(t.norm * EMPTY_FUEL);
};

/** Vehicle that the open part belongs to. */
export const partOwner = (k) =>
  currentView === 'trailer'
    ? findTrailer(state.tm) || state.trailers[0]
    : TRAILER_PARTS.includes(k)
      ? findTrailer((findTruck(state.tk) || state.trucks[0]).trailer)
      : findTruck(state.tk) || state.trucks[0];
