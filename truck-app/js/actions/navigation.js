/**
 * Actions: Moving between pages, filters and undo. Each key is the data-act of a button.
 */
import { actions } from './index.js';
import { selectCalcTruck } from '../domain/fleet.js';
import { $ } from '../lib/dom.js';
import {
  addLogEntry,
  lastCommitMessage,
  saveState,
  setState,
  setUndoSnapshot,
  state,
  undoSnapshot,
} from '../state/store.js';
import { goUp, leaveForm } from '../ui/history.js';
import { navigate, render } from '../ui/render.js';
import { toast } from '../ui/toast.js';

export const navigationActions = {
  filt(v) {
    state.filt = v;
    saveState();
    render();
    if ($('#trucks').getBoundingClientRect().top > innerHeight * 0.6)
      $('#trucks').scrollIntoView({ block: 'start' });
  },
  trip(v) {
    state.sel = v;
    saveState();
    navigate('trips');
  },
  view(v) {
    state.sel = '';
    saveState();
    navigate(v);
  },
  /** From a form to the page it was opened from, and from a trip to the list. */
  back() {
    if (leaveForm() || goUp('trips', { sel: '' })) return;
    actions.view('trips');
  },
  undo() {
    if (undoSnapshot) {
      const L = state.log;
      setState(JSON.parse(undoSnapshot));
      setUndoSnapshot(null);
      state.log = L;
      addLogEntry('تراجع عن: ' + (lastCommitMessage || 'آخر تغيير'));
      saveState();
      render();
      toast('تم التراجع');
    }
  },
  open(v) {
    state.tk = v;
    state.part = '';
    state.calc.truck === v || selectCalcTruck(v);
    saveState();
    navigate('truck');
  },
  openm(v) {
    state.tm = v;
    state.part = '';
    saveState();
    navigate('trailer');
  },
};
