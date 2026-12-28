/**
 * Where the ledger is kept. This is the only file that knows about localStorage,
 * so connecting a server means rewriting these two functions and nothing else.
 */
import { STORAGE_KEY } from '../config/constants.js';

function readRaw() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // storage is blocked
  }
}

/** Keep a copy of the saved ledger as it is, before a repaired one takes its place. */
export function setAside() {
  try {
    localStorage.setItem(`${STORAGE_KEY}-unreadable`, readRaw() || '');
  } catch {
    // no room for a second copy
  }
}

/** Read the saved ledger, or undefined when there is none. Unreadable data is set aside, never overwritten. */
export function loadLedger() {
  const raw = readRaw();
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    setAside();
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
