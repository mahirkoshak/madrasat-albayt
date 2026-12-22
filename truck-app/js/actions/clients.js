/**
 * Actions: Customer files and the customer's own page. Each key is the data-act of a button.
 */
import { findClient, saveClient } from '../domain/clients.js';
import { distanceKm, vatRateFor } from '../domain/routes.js';
import { addQuote } from '../domain/trips.js';
import { $, setFieldValue } from '../lib/dom.js';
import { parseNumber } from '../lib/format.js';
import { normalizePhone, PHONE_HELP, tidyPhone } from '../lib/phone.js';
import { commit, saveState, state } from '../state/store.js';
import { navigate, render } from '../ui/render.js';
import { toast } from '../ui/toast.js';
import { updateLastTrip } from '../views/quote-form.js';
import { tripsActions } from './trips.js';
import { KM_PER_DAY } from '../config/constants.js';

const value = (id) => $('#' + id).value.trim();

export const clientsActions = {
  client(v) {
    state.kf = v;
    state.sel = '';
    saveState();
    navigate('client');
  },
  addclient() {
    state.kf = '';
    saveState();
    navigate('client');
  },
  saveclient(v) {
    const name = value('cl-name'),
      phone = tidyPhone(value('cl-phone'));
    if (!name) return toast('اكتب اسم العميل أولًا');
    if (name !== v && (state.clients || []).some((c) => c.name === name))
      return toast('يوجد عميل آخر بهذا الاسم');
    if (phone && !normalizePhone(phone)) return toast(PHONE_HELP);
    commit('حُفظ ملف ' + name, () => {
      const fields = {
        name,
        phone,
        person: value('cl-person'),
        tax: value('cl-tax'),
        term: parseNumber(value('cl-term')),
        note: value('cl-note'),
      };
      if (normalizePhone(phone) !== normalizePhone(findClient(v).phone)) fields.fake = 0;
      saveClient(v || name, fields);
      state.kf = name;
    });
  },
  quotefor(v) {
    tripsActions.newq();
    setFieldValue('q-customer', v);
    const term = findClient(v).term;
    if (term !== undefined) $('#q-term').value = String(term);
    updateLastTrip();
  },
  custpage(v) {
    state.kc = v;
    state.cust = '';
    saveState();
    navigate('customer');
  },
  ctrip(v) {
    state.cust = v;
    saveState();
    render();
    scrollTo(0, 0);
  },
  cback() {
    state.cust = '';
    state.creq = 0;
    saveState();
    render();
  },
  creq() {
    state.creq = 1;
    saveState();
    render();
  },
  sendreq(v) {
    const from = $('#r-from').value,
      to = $('#r-to').value,
      cargo = value('r-cargo'),
      weight = parseNumber(value('r-weight')),
      date = +new Date($('#r-date').value + 'T08:00') || 0;
    if (!from || !to) return toast('اختر موقع التحميل وموقع التسليم');
    if (!cargo || !weight) return toast('اكتب البضاعة ووزنها');
    const km = distanceKm(from, to) || 0;
    commit('وصل طلبكم، وسنرسل لكم السعر', () => {
      state.creq = 0;
      state.cust = addQuote({
        request: 1,
        customer: v,
        from,
        to,
        cargo,
        weight,
        need: $('#r-need').value,
        memo: value('r-note').slice(0, 200),
        loadDate: date,
        eta: 0,
        km,
        empty: km,
        days: Math.ceil((km * 2) / KM_PER_DAY) + 1,
        price: 0,
        rate: 0,
        vat: vatRateFor({ from, to }),
        term: findClient(v).term ?? 30,
      });
    });
  },
};
