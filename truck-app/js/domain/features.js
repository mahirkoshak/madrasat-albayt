/**
 * Which parts of the program are on. The ledger keeps the ones that are off, so an older ledger has everything.
 * Turning a part off hides it and keeps its data.
 */
import { FEATURES, VIEW_FEATURES } from '../config/features.js';
import { state } from '../state/store.js';
import { canView } from './access.js';
import { carriesFuel } from './fuel.js';

export const isOn = (key) => !state.off?.includes(key);

/** Whether a page may be opened: its feature is on, and this person may see it. */
export const isViewOn = (view) =>
  (view !== 'fuel' || carriesFuel()) &&
  (!VIEW_FEATURES[view] || VIEW_FEATURES[view].some(isOn)) &&
  canView(view);

export function switchFeature(key, on) {
  const off = new Set(state.off || []);
  on ? off.delete(key) : off.add(key);
  state.off = Object.keys(FEATURES).filter((k) => off.has(k));
}
