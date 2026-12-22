/**
 * Which parts of the program are on. The ledger keeps the ones that are off, so an older ledger has everything.
 * Turning a part off hides it and keeps its data.
 */
import { FEATURES, VIEW_FEATURES } from '../config/features.js';
import { state } from '../state/store.js';

export const isOn = (key) => !state.off?.includes(key);

/** Whether a page may be opened. */
export const isViewOn = (view) => !VIEW_FEATURES[view] || VIEW_FEATURES[view].some(isOn);

export function switchFeature(key, on) {
  const off = new Set(state.off || []);
  on ? off.delete(key) : off.add(key);
  state.off = Object.keys(FEATURES).filter((k) => off.has(k));
}
