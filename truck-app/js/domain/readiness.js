/**
 * Whether a truck, trailer or driver may go on a trip: papers valid until its end, parts that last, and nobody busy.
 * Only what was recorded can stop them; what is not recorded is listed as unknown.
 */
import { DAY_MS, DRIVER_DOCS, VEHICLE_DOCS } from '../config/constants.js';
import { TANK_TYPE } from '../config/fuel.js';
import { leavesKingdom } from './cities.js';
import { activeDrivers, driverCity, findDriver, truckOfDriver } from './drivers.js';
import { isOn } from './features.js';
import { availableTrailers, findTrailer, findTruck, headOfTrailer, isTrailer } from './fleet.js';
import { partsFailingOnTrip, partsOf } from './parts.js';
import { distanceKm } from './routes.js';
import { activeTrips, findTrip } from './trips.js';
import { tripWindow } from './workflow.js';
import { state } from '../state/store.js';

/** What a trip asks of them. `id` is the trip itself, which does not count as another trip. */
export const jobOf = (r, end = r && tripWindow(r)[1]) =>
  r
    ? {
        id: r.id,
        from: r.from,
        need: r.need || '',
        km: (r.km || 0) + (r.empty || 0),
        days: r.days || 1,
        out: leavesKingdom(r),
        end,
      }
    : { need: '', km: 0, days: 1, out: false, end: Date.now() + DAY_MS };

/** A paper is valid until the end of its last day. */
const lastMoment = (t) => new Date(t).setHours(24, 0, 0, 0);

function checkPapers(papers, job, result) {
  for (const [label, date] of papers) {
    if (!date) result.unknown.push(label);
    else if (lastMoment(date) <= Date.now()) result.stop.push(`انتهت صلاحية ${label}`);
    else if (lastMoment(date) <= job.end) result.stop.push(`تنتهي صلاحية ${label} قبل نهاية الرحلة`);
    else result.valid.push(label);
  }
}

const isBusy = (id, job) => activeTrips(id).some((r) => r.id !== job.id);

/** { busy, stop: reasons, unknown: labels, valid: labels } of a truck head or a trailer. */
export function checkVehicle(x, job) {
  const result = { x, busy: isBusy(x.id, job), stop: x.shop ? ['في الورشة'] : [], unknown: [], valid: [] };
  if (!isOn('care')) return result;
  checkPapers(
    VEHICLE_DOCS.filter(([k]) => !isTrailer(x) || k === 'insp').map(([k, label]) => [label, x.docs?.[k]]),
    job,
    result,
  );
  const known = partsOf(x).filter((p) => !p.q),
    failing = partsFailingOnTrip(x, 0, job.km, job.days).filter((p) => !p.q);
  for (const p of failing) result.stop.push(`يلزم تغيير ${p.n}${p.rem < 0 ? '' : ' قبل الرحلة'}`);
  if (known.length < Object.keys(x.parts).length) result.unknown.push('حالة بعض القطع');
  else if (!failing.length) result.valid.push('القطع والكفرات');
  return result;
}

/** The same for a driver. `tank`: the trip carries fuel. */
export function checkDriver(d, job, tank) {
  const result = { x: d, busy: isBusy(d.id, job), stop: [], unknown: [], valid: [] },
    keys = ['iqama', 'lic', 'card', ...(job.out ? ['pass'] : []), ...(tank ? ['haz'] : [])];
  checkPapers(
    keys.map((k) => [DRIVER_DOCS[k][0], d.docs?.[k]?.exp]),
    job,
    result,
  );
  return result;
}

/** 'ready', 'busy' (it can only be booked for later) or 'no'. */
export const readiness = (check) => (check.stop.length ? 'no' : check.busy ? 'busy' : 'ready');

const RANK = { ready: 0, busy: 1, no: 2 };
/** Order of a list: ready first, then those with more recorded, then by `more`. */
const byReadiness = (more) => (a, b) =>
  RANK[readiness(a)] - RANK[readiness(b)] || more(a, b) || a.unknown.length - b.unknown.length;

