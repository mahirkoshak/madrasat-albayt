/**
 * Every city that can be chosen: the main cities, more places, and the ones the user added.
 */
import { CITY_ORDER, FOREIGN_CITIES } from '../config/roads.js';
import { FOREIGN_PLACES, HUB_POSITIONS, SAUDI_PLACES } from '../config/places.js';
import { state } from '../state/store.js';

const own = (object, key) => (Object.hasOwn(object, key) ? object[key] : undefined);

/** Cities the user added: [{ name, out }], out = outside Saudi Arabia. */
const addedCities = () => state?.places || [];

/** Names of all cities, main ones first, then by the alphabet. */
export const allCities = () => [
  ...new Set([
    ...CITY_ORDER,
    ...[...Object.keys(SAUDI_PLACES), ...Object.keys(FOREIGN_PLACES)].sort((a, b) =>
      a.localeCompare(b, 'ar'),
    ),
    ...addedCities().map((p) => p.name),
  ]),
];

/** Outside Saudi Arabia, so the trip is international. */
export const isForeign = (city) =>
  !!(
    own(FOREIGN_CITIES, city) ||
    own(FOREIGN_PLACES, city) ||
    addedCities().some((p) => p.name === city && p.out)
  );

/** Does a trip leave Saudi Arabia, at any of its stops? */
export const leavesKingdom = (r) =>
  [r.from, r.to, ...(r.loads || []), ...(r.more || [])].some((x) => isForeign(x?.city || x));

/** Country of a city abroad, empty inside the kingdom or when it is not known. */
export const countryOf = (city) => own(FOREIGN_CITIES, city) || own(FOREIGN_PLACES, city)?.[2] || '';

/** [longitude, latitude], or undefined for a city the user added. */
export const cityCoordinates = (city) =>
  own(HUB_POSITIONS, city) || own(SAUDI_PLACES, city) || own(FOREIGN_PLACES, city)?.slice(0, 2);

/** A typed name without extra spaces, markup or the signs used by the app. */
export const cleanCityName = (text) =>
  String(text ?? '')
    .replace(/[<>"'`&|+]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
