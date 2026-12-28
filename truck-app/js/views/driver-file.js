/**
 * File of one driver: trips, expenses, documents and work.
 */
import { fromName, toName } from '../domain/trip-places.js';
import { DRIVER_DOCS, DRIVER_LANGUAGES } from '../config/constants.js';
import { docDaysLeft, driverAlerts, driverCity, driverContactHtml, findDriver } from '../domain/drivers.js';
import { activeTrip, tripTruckName } from '../domain/trips.js';
import { daysText, escapeHtml, isoDate, money } from '../lib/format.js';
import { contactButtonsHtml, formatPhone, normalizePhone } from '../lib/phone.js';
import { pictureThumbHtml } from '../lib/pictures.js';
import { state } from '../state/store.js';
import { requestButtonHtml } from '../ui/requests.js';
import { driverActivityHtml } from '../ui/driver.js';
import { views } from './index.js';

export function renderDriverFile() {
  const d = findDriver(state.df);
  if (!d || d.gone) return views.drivers();
  const r = activeTrip(d.id),
    A = driverAlerts(d),
    tab = ['exp', 'doc'].includes(state.dtab) ? state.dtab : 'trips',
    sec = (t, n, b) =>
      /* HTML */ `<section class="sec">
        <div class="row" style="justify-content:space-between">
          <h2>${t}</h2>
          <button data-act="dwedit" data-v="${d.id}:${n}">تعديل</button>
        </div>
        ${b}
      </section>`,
    o = (x, w = 'غير مسجّل') => (x ? escapeHtml(x) : `<span class="soft">${w}</span>`),
    row = (k) => {
      const x = d.docs?.[k] || {},
        n = docDaysLeft(d, k);
      return /* HTML */ `<div class="dr">
        <div>
          <h3>${DRIVER_DOCS[k][0]}</h3>
          <p class="${n !== null && n < 30 ? 'bad' : 'soft'}">
            ${n === null ? (x.no ? 'تاريخ الانتهاء غير مسجّل' : 'لم تُسجَّل بعد') : n < 0 ? 'انتهت الصلاحية' : n === 0 ? 'تنتهي اليوم' : 'بقي ' + daysText(n)}
          </p>
        </div>
        <div>
          ${x.no ? `<span class="num" dir="ltr">${escapeHtml(x.no)}</span>` : ''}${
            x.exp
              ? `<p class="soft">حتى ${new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                }).format(x.exp)}</p>`
              : ''
          }
        </div>
        ${pictureThumbHtml(x.pic, DRIVER_DOCS[k][0])}
      </div>`;
    },
    X = ['pass', 'haz', 'med'].filter((k) => d.docs?.[k]?.no || d.docs?.[k]?.exp || d.docs?.[k]?.pic);
  return /* HTML */ `<div class="top">
      <div class="in">
        <button data-act="view" data-v="drivers">كل السواقين</button>
        <h1 style="margin-top:12px">${escapeHtml(d.name)}</h1>
        <p style="font-size:17px">
          ${r ? /* HTML */ `<a href="#trips" data-act="trip" data-v="${r.id}" style="color:inherit">على ${escapeHtml(tripTruckName(r))}، ${escapeHtml(fromName(r))} ← ${escapeHtml(toName(r))}</a>` : 'متاح، في ' + escapeHtml(driverCity(d))}
        </p>
        ${
          normalizePhone(d.phone)
            ? /* HTML */ `<p class="num" dir="ltr" style="font-size:20px;margin-top:8px;text-align:right">
                  ${formatPhone(d.phone)}
                </p>
                <div style="margin-top:10px">${driverContactHtml(d, r, 1)}</div>`
            : /* HTML */ `<button class="go" style="margin-top:12px" data-act="dwedit" data-v="${d.id}:1">
                إضافة رقم الجوال
              </button>`
        }
      </div>
    </div>
    <div class="in">
      ${A.length ? `<p class="note">${A.map((x) => `<b>${x}.</b>`).join('<br>')}</p>` : ''}${requestButtonHtml(d) ? `<p style="margin-top:12px">${requestButtonHtml(d)}</p>` : ''}
      <div class="seg" role="group" aria-label="أقسام الملف" style="margin-top:20px">
        ${[
          ['trips', 'الرحلات'],
          ['exp', 'المصاريف'],
          ['doc', 'الوثائق والعمل'],
        ]
          .map(
            ([k, l]) =>
              /* HTML */ `<button type="button" data-act="dtab" data-v="${k}" aria-pressed="${tab === k}">
                ${l}
              </button>`,
          )
          .join('')}
      </div>
      ${
        tab !== 'doc'
          ? driverActivityHtml(d, tab)
          : `${sec('الوثائق', 2, ['iqama', 'lic', 'card'].map(row).join(''))}${sec('وثائق حسب نوع العمل', 3, X.map(row).join('') || '<p class="soft" style="margin-top:6px">جواز السفر وبطاقة المواد الخطرة والتأمين الطبي.</p>')}
 ${sec(
   'بيانات العمل',
   4,
   /* HTML */ `<dl>
     <dt>الراتب الشهري</dt>
     <dd>${d.salary ? money(d.salary) : o('')}</dd>
     <dt>بدء العمل</dt>
     <dd>${o(d.start && isoDate(d.start))}</dd>
     <dt>انتهاء العقد</dt>
     <dd>${o(d.end && isoDate(d.end))}</dd>
     <dt>لغته</dt>
     <dd>${(DRIVER_LANGUAGES.find((x) => x[0] === d.lang) || DRIVER_LANGUAGES[0])[1]}</dd>
     ${d.note ? `<dt>ملاحظات</dt><dd>${escapeHtml(d.note)}</dd>` : ''}
   </dl>`,
 )}
 ${
   normalizePhone(d.sos)
     ? /* HTML */ `<section class="sec">
         <h2>قريب للطوارئ</h2>
         <p class="num" dir="ltr" style="text-align:right">${formatPhone(d.sos)}</p>
         <div style="margin-top:8px">${contactButtonsHtml(d.sos, 'قريب ' + d.name, '', 1, d.fake)}</div>
       </section>`
     : ''
 }`
      }
      <section class="sec row">
        <button data-act="dwedit" data-v=":1">إضافة سواق آخر</button
        >${r ? '' : /* HTML */ `<button class="no" data-act="leave" data-v="${d.id}">ترك العمل</button>`}
      </section>
    </div>`;
}
