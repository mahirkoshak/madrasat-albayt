/**
 * Page of one trip, with the action that its status needs.
 */
import { APPROVAL_CHANNELS } from '../config/constants.js';
import { findClient } from '../domain/clients.js';
import { estimateBreakdown, estimateCost } from '../domain/costing.js';
import { averageSalary, driverContactHtml, findDriver } from '../domain/drivers.js';
import { findTrailer, findTruck } from '../domain/fleet.js';
import { quoteMessage } from '../domain/messages.js';
import {
  carrierCost,
  currentStop,
  damagedStops,
  depositDue,
  extraWaitHours,
  isAccepted,
  isDelivered,
  isLate,
  rateText,
  stopWaits,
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
  issuesHtml,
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
      : `<a class="btn go" target="_blank" rel="noopener" href="https://wa.me/${phone}?text=${encodeURIComponent(quoteMessage(r))}">إرسال على واتساب</a>`;
  return /* HTML */ `<h3>أرسل العرض إلى العميل</h3>
    <p>يفتح العميل الرابط ويوافق باسمه، فيُحفظ الاتفاق بدلًا من الواتساب.</p>
    <div class="row" style="margin-top:12px">
      ${phone ? wa : ''}<button ${phone ? '' : 'class="go"'} data-act="copy" data-v="${r.id}">
        نسخ الرسالة</button
      ><button data-act="ascust" data-v="${r.id}">عرضه كعميل</button
      ><button data-act="editq" data-v="${r.id}">تعديل العرض</button>
    </div>
    ${phone ? '' : '<p class="soft" style="margin-top:8px">أضف جوال العميل في ملفه لترسل إليه مباشرة.</p>'}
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
    <button data-act="asdrv" data-v="${r.id}">عرضها كسواق</button>
  </div>`;

/** Below the agreement the number can be typed while the trip runs. In the review it is asked for above. */
const needsBayanField = (r) =>
  ['assigned', 'transit', 'arrived'].includes(r.status) || (r.status === 'delivered' && r.bayan);

const proofSectionHtml = (r) =>
  /* HTML */ `<section class="sec">
    <h2>الإثبات</h2>
    ${stopsHtml(r)}
  </section>`;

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
    ec = estimateCost(r),
    client = findClient(r.customer);
  const lw = ws[ws.length - 1],
    wl =
      lw && !lw.p
        ? `<p class="${wo ? 'bad' : ''}">متوقفة منذ ${hoursText(lw.h)}، والمهلة ${formatInt(r.free ?? 24)} ساعة${wo ? `. تجاوزتها بـ ${hoursText(wo)}، أي ${money(waitingFee(r))} على العميل` : ''}</p>`
        : '';
  const act = {
    draft: r.request
      ? requestHtml(r)
      : /* HTML */ `<h3>وافق على السعر قبل إرساله إلى العميل</h3>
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
          <p class="soft">تقدير من متوسط أسطولك، دون رسوم الطريق والجمارك ومصروف السواق.</p>
          ${breakdownHtml('كيف حُسب؟', [['السعر دون ضريبة', r.price, '', 1], ...estimateBreakdown(r)], r.price - ec)}${!averageSalary() || state.trucks.some((t) => !t.buy) ? /* HTML */ `<p class="bad" style="margin-top:8px">الربح هنا أعلى من الحقيقي، لأنه ينقص ${[!averageSalary() && '<a class="t" href="#drivers">رواتب السواقين</a>', state.trucks.some((t) => !t.buy) && '<a class="t" href="#fixed">سعر شراء الشاحنات</a>'].filter(Boolean).join(' و')}.</p>` : ''}
          <div class="row" style="margin-top:12px">
            <button class="go" data-act="okq" data-v="${r.id}">موافق، أرسله إلى العميل</button
            ><button data-act="editq" data-v="${r.id}">تعديل العرض</button
            ><button class="no" data-act="dropq" data-v="${r.id}">لا أوافق على السعر</button>
          </div>`,
    quote: quoteActionsHtml(r),
    approved: /* HTML */ `<h3>حدد الرأس والمقطورة والسواق ورقم بيان</h3>
      ${assignFormHtml(r)}${depositDue(r) ? /* HTML */ `<p class="bad" style="margin-top:10px">المقدم ${money(depositDue(r))} لم يصل بعد.</p>` : ''}
      ${
        jn.length
          ? /* HTML */ `<details>
              <summary>أو ضمّها إلى رحلة جارية</summary>
              <p class="soft">الشاحنة والسواق نفسهما، ولكل عميل إثباته وحسابه.</p>
              <div class="grid" style="margin-top:8px">
                <label
                  >الرحلة<select id="j-run">
                    ${optionsHtml(
                      jn.map((x) => [x.id, `${tripTruckName(x)}، ${x.from} ← ${x.to}، ${x.weight} طن`]),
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
          ${fieldHtml('e-name', 'اسم الناقل', '')}${fieldHtml('e-driver', 'اسم السواق', '')}${fieldHtml('e-phone', 'جواله', '', 'inputmode="tel"')}${fieldHtml('e-cost', 'أجرته', '', 'inputmode="decimal"')}
        </div>
        <button style="margin-top:12px" data-act="ext" data-v="${r.id}">إرسالها معه</button>
      </details>`,
    booked: /* HTML */ `<h3>محجوزة${r.loadDate ? ' ليوم ' + formatDate(r.loadDate) : ''}</h3>
      <p>لم تُرسل إلى السواق بعد، والشاحنة متاحة لرحلات أخرى قبلها.</p>
      ${assignFormHtml(r)}${depositDue(r) ? /* HTML */ `<p class="bad" style="margin-top:10px">المقدم ${money(depositDue(r))} لم يصل بعد.</p>` : ''}
      <button style="margin-top:12px" data-act="unbook" data-v="${r.id}">إلغاء الحجز فقط</button>`,
    assigned: /* HTML */ `<h3>
        ${r.loadAt || currentStop(r).o?.at ? 'في موقع التحميل' : 'السواق في الطريق إلى التحميل'}
      </h3>
      ${wl}
      <p>لا تبدأ الرحلة إلا بعد تصوير البضاعة وأخذ توقيع المسلِّم.</p>
      ${driverRowHtml(r)}`,
    transit: /* HTML */ `<h3>في الطريق${isLate(r) ? '، ومتأخرة عن موعدها' : ''}</h3>
      ${driverRowHtml(r)}`,
    arrived: /* HTML */ `<h3>وصلت إلى ${escapeHtml(currentStop(r).city)} ولم تُسلَّم</h3>
      ${wl}
      <p>تنقصها صور التسليم وتوقيع المستلم ورمزه.</p>
      ${driverRowHtml(r)}`,
    delivered: /* HTML */ `<h3>راجع الإثبات ثم أقفل الرحلة</h3>
      ${
        B.length
          ? /* HTML */ `<p class="bad">
                <b>نقص أو تلف في ${B.map((x) => escapeHtml(x.city)).join(' و')}:</b>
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
        wo && r.wfee === undefined
          ? /* HTML */ `<div style="margin-top:14px">
              <p>
                <b
                  >توقفت ${hoursText(ws.reduce((a, x) => a + x.h, 0))} في المجموع، والمهلة
                  ${formatInt(r.free ?? 24)}.</b
                >
                الزيادة ${hoursText(wo)}، وغرامتها ${money(waitingFee(r))}
              </p>
              <div class="row" style="margin-top:8px">
                <button data-act="wfee" data-v="${r.id}:1">تحميلها على العميل</button
                ><button data-act="wfee" data-v="${r.id}:0">إعفاء العميل</button>
              </div>
            </div>`
          : ''
      }
      ${r.bayan ? '' : `<p class="bad" style="margin-top:12px">لا تُقفل الرحلة دون رقم بيان.</p>${bayanFieldHtml(r)}`}<button
        class="go"
        style="margin-top:14px"
        data-act="close"
        data-v="${r.id}"
        ${r.bayan ? '' : ' disabled'}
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
      <div style="margin-top:12px"><button data-act="reopen" data-v="${r.id}">إعادة فتح العرض</button></div>`,
  }[r.status];
  return /* HTML */ `<div class="in">
    <section class="sec">
      <button class="back" data-act="back">${iconSvg('back')}الرحلات</button>
      <div class="row" style="justify-content:space-between;margin-top:14px">
        <h1>${escapeHtml(r.from)} ← ${escapeHtml(r.to)}</h1>
        ${statusTag(r)}
      </div>
      <p class="soft">
        ${r.id}،
        <a class="t" href="#client" data-act="client" data-v="${escapeHtml(r.customer)}"
          >${escapeHtml(r.customer)}</a
        >
        ${contactButtonsHtml(client.phone, client.person || r.customer, `السلام عليكم، بخصوص الرحلة ${r.id}: `, 0, client.fake)}
      </p>
      ${issuesHtml(r)}
      ${r.returnOf ? /* HTML */ `<p>حمولة عودة بعد <button data-act="trip" data-v="${r.returnOf}">رحلة ${r.returnOf}</button></p>` : ''}${r.returnedBy ? /* HTML */ `<p>عادت محمّلة <button data-act="trip" data-v="${r.returnedBy}">برحلة ${r.returnedBy}</button></p>` : ''}
      ${r.run ? /* HTML */ `<p>مضمومة إلى <button data-act="trip" data-v="${r.run}">رحلة ${r.run}</button></p>` : ''}${co.length ? /* HTML */ `<div class="row" style="margin-top:8px"><span>معها في الشاحنة نفسها:</span>${co.map((x) => `<button data-act="trip" data-v="${x.id}">${escapeHtml(x.customer)}</button>`).join('')}</div>` : ''}${['rejected', 'canceled'].includes(r.status) ? '' : tripStepsHtml(r)}
      <div class="box">${act}</div>
      ${['assigned', 'transit', 'arrived'].includes(r.status) ? changeTruckHtml(r) : ''}${r.status === 'draft' ? '' : cancelFormHtml(r)}
    </section>
    ${r.status === 'delivered' ? proofSectionHtml(r) : ''}
    <section class="sec two">
      <div>
        <h2>الاتفاق</h2>
        <dl>
          <dt>البضاعة</dt>
          <dd>${escapeHtml(r.cargo)}، ${r.weight} طن</dd>
          <dt>المقطورة</dt>
          <dd>
            ${r.trailer ? escapeHtml(findTrailer(r.trailer)?.name) : r.need ? 'مطلوب ' + escapeHtml(r.need) : 'أي نوع'}
          </dd>
          ${r.ext ? `<dt>الناقل</dt><dd>${escapeHtml(r.ext.name)}، خارجية${r.ext.phone ? `<br><span class="soft" dir="ltr">${escapeHtml(r.ext.phone)}</span>` : ''}</dd>` : `<dt>الرأس</dt><dd>${escapeHtml(findTruck(r.truck)?.name || 'لم يُحدَّد')}${truckMovesHtml(r)}</dd>`}
          <dt>السواق</dt>
          <dd>
            ${findDriver(r.driver) ? `<a class="t" href="#dfile" data-act="dfile" data-v="${r.driver}">${escapeHtml(findDriver(r.driver).name)}</a>` : escapeHtml(r.ext?.driver || 'لم يُحدَّد')}
            ${r.ext ? contactButtonsHtml(r.ext.phone, r.ext.driver || r.ext.name, `السلام عليكم، بخصوص الرحلة ${r.id}: `) : driverContactHtml(findDriver(r.driver), r)}${(r.swaps || []).map((x) => `<br><span class="soft">استلم من ${escapeHtml(findDriver(x.a)?.name || 'بلا سواق')}، ${formatDateTime(x.at)}</span>`).join('')}
          </dd>
          <dt>الموافقة</dt>
          <dd>
            ${r.approvedAt ? `${escapeHtml(r.approvedBy)}، ${formatDateTime(r.approvedAt)}${r.approvedVia ? `<br><span class="soft">سجّلها المكتب، عبر ${escapeHtml(r.approvedVia)}</span>` : ''}` : 'لم يوافق بعد'}
          </dd>
          ${r.loadDate ? `<dt>موعد التحميل</dt><dd>${formatDate(r.loadDate)}</dd>` : ''}${r.memo ? `<dt>ملاحظة</dt><dd>${escapeHtml(r.memo)}</dd>` : ''}
          <dt>موعد التسليم</dt>
          <dd>${r.eta ? formatDate(r.eta) : 'لم يُحدَّد'}</dd>
        </dl>
        ${
          needsBayanField(r)
            ? bayanFieldHtml(r)
            : `<p style="margin-top:8px">وثيقة بيان: ${escapeHtml(r.bayan) || 'غير مضافة'}</p>`
        }
      </div>
      <div>
        <h2>${isDelivered(r) ? 'ربحها' : 'حسابها حتى الآن'}</h2>
        <p class="soft">دون ضريبة</p>
        <dl>
          <dt>السعر</dt>
          <dd>${money(r.price)}${r.unit !== 'trip' ? ` <span class="soft">${rateText(r)}</span>` : ''}</dd>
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
          ${r.ext ? '' : `<dt>${r.run ? 'الأيام الثابتة' : `نصيب ${r.days === 1 ? 'يوم' : daysText(r.days)} من الثابت`}</dt><dd>${r.run ? 'على الرحلة الأساسية' : money(f)}</dd>`}
          <dt>${isDelivered(r) ? 'الصافي' : 'الباقي'}</dt>
          <dd><b class="${p < 0 ? 'bad' : 'good'}" style="font-size:22px">${money(p)}</b></dd>
        </dl>
        ${isDelivered(r) ? '' : '<p class="soft">ينخفض الرقم كلما أُضيفت مصاريف.</p>'}${tripProfitHtml(r)}
      </div>
    </section>
    ${
      isAccepted(r)
        ? /* HTML */ `<section class="sec">
            <h2>الدفع</h2>
            <div id="payS">${paymentHtml(r)}</div>
          </section>`
        : ''
    }
    ${['assigned', 'transit', 'arrived', 'closed'].includes(r.status) ? proofSectionHtml(r) : ''}
    ${r.request ? '' : `<section class="sec"><button class="wide" data-act="repeat" data-v="${r.id}">${iconSvg('again')}تكرار هذه الرحلة بعرض جديد</button></section>`}
  </div>`;
}
