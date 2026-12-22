/**
 * Actions: Life cycle of a trip, from quote to closing. Each key is the data-act of a button.
 */
import { findDriver } from '../domain/drivers.js';
import { findTrailer } from '../domain/fleet.js';
import { vatRateFor } from '../domain/routes.js';
import {
  activeTrips,
  addQuote,
  damagedStops,
  extraWaitHours,
  findTrip,
  tripTruckName,
  waitingFee,
} from '../domain/trips.js';
import { quoteMessage } from '../domain/messages.js';
import { $, copyText } from '../lib/dom.js';
import { moneyText, parseNumber } from '../lib/format.js';
import { commit, currentView, saveState, setCurrentView, state } from '../state/store.js';
import { ask } from '../ui/confirm.js';
import { openCityPicker } from '../ui/city-picker.js';
import { stopField } from '../ui/fields.js';
import { navigate, render } from '../ui/render.js';
import { toast } from '../ui/toast.js';
import { openQuoteForm, presetFromTrip, resetRouteFields, updateTotals } from '../views/quote-form.js';
import { normalizePhone, PHONE_HELP, tidyPhone } from '../lib/phone.js';

/** Move to the trips section, for a form that opens over it. */
function enterTrips() {
  if (currentView === 'trips') return;
  state.sel = '';
  setCurrentView('trips');
  history.pushState(null, '', '#trips');
  render();
}

