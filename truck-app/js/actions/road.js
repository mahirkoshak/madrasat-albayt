/**
 * Actions: What the driver reports from the road: expenses and problems. Each key is the data-act of a button.
 */
import { isOn } from '../domain/features.js';
import { findTrip } from '../domain/trips.js';
import { DRIVER_TEXT } from '../i18n/driver-text.js';
import { parseNumber } from '../lib/format.js';
import { newId } from '../lib/id.js';
import { commit, saveState, state } from '../state/store.js';
import { draftOf } from '../ui/drafts.js';
import { render } from '../ui/render.js';
import { toast } from '../ui/toast.js';

const text = () => DRIVER_TEXT[state.lang];

export const roadActions = {
  rkind(v) {
    const [key, kind] = v.split(':');
    draftOf(key).kind = kind;
    saveState();
    render();
  },
  rstop(v) {
    const D = draftOf(v);
    D.stop = !D.stop;
    saveState();
    render();
  },
  roadexp(v) {
    const D = draftOf('road'),
      r = findTrip(v),
      amount = parseNumber(D.amount || '');
    if (!amount) return toast(text().needAmount);
    if (!D.photos.length) return toast(text().needPhoto);
    commit(text().expSent, () => {
      const kind = D.kind || 'ديزل';
      state.exps.push({
        id: newId('e'),
        truck: r.truck,
        trip: r.id,
        driver: '',
        kind,
        amount,
        liters: kind === 'ديزل' ? parseNumber(D.liters || '') : 0,
        note: D.note.trim(),
        photo: D.photos[0],
        no: '',
        by: r.driver,
        ...(isOn('cash') ? { pay: 'cash', cash: r.driver } : {}),
        wait: 1,
        at: Date.now(),
      });
      delete state.draft.road;
    });
  },
  issue(v) {
    const D = draftOf('issue'),
      r = findTrip(v);
    if (!D.kind) return toast(text().needKind);
    commit(text().issueSent, () => {
      (r.issues ??= []).push({
        id: newId('i'),
        kind: D.kind,
        note: D.note.trim(),
        photo: D.photos[0] || '',
        stop: D.stop ? 1 : 0,
        by: r.driver,
        at: Date.now(),
      });
      delete state.draft.issue;
      state.dtab = 'trip';
    });
  },
};
