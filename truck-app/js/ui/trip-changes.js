/**
 * When a trip does not go as planned: cancel, change the truck, problems on the road.
 */
import { pictureHtml } from '../lib/pictures.js';
import { ISSUE_KINDS } from '../config/constants.js';
import { driverContactHtml, driverLabel, findDriver } from '../domain/drivers.js';
import { TANK_TYPE } from '../config/fuel.js';
import { checkDrivers, checkTrailers, checkTrucks, jobOf } from '../domain/readiness.js';
import { doneFieldsHtml } from './done-fields.js';
import { busyItem, checkItem, readyOptionsHtml } from './readiness.js';
import { findTrailer, findTruck, trailerLabel } from '../domain/fleet.js';
import { arrivedAtStop, currentStop, lastReport, paidAmount } from '../domain/trips.js';
import { cancelProblem, openIssues } from '../domain/workflow.js';
import { fieldHtml, optionsHtml } from '../lib/dom.js';
import { escapeHtml, formatDateTime, moneyExact } from '../lib/format.js';
import { state } from '../state/store.js';
import { cityField } from './fields.js';
import { recordedBy } from './trip.js';
import { isOn } from '../domain/features.js';

const CANCEL_REASONS = ['ألغى العميل', 'لا توجد شاحنة مناسبة', 'عطل', 'السعر غير مناسب لنا', 'سبب آخر'];

/** Cancel a trip that has not loaded. */
export const cancelFormHtml = (r) =>
  cancelProblem(r)
    ? ''
    : /* HTML */ `<details class="chg">
        <summary>إلغاء الرحلة</summary>
        <div class="grid" style="margin-top:8px;align-items:end">
          <label
            >السبب<select id="k-why">
              ${optionsHtml(
                CANCEL_REASONS.map((x) => [x, x]),
                '',
              )}
            </select></label
          >${fieldHtml('k-note', 'تفاصيل (اختياري)', '', 'maxlength="160" autocomplete="off"')}<button
            class="no"
            data-act="cancel"
            data-v="${r.id}"
          >
            إلغاء الرحلة
          </button>
        </div>
      </details>`;

/** The latest thing somebody recorded about a trip, and who did. */
export function lastReportHtml(r) {
  const x = lastReport(r);
  return x
    ? `<p class="soft">آخر تسجيل: ${escapeHtml(x.text)}، ${formatDateTime(x.at)}${recordedBy(x.by)}</p>`
    : '';
}

/** Date and time for a datetime-local field, in the clock of this device. */
const localTime = (t) => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);

/** The office records the next step itself, without photos: the driver called, or he has no link. */
export function officeRecordHtml(r) {
  const c = currentStop(r),
    loading = c.k === 'p',
    at = arrivedAtStop(r, c),
    time = `<label>متى؟<input type="datetime-local" id="o-at" value="${localTime(Date.now())}" max="${localTime(Date.now())}" /></label>`;
  return /* HTML */ `<details class="chg" ${isOn('drivers') ? '' : 'open'}>
    <summary>${isOn('drivers') ? 'أبلغك السواق بالجوال؟ سجّلها أنت' : 'سجّل ما حدث'}</summary>
    <div class="grid" style="margin-top:8px;align-items:end">
      ${time}${
        at
          ? fieldHtml('o-name', loading ? 'من سلّم البضاعة؟' : 'اسم المستلم', '', 'autocomplete="off"') +
            fieldHtml('o-note', 'ملاحظة', '', 'maxlength="200" autocomplete="off"')
          : ''
      }
    </div>
    ${at ? '<label class="ck"><input type="checkbox" id="o-bad" />يوجد نقص أو تلف</label>' : ''}
    <div class="row" style="margin-top:10px">
      <button data-act="${at ? 'oproof' : 'oarrive'}" data-v="${r.id}">
        ${at ? (loading ? 'حُمّلت البضاعة' : 'سُلّمت البضاعة') : `وصلت إلى ${escapeHtml(c.place)}`}</button
      >${at ? `<button class="no" data-act="undoarr" data-v="${r.id}">لم تصل بعد</button>` : ''}
    </div>
  </details>`;
}

/** The rest of a running trip at once, up to the delivery. */
export const finishHtml = (r) =>
  /* HTML */ `<details class="chg" id="finish">
    <summary>
      ${r.fuel ? 'رجع السند؟ سجّل النقلة منه' : isOn('drivers') ? 'السواق لا يستخدم البرنامج؟ سجّل الرحلة كاملة' : 'أو سجّل الرحلة كاملة'}
    </summary>
    ${doneFieldsHtml({ ...r, fuel: !!r.fuel, own: !!r.own, who: r.fuel && !r.ext && !r.run ? r : undefined })}
    <button class="go" style="margin-top:14px" data-act="finish" data-v="${r.id}">
      ${r.fuel ? 'تسجيل النقلة' : 'تسجيل الرحلة والتسليم'}
    </button>
  </details>`;