export const tripsActions = {
  newq() {
    enterTrips();
    openQuoteForm();
  },
  repeat(v) {
    const preset = presetFromTrip(findTrip(v));
    enterTrips();
    openQuoteForm(null, preset);
  },
  cancelq() {
    render();
  },
  ascust(v) {
    state.cust = v;
    state.kc = findTrip(v).customer;
    saveState();
    navigate('customer');
  },
  asdrv(v) {
    const r = findTrip(v);
    state.drv = r.ext ? 'x' + v : r.driver;
    state.lang = findDriver(r.driver)?.lang || state.lang;
    state.dt = v;
    saveState();
    navigate('driver');
  },
  dt(v) {
    state.dt = v;
    saveState();
    render();
  },
  okq(v) {
    if (!findTrip(v).price) return toast('اكتب السعر أولًا');
    const r = findTrip(v);
    ask(
      {
        title: `اعتماد السعر ${moneyText(r.price)}؟`,
        note: `${r.customer}، من ${r.from} إلى ${r.to}.`,
        yes: 'نعم، اعتمده',
      },
      () =>
        commit('تمت الموافقة على السعر، أرسله إلى العميل', () =>
          Object.assign(r, { status: 'quote', ok: Date.now() }),
        ),
    );
  },
  editq(v) {
    enterTrips();
    openQuoteForm(findTrip(v));
  },
  join(v) {
    const a = findTrip($('#j-run').value),
      x = parseNumber($('#j-km').value);
    if (!a || !activeTrips(a.truck).includes(a)) return toast('انتهت هذه الرحلة');
    commit('ضُمّت إلى ' + tripTruckName(a), () => {
      const r = findTrip(v);
      Object.assign(r, {
        q: {
          km: r.km,
          empty: r.empty,
          days: r.days,
        },
        km: x,
        empty: 0,
        days: 0,
        run: a.id,
        truck: a.truck,
        trailer: a.trailer,
        driver: a.driver,
        status: 'assigned',
      });
    });
  },
  ext(v) {
    const n = $('#e-name').value.trim(),
      phone = tidyPhone($('#e-phone').value),
      c = parseNumber($('#e-cost').value);
    if (!n) return toast('اكتب اسم الناقل');
    if (phone && !normalizePhone(phone)) return toast(PHONE_HELP);
    if (!c) return toast('اكتب أجرة الناقل');
    commit('أُرسلت مع ' + n, () =>
      Object.assign(findTrip(v), {
        status: 'assigned',
        ext: {
          name: n,
          driver: $('#e-driver').value.trim(),
          phone,
          cost: c,
          paid: false,
        },
      }),
    );
  },
  extpay(v) {
    const x = findTrip(v).ext;
    ask(
      x.paid
        ? {
            title: `لم تدفع إلى ${x.name}؟`,

            yes: 'نعم، لم أدفع',
            danger: true,
          }
        : { title: `دفعت ${moneyText(x.cost)} إلى ${x.name}؟`, yes: 'نعم، دفعت' },
      () => commit(x.paid ? 'أُعيدت إلى غير مدفوعة' : 'سُجّل الدفع إلى ' + x.name, () => (x.paid = !x.paid)),
    );
  },
  wfee(v) {
    const [id, y] = v.split(':'),
      r = findTrip(id),
      f = +y ? waitingFee(r) : 0;
    ask(
      f
        ? {
            title: `إضافة ${moneyText(f)} على ${r.customer}؟`,
            note: 'غرامة التأخير، دون ضريبة.',
            yes: 'نعم، أضفها',
          }
        : {
            title: `إعفاء ${r.customer} من غرامة التأخير؟`,
            note: `قيمتها ${moneyText(waitingFee(r))}.`,
            yes: 'نعم، أعفِه',
          },
      () => commit(f ? `أُضيف: ${moneyText(f)} على العميل` : 'تم إعفاء العميل', () => (r.wfee = f)),
    );
  },
  addpt(v) {
    const b = $('#pts-' + v),
      i = Date.now();
    b.insertAdjacentHTML('beforeend', stopField(v, '', i));
    openCityPicker($('#pc-' + i));
  },
  rmpt(v) {
    $('#' + v)?.remove();
    resetRouteFields();
    updateTotals();
  },
  autokm() {
    resetRouteFields();
    updateTotals();
  },
  chip(v) {
    const [k, x] = v.split(':'),
      e = $('#q-' + k);
    e.hidden = x !== '+';
    if (x !== '+') e.value = x;
    else {
      e.value = '';
      e.focus();
    }
    for (const b of e.parentNode.querySelectorAll('button'))
      b.setAttribute('aria-pressed', b.dataset.v === v);
  },
  copy(v) {
    copyText(quoteMessage(findTrip(v)), 'نُسخت الرسالة');
  },
  accept(v) {
    const n = $('#k-name').value.trim();
    if (!n) return toast('اكتب اسم الموافق وصفته أولًا');
    const r = findTrip(v);
    ask(
      {
        title: `الموافقة على ${moneyText(r.price)} دون ضريبة؟`,
        note: `${r.cargo} من ${r.from} إلى ${r.to}، باسم ${n}.`,
        yes: 'نعم، أوافق',
      },
      () =>
        commit('سُجّلت موافقة العميل', () =>
          Object.assign(r, { status: 'approved', approvedBy: n, approvedAt: Date.now() }),
        ),
    );
  },
  reject(v) {
    const why = ($('#v-why') || $('#k-no'))?.value.trim() || '';
    ask({ title: 'رفض هذا العرض؟', note: why, yes: 'نعم، ارفضه', danger: true }, () =>
      commit('سُجّل رفض العميل', () => Object.assign(findTrip(v), { status: 'rejected', why })),
    );
  },
  close(v) {
    const r = findTrip(v);
    if (damagedStops(r).length && !r.dec?.trim()) return toast('اكتب قرارك في النقص أو التلف أولًا');
    if (extraWaitHours(r) && waitingFee(r) && r.wfee === undefined)
      return toast('اتخذ قرارك في غرامة التأخير أولًا');
    ask(
      {
        title: `إقفال الرحلة ${v}؟`,

        yes: 'نعم، أقفلها',
      },
      () => commit('أُقفلت الرحلة', () => (r.status = 'closed')),
    );
  },
  toq(v) {
    const c = state.calc;
    commit('أُنشئ عرض السعر، أكمل بيانات العميل', () => {
      state.sel = '';
      state.edit = addQuote({
        rate: +v,
        from: c.from,
        to: c.to,
        km: c.km,
        empty: c.empty,
        days: Math.max(1, c.days),
        price: +v,
        vat: vatRateFor(c),
        need: findTrailer(c.trailer)?.type || '',
      });
    });
    const id = state.edit;
    delete state.edit;
    saveState();
    location.hash = 'trips';
    setCurrentView('trips');
    openQuoteForm(findTrip(id));
  },
};
