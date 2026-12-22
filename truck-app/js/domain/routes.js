/**
 * Distances, routes and VAT by route.
 */
import { PLACE_ROADS } from '../config/places.js';
import { CITIES, DISTANCE_CITIES, DISTANCE_TABLE, ROADS } from '../config/roads.js';
import { state } from '../state/store.js';
import { cityCoordinates, isForeign, leavesKingdom } from './cities.js';
import { KM_PER_DAY } from '../config/constants.js';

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

const DETOUR = 1.2, // roads are about a fifth longer than a straight line
  tableKm = (i, j) => (i === j ? 0 : DISTANCE_TABLE[Math.min(i, j)][Math.abs(i - j) - 1]);

/** Known roads of a city to the table cities: Map of table index → km. A table city knows itself. */
function roadsOf(city) {
  const i = DISTANCE_CITIES.indexOf(city);
  if (i >= 0) return new Map([[i, 0]]);
  return new Map(
    Object.hasOwn(PLACE_ROADS, city)
      ? PLACE_ROADS[city].split(' ').map((road) => road.split(':').map(Number))
      : [],
  );
}

/** Kilometres in a straight line. */
function straightKm([lng1, lat1], [lng2, lat2]) {
  const rad = Math.PI / 180,
    h =
      Math.sin(((lat2 - lat1) * rad) / 2) ** 2 +
      Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(((lng2 - lng1) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

/** The way through table cities with the fewest kilometres: { km, via: indexes }. */
function wayThroughHubs(a, b) {
  let best = { km: Infinity, via: [] };
  for (const [i, x] of roadsOf(a))
    for (const [j, y] of roadsOf(b)) {
      const km = x + tableKm(i, j) + y;
      if (km < best.km) best = { km, via: i === j ? [i] : [i, j] };
    }
  return best;
}

/**
 * Near places can have a shorter road than the way through a big city. That road is estimated from the straight line,
 * and from the difference of both places' roads to the same city, which it cannot be shorter than.
 * Checked on 943 known roads: half are within 3%, nine of ten within 14%.
 */
function estimatedKm(a, b) {
  const [roadsA, roadsB, from, to] = [roadsOf(a), roadsOf(b), cityCoordinates(a), cityCoordinates(b)];
  if (!roadsA.size || !roadsB.size) return null;
  const line = straightKm(from, to),
    differences = [...roadsA].filter(([i]) => roadsB.has(i)).map(([i, x]) => Math.abs(x - roadsB.get(i))),
    least = Math.min(Math.max(0, ...differences), line * 1.7 + 15);
  return Math.max(1, Math.round(Math.min(wayThroughHubs(a, b).km, Math.max(line * DETOUR, least))));
}

/** The distance of the newest earlier trip on the same road, in either direction. */
function distanceFromTrips(a, b) {
  let last = null;
  for (const r of state?.trips || [])
    if (
      r.km > 0 &&
      !r.loads?.length &&
      !r.more?.length &&
      ((r.from === a && r.to === b) || (r.from === b && r.to === a)) &&
      (!last || r.created > last.created)
    )
      last = r;
  return last?.km ?? null;
}

/**
 * Road kilometres between two cities, and where they come from:
 * 'map' (road map), 'trip' (an earlier trip of the user), 'near' (estimate) or null (not known, km is null too).
 */
export function roadBetween(a, b) {
  if (!a || !b) return { km: null, source: null };
  if (a === b) return { km: 0, source: 'map' };
  const i = DISTANCE_CITIES.indexOf(a),
    j = DISTANCE_CITIES.indexOf(b),
    known = i >= 0 && j >= 0 ? tableKm(i, j) : i >= 0 ? roadsOf(b).get(i) : roadsOf(a).get(j);
  if (known) return { km: known, source: 'map' };
  const before = distanceFromTrips(a, b);
  if (before) return { km: before, source: 'trip' };
  const near = estimatedKm(a, b);
  return { km: near, source: near === null ? null : 'near' };
}

/** Road kilometres between two cities, 0 for the same city, null if unknown. */
export const distanceKm = (a, b) => roadBetween(a, b).km;

/** Cities to draw between two cities, so that the line follows the roads. */
export function drawnWay(a, b) {
  const hub = (i) => DISTANCE_CITIES[i],
    { via } = wayThroughHubs(a, b);
  if (!via.length || roadBetween(a, b).km < wayThroughHubs(a, b).km * 0.9) return [a, b];
  return [...new Set([a, ...findWay(hub(via[0]), hub(via.at(-1))).p, b])];
}

/** 15 inside Saudi Arabia, 0 when any stop is abroad (international transport). */
export const vatRateFor = (r) => (leavesKingdom(r) ? 0 : 15);

/** Fill distance and days of the price calculator. An unknown distance is left at 0, to be typed. */
export function applyCalcRoute() {
  const c = state.calc;
  c.km = distanceKm(c.from, c.to) || 0;
  c.empty = c.ret === 'empty' ? c.km : 0;
  c.days = Math.max(1, Math.ceil((c.km + c.empty) / KM_PER_DAY) + 1);
}

/** Google Maps link through the stops. Known cities go by position, because many towns share a name. */
export function googleMapsUrl(stops) {
  const place = (city) => {
      const at = cityCoordinates(city);
      return encodeURIComponent(at ? `${at[1]},${at[0]}` : isForeign(city) ? city : `${city}، السعودية`);
    },
    middle = stops.slice(1, -1);
  return (
    `https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=${place(stops[0])}&destination=${place(stops.at(-1))}` +
    (middle.length ? `&waypoints=${middle.map(place).join('%7C')}` : '')
  );
}
