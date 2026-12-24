/**
 * Logic of the first-run wizard.
 */
import { DEFAULT_LIVERY, TRAILER_KINDS } from '../config/vehicles.js';
import { selectCalcTruck } from '../domain/fleet.js';
import { createParts } from '../domain/parts.js';
import { distanceKm, vatRateFor } from '../domain/routes.js';
import { $ } from '../lib/dom.js';
import { parseNumber } from '../lib/format.js';
import { saveState, state } from '../state/store.js';
import { cleanPlate } from '../domain/plates.js';
import { KM_PER_DAY } from '../config/constants.js';
import { isOn } from '../domain/features.js';

/** The choice of features comes before step 1, so that a saved wizard keeps its place. */
export const FEATURES_STEP = 0.5;

/** Steps in order; drivers are asked for only if the owner follows them. */
export const onboardingSteps = () => [FEATURES_STEP, 1, 2, ...(isOn('drivers') ? [3] : []), 4];

/** Names typed in the wizard. */
export const onboardingDrivers = () => [
  ...new Set(
    state.ob.D.split(/[\n,،]/)
      .map((x) => x.replace(/^[\s\d.)\-•*]+/, '').trim())
      .filter(Boolean),
  ),
];

/** Number of drivers as text. */
export const driverCountText = (n) =>
  n
    ? `${n === 1 ? 'سواق واحد' : n === 2 ? 'سواقين' : n + (n < 11 ? ' سواقين' : ' سواق')}`
    : 'يمكنك إضافتهم لاحقًا.';

/** Trailers chosen in the wizard. */
export const onboardingTrailers = () =>
  Object.keys(TRAILER_KINDS).flatMap((k) =>
    Array.from(
      {
        length: state.ob.M[k] || 0,
      },
      (_, i) => ({
        name: k + ' ' + (i + 1),
        type: k,
        paint: DEFAULT_LIVERY[k],
      }),
    ),
  );

/** Keep one row per truck. */
export function syncOnboardingRows() {
  const o = state.ob,
    D = onboardingDrivers(),
    M = onboardingTrailers();
  o.T.forEach((t, i) => {
    const q = (o.R[i] ??= {
      s: 'empty',
      d: '',
      m: '',
      city: o.R[0]?.city || 'جدة',
      from: '',
      to: '',
      c: '',
      p: '',
    });
    if (q.s !== 'trip' || (q.d !== '' && +q.d >= D.length)) q.d = '';
    if (q.m !== '' && +q.m >= M.length) q.m = '';
  });
  o.R.length = o.T.length;
}

/** Turn the answers into a ledger. */
export function finishOnboarding() {
  const o = state.ob,
    D = onboardingDrivers(),
    M = onboardingTrailers(),
    now = Date.now(),
    base = {
      buy: 0,
      resale: 0,
      years: 8,
      ins: 0,
      permits: 0,
    };
  const T = o.T.map((t, i) => ({
    id: 't' + (i + 1),
    name: t.name.trim() || 'شاحنة ' + (i + 1),
    make: t.make || 'man',
    paint: t.paint,
    plate: cleanPlate(t.plate),
    city: o.R[i].city,
    odo: parseNumber(t.odo),
    ...base,
    docs: {},
    parts: createParts(0, parseNumber(t.odo)),
    unk: 1,
    shop: o.R[i].s === 'shop',
    driver: o.R[i].d === '' ? '' : 'd' + (+o.R[i].d + 1),
    norm: 40,
    trailer: o.R[i].m === '' ? '' : 'm' + (+o.R[i].m + 1),
    since: now,
    added: now,
  }));
  const city = (f) => {
    const i = o.R.findIndex(f);
    return i < 0 ? o.R[0].city : o.R[i].s === 'trip' ? o.R[i].from : o.R[i].city;
  };
  Object.assign(state, {
    trucks: T,
    trailers: M.map((m, i) => ({
      id: 'm' + (i + 1),
      ...m,
      ...base,
      years: 10,
      city: city((q) => q.m === String(i)),
      odo: 0,
      docs: {},
      parts: createParts(1, 0),
      unk: 1,
      shop: false,
      since: now,
      added: now,
    })),
    drivers: D.map((n, i) => ({
      id: 'd' + (i + 1),
      name: n,
      salary: 0,
      city: city((q) => q.d === String(i)),
      since: now,
      added: now,
    })),
  });
  o.R.forEach((q, i) => {
    if (q.s !== 'trip') return;
    const t = T[i],
      km = distanceKm(q.from, q.to) || 0,
      p = parseNumber(q.p);
    t.city = q.from;
    state.trips.push({
      id: 'R-' + state.next++,
      truck: t.id,
      trailer: t.trailer,
      driver: t.driver,
      customer: q.c.trim() || 'عميل غير مسجّل',
      from: q.from,
      to: q.to,
      cargo: 'غير مسجّلة',
      weight: 0,
      unit: 'trip',
      rate: p,
      price: p,
      km,
      empty: 0,
      days: Math.max(1, Math.ceil(km / KM_PER_DAY) + 1),
      status: 'transit',
      bayan: '',
      created: now,
      approvedAt: now,
      approvedBy: 'قبل البرنامج',
      startAt: 0,
      eta: 0,
      prog: 0,
      dep: 0,
      term: 30,
      free: state.cfg.free,
      late: state.cfg.late,
      loads: [],
      more: [],
      pays: [],
      need: '',
      vat: vatRateFor(q),
      pickup: {
        photos: [],
        name: 'حُمّلت قبل بدء استخدام البرنامج',
        sig: '',
        note: '',
        before: 1,
        at: now,
      },
    });
  });
  state.tk = 't1';
  state.drv = state.drivers[0]?.id || '';
  state.ob = null;
  state.next0 = state.next;
  selectCalcTruck('t1');
}

/** Store a wizard input. */
export const setOnboardingValue = (t) => {
  const a = t.dataset.ob.split(':');
  if (a.length === 1) state.ob[a[0]] = t.value;
  else state.ob[a[0]][a[1]][a[2]] = t.value;
  if (a[0] === 'D') $('#ob-n').textContent = driverCountText(onboardingDrivers().length);
  saveState();
  return a;
};
