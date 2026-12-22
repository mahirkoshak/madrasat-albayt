/**
 * An empty expense, already on the vehicle and the trip it most likely belongs to.
 */
import { isTrailer, findVehicle } from '../domain/fleet.js';
import { activeTrip } from '../domain/trips.js';
import { state } from '../state/store.js';

/** The trip a new expense belongs to: the one the truck is on. */
export const likelyTrip = (vehicleId) => (vehicleId?.[0] === 'm' ? '' : activeTrip(vehicleId)?.id || '');

export function newExpenseDraft(vehicleId) {
  const last = state.exps[state.exps.length - 1]?.truck,
    vehicle =
      findVehicle(vehicleId) ||
      findVehicle(last) ||
      state.trucks.find((t) => activeTrip(t.id)) ||
      state.trucks[0];
  return {
    truck: vehicle?.id || '',
    trip: likelyTrip(vehicle?.id),
    kind: vehicle && isTrailer(vehicle) ? 'كفرات' : 'ديزل',
    amount: '',
    liters: '',
    note: '',
    photo: '',
  };
}
