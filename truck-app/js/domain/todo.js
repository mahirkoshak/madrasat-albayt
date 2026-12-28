/**
 * What needs the owner now, most urgent first. Each entry can be finished from the list itself:
 * `open` is the page behind it, `todo` a button that does the job, `contact` a person to call or write to.
 */
import { fromName, toName } from './trip-places.js';
import { DAY_MS, ISSUE_KINDS, VEHICLE_DOCS } from '../config/constants.js';
import { daysText, formatDate, lastedText, moneyText, tripCountText } from '../lib/format.js';
import { state } from '../state/store.js';
import { contactFor } from './clients.js';
import { estimateCost } from './costing.js';
import { requestFor } from './requests.js';
import { awaitsDate, openRenewals, paperLabel } from './renewals.js';
import { activeDrivers, driverAlerts, findDriver } from './drivers.js';
import { fixedMonthlyCost, isTrailer, trailerCity, vehicleState } from './fleet.js';
import { quoteFollowUp, reminderMessage } from './messages.js';
import { partsOf, remainingText } from './parts.js';
import {
  amountOwed,
  arrivalTime,
  currentStop,
  damagedStops,
  depositDue,
  isDelivered,
  isLate,
  isOverdue,
  paidAmount,
  paymentDueAt,
  tripTruckName,
  tripsWithDebt,
} from './trips.js';
import { openIssues } from './workflow.js';
import { isOn } from './features.js';
import { can } from './access.js';
import { quotaName, quotaStatus } from './quota.js';
import { tripOnSide, truckOnSide, chosenSide } from './sections.js';
import { findTruck } from './fleet.js';
import { TANK_TYPE } from '../config/fuel.js';

/** Groups of the list: key → label. */
export const TODO_GROUPS = {
  trip: 'الرحلات',
  money: 'التحصيل',
  care: 'الصيانة',
  docs: 'الوثائق',
  idle: 'التوقف',
};

/** A quote without an answer for this long needs a follow-up. */
const QUOTE_SILENCE_DAYS = 2;

/** Trip number that does not break at its hyphen. */
const tripNumber = (r) => r.id.replace('-', '\u2011');

const customerContact = (r, message, role) => ({ ...contactFor(r.customer, role), message });

function driverContact(r) {
  const message = `السلام عليكم، بخصوص الرحلة ${r.id}: `;
  if (r.ext) return { phone: r.ext.phone, name: r.ext.driver || r.ext.name, message };
  const d = findDriver(r.driver);
  return d ? { phone: d.phone, name: d.name, message, fake: d.fake } : undefined;
}

/** Whom to ask for what is missing, with the message. */
const requestContact = (x) => {
  const request = requestFor(x);
  return request && { ...request.person, message: request.message };
};

