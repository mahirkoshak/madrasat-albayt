/**
 * The single source of truth. Read `state` anywhere, change it only inside commit(),
 * which also gives undo, the change log, saving and a re-render.
 */
import { render } from '../ui/render.js';
import { toast } from '../ui/toast.js';
import { writeLedger } from './storage.js';

/** The whole ledger; see docs/DATA-MODEL.md. */
export let state;
export const setState = (value) => (state = value);

/** Name of the open view. */
export let currentView = 'fleet';
export const setCurrentView = (value) => (currentView = value);

/** JSON of the state before the last commit. */
export let undoSnapshot = null;
export const setUndoSnapshot = (value) => (undoSnapshot = value);

let warnedAboutStorage = false;

/** Write the state to storage, and warn once if it does not fit. */
export function saveState() {
  if (writeLedger(state) || warnedAboutStorage) return;
  warnedAboutStorage = true;
  setTimeout(() => toast('امتلأت ذاكرة المتصفح، ولم يُحفظ آخر تغيير'), 50);
}

const LOG_LIMIT = 300;

/** Add a line to the change log. */
export function addLogEntry(message) {
  if (!message) return;
  state.log ??= [];
  state.log.push({ at: Date.now(), m: String(message).slice(0, 160) });
  if (state.log.length > LOG_LIMIT) state.log.splice(0, state.log.length - LOG_LIMIT);
}

/** Message of the last commit, for the undo line in the log. */
export let lastCommitMessage = '';

/**
 * Run a change: commit(message, fn). The message is shown, logged and can be undone.
 * fn may replace the whole state (demo data, erase); the change log survives that.
 * When fn fails halfway, everything it did is taken back.
 */
export function commit(message, fn) {
  const log = state.log,
    before = JSON.stringify(state);
  try {
    fn();
  } catch (error) {
    state = JSON.parse(before);
    render();
    throw error; // events/errors.js tells the user
  }
  undoSnapshot = before;
  lastCommitMessage = message;
  if (log) state.log = log;
  addLogEntry(message);
  saveState();
  render();
  if (message) toast(message, true);
}
