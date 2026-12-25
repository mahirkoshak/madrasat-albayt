/**
 * Page of one trip, with the action that its status needs.
 */
import { fromName, toName } from '../domain/trip-places.js';
import { APPROVAL_CHANNELS, UNKNOWN_CARGO, UNKNOWN_CUSTOMER } from '../config/constants.js';
import { contactFor, findClient } from '../domain/clients.js';
import { OWN_STATIONS } from '../config/fuel.js';
import { amountText, isFuelRun, missingLiters, RUN_PAPERS } from '../domain/fuel.js';
import { paperHtml } from '../lib/papers.js';
import { estimateBreakdown, estimateCost } from '../domain/costing.js';
import { averageSalary, driverContactHtml, findDriver } from '../domain/drivers.js';
import { findTrailer, findTruck } from '../domain/fleet.js';
import { quoteMessage } from '../domain/messages.js';
import {
  carrierCost,
  currentStop,
  damagedStops,
  depositDue,
  expectedEnd,
  extraWaitHours,
  isAccepted,
  isDelivered,
  isLate,
  rateText,
  stopWaits,
  totalWaitHours,
  tripExpenses,
  tripFixedShare,
  tripTotal,
  tripTruckName,
  waitingFee,
} from '../domain/trips.js';
import { fieldHtml, optionsHtml } from '../lib/dom.js';
import {
  daysText,
  escapeHtml,
  formatDate,
  formatDateTime,
  formatInt,
  hoursText,
  money,
} from '../lib/format.js';
import { contactButtonsHtml, iconSvg, normalizePhone } from '../lib/phone.js';
import { state } from '../state/store.js';
import { assignFormHtml } from '../ui/trip-assign.js';
import {
  cancelFormHtml,
  changeTruckHtml,
  finishHtml,
  issuesHtml,
  lastReportHtml,
  officeRecordHtml,
  refundHtml,
  truckMovesHtml,
} from '../ui/trip-changes.js';
import {
  breakdownHtml,
  paymentHtml,
  statusTag,
  stopsHtml,
  tripProfitHtml,
  tripStepsHtml,
} from '../ui/trip.js';
import { isOn, isViewOn } from '../domain/features.js';

/** A request that the customer sent from his page, without a price yet. */
const requestHtml = (r) =>
  /* HTML */ `<h3>طلب من العميل، وينتظر سعرك</h3>
    ${r.memo ? `<p>${escapeHtml(r.memo)}</p>` : ''}
    <div class="row" style="margin-top:12px">
      <button class="go" data-act="editq" data-v="${r.id}">تسعير الطلب</button
      ><button class="no" data-act="dropq" data-v="${r.id}">الاعتذار عنه</button>
    </div>`;

/** Send the quote, or record the answer that came by phone or WhatsApp. */
function quoteActionsHtml(r) {
  const c = findClient(r.customer),
    phone = normalizePhone(c.phone),
    wa = c.fake
      ? /* HTML */ `<button class="go" data-act="faketel">إرسال على واتساب</button>`
      : `<a class="btn go" data-sent="${r.id}" target="_blank" rel="noopener" href="https://wa.me/${phone}?text=${encodeURIComponent(quoteMessage(r))}">إرسال على واتساب</a>`;
  return /* HTML */ `<h3>${r.sentAt ? `أُرسل العرض ${formatDateTime(r.sentAt)}` : 'أرسل العرض إلى العميل'}</h3>

    <div class="row" style="margin-top:12px">
      ${phone ? wa : ''}<button ${phone ? '' : 'class="go"'} data-act="copy" data-v="${r.id}">
        نسخ الرسالة</button
      ><button data-act="ascust" data-v="${r.id}">عرضه كعميل</button
      ><button data-act="editq" data-v="${r.id}">تعديل العرض</button>
    </div>
    ${phone ? '' : '<p class="soft" style="margin-top:8px">جوال العميل غير مسجّل.</p>'}
    <details class="chg">
      <summary>ردّ العميل بالجوال أو الواتساب</summary>
      <div class="grid" style="margin-top:8px;align-items:end">
        ${fieldHtml('v-name', 'اسم من وافق وصفته', c.person || '', 'autocomplete="off"')}<label
          >كيف وافق؟<select id="v-via">
            ${optionsHtml(
              APPROVAL_CHANNELS.map((x) => [x, x]),
              '',
            )}
          </select></label
        ><button data-act="phoneok" data-v="${r.id}">تسجيل الموافقة</button>
      </div>
      <div class="grid" style="margin-top:8px;align-items:end">
        ${fieldHtml('v-why', 'أو سبب الرفض', '', 'maxlength="160" autocomplete="off" placeholder="مثال: السعر مرتفع"')}<button
          class="no"
          data-act="reject"
          data-v="${r.id}"
        >
          تسجيل الرفض
        </button>
      </div>
    </details>`;
}

