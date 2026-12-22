/**
 * Actions: Loading and delivery proof on the driver screen. Each key is the data-act of a button.
 */
import { assignDriver } from '../domain/drivers.js';
import { findTrailer, findTruck } from '../domain/fleet.js';
import { activeTrip, currentStop, findTrip } from '../domain/trips.js';
import { DRIVER_TEXT } from '../i18n/driver-text.js';
import { SAMPLE_PHOTO } from '../state/seed.js';
import { commit, saveState, state } from '../state/store.js';
import { draftOf, missingProof, render } from '../ui/render.js';
import { ask } from '../ui/confirm.js';

export const proofActions = {
  arrive(v) {
    const r = findTrip(v),
      c = currentStop(r),
      A = DRIVER_TEXT[state.lang],
      n = Date.now();
    ask(
      {
        title: `${c.k === 'p' && r.status === 'assigned' ? A.arrL : A.arrived}؟`,
        note: c.city,
        yes: A.sureYes,
        no: A.sureNo,
      },
      () =>
        commit(null, () => {
          if (c.k === 'p') {
            if (c.o) c.o.at = n;
            else r.loadAt = n;
          } else {
            if (c.o) {
              c.o.at = n;
              r.prog = (c.j / c.n) * 0.9;
            } else {
              r.arrivedAt = n;
              r.prog = 1;
            }
            r.status = 'arrived';
          }
        }),
    );
  },
  sph(v) {
    draftOf(v).photos.push(SAMPLE_PHOTO);
    saveState();
    render();
  },
  clr(v) {
    draftOf(v).sig = '';
    saveState();
    render();
  },
  picked(v) {
    const r = findTrip(v);
    if (missingProof(r)) return;
    const c = currentStop(r),
      D = draftOf(c.key);
    commit('تم الاستلام', () => {
      const p = {
        photos: D.photos,
        name: D.name,
        sig: D.sig,
        note: D.note,
        bad: !!D.bad,
        otp: true,
        by: r.driver,
        at: Date.now(),
      };
      if (c.o) c.o.pickup = p;
      else r.pickup = p;
      if (!r.loads?.some((x) => !x.pickup))
        Object.assign(r, {
          status: 'transit',
          startAt: Date.now(),
          prog: 0.08,
        });
      delete state.draft[c.key];
    });
  },
  dropped(v) {
    const r = findTrip(v);
    if (missingProof(r)) return;
    const c = currentStop(r),
      D = draftOf(c.key),
      t = findTruck(r.truck);
    commit(
      D.bad
        ? 'سُجّل النقص، وظهر تنبيه للمالك'
        : c.o
          ? 'تم التسليم هنا، تابع إلى الموقع التالي'
          : 'تم التسليم، وسيراجع المكتب الإثبات',
      () => {
        const p = {
          photos: D.photos,
          name: D.name,
          sig: D.sig,
          note: D.note,
          bad: !!D.bad,
          otp: true,
          by: r.driver,
          at: Date.now(),
        };
        if (t) t.city = c.city;
        if (c.o) {
          c.o.drop = p;
          r.status = 'transit';
        } else {
          Object.assign(r, {
            status: 'delivered',
            endAt: Date.now(),
            drop: p,
          });
          if (t) t.odo += r.km + r.empty - (r.kmOther || 0);
          const m = findTrailer(r.trailer);
          if (m) {
            m.city = r.to;
            m.odo += r.km + r.empty;
          }
          if (t && !activeTrip(t.id)) assignDriver(null, t);
        }
        delete state.draft[c.key];
      },
    );
  },
};
