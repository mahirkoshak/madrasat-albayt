/**
 * Actions: quota, papers and register of fuel runs, custody, workshops, users. Each key is the data-act of a button.
 */
import { ROLES } from '../config/access.js';
import { findUser, togglePermission } from '../domain/access.js';
import { custodyOf, giveCustody, PAID_BY, returnSpent } from '../domain/custody.js';
import { findDriver } from '../domain/drivers.js';
import { findTrailer, findTruck, findVehicle } from '../domain/fleet.js';
import { plateText } from '../domain/plates.js';
import { filledAt, monthStart, quotaName } from '../domain/quota.js';
import { fromName, toName } from '../domain/trip-places.js';
import { findTrip } from '../domain/trips.js';
import { $ } from '../lib/dom.js';
import { isoDate, moneyText, parseNumber } from '../lib/format.js';
import { openPdf } from '../lib/papers.js';
import { shareTable } from '../lib/table-file.js';
import { commit, saveState, setCurrentView, state } from '../state/store.js';
import { ask } from '../ui/confirm.js';
import { navigate, render } from '../ui/render.js';
import { toast } from '../ui/toast.js';
import { filledRuns } from '../views/fuel.js';
import { openFuelForm } from '../views/fuel-form.js';

/** Date and time of this device, as Excel reads them. */
const stamp = (t) =>
  t ? new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16).replace('T', ' ') : '';

const headPlate = (t) => (t?.plate ? plateText(t.plate) : '');

export const officeActions = {
  side(v) {
    state.side = v;
    saveState();
    render();
  },
  // ---- Fuel
  setquota() {
    const n = Math.round(parseNumber($('#u-n').value)),
      customer = $('#u-for').value;
    if (!n) return toast('اكتب عدد التانكات');
    commit('حُفظت الكوتا', () => {
      const q = state.quotas.find((x) => x.customer === customer);
      if (q) q.n = n;
      else state.quotas.push({ id: 'k' + Date.now(), n, customer });
    });
  },
  delquota(v) {
    const q = state.quotas.find((x) => x.id === v);
    ask({ title: `حذف كوتا ${quotaName(q)}؟`, yes: 'نعم، احذفها', danger: true }, () =>
      commit('حُذفت الكوتا', () => (state.quotas = state.quotas.filter((x) => x !== q))),
    );
  },
  fueldone() {
    state.sel = '';
    navigate('trips');
    openFuelForm({ now: 'done' });
  },
  openpdf(v) {
    openPdf(v);
  },
  hold(v) {
    const r = findTrip(v);
    commit(r.hold ? 'انطلقت الشاحنة إلى العميل' : 'الشاحنة معبّأة وتنتظر العميل', () => {
      if (r.hold) {
        delete r.hold;
        r.startAt = Date.now(); // the road starts now; the time of filling stays in the proof
      } else r.hold = Date.now();
    });
  },
  fuelsheet(v) {
    const runs = filledRuns(v === 'month' ? monthStart() : 0).reverse();
    if (!runs.length) return toast('لا توجد نقلات في هذه الفترة');
    shareTable(`نقلات البنزين ${isoDate(Date.now())}`, [
      [
        'النقلة',
        'رقم طلب أرامكو',
        'رقم السند',
        'النوع',
        'اللترات',
        'اللترات المستلمة',
        'موقع التعبئة',
        'العميل',
        'موقع التسليم',
        'السواق',
        'الرأس',
        'لوحة الرأس',
        'المقطورة',
        'الخروج من أرامكو',
        'الوصول إلى العميل',
        'اسم المستلم',
      ],
      ...runs.map((r) => [
        r.id,
        r.order || '',
        r.slip || '',
        r.cargo,
        r.liters || '',
        r.got || '',
        fromName(r),
        r.customer,
        toName(r),
        findDriver(r.driver)?.name || r.ext?.driver || '',
        findTruck(r.truck)?.name || r.ext?.name || '',
        headPlate(findTruck(r.truck)),
        findTrailer(r.trailer)?.name || '',
        stamp(filledAt(r)),
        stamp(r.arrivedAt),
        r.drop?.name || '',
      ]),
    ]);
  },
  // ---- Custody and workshops
  givecash() {
    const id = $('#g-driver').value,
      back = $('#g-way').value === '-1',
      amount = parseNumber($('#g-amount').value);
    if (!id) return toast('اختر السواق أولًا');
    if (!amount) return toast('اكتب المبلغ أولًا');
    const { name } = findDriver(id);
    ask(
      {
        title: back ? `أعاد ${name} ${moneyText(amount)}؟` : `أعطيت ${name} عهدة ${moneyText(amount)}؟`,
        yes: 'نعم، سجّلها',
      },
      () =>
        commit('سُجّلت العهدة', () => {
          state.gdriver = id;
          giveCustody(id, back ? -amount : amount);
        }),
    );
  },
  returnspent(v) {
    const { approved, due } = custodyOf(v),
      { name } = findDriver(v);
    ask(
      {
        title: `حوّلت ${moneyText(due)} إلى ${name}؟`,
        note: `بدل ${approved.length === 1 ? 'فاتورة معتمدة' : approved.length + ' فواتير معتمدة'}.`,
        yes: 'نعم، حوّلتها',
      },
      () => commit(`حُوّل ${moneyText(due)} إلى ${name}`, () => returnSpent(v)),
    );
  },
  shopdays(v) {
    state.shopdays = v;
    saveState();
    render();
  },
  expsheet() {
    const L = state.exps.filter((e) => !e.wait).sort((a, b) => a.at - b.at);
    if (!L.length) return toast('لا توجد مصاريف معتمدة');
    shareTable(`المصاريف المعتمدة ${isoDate(Date.now())}`, [
      [
        'التاريخ',
        'النوع',
        'المبلغ',
        'اللترات',
        'رقم الفاتورة',
        'الورشة أو المحطة',
        'العمل',
        'الشاحنة',
        'الرحلة',
        'دفعها',
        'السواق',
        'حُوّلت للسواق',
        'ملاحظة',
      ],
      ...L.map((e) => [
        isoDate(e.at),
        e.kind,
        e.amount,
        e.liters || '',
        e.no || '',
        e.shop || '',
        e.job || '',
        findVehicle(e.truck)?.name || '',
        e.trip || '',
        PAID_BY[e.pay || ''],
        findDriver(e.cash || e.driver)?.name || '',
        e.cash ? (e.paidBack ? 'نعم' : 'لا') : '',
        e.note || '',
      ]),
    ]);
  },
  // ---- Users
  adduser() {
    const name = $('#w-name').value.trim(),
      role = $('#w-role').value;
    if (!name) return toast('اكتب الاسم');
    commit(`أُضيف ${name}، ${ROLES[role][0]}`, () => state.users.push({ id: 'w' + Date.now(), name, role }));
  },
  deluser(v) {
    const u = findUser(v);
    ask({ title: `حذف ${u.name}؟`, yes: 'نعم، احذفه', danger: true }, () =>
      commit(`حُذف ${u.name}`, () => (state.users = state.users.filter((x) => x !== u))),
    );
  },
  perm(v) {
    const [id, key] = v.split(':');
    commit('تغيّرت الصلاحية', () => togglePermission(findUser(id), key));
  },
  permreset(v) {
    commit('عادت صلاحيات الدور', () => delete findUser(v).perms);
  },
  useas(v) {
    state.as = v;
    state.sel = '';
    saveState();
    if (!v) return navigate('users');
    setCurrentView('fleet');
    navigate('fleet');
  },
};