const bayanFieldHtml = (r) =>
  `<div style="margin-top:12px">${fieldHtml('b-bayan', 'رقم وثيقة بيان', r.bayan, `data-b="${r.id}" inputmode="numeric" autocomplete="off" placeholder="من المنصة الرسمية"`)}</div>`;

/** While the trip runs: call the driver, or see what he sees. */
const driverRowHtml = (r) =>
  /* HTML */ `<div class="row" style="margin-top:12px">
      ${r.ext ? contactButtonsHtml(r.ext.phone, r.ext.driver || r.ext.name, `السلام عليكم، بخصوص الرحلة ${r.id}: `, 1) : driverContactHtml(findDriver(r.driver), r, 1)}
      <button data-act="asdrv" data-f="drivers" data-v="${r.id}">عرضها كسواق</button>
    </div>
    ${officeRecordHtml(r)}${finishHtml(r)}`;

/** Below the agreement the number can be typed while the trip runs. In the review it is asked for above. */
const needsBayanField = (r) =>
  isOn('proof') &&
  (['assigned', 'transit', 'arrived'].includes(r.status) || (r.status === 'delivered' && r.bayan));

const proofSectionHtml = (r) =>
  /* HTML */ `<section class="sec">
    <h2>الإثبات</h2>
    ${stopsHtml(r, 1)}
  </section>`;

/** Litres that arrived, typed by the office after the delivery, and what is missing. */
function fuelReceivedHtml(r) {
  if (!r.liters || !isDelivered(r)) return '';
  const missing = missingLiters(r);
  return /* HTML */ `<dt>اللترات المستلمة</dt>
    <dd>
      <input
        id="t-got"
        data-tr="${r.id}"
        data-k="got"
        inputmode="decimal"
        aria-label="اللترات المستلمة"
        style="width:120px"
        value="${r.got || ''}"
      />${missing ? ` <span class="bad">نقص ${formatInt(missing)} لتر</span>` : ''}
    </dd>`;
}

/** Numbers and papers of a fuel run: the order of the plant, its slip, and the receipt of the customer. */
const runPapersHtml = (r) =>
  /* HTML */ `<section class="sec">
    <h2>أوراق النقلة</h2>
    <div class="grid pair" style="margin-top:12px;align-items:end">
      ${[
        ['order', 'رقم طلب أرامكو'],
        ['slip', 'رقم سند أرامكو'],
      ]
        .map(([k, label]) =>
          fieldHtml(
            't-' + k,
            label,
            r[k] || '',
            `data-tr="${r.id}" data-k="${k}" maxlength="40" autocomplete="off"`,
          ),
        )
        .join('')}
    </div>
    <div class="papers">
      ${Object.entries(RUN_PAPERS)
        .map(
          ([k, label]) =>
            /* HTML */ `<div>
              <b>${label}</b>${paperHtml(r.papers?.[k], label)}<label class="file"
                ><span>${r.papers?.[k] ? 'تغيير' : 'إضافة صورة أو PDF'}</span
                ><input type="file" accept="image/*,application/pdf" data-runpaper="${r.id}:${k}"
              /></label>
            </div>`,
        )
        .join('')}
    </div>
  </section>`;

/** Filled before the customer has room: the truck stands loaded for a day or two. */
const holdHtml = (r) =>
  isFuelRun(r) && r.status === 'transit'
    ? /* HTML */ `<button
        style="margin-top:12px"
        class="${r.hold ? 'go' : ''}"
        data-act="hold"
        data-v="${r.id}"
      >
        ${r.hold ? 'انطلقت إلى العميل' : 'العميل لا يحتاجها الآن، تبقى معبّأة'}
      </button>`
    : '';

/** Name and contact of the customer; his file opens only while customers are followed. */
const customerHtml = (r, c = contactFor(r.customer, 'loading')) =>
  `${isViewOn('client') ? `<a class="t" href="#client" data-act="client" data-v="${escapeHtml(r.customer)}">${escapeHtml(r.customer)}</a>` : escapeHtml(r.customer)} ${contactButtonsHtml(c.phone, c.name, `السلام عليكم، بخصوص الرحلة ${r.id}: `, 0, c.fake)}`;

