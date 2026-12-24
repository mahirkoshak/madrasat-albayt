/**
 * Blocks that show a trip.
 */
import { fromName, toName } from '../domain/trip-places.js';
import { DAY_MS, TRIP_STATUS, VEHICLE_DOCS } from '../config/constants.js';
import { driverCity, driverDocWarning, findDriver, truckOfDriver } from '../domain/drivers.js';
import {
  availableTrailers,
  findTrailer,
  findTruck,
  fixedMonthlyCost,
  headOfTrailer,
  pairName,
  trailerCity,
  trailerLabel,
} from '../domain/fleet.js';
import { partsFailingOnTrip } from '../domain/parts.js';
import {
  amountOwed,
  carrierCost,
  isDelivered,
  isLate,
  isOverdue,
  paidAmount,
  paymentDueAt,
  paymentTermText,
  tripBalance,
  tripDriverPay,
  tripExpenses,
  tripFixedShare,
  tripGross,
  tripStops,
  tripTotal,
  vatLabel,
} from '../domain/trips.js';
import { tripWindow } from '../domain/workflow.js';
import { optionsHtml } from '../lib/dom.js';
import { pictureHtml } from '../lib/pictures.js';
import {
  daysText,
  escapeHtml,
  formatDate,
  formatDateTime,
  money,
  moneyExact,
  moneyText,
} from '../lib/format.js';
import { state } from '../state/store.js';
import { isOn } from '../domain/features.js';
import { UNKNOWN_CARGO, UNKNOWN_CUSTOMER } from '../config/constants.js';

/** "How was it calculated" table. */
export const breakdownHtml = (t, L, res) =>
  /* HTML */ `<details class="how">
    <summary>${t}</summary>
    <table>
      <tbody>
        ${L.map(([l, v, h, g]) => `<tr><td>${escapeHtml(l)}${h ? `<br><span class="soft">${escapeHtml(h)}</span>` : ''}</td><td>${g ? '' : '− '}${money(v)}</td></tr>`).join('')}
        <tr>
          <td><b>${res < 0 ? 'الخسارة' : 'الربح'}</b></td>
          <td><b class="${res < 0 ? 'bad' : 'good'}">${money(Math.abs(res))}</b></td>
        </tr>
      </tbody>
    </table>
  </details>`;

/** Profit of a trip line by line. */
export function tripProfitHtml(r) {
  const d = findDriver(r.driver),
    D = (x) => (x / Math.max(1, state.cfg.days)) * r.days,
    by = {},
    k = `÷ ${state.cfg.days} يوم عمل × ${r.days}`;
  for (const e of state.exps) if (e.trip === r.id) by[e.kind] = (by[e.kind] || 0) + e.amount;
  const t = findTruck(r.truck),
    m = findTrailer(r.trailer);
  const L = [
    ['السعر دون ضريبة', tripTotal(r), r.wfee || r.ded ? 'بعد الغرامة والخصم' : '', 1],
    ...(r.ext ? [['أجرة الناقل', carrierCost(r), '']] : []),
    ...Object.entries(by).map(([l, v]) => [l, v, 'من المصاريف المسجلة']),
    ...(t
      ? [
          ['راتب السواق', tripDriverPay(r), d ? `${moneyText(d.salary)} شهريًا ${k}` : 'لم يُحدَّد السواق'],
          ['الرأس', D(fixedMonthlyCost(t)), `${moneyText(Math.round(fixedMonthlyCost(t)))} شهريًا ${k}`],
        ]
      : []),
    ...(m && t
      ? [['المقطورة', D(fixedMonthlyCost(m)), `${moneyText(Math.round(fixedMonthlyCost(m)))} شهريًا ${k}`]]
      : []),
  ];
  return (
    breakdownHtml('كيف حُسب؟', L, tripTotal(r) - tripExpenses(r.id) - carrierCost(r) - tripFixedShare(r)) +
    (isDelivered(r) && !Object.keys(by).length && !r.ext
      ? '<p class="bad">لا مصاريف مسجّلة، فالربح أعلى من الحقيقي.</p>'
      : '')
  );
}

/** Coloured trip status. */
const tripStatusText = (r) =>
  r.status === 'quote' && !r.sentAt ? 'لم يُرسل إلى العميل بعد' : TRIP_STATUS[r.status];

export const statusTag = (r) =>
  `<span class="tag ${isLate(r) || r.status === 'arrived' || r.status === 'delivered' ? 'x' : r.status === 'transit' ? 'l' : ''}">${tripStatusText(r)}${isLate(r) ? '، متأخرة' : ''}</span>`;

