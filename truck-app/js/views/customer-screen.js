/**
 * What the customer sees: quotes that need an answer, shipments on the road, past ones, his account, and a new request.
 */
import { COMPANY_NAME } from '../config/constants.js';
import { isFuelRun } from '../domain/fuel.js';
import { fromName, toName } from '../domain/trip-places.js';
import { TRAILER_KINDS } from '../config/vehicles.js';
import { clientNames, clientTrips } from '../domain/clients.js';
import { findTruck } from '../domain/fleet.js';
import {
  amountOwed,
  isAccepted,
  isDelivered,
  isOverdue,
  paymentDueAt,
  paymentTermText,
  rateText,
  tripStops,
} from '../domain/trips.js';
import { fieldHtml, optionsHtml } from '../lib/dom.js';
import { escapeHtml, formatDate, formatInt, isoDate, money, moneyExact } from '../lib/format.js';
import { contactButtonsHtml } from '../lib/phone.js';
import { state } from '../state/store.js';
import { cityField } from '../ui/fields.js';
import { fleetMapHtml } from '../ui/map.js';
import { officeBarHtml } from '../ui/phone-frame.js';
import { proofHtml, stopsHtml, tripStepsHtml } from '../ui/trip.js';

/** Trip status in the customer's words. The office words mention approvals and reviews he should not see. */
const CUSTOMER_STATUS = {
  draft: 'طلبك قيد التسعير',
  quote: 'ينتظر موافقتك',
  approved: 'نجهّز لك الشاحنة',
  booked: 'الشاحنة محجوزة لك',
  assigned: 'الشاحنة جاهزة للتحميل',
  transit: 'في الطريق',
  arrived: 'وصلت إلى موقع التسليم',
  delivered: 'تم التسليم',
  closed: 'تم التسليم',
  rejected: 'لم توافق على العرض',
  canceled: 'ملغاة',
};

/** A draft is shown only when the customer asked for it himself. */
const isVisible = (r) => (r.status === 'draft' ? r.request : r.status !== 'canceled' || r.ok || r.request);

function tripFactsHtml(r) {
  const vat = r.vat !== undefined,
    price = /* HTML */ `<dt>السعر</dt>
      <dd>
        ${vat ? money(r.price) : `<b>${money(r.price)}</b> دون ضريبة`}${r.unit !== 'trip' ? `<br><span class="soft">${rateText(r)}</span>` : ''}
      </dd>
      ${vat ? `<dt>الضريبة ${r.vat}%</dt><dd>${moneyExact((r.price * r.vat) / 100)}</dd><dt>الإجمالي</dt><dd><b>${moneyExact(r.price * (1 + r.vat / 100))}</b></dd>` : ''}
      <dt>الدفع</dt>
      <dd>${r.dep ? `مقدم ${moneyExact(r.dep)} والباقي ${paymentTermText(r)}` : paymentTermText(r)}</dd>`;
  return /* HTML */ `<dl>
    <dt>من</dt>
    <dd><b>${[fromName(r), ...(r.loads || []).map((x) => x.city)].map(escapeHtml).join(' + ')}</b></dd>
    <dt>إلى</dt>
    <dd><b>${[...(r.more || []).map((x) => x.city), toName(r)].map(escapeHtml).join(' + ')}</b></dd>
    <dt>البضاعة</dt>
    <dd>
      ${escapeHtml(r.cargo)}${isFuelRun(r) ? `، ${formatInt(r.liters)} لتر` : r.weight ? `، ${r.weight} طن` : ''}
    </dd>
    ${r.loadDate ? `<dt>التحميل</dt><dd>${formatDate(r.loadDate)}</dd>` : ''}
    <dt>التسليم المتوقع</dt>
    <dd>${r.eta ? formatDate(r.eta) : 'يُحدَّد لاحقًا'}</dd>
    ${r.price ? price : ''}
  </dl>`;
}

const quoteHtml = (r) =>
  /* HTML */ `<div class="box">
      <h3>شروط الاتفاق</h3>
      <p style="margin-top:6px">
        التحميل والتنزيل على العميل.
        ${r.late ? `إذا توقفت الشاحنة أكثر من ${formatInt(r.free ?? 24)} ساعة في مجموع التحميل والتنزيل، فتُحسب كل ساعة إضافية بـ ${money(r.late)}.` : ''}
        تُكتب أي ملاحظة على البضاعة عند الاستلام.
      </p>
      <p class="soft" style="margin-top:6px">شروط تجريبية، ويجب أن يراجعها محامٍ.</p>
    </div>
    ${fieldHtml('k-name', 'اسم الموافق وصفته', '', 'autocomplete="off"')}<button
      class="go"
      data-act="accept"
      data-v="${r.id}"
    >
      أوافق على العرض
    </button>
    <details class="chg">
      <summary>لا يناسبني</summary>
      ${fieldHtml('k-no', 'ما السبب؟ (اختياري)', '', 'maxlength="160" autocomplete="off" placeholder="مثال: السعر أو الموعد"')}<button
        class="no"
        style="width:100%;margin-top:10px"
        data-act="reject"
        data-v="${r.id}"
      >
        إرسال الرفض
      </button>
    </details>`;

