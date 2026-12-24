/**
 * Life of a trip after the customer accepts: booking, sending, changing the truck, canceling, return loads.
 * These functions change the state, so call them inside commit().
 */
import { DAY_MS, KM_PER_DAY, RUNNING_STATUSES } from '../config/constants.js';
import { assignDriver, findDriver } from './drivers.js';
import { coupleTrailer, findTrailer, findTruck } from './fleet.js';
import { distanceKm } from './routes.js';
import {
  activeTrip,
  activeTrips,
  currentStop,
  damagedStops,
  waitingFee,
  expectedEnd,
  findTrip,
  isDelivered,
} from './trips.js';
import { state } from '../state/store.js';
import { isOn } from './features.js';

/** A truck that waited longer than this after a delivery is no longer on its way back. */
const RETURN_LOAD_DAYS = 14;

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
    lastDays: Math.min(last.days, Math.max(1, last.days - daysFor(saved))),
    days: Math.min(r.days, Math.max(1, r.days - daysFor(own))),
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
  if (RUNNING_STATUSES.includes(r.status)) return [0, Math.max(expectedEnd(r), Date.now())];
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
  if (isOn('drivers') && (!findDriver(driver) || findDriver(driver).gone)) return 'اختر السواق أولًا';
  if (!t) return 'اختر الرأس أولًا';
  if (!m) return 'اختر المقطورة أولًا';
  if (driver && busy(driver)) return 'السواق لديه رحلة أخرى';
  if (busy(truck) || busy(trailer)) return 'الرأس أو المقطورة في رحلة أخرى';
  if (t.shop || m.shop) return 'الرأس أو المقطورة في الورشة';
  return '';
}

/** Send a trip to its driver. Pass asReturn to replace the empty return of the last trip. */
export function startTrip(r, { truck, trailer, driver, bayan }, asReturn) {
  const t = findTruck(truck),
    last = asReturn && returnLoadOf(r, t);
  assignDriver(findDriver(driver), t);
  if (trailer) coupleTrailer(findTrailer(trailer), t);
  Object.assign(r, { status: 'assigned', assignedAt: Date.now(), truck, trailer, driver, bayan });
  if (last) linkReturnLoad(r, last);
}

/** Give a trip back to "needs a truck". */
export function releaseTruck(r) {
  const t = findTruck(r.truck);
  if (r.returnOf) unlinkReturnLoad(r);
  if (r.run) Object.assign(r, r.q);
  for (const k of ['run', 'q', 'loadAt', 'loadVia', 'assignedAt', 'ext']) delete r[k];
  for (const x of r.loads || []) for (const k of ['at', 'via']) delete x[k];
  Object.assign(r, { status: 'approved', truck: '', trailer: '', driver: '' });
  if (t && !activeTrip(t.id)) assignDriver(null, t);
}

// ---- Canceling

/** Why a trip cannot be canceled, or ''. */
export function cancelProblem(r) {
  if (!['draft', 'quote', 'approved', 'booked', 'assigned'].includes(r.status) || hasLoaded(r))
    return 'البضاعة على الشاحنة، سلّمها أو أعدها أولًا';
  if (r.ext?.paid) return 'سجّلت دفع أجرة الناقل، غيّرها إلى غير مدفوعة أولًا';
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
  for (const k of [
    'cancel',
    'why',
    'approvedAt',
    'approvedBy',
    'approvedVia',
    'direct',
    'ok',
    'sentAt',
    'hadTruck',
    'hadDriver',
  ])
    delete r[k];
  if (r.unit === 'liter') Object.assign(r, { unit: 'trip', rate: r.price }); // the quote form has no price for a litre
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
  const oldTrailer = findTrailer(r.trailer);
  if (oldTrailer && oldTrailer.id !== trailer) {
    oldTrailer.odo += km;
    r.kmTrailerOther = (r.kmTrailerOther || 0) + km;
  }
  for (const x of moved) {
    (x.moves ??= []).push({ a: old.id, b: truck, da: oldDriver, db: driver, city, why, at: Date.now() });
    Object.assign(x, { truck, trailer, driver });
  }
  r.kmOther = (r.kmOther || 0) + km;
}