/** Trip page. */
export function renderTripDetail(r) {
  const d = tripExpenses(r.id) + carrierCost(r),
    f = tripFixedShare(r),
    p = tripTotal(r) - d - f,
    co = r.run ? [] : state.trips.filter((x) => x.run === r.id),
    jn = state.trips.filter(
      (x) => x.truck && !x.run && x.id !== r.id && ['assigned', 'transit'].includes(x.status),
    ),
    ws = stopWaits(r),
    wo = extraWaitHours(r),
    B = damagedStops(r),
    ec = estimateCost(r);
  const total = totalWaitHours(r),
    lw = ws[ws.length - 1],
    wl =
      lw && !lw.p
        ? `<p class="${wo ? 'bad' : ''}">متوقفة هنا منذ ${hoursText(lw.h)}${total - lw.h >= 1 ? `، ومع ما قبلها ${hoursText(total)}` : ''}. المهلة ${formatInt(r.free ?? 24)} ساعة للتحميل والتنزيل معًا${wo ? `. تجاوزتها بـ ${hoursText(wo)}، أي ${money(waitingFee(r))} على العميل` : ''}</p>`
        : '';
  const act = {
    draft: r.request
      ? requestHtml(r)
      : /* HTML */ `<h3>اعتماد السعر</h3>
          <dl>
            <dt>السعر</dt>
            <dd>
              <b>${money(r.price)}</b>${r.unit !== 'trip' ? ` <span class="soft">${rateText(r)}</span>` : ''}
            </dd>
            <dt>تكلفته التقديرية</dt>
            <dd>${money(ec)}</dd>
            <dt>${r.price < ec ? 'خسارة متوقعة' : 'ربح متوقع'}</dt>
            <dd>
              <b class="${r.price < ec ? 'bad' : 'good'}" style="font-size:22px"
                >${money(Math.abs(r.price - ec))}</b
              >
            </dd>
          </dl>
          <p class="soft">تقديري، دون الرسوم ومصاريف السواق.</p>
          ${breakdownHtml('كيف حُسب؟', [['السعر دون ضريبة', r.price, '', 1], ...estimateBreakdown(r)], r.price - ec)}${!averageSalary() || state.trucks.some((t) => !t.buy) ? /* HTML */ `<p class="bad" style="margin-top:8px">الربح أعلى من الحقيقي، ينقصه ${[!averageSalary() && '<a class="t" href="#drivers">رواتب السواقين</a>', state.trucks.some((t) => !t.buy) && '<a class="t" href="#fixed">سعر شراء الشاحنات</a>'].filter(Boolean).join(' و')}.</p>` : ''}
          <div class="row" style="margin-top:12px">
            <button class="go" data-act="okq" data-v="${r.id}">موافق، أرسله إلى العميل</button
            ><button data-act="editq" data-v="${r.id}">تعديل العرض</button
            ><button class="no" data-act="dropq" data-v="${r.id}">لا أوافق على السعر</button>
          </div>`,
    quote: quoteActionsHtml(r),
    approved: /* HTML */ `<h3>تحديد الشاحنة والسواق</h3>
      ${assignFormHtml(r)}${isFuelRun(r) ? finishHtml(r) : ''}${depositDue(r) ? /* HTML */ `<p class="bad" style="margin-top:10px">المقدم ${money(depositDue(r))} لم يصل بعد.</p>` : ''}
      ${
        jn.length
          ? /* HTML */ `<details>
              <summary>أو ضمّها إلى رحلة جارية</summary>

              <div class="grid" style="margin-top:8px">
                <label
                  >الرحلة<select id="j-run">
                    ${optionsHtml(
                      jn.map((x) => [
                        x.id,
                        `${tripTruckName(x)}، ${fromName(x)} ← ${toName(x)}، ${x.weight} طن`,
                      ]),
                      '',
                    )}
                  </select></label
                >${fieldHtml('j-km', 'الكيلومترات الإضافية على الطريق', 0, 'inputmode="numeric"')}
              </div>
              <button style="margin-top:12px" data-act="join" data-v="${r.id}">ضمّ الرحلة</button>
            </details>`
          : ''
      }
      <details>
        <summary>أو أرسلها مع شاحنة خارجية</summary>
        <div class="grid" style="margin-top:8px">
          ${fieldHtml('e-name', 'اسم الناقل', '')}${fieldHtml('e-driver', 'اسم السواق', '')}${fieldHtml('e-phone', 'جواله', '', 'inputmode="tel" dir="ltr" placeholder="05xxxxxxxx"')}${fieldHtml('e-cost', 'أجرته', '', 'inputmode="decimal"')}
        </div>
        <button style="margin-top:12px" data-act="ext" data-v="${r.id}">إرسالها معه</button>
      </details>`,
    booked: /* HTML */ `<h3>محجوزة${r.loadDate ? ' ليوم ' + formatDate(r.loadDate) : ''}</h3>
      <p>لم تُرسل إلى السواق بعد.</p>
      ${assignFormHtml(r)}${isFuelRun(r) ? finishHtml(r) : ''}${depositDue(r) ? /* HTML */ `<p class="bad" style="margin-top:10px">المقدم ${money(depositDue(r))} لم يصل بعد.</p>` : ''}
      <button style="margin-top:12px" data-act="unbook" data-v="${r.id}">إلغاء الحجز فقط</button>`,
    assigned: /* HTML */ `<h3>
        ${r.loadAt || currentStop(r).o?.at ? 'في موقع التحميل' : 'بانتظار الوصول إلى التحميل'}
      </h3>
      ${lastReportHtml(r)}${wl} ${driverRowHtml(r)}`,
    transit: /* HTML */ `<h3>
        ${r.hold ? 'معبّأة وتنتظر العميل' : `في الطريق${isLate(r) ? '، ومتأخرة عن موعدها' : ''}`}
      </h3>
      ${lastReportHtml(r)}${holdHtml(r)}${driverRowHtml(r)}`,
    arrived: /* HTML */ `<h3>وصلت إلى ${escapeHtml(currentStop(r).place)} ولم تُسلَّم</h3>
      ${lastReportHtml(r)}${wl} ${driverRowHtml(r)}`,
    delivered: /* HTML */ `<h3>مراجعة الإثبات</h3>
      ${
        B.length
          ? /* HTML */ `<p class="bad">
                <b>نقص أو تلف في ${B.map((x) => escapeHtml(x.place)).join(' و')}:</b>
                ${B.map((x) => escapeHtml(x.p.note)).join('، ')}
              </p>
              <div class="grid" style="margin-top:8px">
                <label
                  >قرارك (مطلوب قبل الإقفال)<input
                    id="t-dec"
                    data-tr="${r.id}"
                    data-k="dec"
                    value="${escapeHtml(r.dec || '')}"
                    placeholder="مثال: نعوّض العميل عن طبلية" /></label
                ><label
                  >خصم من السعر قبل الضريبة<input
                    id="t-ded"
                    data-tr="${r.id}"
                    data-k="ded"
                    inputmode="decimal"
                    value="${r.ded || ''}"
                /></label>
              </div>`
          : ''
      }
      ${
        wo && r.wfee === undefined && isOn('due')
          ? /* HTML */ `<div style="margin-top:14px">
              <p>
                <b>توقفت ${hoursText(total)} في المجموع، والمهلة ${formatInt(r.free ?? 24)}.</b>
                الزيادة ${hoursText(wo)}، وغرامتها ${money(waitingFee(r))}
              </p>
              <div class="row" style="margin-top:8px">
                <button data-act="wfee" data-v="${r.id}:1">تحميلها على العميل</button
                ><button data-act="wfee" data-v="${r.id}:0">إعفاء العميل</button>
              </div>
            </div>`
          : ''
      }
      ${r.bayan || !isOn('proof') ? '' : `<p class="bad" style="margin-top:12px">رقم بيان ناقص.</p>${bayanFieldHtml(r)}`}<button
        class="go"
        style="margin-top:14px"
        data-act="close"
        data-v="${r.id}"
        ${r.bayan || !isOn('proof') ? '' : ' disabled'}
      >
        ${B.length ? 'موافق، أقفلها حسب قراري' : 'الإثبات سليم، إقفال الرحلة'}
      </button>`,
    closed: `<h3>الرحلة مقفلة وإثباتها محفوظ</h3>${r.dec ? `<p>قرارك في النقص: ${escapeHtml(r.dec)}</p>` : ''}`,
    rejected: /* HTML */ `<h3>رفض العميل العرض</h3>
      ${r.why ? `<p>السبب: ${escapeHtml(r.why)}</p>` : ''}
      <button class="go" style="margin-top:12px" data-act="reopen" data-v="${r.id}">
        تعديل العرض وإرساله من جديد
      </button>`,
    canceled: /* HTML */ `<h3>أُلغيت الرحلة${r.cancel ? '، ' + formatDate(r.cancel.at) : ''}</h3>
      ${r.cancel?.why ? `<p>السبب: ${escapeHtml(r.cancel.why)}</p>` : ''}${refundHtml(r)}
      <div style="margin-top:12px" data-f="quotes">
        <button data-act="reopen" data-v="${r.id}">إعادة فتح العرض</button>
      </div>`,
  }[r.status];
  return /* HTML */ `<div class="in">
    <section class="sec">
      <button class="back" data-act="back">${iconSvg('back')}الرحلات</button>
      <div class="row" style="justify-content:space-between;margin-top:14px">
        <h1>${escapeHtml(fromName(r))} ← ${escapeHtml(toName(r))}</h1>
        ${statusTag(r)}
      </div>
      <p class="soft">
        ${r.id}${r.customer === UNKNOWN_CUSTOMER ? '' : r.own ? '، ' + OWN_STATIONS : '، ' + customerHtml(r)}
      </p>
      ${issuesHtml(r)}
      ${r.returnOf ? /* HTML */ `<p>حمولة عودة بعد <button data-act="trip" data-v="${r.returnOf}">رحلة ${r.returnOf}</button></p>` : ''}${r.returnedBy ? /* HTML */ `<p>عادت محمّلة <button data-act="trip" data-v="${r.returnedBy}">برحلة ${r.returnedBy}</button></p>` : ''}
      ${r.run ? /* HTML */ `<p>مضمومة إلى <button data-act="trip" data-v="${r.run}">رحلة ${r.run}</button></p>` : ''}${co.length ? /* HTML */ `<div class="row" style="margin-top:8px"><span>معها في الشاحنة نفسها:</span>${co.map((x) => `<button data-act="trip" data-v="${x.id}">${escapeHtml(x.customer)}</button>`).join('')}</div>` : ''}${['rejected', 'canceled'].includes(r.status) ? '' : tripStepsHtml(r)}
      <div class="box">${act}</div>
      ${['assigned', 'transit', 'arrived'].includes(r.status) ? changeTruckHtml(r) : ''}${r.status === 'draft' ? '' : cancelFormHtml(r)}
    </section>
    ${r.status === 'delivered' ? proofSectionHtml(r) : ''}
    ${isFuelRun(r) && !['draft', 'quote', 'rejected', 'canceled'].includes(r.status) ? runPapersHtml(r) : ''}
    <section class="sec two">
      <div>
        <h2>الاتفاق</h2>
        <dl>
          ${r.cargo === UNKNOWN_CARGO ? '' : `<dt>البضاعة</dt><dd>${escapeHtml(r.cargo)}${r.weight ? `، ${r.weight} طن` : ''}${isFuelRun(r) ? `، ${amountText(r)}` : ''}</dd>`}${fuelReceivedHtml(r)}
          <dt>المقطورة</dt>
          <dd>
            ${r.trailer ? escapeHtml(findTrailer(r.trailer)?.name) : r.need ? 'مطلوب ' + escapeHtml(r.need) : r.direct ? 'بلا مقطورة' : 'أي نوع'}
          </dd>
          ${r.ext ? `<dt>الناقل</dt><dd>${escapeHtml(r.ext.name)}، خارجية${r.ext.phone ? `<br><span class="soft" dir="ltr">${escapeHtml(r.ext.phone)}</span>` : ''}</dd>` : `<dt>الرأس</dt><dd>${escapeHtml(findTruck(r.truck)?.name || 'لم يُحدَّد')}${truckMovesHtml(r)}</dd>`}
          <dt data-f="drivers">السواق</dt>
          <dd data-f="drivers">
            ${findDriver(r.driver) ? `<a class="t" href="#dfile" data-act="dfile" data-v="${r.driver}">${escapeHtml(findDriver(r.driver).name)}</a>` : escapeHtml(r.ext?.driver || 'لم يُحدَّد')}
            ${r.ext ? contactButtonsHtml(r.ext.phone, r.ext.driver || r.ext.name, `السلام عليكم، بخصوص الرحلة ${r.id}: `) : driverContactHtml(findDriver(r.driver), r)}${(r.swaps || []).map((x) => `<br><span class="soft">استلم من ${escapeHtml(findDriver(x.a)?.name || 'بلا سواق')}، ${formatDateTime(x.at)}</span>`).join('')}
          </dd>
          <dt ${r.direct ? 'hidden' : ''}>الموافقة</dt>
          <dd ${r.direct ? 'hidden' : ''}>
            ${r.approvedAt ? `${escapeHtml(r.approvedBy)}، ${formatDateTime(r.approvedAt)}${r.approvedVia ? `<br><span class="soft">سجّلها المكتب، عبر ${escapeHtml(r.approvedVia)}</span>` : ''}` : 'لم يوافق بعد'}
          </dd>
          ${r.loadDate ? `<dt>موعد التحميل</dt><dd>${formatDate(r.loadDate)}${r.loadHour ? ' الساعة ' + escapeHtml(r.loadHour) : ''}</dd>` : ''}${r.memo ? `<dt>ملاحظة</dt><dd>${escapeHtml(r.memo)}</dd>` : ''}
          ${r.waived?.length ? `<dt>على مسؤوليتكم</dt><dd class="bad">${r.waived.map((x) => escapeHtml(x.text)).join('<br>')}</dd>` : ''}
          <dt>موعد التسليم</dt>
          <dd>
            ${r.eta ? formatDate(r.eta) : 'لم يُحدَّد'}${!r.eta && ['transit', 'assigned'].includes(r.status) ? `<br><span class="soft">تقديرنا ${formatDate(expectedEnd(r))}</span>` : ''}
          </dd>
        </dl>
        ${
          needsBayanField(r)
            ? bayanFieldHtml(r)
            : `<p style="margin-top:8px" data-f="proof">وثيقة بيان: ${escapeHtml(r.bayan) || 'غير مضافة'}</p>`
        }
      </div>
      <div data-f="profit">
        <h2>${r.own ? 'تكلفتها' : isDelivered(r) ? 'ربحها' : 'حسابها حتى الآن'}</h2>
        <p class="soft">دون ضريبة</p>
        <dl>
          <dt ${r.own ? 'hidden' : ''}>السعر</dt>
          <dd ${r.own ? 'hidden' : ''}>
            ${money(r.price)}${r.unit !== 'trip' ? ` <span class="soft">${rateText(r)}</span>` : ''}
          </dd>
          ${r.wfee ? `<dt>غرامة تأخير</dt><dd>${money(r.wfee)}</dd>` : ''}${r.ded ? `<dt>خصم</dt><dd>${money(r.ded)}</dd>` : ''}${
            r.ext
              ? /* HTML */ `<dt>أجرة الناقل</dt>
                  <dd>
                    ${money(carrierCost(r))}
                    <button data-act="extpay" data-v="${r.id}">
                      ${r.ext.paid ? 'مدفوعة' : 'غير مدفوعة، تسجيل الدفع'}
                    </button>
                  </dd>`
              : ''
          }
          <dt>مصاريف مسجلة</dt>
          <dd>${money(d - carrierCost(r))}</dd>
          ${r.ext ? '' : `<dt>${r.run ? 'الأيام الثابتة' : `نصيب ${r.days % 1 ? `${r.days} يوم` : r.days === 1 ? 'يوم' : daysText(r.days)} من الثابت`}</dt><dd>${r.run ? 'على الرحلة الأساسية' : money(f)}</dd>`}
          <dt>${r.own ? 'المجموع' : isDelivered(r) ? 'الصافي' : 'الباقي'}</dt>
          <dd>
            <b class="${r.own ? '' : p < 0 ? 'bad' : 'good'}" style="font-size:22px"
              >${money(r.own ? -p : p)}</b
            >
          </dd>
        </dl>
        ${r.own ? '' : tripProfitHtml(r)}
      </div>
    </section>
    ${
      isAccepted(r) && !(r.direct && !r.price)
        ? /* HTML */ `<section class="sec" data-f="due">
            <h2>الدفع</h2>
            <div id="payS">${paymentHtml(r)}</div>
          </section>`
        : ''
    }
    ${['assigned', 'transit', 'arrived', 'closed'].includes(r.status) ? proofSectionHtml(r) : ''}
    ${r.request ? '' : `<section class="sec"><button class="wide" data-act="repeat" data-v="${r.id}">${iconSvg('again')}${r.direct ? 'تكرار هذه الرحلة' : isOn('quotes') ? 'تكرار هذه الرحلة بعرض جديد' : 'تكرار هذه الرحلة'}</button></section>`}
  </div>`;
}
