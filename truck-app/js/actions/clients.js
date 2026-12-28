/**
 * Actions: Customer files and the customer's own page. Each key is the data-act of a button.
 */
import { COMPANY_NAME, KM_PER_DAY } from '../config/constants.js';
import { clientStatement } from '../domain/client-account.js';
import {
  clientRecord,
  clientStats,
  findClient,
  PLACEHOLDER_CUSTOMERS,
  saveClient,
  setAgreedPrice,
} from '../domain/clients.js';
import { statementMessage } from '../domain/messages.js';
import { distanceKm, vatRateFor } from '../domain/routes.js';
import { addQuote } from '../domain/trips.js';
import { $, copyText, setFieldValue } from '../lib/dom.js';
import { isoDate, parseNumber } from '../lib/format.js';
import { shareFile } from '../lib/share.js';
import { formatPhone, normalizePhone, PHONE_HELP, tidyPhone } from '../lib/phone.js';
import { newId } from '../lib/id.js';
import { commit, saveState, state } from '../state/store.js';
import { goUp } from '../ui/history.js';
import { navigate, render } from '../ui/render.js';
import { ask } from '../ui/confirm.js';
import { toast } from '../ui/toast.js';
import { DEFAULT_PERIOD, STATEMENT_PERIODS } from '../views/clients.js';
import { updateAgreedPrice, updateLastTrip } from '../views/quote-form.js';
import { tripsActions } from './trips.js';

const value = (id) => $('#' + id).value.trim();

/** Statement of the open customer for the chosen period. */
const openStatement = () =>
  clientStatement(state.kf, STATEMENT_PERIODS[state.kdays] ? +state.kdays : DEFAULT_PERIOD);

export const clientsActions = {
  ktab(v) {
    state.ktab = v;
    saveState();
    render();
  },
  kdays(v) {
    state.kdays = v;
    saveState();
    render();
  },
  copystatement(v) {
    copyText(statementMessage(v, openStatement()), 'نُسخ كشف الحساب');
  },
  async statementpdf(v) {
    toast('نجهّز الملف');
    const { statementPdf } = await import('../ui/statement-pdf.js'),
      file = new File(
        [
          await statementPdf({
            statement: openStatement(),
            customer: findClient(v),
            company: { name: COMPANY_NAME, phone: state.cfg.fake ? '' : formatPhone(state.cfg.phone) },
            late: clientStats(v).late,
          }),
        ],
        `statement-${isoDate(Date.now())}.pdf`,
        { type: 'application/pdf' },
      );
    await shareFile(file, `كشف حساب ${v}`);
  },
  addprice(v) {
    const from = $('#cp-from').value,
      to = $('#cp-to').value,
      need = $('#cp-need').value,
      price = parseNumber(value('cp-price'));
    if (!from || !to || from === to) return toast('اختر من أين وإلى أين');
    if (!price) return toast('اكتب السعر أولًا');
    commit(`حُفظ السعر: ${from} إلى ${to}`, () =>
      setAgreedPrice(v, { id: newId('pr'), from, to, need, price }),
    );
  },
  delprice(v) {
    const c = findClient(state.kf),
      p = c.prices.find((x) => x.id === v);
    ask({ title: `حذف سعر ${p.from} إلى ${p.to}؟`, yes: 'نعم، احذفه', danger: true }, () =>
      commit('حُذف السعر', () => (clientRecord(c.name).prices = c.prices.filter((x) => x.id !== v))),
    );
  },
  addcontact(v) {
    const name = value('cc-name'),
      phone = tidyPhone(value('cc-phone'));
    if (!name) return toast('اكتب الاسم أولًا');
    if (!normalizePhone(phone)) return toast(PHONE_HELP);
    commit('أُضيف ' + name, () =>
      (clientRecord(v).contacts ??= []).push({
        id: newId('cc'),
        name,
        role: $('#cc-role').value,
        phone,
        fake: 0,
      }),
    );
  },
  delcontact(v) {
    const c = findClient(state.kf),
      person = c.contacts.find((x) => x.id === v);
    ask({ title: `حذف ${person.name}؟`, yes: 'نعم، احذفه', danger: true }, () =>
      commit(
        'حُذف ' + person.name,
        () => (clientRecord(c.name).contacts = c.contacts.filter((x) => x.id !== v)),
      ),
    );
  },
  client(v) {
    state.kf = v;
    state.ktab = '';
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
    if (PLACEHOLDER_CUSTOMERS.includes(name)) return toast('هذا الاسم محجوز للبرنامج، اكتب اسمًا آخر');
    if (name !== v && (state.clients || []).some((c) => c.name === name))
      return toast('يوجد عميل آخر بهذا الاسم');
    if (!normalizePhone(phone)) return toast(phone ? PHONE_HELP : 'اكتب جوال العميل');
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
    updateAgreedPrice();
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
    navigate('customer');
  },
  cback() {
    if (goUp('customer', { cust: '', creq: '' })) return;
    state.cust = '';
    state.creq = 0;
    saveState();
    navigate('customer');
  },
  creq() {
    state.creq = 1;
    saveState();
    navigate('customer');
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
