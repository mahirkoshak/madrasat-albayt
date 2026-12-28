/**
 * Lists, dates, files and checkboxes, by input id or data attribute.
 */
import { DEFAULT_WORK_DAYS } from '../config/constants.js';
import { actions } from '../actions/index.js';
import { restoreBackup } from '../actions/backup.js';
import { readInvoice } from '../ai/invoice.js';
import { DEFAULT_LIVERY, HEAD_MAKES, TRAILER_KINDS } from '../config/vehicles.js';
import { assignDriver, findDriver } from '../domain/drivers.js';
import {
  coupleTrailer,
  findTrailer,
  findTruck,
  findVehicle,
  partOwner,
  selectCalcTruck,
  trailerCity,
} from '../domain/fleet.js';
import { attachPaper, paperOwner } from '../domain/renewals.js';
import { applyCalcRoute } from '../domain/routes.js';
import { activeTrip, activeTrips, findTrip } from '../domain/trips.js';
import { $, shrinkImage } from '../lib/dom.js';
import { parseNumber } from '../lib/format.js';
import { keepPicture } from '../lib/pictures.js';
import { commit, saveState, state } from '../state/store.js';
import { setWizardValue } from '../ui/driver-wizard.js';
import { setOnboardingValue } from '../ui/onboarding.js';
import { likelyTrip } from '../ui/expense-draft.js';
import { draftOf } from '../ui/drafts.js';
import { render } from '../ui/render.js';
import { paymentHtml } from '../ui/trip.js';
import { updateAssignForm } from '../ui/trip-assign.js';
import { addDonePaper, addDonePictures } from '../ui/done-fields.js';
import { ROLES } from '../config/access.js';
import { findUser } from '../domain/access.js';
import { keepPaper } from '../lib/papers.js';
import { addOrderPaper, updateFuelForm } from '../views/fuel-form.js';
import { updateTripForm } from '../views/trip-form.js';
import {
  resetRouteFields,
  updateAgreedPrice,
  updateLastTrip,
  updateRouteFields,
  updateTotals,
} from '../views/quote-form.js';
import { normalizePhone, PHONE_HELP, tidyPhone } from '../lib/phone.js';
import { toast } from '../ui/toast.js';