/** All heads, best first: { ...check, x: truck }. */
export function checkTrucks(job) {
  const far = (c) => distanceKm(c.x.city, job.from) ?? 9e9,
    fits = (c) => !!job.need && findTrailer(c.x.trailer)?.type === job.need;
  return state.trucks
    .map((t) => checkVehicle(t, job))
    .sort(byReadiness((a, b) => fits(b) - fits(a) || far(a) - far(b)));
}

/** Trailers for a head, best first: its own, then one of the needed type that nobody pulls. */
export function checkTrailers(t, job) {
  const fits = (c) => !job.need || c.x.type === job.need,
    own = (c) => c.x.id === t?.trailer,
    alone = (c) => !headOfTrailer(c.x);
  return state.trailers
    .filter((m) => m.shop || availableTrailers(t).includes(m))
    .map((m) => checkVehicle(m, job))
    .sort(byReadiness((a, b) => fits(b) - fits(a) || own(b) - own(a) || alone(b) - alone(a)));
}

/** Drivers for a head, best first: the one on it, then one who is free in its city. */
export function checkDrivers(t, job, tank) {
  const on = (c) => !!t && c.x.id === t.driver,
    here = (c) => driverCity(c.x) === t?.city && !truckOfDriver(c.x);
  return activeDrivers()
    .map((d) => checkDriver(d, job, tank))
    .sort(byReadiness((a, b) => on(b) - on(a) || a.unknown.length - b.unknown.length || here(b) - here(a)));
}

/**
 * A head with the trailer it would take, for the short forms where only the head is chosen:
 * { truck, trailer, checks, group, reasons }.
 */
export function checkPair(truck, job) {
  const head = checkVehicle(truck, job),
    trailers = job.need
      ? checkTrailers(truck, job).filter((c) => c.x.type === job.need)
      : findTrailer(truck.trailer)
        ? [checkVehicle(findTrailer(truck.trailer), job)]
        : [],
    trailer = trailers[0],
    checks = [head, ...(trailer ? [trailer] : [])],
    reasons = checks.flatMap((c) => c.stop.map((s) => (c === head ? s : `${c.x.name}: ${s}`)));
  if (job.need && !trailer) reasons.push(`لا يوجد ${job.need} متاح لها`);
  return {
    truck,
    trailer: trailer?.x,
    checks,
    reasons,
    group: reasons.length ? 'no' : checks.some((c) => c.busy) ? 'busy' : 'ready',
  };
}

/** Pairs for the short forms, best first. */
export const checkPairs = (job) =>
  checkTrucks(job)
    .map((c) => checkPair(c.x, job))
    .sort((a, b) => RANK[a.group] - RANK[b.group]);

const problemOf = (checks, later) => {
  const c = checks.find((x) => x.stop.length || (x.busy && !later));
  return c ? `${c.x.name}: ${c.stop[0] || 'في رحلة أخرى'}` : '';
};

/** Checks of a full choice. */
export function checkChoice({ truck, trailer, driver }, job) {
  const t = findTruck(truck),
    m = findTrailer(trailer),
    d = isOn('drivers') ? findDriver(driver) : undefined;
  return [
    ...[t, m].filter(Boolean).map((x) => checkVehicle(x, job)),
    ...(d ? [checkDriver(d, job, m?.type === TANK_TYPE)] : []),
  ];
}

/** Why a trip cannot be sent to its driver now, or ''. */
export function startProblem(choice, id) {
  if (isOn('drivers') && (!findDriver(choice.driver) || findDriver(choice.driver).gone))
    return 'اختر السواق أولًا';
  if (!findTruck(choice.truck)) return 'اختر الرأس أولًا';
  if (!findTrailer(choice.trailer)) return 'اختر المقطورة أولًا';
  return problemOf(checkChoice(choice, { ...jobOf(findTrip(id)), id }), false);
}

/** Why they cannot be booked either, or ''. Being on a trip now does not matter. */
export const bookProblem = (choice, job) => problemOf(checkChoice(choice, job), true);