/** Entries of one trip. */
function tripTodos(r) {
  const L = [],
    route = `${fromName(r)} ← ${toName(r)}`,
    name = tripTruckName(r) || r.id,
    put = (rank, text, more = {}) =>
      L.push({
        group: 'trip',
        rank,
        text,
        note: `${tripNumber(r)}، ${route}`,
        open: ['trip', r.id],
        ...more,
      }),
    damage = damagedStops(r)[0];
  for (const x of openIssues(r))
    put(
      x.stop ? 0 : 2,
      `${name}: ${ISSUE_KINDS[x.kind] || ISSUE_KINDS.other}${x.stop ? '، وهي متوقفة' : ''}`,
      {
        note: x.note || route,
        contact: driverContact(r),
      },
    );
  if (damage && r.status !== 'closed')
    put(1, `نقص أو تلف في ${damage.city}`, {
      note: `${damage.p.note}، ${tripNumber(r)}`,
      todo: isDelivered(r) ? ['اتخاذ القرار', 'trip', r.id] : 0,
    });
  if (r.status === 'arrived')
    put(3, `${name} لم تُسلَّم بعد`, {
      note: `وصلت ${currentStop(r).city} منذ ${lastedText((Date.now() - arrivalTime(r)) / 36e5)}`,
      contact: driverContact(r),
    });
  if (isLate(r))
    put(4, `${name} متأخرة عن ${toName(r)}`, {
      note: `كان موعدها ${formatDate(r.eta)}`,
      contact: driverContact(r),
    });
  if (r.status === 'booked' && r.loadDate && r.loadDate < Date.now() + DAY_MS)
    put(5, `موعد تحميل ${r.customer} ${formatDate(r.loadDate)}`, {
      todo: ['إرسالها إلى السواق', 'trip', r.id],
    });
  if (r.status === 'approved')
    put(6, `وافق ${r.customer}، وتحتاج إلى شاحنة`, { todo: ['تحديد الشاحنة', 'trip', r.id] });
  if (!isOn('quotes') && ['draft', 'quote'].includes(r.status)) return L;
  if (r.status === 'draft' && r.request)
    put(7, `طلب جديد من ${r.customer}`, { note: `${route}، ${r.cargo}`, todo: ['تسعير', 'editq', r.id] });
  if (r.status === 'draft' && !r.request) {
    const profit = r.price - estimateCost(r);
    put(8, `عرض إلى ${r.customer} بـ ${moneyText(r.price)}`, {
      note: `${route}، ${profit < 0 ? 'خسارة متوقعة' : 'ربح متوقع'} ${moneyText(Math.round(Math.abs(profit)))}`,
      todo: ['اعتماد', 'okq', r.id],
    });
  }
  if (['assigned', 'transit', 'arrived'].includes(r.status) && !r.bayan && isOn('proof'))
    put(9, `${name} بلا رقم وثيقة بيان`, { todo: ['إضافة الرقم', 'bayan', r.id] });
  if (r.status === 'delivered' && !damage)
    put(10, `${name} سلّمت في ${toName(r)}`, { todo: ['مراجعة وإقفال', 'trip', r.id] });
  if (r.status === 'quote' && !r.sentAt)
    put(8, `عرض ${r.customer} لم يُرسل بعد`, { todo: ['إرساله', 'trip', r.id] });
  if (r.status === 'quote' && r.sentAt) {
    const days = Math.floor((Date.now() - r.sentAt) / DAY_MS);
    if (days >= QUOTE_SILENCE_DAYS)
      put(11, `${r.customer} لم يرد على العرض منذ ${daysText(days)}`, {
        contact: customerContact(r, quoteFollowUp(r)),
      });
  }
  if (r.status === 'canceled' && paidAmount(r) > 0 && isOn('due'))
    put(5, `إعادة ${moneyText(paidAmount(r))} إلى ${r.customer}`, {
      group: 'money',
      note: `الرحلة الملغاة ${tripNumber(r)}`,
    });
  return L;
}

/** One entry for each customer with money that should have come: a single debt is recorded here, several are opened. */
function debtTodos() {
  const debts = tripsWithDebt()
      .filter(tripOnSide)
      .filter((r) => isOverdue(r) || depositDue(r) > 0),
    byCustomer = new Map();
  for (const r of debts) byCustomer.set(r.customer, [...(byCustomer.get(r.customer) || []), r]);
  return [...byCustomer].map(([customer, L]) => {
    const late = L.filter(isOverdue),
      r = late[0] || L[0],
      days = Math.max(0, ...late.map((x) => Math.floor((Date.now() - paymentDueAt(x)) / DAY_MS))),
      total = L.reduce((s, x) => s + amountOwed(x), 0),
      single = L.length === 1;
    return {
      group: 'money',
      rank: late.length ? 6 : 7,
      text: `${customer}: ${late.length ? '' : 'المقدم '}${moneyText(total)}`,
      note: [
        late.length ? `متأخرة ${daysText(days)}` : 'لم يصل',
        single ? `${fromName(r)} ← ${toName(r)}` : tripCountText(L.length),
      ].join('، '),
      open: single ? ['trip', r.id] : ['client', customer],
      todo: single ? ['وصل المبلغ', 'payfull', r.id] : ['تسجيل دفعة', 'quickpay', customer],
      contact: customerContact(r, reminderMessage(customer, L), 'accounts'),
      days,
    };
  });
}