document.addEventListener('change', (e) => {
  const t = e.target,
    i = t.id;
  if (t.dataset.ob) {
    if (!state.ob) return; // the wizard has just closed with this field still open
    const [w, n, k] = setOnboardingValue(t);
    if (t.tagName === 'SELECT') {
      if (w === 'R' && (k === 'd' || k === 'm') && t.value !== '')
        state.ob.R.forEach((q, j) => {
          if (j !== +n && q[k] === t.value) q[k] = '';
        });
      if (k === 'd' || k === 'm' || k === 'make') {
        saveState();
        render();
        $(`[data-ob="${t.dataset.ob}"]`)?.focus();
      }
    }
    return;
  }
  if (i === 'x-scan') {
    if (t.files[0]) readInvoice(t.files[0]);
    return;
  }
  if (i === 'restore') {
    if (t.files[0]) restoreBackup(t.files[0]);
    return;
  }
  if (i === 'q-img') {
    $('#q-imgn').textContent = t.files[0] ? 'اختيرت الصورة' : 'أو صورة الرسالة';
    return;
  }
  if (i === 'q-msg' || i === 'ask-t') return;
  if (t.dataset.dw) return setWizardValue(t);
  if (t.dataset.dwp) {
    const k = t.dataset.dwp;
    if (t.files[0])
      shrinkImage(
        t.files[0],
        (u) =>
          keepPicture(u).then((kept) => {
            if (!state.dw) return;
            state.dw.d.docs[k].pic = kept;
            saveState();
            render();
          }),
        1300,
        0.72,
      );
    return;
  }
  if (t.dataset.paper) {
    const [id, key] = t.dataset.paper.split(':');
    if (t.files[0])
      shrinkImage(
        t.files[0],
        (u) =>
          keepPicture(u).then((kept) => commit('حُفظت الصورة', () => attachPaper(paperOwner(id), key, kept))),
        1300,
        0.72,
      );
    return;
  }
  if (t.dataset.nm) {
    const n = t.value.trim();
    if (n) commit('حُفظ الاسم', () => (findVehicle(t.dataset.nm).name = n));
    else render();
    return;
  }
  if (t.dataset.mk) {
    const truck = findTruck(t.dataset.mk);
    if (truck) commit(`${truck.name}: ${HEAD_MAKES[t.value]}`, () => (truck.make = t.value));
    return;
  }
  if (t.dataset.ct) {
    const n = t.value.trim();
    if (n) commit('حُفظت المدينة', () => (findVehicle(t.dataset.ct).city = n));
    return;
  }
  if (i === 'by-type') return actions.buyset('type:' + t.value);
  if (i.startsWith('by-')) return; // saved while typing
  if (t.closest('#qf')) {
    if (i === 'q-customer') updateLastTrip();
    if (['q-customer', 'q-from', 'q-to', 'q-need', 'q-unit'].includes(i)) updateAgreedPrice();
    if (i === 'q-vat') t.dataset.hand = 1;
    if (i === 'q-ret') delete $('#q-empty').dataset.hand;
    if (i === 'q-ret') delete $('#q-days').dataset.hand;
    if (i === 'q-from' || i === 'q-to' || i.startsWith('pc-')) resetRouteFields();
    else updateRouteFields();
    updateTotals();
    return;
  }
  if (i === 'dn-photos') return addDonePictures(t.files);
  if (t.dataset.paperof) {
    if (t.files[0]) addDonePaper(t.dataset.paperof, t.files[0], t.previousElementSibling);
    return;
  }
  if (t.dataset.runpaper) {
    const [id, kind] = t.dataset.runpaper.split(':');
    if (t.files[0])
      keepPaper(t.files[0], (paper) =>
        commit('حُفظت الورقة', () => ((findTrip(id).papers ??= {})[kind] = paper)),
      );
    return;
  }
  if (t.dataset.role) {
    const u = findUser(t.dataset.role);
    commit(`${u.name}: ${ROLES[t.value][0]}`, () => {
      u.role = t.value;
      delete u.perms;
    });
    return;
  }
  if (i === 'f-paper') {
    if (t.files[0]) addOrderPaper(t.files[0]);
    return;
  }
  if (/^[guw]-/.test(i)) return; // read when the button beside them is pressed
  if (i.startsWith('dn-')) return;
  if (t.closest('#ff')) return updateFuelForm(t);
  if (t.closest('#tf')) return updateTripForm(t);
  if (i === 'office') {
    const phone = tidyPhone(t.value);
    if (phone && !normalizePhone(phone)) return toast(PHONE_HELP);
    commit('حُفظ رقم المكتب', () => Object.assign(state.cfg, { phone, fake: 0 }));
    return;
  }
  if (t.dataset.ck) {
    draftOf(t.dataset.ck).bad = t.checked;
    saveState();
    return render();
  }
  if (t.dataset.k === 'got') return render();
  if (t.dataset.tr) {
    const b = $('#payS');
    if (b) b.innerHTML = paymentHtml(findTrip(t.dataset.tr));
    return;
  }
  if (['tf', 'et', 'drv', 'lang', 'kc', 'dp'].includes(i)) {
    state[i] = t.value;
    if (i === 'drv') Object.assign(state, { dt: '', dtab: 'trip' });
    if (i === 'kc') Object.assign(state, { cust: '', creq: 0 });
    saveState();
    render();
  } else if (i === 'c-truck') {
    selectCalcTruck(t.value);
    saveState();
    render();
  } else if (['c-from', 'c-to', 'c-ret'].includes(i)) {
    state.calc[i.slice(2)] = t.value;
    applyCalcRoute();
    saveState();
    render();
  } else if (i === 'tk') {
    state.tk = t.value;
    state.part = '';
    selectCalcTruck(t.value);
    saveState();
    render();
  } else if (i === 'n-type') {
    const n = state.nt,
      auto = Object.keys(TRAILER_KINDS).some((k) => new RegExp(`^${k} \\d+$`).test(n.name));
    n.type = t.value;
    n.paint = DEFAULT_LIVERY[t.value];
    if (auto) n.name = t.value + ' ' + (state.trailers.filter((m) => m.type === t.value).length + 1);
    saveState();
    render();
  } else if (i === 'n-city') {
    state.nt.city = t.value;
    saveState();
  } else if (i === 'n-make') {
    state.nt.make = t.value;
    saveState();
    render();
  } else if (i === 'n-trailer') {
    state.nt.trailer = t.value;
    saveState();
    render();
  } else if (i === 'tm') {
    state.tm = t.value;
    state.part = '';
    saveState();
    render();
  } else if (i === 'hk') {
    const h = findTruck(state.tk) || state.trucks[0],
      m = findTrailer(t.value);
    commit(
      m
        ? `تم اقتران ${m.name} مع ${h.name}${trailerCity(m) !== h.city ? '، وأصبح مكانها ' + trailerCity(m) : ''}`
        : `فُصلت المقطورة، وهي متوقفة في ${h.city}`,
      () => {
        const R = activeTrips(h.id);
        coupleTrailer(m, h);
        if (m) for (const r of R) r.trailer = m.id;
        state.part = '';
        if (m) state.calc.trailer = m.id;
      },
    );
  } else if (i === 'sd') {
    const h = findTruck(state.tk) || state.trucks[0],
      d = findDriver(t.value),
      r = activeTrip(h.id);
    commit(
      d ? `${d.name} أصبح على ${h.name}${r ? '، وانتقلت إليه رحلة ' + r.id : ''}` : `${h.name} بلا سواق`,
      () => {
        const o = h.driver,
          R = activeTrips(h.id);
        assignDriver(d, h);
        if (d)
          for (const r of R) {
            (r.swaps ??= []).push({
              a: o,
              b: d.id,
              at: Date.now(),
            });
            r.driver = d.id;
          }
      },
    );
  } else if (i === 'mh') {
    const m = findTrailer(state.tm) || state.trailers[0],
      h = findTruck(t.value);
    commit(h ? `تم اقتران ${m.name} مع ${h.name}` : `تم فصل ${m.name}، وهي متوقفة في ${trailerCity(m)}`, () =>
      coupleTrailer(m, h),
    );
  } else if (i === 'mcity') {
    (findTrailer(state.tm) || state.trailers[0]).city = t.value.trim() || 'جدة';
    saveState();
    render();
  } else if (['a-truck', 'a-trailer', 'a-driver'].includes(i)) updateAssignForm(findTrip(t.dataset.r), i);
  else if (i === 'c-trailer') {
    state.calc.trailer = t.value;
    saveState();
    render();
  } else if (i === 'ty-no') {
    const [k, n] = t.dataset.ty.split(':');
    partOwner(k).parts[k].ty[n].no = t.value.trim();
    saveState();
    render();
  } else if (i === 'ty-sw' && t.value) {
    const [k, n] = t.dataset.ty.split(':'),
      [k2, n2] = t.value.split(':'),
      o = partOwner(k);
    commit('تم تبديل مكاني الكفرين، وانتقلت مع كل كفر مسافته', () => {
      const a = o.parts[k].ty,
        b = o.parts[k2].ty,
        x = a[n];
      a[n] = b[n2];
      b[n2] = x;
      state.ty = o.id + t.value;
      state.part = k2;
    });
  } else if (i === 'odo') {
    Object.assign(partOwner('oil'), { odo: parseNumber(t.value), odoAt: Date.now() });
    saveState();
    render();
  } else if (t.dataset.p) {
    const p = partOwner(t.dataset.p).parts[t.dataset.p];
    if (t.dataset.k === 'last') delete p.q;
    p[t.dataset.k] = t.dataset.k === 'last' ? parseNumber(t.value) : Math.max(1, parseNumber(t.value));
    state.part = t.dataset.p;
    saveState();
    render();
  } else if (i.startsWith('x-') && t.tagName === 'SELECT') {
    const D = draftOf('exp');
    D[i.slice(2)] = t.value;
    if (i === 'x-truck') {
      D.trip = likelyTrip(t.value);
      if (t.value[0] === 'm' && D.kind === 'ديزل') D.kind = 'كفرات';
    }
    saveState();
    render();
  } else if (t.dataset.doc) {
    const d = +new Date(t.value + 'T12:00');
    if (d) commit('حُفظ التاريخ الجديد', () => (findVehicle(t.dataset.doc).docs[t.dataset.k] = d));
  } else if (i === 'cfgdays') {
    state.cfg.days = Math.min(31, Math.max(1, parseNumber(t.value) || DEFAULT_WORK_DAYS));
    state.cfg.ownDays = 1;
    saveState();
    render();
  } else if (t.dataset.b) render();
  else if (t.dataset.up && t.files[0]) {
    const k = t.dataset.up;
    shrinkImage(
      t.files[0],
      (u) =>
        keepPicture(u).then((kept) => {
          const D = draftOf(k);
          k === 'exp' ? (D.photo = kept) : D.photos.push(kept);
          saveState();
          render();
        }),
      1100,
      0.7,
    );
  }
});