/** Customer and goods, as far as they are known. */
const tripWhat = (r) =>
  [r.customer, r.cargo].filter((x) => x && x !== UNKNOWN_CUSTOMER && x !== UNKNOWN_CARGO).join('، ') || r.id;

/** One trip in a list. */
export const tripLineHtml = (r) =>
  /* HTML */ `<button class="trip" data-act="trip" data-v="${r.id}">
    <span
      ><b>${escapeHtml(fromName(r))} ← ${escapeHtml(toName(r))}</b><br /><span class="soft"
        >${escapeHtml(tripWhat(r))}</span
      ></span
    ><span
      >${statusTag(r)}
      <span class="soft"
        >${r.ext ? escapeHtml(r.ext.name) + '، خارجية' : r.truck ? escapeHtml(pairName(findTruck(r.truck), findTrailer(r.trailer))) : ''}</span
      ></span
    ><span data-f="due"
      >${money(tripTotal(r))}${isOverdue(r) ? '<br><span class="bad" style="font-size:14px">غير مدفوعة</span>' : ''}</span
    >
  </button>`;

/** Progress steps. The customer does not see the closing step. */
export function tripStepsHtml(r, forCustomer) {
  const L = [
      ...(r.direct ? [] : [['موافقة العميل', r.approvedAt]]),
      [
        isOn('drivers') ? 'تحديد الشاحنة والسواق' : 'تحديد الشاحنة',
        r.status !== 'booked' && (r.truck || r.ext) ? r.assignedAt || 1 : 0,
      ],
      ['التحميل', r.status === 'assigned' ? 0 : r.pickup?.before ? 1 : r.pickup?.at],
      ['الوصول', r.arrivedAt],
      ['التسليم', r.drop?.at],
      ...(forCustomer || !isOn('proof') ? [] : [['الإقفال', r.status === 'closed' ? r.closedAt || 1 : 0]]),
    ],
    i = L.findIndex((x) => !x[1]);
  return `<ol class="steps">${L.map(([l, t], j) => `<li class="${t ? 'd' : j === i ? 'n' : ''}">${l}${t > 1 ? `<br><span class="soft" style="font-weight:400">${formatDate(t)}</span>` : ''}</li>`).join('')}</ol>`;
}

/** Stops with proof. */
export const stopsHtml = (r, office) =>
  `<div style="margin-top:12px">${tripStops(r)
    .map(
      (x) =>
        /* HTML */ `<div style="padding-block:12px;border-bottom:1px solid var(--line)">
          <h3>${x.t} في ${escapeHtml(x.place)}${x.p?.bad ? ' <span class="tag x">نقص أو تلف</span>' : ''}</h3>
          ${x.p ? (x.at && !x.p.before ? `<p class="soft">وصلت ${formatDateTime(x.at)}${office ? recordedBy(x.via) : ''}</p>` : '') + proofHtml(x.p, office) : `<p class="soft">${x.at ? `وصلت ${formatDateTime(x.at)}${office ? recordedBy(x.via) : ''}، ولم ينتهِ بعد` : 'لم تصل بعد'}</p>`}
        </div>`,
    )
    .join('')}</div>`;

/** Who recorded a step, for the office. */
export const recordedBy = (via) =>
  via === 'driver' ? '، سجّلها السواق' : via === 'office' ? '، سجّلها المكتب' : '';

/** Photos, signature and note. */
export const proofHtml = (p, office) =>
  p.before
    ? `<p class="soft">${escapeHtml(p.name)}</p>`
    : `<div class="ph">${p.photos.map((x) => pictureHtml(x, 'صورة البضاعة')).join('')}${p.sig ? pictureHtml(p.sig, 'التوقيع', 's') : ''}</div><p>${p.name ? escapeHtml(p.name) + '، ' : ''}${formatDateTime(p.at)}${p.otp ? '، رمز الجوال صحيح' : ''}${findDriver(p.by) ? '، السواق ' + escapeHtml(findDriver(p.by).name) : ''}${office ? recordedBy(p.via) : ''}</p>${p.via === 'office' && !p.photos.length && isOn('drivers') ? '<p class="soft">بلا صور ولا توقيع.</p>' : ''}${p.note ? `<p${p.bad ? ' class="bad"' : ''}>${p.bad ? 'نقص أو تلف' : 'الملاحظة'}: ${escapeHtml(p.note)}</p>` : ''}`;

