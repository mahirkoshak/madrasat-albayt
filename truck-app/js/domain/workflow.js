/**
 * Life of a trip after the customer accepts: booking, sending, changing the truck, canceling, return loads.
 * These functions change the state, so call them inside commit().
 */
import { DAY_MS, RUNNING_STATUSES } from '../config/constants.js';
import { assignDriver, findDriver } from './drivers.js';
import { coupleTrailer, findTrailer, findTruck } from './fleet.js';
import { distanceKm } from './routes.js';
import { activeTrip, activeTrips, findTrip, isDelivered } from './trips.js';
import { state } from '../state/store.js';

/** A truck that waited longer than this after a delivery is no longer on its way back. */
const RETURN_LOAD_DAYS = 14;

/** Kilometres a truck drives in a day; also used for the days of a quote. */
const KM_PER_DAY = 700;

/** Joined trips use the truck of another trip. */
const joinedTrips = (r) => state.trips.filter((x) => x.run === r.id && x.status !== 'canceled');

// ---- Return loads

/**
 * The delivered trip whose empty return this trip replaces, or null.
 * The truck must still be where it delivered, and the new loading place closer than the way back.
 */
export function returnLoadOf(r, t) {
  if (!t || r.run) return null;
  const last = state.trips
    .filter((x) => x.truck === t.id && isDelivered(x) && !x.run && !x.ext && x.id !== r.id)
    .sort((a, b) => b.endAt - a.endAt)[0];
  if (!last || last.returnedBy || !last.empty || last.to === last.from || t.city !== last.to) return null;
  if (Date.now() - last.endAt > RETURN_LOAD_DAYS * DAY_MS) return null;
  const leg = distanceKm(last.to, r.from);
  return leg !== null && leg < last.empty ? last : null;
}

/** Empty kilometres and days that a return load saves, on both trips. */
export function returnLoadSaving(r, last) {
  const leg = distanceKm(last.to, r.from),
    home = distanceKm(r.to, last.from),
    daysFor = (km) => Math.round(km / KM_PER_DAY),
    saved = last.empty - leg,
    empty = home === null ? r.empty : Math.min(home, r.empty),
    own = r.empty - empty;
  return {
    leg,
    empty,
    km: saved + own,
    lastDays: Math.max(1, last.days - daysFor(saved)),
    days: Math.max(1, r.days - daysFor(own)),
  };
}

/** Take the empty return out of the earlier trip, because this trip loads on the way back. */
export function linkReturnLoad(r, last) {
  const s = returnLoadSaving(r, last),
    removed = last.empty - s.leg;
  r.returnOf = last.id;
  r.before = { empty: r.empty, days: r.days };
  last.returnedBy = r.id;
  last.before = { empty: last.empty, days: last.days };
  Object.assign(last, { empty: s.leg, days: s.lastDays });
  Object.assign(r, { empty: s.empty, days: s.days });
  moveOdometers(last, -removed);
}

/** Undo linkReturnLoad, when the return trip is canceled or given back. */
function unlinkReturnLoad(r) {
  const last = findTrip(r.returnOf);
  if (last) {
    moveOdometers(last, last.before.empty - last.empty);
    Object.assign(last, last.before);
    delete last.before;
    delete last.returnedBy;
  }
  if (r.before) Object.assign(r, r.before);
  delete r.before;
  delete r.returnOf;
}

function moveOdometers(r, km) {
  for (const x of [findTruck(r.truck), findTrailer(r.trailer)]) if (x) x.odo = Math.max(0, x.odo + km);
}

// ---- Booking and sending

/** Trips booked for a truck, trailer or driver, nearest first. */
export const bookingsOf = (id) =>
  state.trips
    .filter((r) => r.status === 'booked' && [r.truck, r.trailer, r.driver].includes(id))
    .sort((a, b) => (a.loadDate || 0) - (b.loadDate || 0));

/** Expected time a trip holds its truck: [from, to]. */
export function tripWindow(r) {
  if (RUNNING_STATUSES.includes(r.status)) return [0, Math.max(r.eta || 0, Date.now())];
  const from = Math.max(r.loadDate || 0, Date.now());
  return [from, from + r.days * DAY_MS];
}

/** Other trips of the same truck, trailer or driver at the same time. */
export function conflictsOf(r, ids) {
  const [from, to] = tripWindow(r);
  return state.trips.filter((x) => {
    if (x.id === r.id || x.run || !['booked', ...RUNNING_STATUSES].includes(x.status)) return false;
    if (![x.truck, x.trailer, x.driver].some((id) => id && ids.includes(id))) return false;
    const [a, b] = tripWindow(x);
    return a < to && from < b;
  });
}

