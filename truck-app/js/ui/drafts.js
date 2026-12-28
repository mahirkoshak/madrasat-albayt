/**
 * What is typed and not saved yet: expenses, and the proof, expenses and problems of a driver.
 */
import { findVehicle } from '../domain/fleet.js';
import { currentStop, proofCode } from '../domain/trips.js';
import { DRIVER_TEXT } from '../i18n/driver-text.js';
import { latinDigits } from '../lib/format.js';
import { state } from '../state/store.js';
import { newExpenseDraft } from './expense-draft.js';
import { toast } from './toast.js';

/** Unsaved form values, kept across renders. */
export function draftOf(k) {
  if (k !== 'exp') return (state.draft[k] ??= { photos: [], name: '', note: '', sig: '', otp: '' });
  if (!findVehicle(state.draft.exp?.truck)) state.draft.exp = newExpenseDraft(); // also when its vehicle was deleted
  return state.draft.exp;
}

/** Tell the driver what the proof still needs. */
export function missingProof(r) {
  const k = currentStop(r).key,
    D = draftOf(k),
    A = DRIVER_TEXT[state.lang],
    m = [];
  if (!D.photos.length) m.push(A.m[0]);
  if (D.bad && !D.note.trim()) m.push(A.badn);
  if (!D.name.trim()) m.push(A.m[1]);
  if (!D.sig) m.push(A.m[2]);
  if (latinDigits(D.otp).trim() !== proofCode(k)) m.push(A.m[3]);
  if (m.length) toast(A.miss + m.join(['hi', 'en'].includes(state.lang) ? ', ' : '، '));
  return m.length > 0;
}
