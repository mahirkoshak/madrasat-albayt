/**
 * Recording a whole trip at once by the office, when its driver did not record it.
 * These functions change the state, so call them inside commit().
 */
import { findDriver } from './drivers.js';
import { isOn } from './features.js';
import { findTrailer, findTruck } from './fleet.js';
import { activeTrip, arrivedAtStop, currentStop, damagedStops, isDelivered, waitingFee } from './trips.js';
import { recordArrival, recordDelivered, recordLoaded, releaseTruck } from './workflow.js';
import { RUNNING_STATUSES } from '../config/constants.js';
import { state } from '../state/store.js';
import { newId } from '../lib/id.js';

const proof = (r, at, name, more) => ({
  photos: [],
  name,
  sig: '',
  note: '',
  bad: false,
  by: r.driver,
  via: 'office',
  at,
  ...more,
});
const lastProof = (r, x) => proof(r, x.end, x.taker, { photos: x.pictures, note: x.note, bad: x.bad });

/** Spending, payment and numbers of the trip. */
function addDetails(r, x) {
  if (x.bayan) r.bayan = x.bayan;
  if (x.got) r.got = x.got;
  if (x.slip) r.slip = x.slip;
  if (x.filled) {
    r.liters = x.filled;
    if (r.unit === 'liter') r.price = Math.round(x.filled * r.rate * 100) / 100;
  }
  if (Object.keys(x.papers || {}).length) r.papers = { ...r.papers, ...x.papers };
  delete r.hold;
  if (x.paid) (r.pays ??= []).push({ id: newId('p'), amount: x.paid, at: x.end, note: '' });
  x.spending.forEach((e) =>
    state.exps.push({
      id: newId('e'),
      truck: r.truck,
      trip: r.id,
      driver: '',
      kind: e.kind,
      amount: e.amount,
      liters: e.liters,
      note: '',
      photo: '',
      no: '',
      at: x.end,
    }),
  );
}

/** A trip that is on the road here: every step that is still open is recorded, up to the delivery. */
export function finishTrip(r, x) {
  addDetails(r, x);
  while (!isDelivered(r)) {
    const c = currentStop(r),
      loading = c.k === 'p';
    if (!arrivedAtStop(r, c)) recordArrival(r, 'office', loading ? x.atLoad : x.atEnd);
    if (loading) recordLoaded(r, proof(r, x.loaded, x.giver));
    else recordDelivered(r, currentStop(r).o ? proof(r, x.end, x.taker) : lastProof(r, x));
  }
}

/**
 * A trip that was never here. The truck and driver may be on another trip by now, so they are moved
 * only when this is the last thing they did.
 */
export function recordPastTrip(r, { truck, trailer, driver }, x) {
  const t = findTruck(truck),
    m = findTrailer(trailer),
    d = findDriver(driver),
    newest = !activeTrip(truck) && !state.trips.some((o) => o !== r && o.truck === truck && o.endAt > x.end);
  Object.assign(r, {
    truck,
    trailer,
    driver,
    assignedAt: x.atLoad,
    loadAt: x.atLoad,
    loadVia: 'office',
    pickup: proof(r, x.loaded, x.giver),
    startAt: x.loaded,
    arrivedAt: x.atEnd,
    arriveVia: 'office',
    endAt: x.end,
    drop: lastProof(r, x),
    status: 'delivered',
  });
  for (const s of r.loads || [])
    Object.assign(s, { at: x.atLoad, via: 'office', pickup: proof(r, x.loaded, x.giver) });
  for (const s of r.more || [])
    Object.assign(s, { at: x.atEnd, via: 'office', drop: proof(r, x.end, x.taker) });
  addDetails(r, x);
  // an odometer that was read after the trip has its kilometres already
  for (const v of [t, m]) if (v && !(v.odoAt > x.end)) v.odo += r.km + r.empty;
  if (newest) {
    t.city = r.to;
    if (m) m.city = r.to;
    if (d && !activeTrip(d.id)) d.city = r.to;
  }
  const undecided = damagedStops(r).length || (isOn('due') && waitingFee(r));
  if ((!isOn('proof') || r.own) && !undecided) Object.assign(r, { status: 'closed', closedAt: Date.now() });
}

/**
 * A fuel run as its receipt tells it. The plan was only a draft: when another truck, tank or driver went,
 * the planned ones are free again and the run is recorded for those that went.
 */
export function finishFromReceipt(r, x) {
  const who = x.who || r,
    asPlanned = ['truck', 'trailer', 'driver'].every((k) => (who[k] || '') === (r[k] || ''));
  if (RUNNING_STATUSES.includes(r.status)) {
    if (asPlanned) return finishTrip(r, x);
    releaseTruck(r);
  }
  recordPastTrip(r, { truck: who.truck, trailer: who.trailer, driver: who.driver }, x);
}
