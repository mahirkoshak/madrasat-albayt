/**
 * Wear of consumable parts.
 */
import { DAY_MS } from '../config/constants.js';
import { HEAD_PARTS, PART_DEFS, TRAILER_PARTS } from '../config/vehicles.js';
import { monthStats } from './fleet.js';
import { countText, daysText, formatInt } from '../lib/format.js';

/** Remaining life of one part and how urgent it is. */
export function partStatus(t, k) {
  const p = t.parts[k];
  if (p.ty?.length) p.last = Math.min(...p.ty.map((x) => x.last));
  const time = k === 'batt',
    pace = Math.max(1, (monthStats(t).km || 6000) / 30),
    rem = time
      ? Math.round((p.last + p.life * 30 * DAY_MS - Date.now()) / DAY_MS)
      : Math.round(p.last + p.life - t.odo),
    life = time ? p.life * 30 : p.life,
    f = rem / Math.max(1, life),
    days = time ? rem : Math.round(rem / pace);
  return {
    days: p.q ? 1e6 + Object.keys(PART_DEFS).indexOf(k) : days,
    q: p.q,
    o: t,
    k,
    n: PART_DEFS[k][0],
    ty: p.ty,
    time,
    rem,
    life,
    f,
    cost: p.cost,
    c: p.q ? '' : rem < 0 || f < 0.05 || days <= 10 ? 'x' : days <= 60 ? 'w' : '',
  };
}

/** Parts of the given vehicles, most urgent first. */
export const partsOf = (...o) =>
  o
    .flatMap((t) => (t ? Object.keys(t.parts).map((k) => partStatus(t, k)) : []))
    .sort((a, b) => a.days - b.days);

/** Remaining km or days as text. */
export const remainingText = (x, v = x.rem) =>
  v < 0
    ? `تجاوز الموعد بـ ${x.time ? daysText(-v) : formatInt(-v) + ' كم'}`
    : x.time
      ? daysText(v)
      : formatInt(v) + ' كم';

/** Cost of parts per km. */
export const wearCostPerKm = (t, ks) =>
  ks.reduce((s, k) => s + (!t?.parts[k] ? 0 : t.parts[k].cost / Math.max(1, t.parts[k].life)), 0);

/** Position name of a tyre. */
export const tyrePosition = (k, i) =>
  k === 'steer'
    ? ['يسار', 'يمين'][i]
    : (k === 'trail' ? `محور ${(i >> 2) + 1}، ` : '') +
      ['يسار خارجي', 'يسار داخلي', 'يمين داخلي', 'يمين خارجي'][i % 4];

/** Remaining km of one tyre. */
export const tyreRemaining = (x, i) => Math.round(x.ty[i].last + x.o.parts[x.k].life - x.o.odo);

/** Remaining life with its prefix. */
export const remainingLabel = (x) =>
  x.q ? 'غير معروف' : x.rem < 0 ? remainingText(x) : 'بقي ' + remainingText(x);

/** What a trip uses of a part. */
export const partUse = (x, km, days) => (x.time ? days : km);

/** Parts that would run out during a trip. */
export const partsFailingOnTrip = (t, m, km, days) =>
  partsOf(t, m).filter((x) => x.rem - partUse(x, km, days) < 0);

/** Time until a part is due. */
export const timeUntilText = (x) =>
  x.days > 60
    ? `نحو ${formatInt(Math.round(x.days / 30))} ${Math.round(x.days / 30) < 11 ? 'أشهر' : 'شهرًا'}`
    : `نحو ${daysText(Math.max(1, x.days))}`;

/** Parts of a new vehicle, with unknown wear. */
export const createParts = (M, odo) => {
  const P = {};
  for (const k of M ? TRAILER_PARTS : HEAD_PARTS) {
    P[k] = {
      life: PART_DEFS[k][1],
      cost: PART_DEFS[k][2],
      last: k === 'batt' ? Date.now() : odo,
      q: 1,
    };
    const n = {
      steer: 2,
      drive: 4,
      trail: 12,
    }[k];
    if (n)
      P[k].ty = Array.from(
        {
          length: n,
        },
        () => ({
          no: '',
          last: odo,
        }),
      );
  }
  return P;
};

/** Set a part from a rough condition. */
export const setPartWear = (o, k, f) => {
  const p = o.parts[k];
  delete p.q;
  p.last = k === 'batt' ? Date.now() - (1 - f) * p.life * 30 * DAY_MS : Math.round(o.odo - (1 - f) * p.life);
  if (p.ty) p.ty.forEach((y) => (y.last = p.last));
};

/** A new part was put in. */
export function replacePart(o, k) {
  const p = o.parts[k];
  delete p.q;
  p.last = k === 'batt' ? Date.now() : o.odo;
  if (p.ty) p.ty = p.ty.map(() => ({ no: '', last: o.odo }));
}

/** One-line condition of a vehicle. */
export const healthText = (P) => {
  if (P.some((x) => x.q) && !P.some((x) => x.c === 'x')) return 'أكمل حالة القطع';
  const bad = P.filter((x) => x.c === 'x').length;
  return bad
    ? `${countText(bad, 'قطعة واحدة تحتاج إلى', 'قطعتان تحتاجان إلى', 'قطع تحتاج إلى', 'قطعة تحتاج إلى')} تغيير قريب`
    : P.some((x) => x.c)
      ? 'لا شيء عاجل'
      : 'كل القطع بحالة جيدة';
};
