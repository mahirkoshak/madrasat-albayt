/**
 * The two sides of the business: goods on flatbeds and other trailers, and fuel in tanks.
 * `state.side` is the one that is shown: 'goods', 'fuel', or '' for both.
 */
import { TANK_TYPE } from '../config/fuel.js';
import { state } from '../state/store.js';
import { findTrailer } from './fleet.js';
import { isFuelRun } from './fuel.js';
import { activeTrip } from './trips.js';

export const SIDES = { '': 'الكل', goods: 'السطحات', fuel: 'البنزين' };

const isTank = (m) => m?.type === TANK_TYPE;

export const sideOfTrip = (r) =>
  isFuelRun(r) || r.need === TANK_TYPE || isTank(findTrailer(r.trailer)) ? 'fuel' : 'goods';

/** A truck belongs to the side of its trailer, else of its trip. Without both it can do either: ''. */
export function sideOfTruck(t) {
  const r = activeTrip(t.id),
    m = findTrailer(t.trailer);
  return m ? (isTank(m) ? 'fuel' : 'goods') : r ? sideOfTrip(r) : '';
}

/** The choice makes sense only when the fleet has tanks and other trailers. */
export const hasBothSides = () =>
  state.trailers.some((m) => m.type === TANK_TYPE) && state.trailers.some((m) => m.type !== TANK_TYPE);

export const chosenSide = () => (hasBothSides() && SIDES[state.side] ? state.side : '');

export const tripOnSide = (r) => !chosenSide() || sideOfTrip(r) === chosenSide();
export const truckOnSide = (t) => !chosenSide() || ['', chosenSide()].includes(sideOfTruck(t));