/** Part that must be changed first. */
export const failingPartText = (w) => (w.length && isOn('care') ? '، تحتاج قبلها ' + w[0].n : '');

/** Trailers for a trip. */
export const trailerOptions = (r, t, m) =>
  optionsHtml(
    availableTrailers(t)
      .filter((x) => !x.shop)
      .sort((a, b) => (b.type === r.need) - (a.type === r.need))
      .map((x) => [
        x.id,
        trailerLabel(x, t) + failingPartText(partsFailingOnTrip(x, 0, r.km + r.empty, r.days)),
      ]),
    m?.id,
  );

/** Vehicle documents that end before the trip does. */
const vehicleDocWarnings = (r, L) =>
  L.flatMap((x) =>
    VEHICLE_DOCS.filter(([k]) => x.docs?.[k] && x.docs[k] < tripWindow(r)[1]).map(
      ([k, label]) =>
        `${escapeHtml(x.name)}: ${label} ${x.docs[k] < Date.now() ? 'منتهي' : 'ينتهي قبل نهاية الرحلة'}.`,
    ),
  );

/** Problems with the chosen truck, trailer and driver. */
export const assignmentWarnings = (r, t, m, d) => {
  if (!m) return '';
  const h = headOfTrailer(m),
    w = [];
  if (r.need && m.type !== r.need)
    w.push(`تنبيه: يحتاج العميل إلى ${escapeHtml(r.need)}، وهذه ${escapeHtml(m.type)}.`);
  if (h && h !== t) w.push(`سيتم فصلها عن ${escapeHtml(h.name)}.`);
  if (h !== t && trailerCity(m) !== t.city)
    w.push(
      `${escapeHtml(t.name)} في ${escapeHtml(t.city)} والمقطورة في ${escapeHtml(trailerCity(m))}، لذلك يجب أن يتوجه إليها أولًا.`,
    );
  if (d && truckOfDriver(d) !== t) {
    if (driverCity(d) !== t.city)
      w.push(`${escapeHtml(d.name)} في ${escapeHtml(driverCity(d))} والشاحنة في ${escapeHtml(t.city)}.`);
  }
  if (d) w.push(driverDocWarning(r, m, d));
  if (isOn('care')) w.push(...vehicleDocWarnings(r, [t, m]));
  return w.filter(Boolean).join(' ');
};

/** Amounts and payments. */
export function paymentHtml(r) {
  const b = tripBalance(r),
    t = tripGross(r);
  return /* HTML */ `<dl>
      <dt>المطلوب</dt>
      <dd>${moneyExact(t)} <span class="soft">${vatLabel(r)}</span></dd>
      <dt>الاتفاق</dt>
      <dd>${r.dep ? `مقدم ${moneyExact(r.dep)}، والباقي ${paymentTermText(r)}` : paymentTermText(r)}</dd>
      <dt>المدفوع منه</dt>
      <dd>${moneyExact(paidAmount(r))}</dd>
      <dt>الباقي</dt>
      <dd>
        <b class="${isOverdue(r) ? 'bad' : ''}" style="font-size:22px">${moneyExact(b)}</b
        >${b && isDelivered(r) ? ` <span class="soft">${isOverdue(r) ? 'متأخر منذ ' + daysText(Math.floor((Date.now() - paymentDueAt(r)) / DAY_MS)) : 'موعده ' + formatDate(paymentDueAt(r))}</span>` : ''}
      </dd>
    </dl>
    ${r.pays?.length ? `<ul class="todo">${r.pays.map((x) => /* HTML */ `<li style="display:flex;justify-content:space-between;align-items:center;padding:4px"><span>${formatDate(x.at)}، ${moneyExact(x.amount)}${x.note ? '، ' + escapeHtml(x.note) : ''}</span><button class="no" style="width:auto" data-act="delpay" data-v="${r.id}:${x.id}">حذف</button></li>`).join('')}</ul>` : ''}${b ? paymentForm(r) : '<p class="good" style="margin-top:10px"><b>مدفوعة كاملة</b></p>'}`;
}

/** Record a payment. */
export const paymentForm = (r) =>
  /* HTML */ `<form class="payf" data-v="${r.id}" style="margin-top:12px">
    <label
      >تسجيل دفعة<input
        name="a"
        inputmode="decimal"
        value="${amountOwed(r) || tripBalance(r)}"
        aria-label="مبلغ الدفعة" /></label
    ><button>حفظ</button>
  </form>`;