/** Where the shipment is, with the proof collected so far. */
function trackingHtml(r) {
  const t = findTruck(r.truck),
    onMap = t && ['assigned', 'transit', 'arrived'].includes(r.status),
    proof =
      tripStops(r).length > 2 && !r.drop
        ? stopsHtml(r)
        : r.drop
          ? `<div class="box"><h3>استلمها ${escapeHtml(r.drop.name)}</h3>${proofHtml(r.drop)}</div>`
          : r.pickup
            ? `<div class="box"><h3>تم التحميل</h3>${proofHtml(r.pickup)}</div>`
            : '';
  return `${tripStepsHtml(r, true)}${onMap ? `<div style="margin-top:16px">${fleetMapHtml([{ t, s: { k: r.status, r } }], true)}</div>` : ''}${proof}`;
}

function shipmentHtml(r) {
  const extra =
    r.status === 'quote'
      ? quoteHtml(r)
      : r.status === 'draft'
        ? '<p style="margin-top:16px">وصل طلبك، وسنرسل لك السعر قريبًا.</p>'
        : isAccepted(r)
          ? trackingHtml(r)
          : '';
  return /* HTML */ `<button data-act="cback">كل الشحنات</button>
    <h2 style="margin-top:14px">${CUSTOMER_STATUS[r.status]}</h2>
    <p class="soft">${r.status === 'quote' ? 'عرض سعر' : 'شحنة'} ${r.id}</p>
    ${tripFactsHtml(r)}${extra}`;
}

const shipmentLine = (r) =>
  /* HTML */ `<button class="line" data-act="ctrip" data-v="${r.id}">
    <span
      ><b>${escapeHtml(fromName(r))} ← ${escapeHtml(toName(r))}</b><br /><small class="soft"
        >${escapeHtml(r.cargo)}، ${r.id}</small
      ></span
    ><span class="tag ${r.status === 'quote' ? 'x' : r.status === 'transit' ? 'l' : ''}"
      >${CUSTOMER_STATUS[r.status]}</span
    >
  </button>`;

function accountHtml(L) {
  const due = L.filter((r) => isAccepted(r) && amountOwed(r) > 0),
    total = due.reduce((s, r) => s + amountOwed(r), 0);
  if (!due.length) return '<p class="soft">لا توجد مبالغ مستحقة.</p>';
  return /* HTML */ `<p>المستحق <b style="font-size:22px">${moneyExact(total)}</b></p>
    ${due
      .map(
        (r) =>
          /* HTML */ `<div class="line">
            <span
              >${r.id}، ${escapeHtml(fromName(r))} ← ${escapeHtml(toName(r))}<br /><small
                class="${isOverdue(r) ? 'bad' : 'soft'}"
                >${isDelivered(r) ? (isOverdue(r) ? 'كان موعدها ' : 'موعدها ') + formatDate(paymentDueAt(r)) : 'الدفعة المقدمة'}</small
              ></span
            ><b>${moneyExact(amountOwed(r))}</b>
          </div>`,
      )
      .join('')}`;
}

const requestFormHtml = (name) =>
  /* HTML */ `<button data-act="cback">رجوع</button>
    <h2 style="margin-top:14px">طلب نقل جديد</h2>
    ${cityField('r-from', 'من', '')}${cityField('r-to', 'إلى', '')}${fieldHtml('r-cargo', 'البضاعة', '', 'autocomplete="off" maxlength="80"')}${fieldHtml('r-weight', 'الوزن بالطن', '', 'inputmode="decimal" autocomplete="off"')}<label
      >نوع الشاحنة<select id="r-need">
        ${optionsHtml([['', 'لا أعرف'], ...Object.keys(TRAILER_KINDS).map((k) => [k, k])], '')}
      </select></label
    >${fieldHtml('r-date', 'موعد التحميل (اختياري)', '', `type="date" min="${isoDate(Date.now())}"`)}${fieldHtml('r-note', 'ملاحظة (اختياري)', '', 'autocomplete="off" maxlength="200"')}
    <button class="go" data-act="sendreq" data-v="${escapeHtml(name)}">إرسال الطلب</button>`;

function homeHtml(L) {
  const group = (title, f) => {
    const G = L.filter(f);
    return G.length
      ? `<h3 style="margin-top:22px">${title}</h3>${G.slice(0, 10).map(shipmentLine).join('')}`
      : '';
  };
  return /* HTML */ `<button class="go" style="margin-top:0" data-act="creq">طلب نقل جديد</button>
    ${group('تحتاج ردك', (r) => r.status === 'quote')}${group('شحنات جارية', (r) => r.status === 'draft' || (isAccepted(r) && !isDelivered(r)))}${group('شحنات سابقة', (r) => isDelivered(r))}
    <h3 style="margin-top:22px">حسابك</h3>
    ${accountHtml(L)}`;
}

export function renderCustomerScreen() {
  const names = clientNames();
  if (!names.length) return '<div class="in"><p class="sec">لا يوجد عملاء بعد.</p></div>';
  const answer = state.trips.find((r) => r.status === 'quote'),
    name = names.includes(state.kc) ? state.kc : answer ? answer.customer : names[0],
    L = clientTrips(name).filter(isVisible),
    r = L.find((x) => x.id === state.cust);
  return /* HTML */ `<div class="in">
    ${officeBarHtml(
      /* HTML */ `<label
        >العرض كعميل<select id="kc">
          ${optionsHtml(
            names.map((x) => [x, x]),
            name,
          )}
        </select></label
      >`,
    )}
    <div class="phone">
      <div class="hd">
        <div>
          <h2>${COMPANY_NAME}</h2>
          <p>${escapeHtml(name)}</p>
        </div>
        ${contactButtonsHtml(state.cfg.phone, 'المكتب', '', 0, state.cfg.fake)}
      </div>
      <div class="bd">${state.creq ? requestFormHtml(name) : r ? shipmentHtml(r) : homeHtml(L)}</div>
    </div>
  </div>`;
}
