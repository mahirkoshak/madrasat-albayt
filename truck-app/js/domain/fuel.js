/**
 * Fuel runs: the sites they go between, and what earlier runs tell about the next one.
 */
import { KM_PER_DAY } from '../config/constants.js';
import { INSIDE_CITY_KM, LOADING_PLANTS, RUN_HANDLING_DAYS, TANK_TYPE } from '../config/fuel.js';
import { distanceKm } from './routes.js';
import { formatInt } from '../lib/format.js';
import { newId } from '../lib/id.js';
import { state } from '../state/store.js';

/** Papers of a run: key → label. Kept in `papers` as {key: {pic, pdf}}. */
export const RUN_PAPERS = {
  order: 'طلب أرامكو',
  slip: 'سند التعبئة',
  receipt: 'سند الاستلام',
};

/** Whether the fleet can carry fuel at all. */
export const carriesFuel = () => state.trailers.some((m) => m.type === TANK_TYPE);

export const isFuelRun = (r) => !!(r.fuel || r.liters);

/** Litres of a run, or that the tank was full. */
export const amountText = (r) => (r.liters ? `${formatInt(r.liters)} لتر` : 'حمولة كاملة');

export const startingSites = () =>
  LOADING_PLANTS.map(([name, city], i) => ({ id: 'l' + (i + 1), kind: 'load', name, city }));

export const sitesOf = (kind) => state.sites.filter((s) => s.kind === kind);
export const findSite = (id) => state.sites.find((s) => s.id === id);

/** Add a site, or return the one that has this name already. */
export function addSite({ kind, name, city, customer = '' }) {
  const same = state.sites.find((s) => s.kind === kind && s.name === name && s.customer === customer);
  if (same) return same;
  const site = { id: newId('s'), kind, name, city, customer };
  state.sites.push(site);
  return site;
}

/** The newest run to a site, from this plant if there was one. */
export function lastRun(from, to) {
  const L = state.trips
    .filter((r) => isFuelRun(r) && r.toSite === to?.name && r.to === to.city && r.status !== 'canceled')
    .sort((a, b) => b.created - a.created);
  return L.find((r) => r.fromSite === from?.name) || L[0];
}

/** Kilometres of an earlier run between the two sites, or 0. */
export const knownDistance = (from, to) =>
  [...state.trips]
    .reverse()
    .find((r) => r.km && !r.kmGuess && r.fromSite === from.name && r.toSite === to.name)?.km || 0;

/** Kilometres between two sites: as in an earlier run, else between their cities, else a usual distance inside the city. */
export function siteDistance(from, to) {
  if (!from?.city || !to?.city) return 0;
  return (
    knownDistance(from, to) ||
    distanceKm(from.city, to.city) ||
    (from.city === to.city ? INSIDE_CITY_KM[from.city] || INSIDE_CITY_KM.other : 0)
  );
}

/** Days that a run takes, both ways, as a share of a day. */
export const runDays = (km) => Math.round((RUN_HANDLING_DAYS + (2 * km) / KM_PER_DAY) * 100) / 100;

/** Litres missing on arrival, or 0. */
export const missingLiters = (r) => (r.got && r.liters ? Math.max(0, r.liters - r.got) : 0);