/** Entries of one truck head or trailer. */
function vehicleTodos(t) {
  const L = [],
    s = vehicleState(t),
    trailer = isTrailer(t),
    open = [trailer ? 'openm' : 'open', t.id],
    worn = partsOf(t).filter((x) => x.c === 'x');
  if (worn.length && isOn('care'))
    L.push({
      group: 'care',
      rank: worn.some((x) => x.rem < 0) ? 8 : 12,
      text: `${t.name}: ${worn[0].n}`,
      note:
        (worn[0].rem < 0 ? 'انتهى عمرها' : 'بقي ' + remainingText(worn[0])) +
        (worn.length > 1
          ? `، ومعها ${worn
              .slice(1)
              .map((x) => x.n)
              .join(' و')}`
          : ''),
      open: ['openpart', `${t.id}:${worn[0].k}`],
      contact: requestContact(t),
    });
  for (const [k, label] of VEHICLE_DOCS) {
    if (!t.docs[k] || !isOn('care') || awaitsDate(t, k)) continue;
    const d = Math.ceil((t.docs[k] - Date.now()) / DAY_MS);
    if (d < 30)
      L.push({
        group: 'docs',
        rank: d < 0 ? 7 : 13,
        text: `${t.name}: ${label} ${d < 0 ? 'منتهي' : 'ينتهي بعد ' + daysText(d)}`,
        open: ['care', t.id],
        contact: requestContact(t),
      });
  }
  if (s.k === 'empty' && s.idle >= (trailer ? 7 : 2))
    L.push({
      group: 'idle',
      rank: 14,
      text: `${t.name} بلا عمل منذ ${daysText(s.idle)}`,
      note: `في ${trailer ? trailerCity(t) : t.city}${isOn('profit') && fixedMonthlyCost(t) ? `، وتكلفك ${moneyText(Math.round(fixedMonthlyCost(t) / 30))} كل يوم` : ''}`,
      open,
    });
  return L;
}

/** A quota that will be lost with the end of the month. */
const quotaTodos = () =>
  chosenSide() === 'goods' || !can('trips')
    ? []
    : state.quotas
        .map((q) => ({ q, s: quotaStatus(q) }))
        .filter(({ s }) => s.urgent)
        .map(({ q, s }) => ({
          group: 'trip',
          rank: 2,
          text: `كوتا أرامكو: بقي ${s.left} من ${q.n}`,
          note: `${quotaName(q)}، والشهر ينتهي بعد ${daysText(s.days)}، وما لا يُعبّأ يضيع`,
          open: ['view', 'fuel'],
          todo: ['طلب جديد', 'fuel', ''],
        }));

/** A trailer is on the side of its type. */
const onSide = (v) =>
  findTruck(v.id) ? truckOnSide(v) : !chosenSide() || (v.type === TANK_TYPE) === (chosenSide() === 'fuel');

/** The whole list, most urgent first. */
export function todoList() {
  const waiting = state.exps.filter((e) => e.wait),
    L = [
      ...quotaTodos(),
      ...(can('trips') ? state.trips.filter(tripOnSide).flatMap(tripTodos) : []),
      ...(isOn('due') && can('money') ? debtTodos() : []),
      ...(can('fleet') ? [...state.trucks, ...state.trailers].filter(onSide).flatMap(vehicleTodos) : []),
    ];
  for (const { x, key, needsDate } of can('fleet') ? openRenewals() : [])
    L.push({
      group: 'docs',
      rank: 9,
      text: `${x.name}: ${paperLabel(x, key)}`,
      note: needsDate ? 'جُدِّد، وينقصه التاريخ والصورة' : 'جُدِّد، وتنقصه الصورة',
      open: ['renewal', `${x.id}:${key}`],
      todo: ['إكمال', 'renewal', `${x.id}:${key}`],
    });
  if (waiting.length && isOn('profit') && can('approve'))
    L.push({
      group: 'money',
      rank: 9,
      text: `فواتير تنتظر اعتمادك: ${waiting.length}`,
      note: `بمجموع ${moneyText(waiting.reduce((s, e) => s + e.amount, 0))}`,
      open: ['view', 'costs'],
      todo: ['مراجعة', 'view', 'costs'],
    });
  for (const d of isOn('drivers') && can('drivers') ? activeDrivers() : [])
    for (const x of driverAlerts(d))
      L.push({
        group: 'docs',
        rank: 13,
        text: `${d.name}: ${x}`,
        open: ['dfile', d.id + ':doc'],
        contact: requestContact(d),
      });
  return L.sort((a, b) => a.rank - b.rank || (b.days || 0) - (a.days || 0));
}
