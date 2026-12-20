/**
 * Distances, routes and VAT by route.
 */
import { CITIES, DISTANCE_CITIES, DISTANCE_TABLE, FOREIGN_CITIES, ROADS } from '../config/roads.js';
import { state } from '../state/store.js';

/** Shortest chain of road links, for drawing only. */
export function findWay(a, b) {
  if (a === b)
    return {
      d: 0,
      p: [a],
    };
  const D = {
      [a]: 0,
    },
    F = {},
    Q = new Set(CITIES);
  if (!Q.has(a) || !Q.has(b))
    return {
      d: null,
      p: [a, b],
    };
  while (Q.size) {
    let u = null;
    for (const c of Q) if (c in D && (u === null || D[c] < D[u])) u = c;
    if (u === null || u === b) break;
    Q.delete(u);
    for (const [x, y, k] of ROADS) {
      const v = x === u ? y : y === u ? x : null;
      if (v) {
        const d = D[u] + +k;
        if (!(v in D) || d < D[v]) {
          D[v] = d;
          F[v] = u;
        }
      }
    }
  }
  const p = [b];
  while (F[p[0]]) p.unshift(F[p[0]]);
  return {
    d: D[b] ?? null,
    p,
  };
}

/** Road kilometres between two cities, 0 for the same city, null if unknown. */
export const distanceKm = (a, b) => {
  if (!a || !b) return null;
  if (a === b) return 0;
  const i = DISTANCE_CITIES.indexOf(a),
    j = DISTANCE_CITIES.indexOf(b);
  return i < 0 || j < 0 ? null : DISTANCE_TABLE[Math.min(i, j)][Math.abs(i - j) - 1];
};

/** 15 inside Saudi Arabia, 0 when any stop is abroad (international transport). */
export const vatRateFor = (r) =>
  [r.from, r.to, ...(r.loads || []), ...(r.more || [])].some((x) => FOREIGN_CITIES[x?.city || x]) ? 0 : 15;

/** Fill distance and days of the price calculator. */
export function applyCalcRoute() {
  const c = state.calc,
    d = distanceKm(c.from, c.to);
  if (d !== null && d > 0) c.km = d;
  c.empty = c.ret === 'empty' ? c.km : 0;
  c.days = Math.max(1, Math.ceil((c.km + c.empty) / 700) + 1);
}

/** Route link for comparing the distance. */
export const googleMapsUrl = () =>
  'https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=' +
  encodeURIComponent(state.calc.from) +
  '&destination=' +
  encodeURIComponent(state.calc.to);
