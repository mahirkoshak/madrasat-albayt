/**
 * Where the ledger is kept. This is the only file that knows about localStorage,
 * so connecting a server means rewriting these two functions and nothing else.
 */
import { STORAGE_KEY } from '../config/constants.js';

/** Read the saved ledger, or undefined when there is none. Unreadable data is set aside, never overwritten. */
export function loadLedger() {
  let raw;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return undefined;
  }
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    localStorage.setItem(`${STORAGE_KEY}-unreadable`, raw);
    return undefined;
  }
}

/** Save the ledger. Returns false when the browser storage is full or blocked. */
export function writeLedger(ledger) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(ledger));
    return true;
  } catch {
    return false;
  }
}