// ---- What happens on the road. `via` says who recorded it: 'driver' on his own page, or 'office'.

/** The truck reached its next stop. */
export function recordArrival(r, via, at = Date.now()) {
  const c = currentStop(r);
  if (c.o) Object.assign(c.o, { at, via });
  else Object.assign(r, c.k === 'p' ? { loadAt: at, loadVia: via } : { arrivedAt: at, arriveVia: via });
  if (c.k === 'd') r.status = 'arrived';
}

/** The goods of this stop are on the truck. After the last loading stop the trip is on the road. */
export function recordLoaded(r, proof) {
  const c = currentStop(r);
  if (c.o) c.o.pickup = proof;
  else r.pickup = proof;
  if (!r.loads?.some((x) => !x.pickup)) Object.assign(r, { status: 'transit', startAt: proof.at });
}

/** The goods of this stop are delivered. After the last one the truck and the driver are free. */
export function recordDelivered(r, proof) {
  const c = currentStop(r),
    t = findTruck(r.truck),
    m = findTrailer(r.trailer);
  if (t) t.city = c.city;
  if (c.o) {
    c.o.drop = proof;
    r.status = 'transit';
    return;
  }
  Object.assign(r, { status: 'delivered', endAt: proof.at, drop: proof });
  if (t) t.odo += r.km + r.empty - (r.kmOther || 0);
  if (m) {
    m.city = r.to;
    m.odo += r.km + r.empty - (r.kmTrailerOther || 0);
  }
  if (t && !activeTrip(t.id)) assignDriver(null, t);
  // Without the review, or at our own station, the trip ends here, unless there is something to decide
  const undecided = damagedStops(r).length || (isOn('due') && waitingFee(r));
  if ((!isOn('proof') || r.own) && !undecided) Object.assign(r, { status: 'closed', closedAt: Date.now() });
}

/** The driver pressed "arrived" by mistake: back to where the trip was. */
export function undoArrival(r) {
  if (r.status === 'assigned') {
    const at = [...(r.loads || [])].reverse().find((x) => x.at && !x.pickup);
    for (const k of ['at', 'via']) at && delete at[k];
    if (!at && !r.pickup) for (const k of ['loadAt', 'loadVia']) delete r[k];
  } else if (r.status === 'arrived') {
    const at = (r.more || []).find((x) => x.at && !x.drop);
    for (const k of ['at', 'via']) at && delete at[k];
    if (!at) for (const k of ['arrivedAt', 'arriveVia']) delete r[k];
    r.status = 'transit';
  }
}

// ---- The empty way back

/**
 * The empty return that follows the last delivery of a truck: { r, to, at }, or null.
 * Nobody reports it, so `at` is an estimate, and the truck's city stays where it delivered until the office says so.
 */
export function emptyReturnOf(t) {
  const last = state.trips
    .filter((x) => x.truck === t.id && isDelivered(x) && !x.run && !x.ext)
    .sort((a, b) => b.endAt - a.endAt)[0];
  if (!last?.empty || last.returnedBy || last.to === last.from || t.city !== last.to) return null;
  if (Date.now() - last.endAt > RETURN_LOAD_DAYS * DAY_MS) return null;
  return { r: last, to: last.from, at: last.endAt + (last.empty / KM_PER_DAY) * DAY_MS };
}

/** The truck is back: it, its trailer and the driver of that trip are in the city it left from. */
export function confirmReturn(t) {
  const back = emptyReturnOf(t);
  if (!back) return;
  const d = findDriver(back.r.driver);
  t.city = back.to;
  if (d && !activeTrip(d.id) && d.city === back.r.to) d.city = back.to;
}

// ---- Problems on the road

/** Reported problems that nobody closed. */
export const openIssues = (r) => (r.issues || []).filter((x) => !x.done);