/** Reserve a truck, trailer and driver. They stay free for other trips until then. */
export const bookTrip = (r, { truck, trailer, driver, bayan }) =>
  Object.assign(r, { status: 'booked', truck, trailer, driver, bayan });

/** Why a trip cannot be sent to its driver now, or ''. */
export function startProblem({ truck, trailer, driver }, id) {
  const t = findTruck(truck),
    m = findTrailer(trailer),
    busy = (x) => activeTrips(x).some((r) => r.id !== id);
  if (!findDriver(driver) || findDriver(driver).gone) return 'اختر السواق أولًا';
  if (!t) return 'اختر الرأس أولًا';
  if (!m) return 'اختر المقطورة أولًا';
  if (busy(driver)) return 'السواق لديه رحلة أخرى';
  if (busy(truck) || busy(trailer)) return 'الرأس أو المقطورة في رحلة أخرى';
  if (t.shop || m.shop) return 'الرأس أو المقطورة في الورشة';
  return '';
}

/** Send a trip to its driver. Pass asReturn to replace the empty return of the last trip. */
export function startTrip(r, { truck, trailer, driver, bayan }, asReturn) {
  const t = findTruck(truck),
    last = asReturn && returnLoadOf(r, t);
  assignDriver(findDriver(driver), t);
  coupleTrailer(findTrailer(trailer), t);
  Object.assign(r, { status: 'assigned', truck, trailer, driver, bayan });
  if (last) linkReturnLoad(r, last);
}

/** Give a trip back to "needs a truck". */
export function releaseTruck(r) {
  const t = findTruck(r.truck);
  if (r.returnOf) unlinkReturnLoad(r);
  if (r.run) Object.assign(r, r.q);
  for (const k of ['run', 'q', 'loadAt', 'ext']) delete r[k];
  for (const x of r.loads || []) delete x.at;
  Object.assign(r, { status: 'approved', truck: '', trailer: '', driver: '' });
  if (t && !activeTrip(t.id)) assignDriver(null, t);
}

// ---- Canceling

/** Why a trip cannot be canceled, or ''. */
export function cancelProblem(r) {
  if (!['draft', 'quote', 'approved', 'booked', 'assigned'].includes(r.status) || hasLoaded(r))
    return 'البضاعة على الشاحنة، سلّمها أو أعدها أولًا';
  if (joinedTrips(r).length) return 'رحلة أخرى مضمومة إليها، ألغها أو انقلها أولًا';
  return '';
}

const hasLoaded = (r) => !!r.pickup || (r.loads || []).some((x) => x.pickup);

/** Cancel a trip that has not loaded. Payments and expenses stay recorded. */
export function cancelTrip(r, by, why) {
  const was = r.status;
  if (['booked', 'assigned'].includes(was)) {
    const { truck, driver } = r;
    releaseTruck(r);
    r.hadTruck = truck;
    r.hadDriver = driver;
  }
  Object.assign(r, { status: 'canceled', cancel: { by, why, was, at: Date.now() } });
}

/** Open a refused or canceled trip again as a quote. */
export function reopenTrip(r) {
  for (const k of ['cancel', 'why', 'approvedAt', 'approvedBy', 'approvedVia', 'ok', 'hadTruck', 'hadDriver'])
    delete r[k];
  Object.assign(r, { status: 'draft', truck: '', trailer: '', driver: '', prog: 0 });
}

// ---- Changing the truck

/**
 * Move a trip, and those joined to it, to another truck.
 * The old truck stays in `city`; `km` is what it drove for this trip.
 */
export function changeTruck(r, { truck, trailer, driver, city, km, shop, why }) {
  const old = findTruck(r.truck),
    oldDriver = r.driver,
    t = findTruck(truck),
    moved = activeTrips(r.truck);
  assignDriver(null, old);
  Object.assign(old, { city, shop: shop || old.shop, odo: old.odo + km });
  const before = findDriver(oldDriver);
  if (before) before.city = city;
  t.city = city;
  coupleTrailer(findTrailer(trailer), t);
  t.city = city;
  assignDriver(findDriver(driver), t);
  for (const x of moved) {
    (x.moves ??= []).push({ a: old.id, b: truck, da: oldDriver, db: driver, city, why, at: Date.now() });
    Object.assign(x, { truck, trailer, driver });
  }
  r.kmOther = (r.kmOther || 0) + km;
}

// ---- Problems on the road

/** Reported problems that nobody closed. */
export const openIssues = (r) => (r.issues || []).filter((x) => !x.done);