/** Move a running trip to another truck. */
export function changeTruckHtml(r) {
  if (r.ext || r.run || !findTruck(r.truck)) return '';
  const old = findTruck(r.truck),
    loaded = r.status !== 'assigned',
    job = jobOf(r),
    trucks = checkTrucks(job).filter((c) => c.x.id !== old.id),
    first = trucks.find((c) => !c.busy)?.x,
    item = (c, label) => (c.busy && ![r.trailer, r.driver].includes(c.x.id) ? busyItem : checkItem)(c, label);
  return /* HTML */ `<details class="chg">
    <summary>تبديل الشاحنة (عطل أو تغيير)</summary>
    ${
      first
        ? /* HTML */ `<div class="grid" style="margin-top:8px;align-items:end">
              <label
                >الرأس الجديد<select id="s-truck">
                  ${readyOptionsHtml(
                    trucks.map((c) => item(c, `${c.x.name}، في ${c.x.city}`)),
                    first.id,
                  )}
                </select></label
              ><label
                >المقطورة<select id="s-trailer">
                  ${readyOptionsHtml(
                    checkTrailers(old, job).map((c) => item(c, trailerLabel(c.x, old))),
                    r.trailer,
                  )}
                </select></label
              ><label data-f="drivers"
                >السواق<select id="s-driver">
                  ${readyOptionsHtml(
                    checkDrivers(old, job, findTrailer(r.trailer)?.type === TANK_TYPE).map((c) =>
                      item(c, driverLabel(c.x, old)),
                    ),
                    r.driver,
                  )}
                </select></label
              >${cityField('s-city', 'مكان التبديل', old.city)}${loaded ? fieldHtml('s-km', `كم قطعت ${escapeHtml(old.name)} في هذه الرحلة؟`, '', 'inputmode="numeric" placeholder="كم"') : ''}${fieldHtml('s-why', 'السبب', '', 'maxlength="160" autocomplete="off"')}
            </div>
            <label class="ck"
              ><input
                type="checkbox"
                id="s-shop"
                ${openIssues(r).some((x) => x.stop) ? 'checked' : ''}
              />${escapeHtml(old.name)} تدخل الورشة</label
            >
            <button style="margin-top:10px" data-act="swap" data-v="${r.id}">تبديل الشاحنة</button>`
        : '<p class="bad" style="margin-top:8px">لا يوجد رأس آخر متاح.</p>'
    }
  </details>`;
}

/** Earlier trucks of a trip. */
export const truckMovesHtml = (r) =>
  (r.moves || [])
    .map(
      (x) =>
        `<br><span class="soft">بدل ${escapeHtml(findTruck(x.a)?.name || '')} في ${escapeHtml(x.city)}، ${formatDateTime(x.at)}${x.why ? '، ' + escapeHtml(x.why) : ''}</span>`,
    )
    .join('');

/** Problems that the driver reported. */
export const issuesHtml = (r) =>
  (r.issues || [])
    .map(
      (x) =>
        /* HTML */ `<div class="box${x.done ? '' : ' warnbox'}">
          <h3>${ISSUE_KINDS[x.kind] || ISSUE_KINDS.other}${x.stop && !x.done ? '، والشاحنة متوقفة' : ''}</h3>
          ${x.note ? `<p>${escapeHtml(x.note)}</p>` : ''}${x.photo ? `<div class="ph">${pictureHtml(x.photo, 'صورة المشكلة')}</div>` : ''}
          <p class="soft">
            ${escapeHtml(findDriver(x.by)?.name || r.ext?.driver || '')}،
            ${formatDateTime(x.at)}${x.done ? '، انتهت ' + formatDateTime(x.done) : ''}
          </p>
          ${
            x.done
              ? ''
              : /* HTML */ `<div class="row" style="margin-top:10px">
                  <button class="go" data-act="issuedone" data-v="${r.id}:${x.id}">انتهت المشكلة</button
                  >${driverContactHtml(findDriver(r.driver), r)}
                </div>`
          }
        </div>`,
    )
    .join('');

/** Money received for a canceled trip. */
export function refundHtml(r) {
  const paid = paidAmount(r);
  return paid > 0
    ? /* HTML */ `<p class="bad" style="margin-top:10px">دفع العميل ${moneyExact(paid)} ولم يُعَد إليه.</p>
        <button style="margin-top:8px" data-act="refund" data-v="${r.id}">تسجيل إعادة المبلغ</button>`
    : '';
}

/** Open problems of all trips, as [trip, problem]. */
export const allOpenIssues = () => state.trips.flatMap((r) => openIssues(r).map((x) => [r, x]));
