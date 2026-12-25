/**
 * Record and list expenses.
 */
import { fromName, toName } from '../domain/trip-places.js';
import { expenseWarningsHtml } from '../ai/invoice.js';
import { EXPENSE_KINDS } from '../config/constants.js';
import { activeDrivers, findDriver } from '../domain/drivers.js';
import { findVehicle } from '../domain/fleet.js';
import { fieldHtml, optionsHtml } from '../lib/dom.js';
import { escapeHtml, formatDate, formatInt, isoDate, money, moneyExact } from '../lib/format.js';
import { iconSvg } from '../lib/phone.js';
import { pictureHtml } from '../lib/pictures.js';
import { state } from '../state/store.js';
import { draftOf } from '../ui/render.js';

import { can } from '../domain/access.js';
import { PAID_BY } from '../domain/custody.js';
import { isOn } from '../domain/features.js';
import { highPrice, usedNames, WORKSHOP_KINDS } from '../domain/workshops.js';

const PAGE = 12;

/** The same job used to cost less. */
const highHtml = (e, high = highPrice(e)) =>
  high ? `<br /><span class="bad">أعلى من المعتاد لهذا العمل: ${money(high.usual)}</span>` : '';

/** Expenses that nobody approved yet. They already count in the profit. */
function waitingHtml() {
  const L = state.exps.filter((e) => e.wait).sort((a, b) => b.at - a.at);
  if (!L.length) return '';
  return /* HTML */ `<section class="sec" id="xwait">
    <h2>${can('approve') ? 'تنتظر اعتمادك' : 'تنتظر اعتماد المالك'}</h2>
    ${L.map(
      (e) =>
        /* HTML */ `<div class="line">
          <div class="row">
            ${e.photo ? `<span class="ph">${pictureHtml(e.photo, 'الفاتورة')}</span>` : ''}
            <span
              ><b>${escapeHtml(e.kind)} ${moneyExact(e.amount)}</b
              >${e.liters ? `، ${formatInt(e.liters)} لتر` : ''}<br /><span class="soft"
                >${[escapeHtml(findDriver(e.by || e.cash)?.name || ''), escapeHtml(e.shop || ''), escapeHtml(e.job || ''), escapeHtml(findVehicle(e.truck)?.name || ''), escapeHtml(e.trip || ''), formatDate(e.at), escapeHtml(e.note || '')].filter(Boolean).join('، ')}</span
              >${highHtml(e)}</span
            >
          </div>
          <div class="row" data-p="approve">
            <button class="go" data-act="okexp" data-v="${e.id}">اعتماد</button
            ><button class="no" data-act="delx" data-v="${e.id}">رفض وحذف</button>
          </div>
        </div>`,
    ).join('')}
  </section>`;
}

/** What a trip looks like in the list of the form. */
const tripOption = (r) => [r.id, `${r.id} ${fromName(r)} ← ${toName(r)}`];

/** A text field that offers the names used before. */
const namesField = (k, label, value) =>
  /* HTML */ `<label
    >${label}<input
      id="x-${k}"
      value="${escapeHtml(value || '')}"
      list="x-${k}s"
      maxlength="60"
      autocomplete="off"
    /><datalist id="x-${k}s">
      ${usedNames(k)
        .map((n) => `<option value="${escapeHtml(n)}"></option>`)
        .join('')}
    </datalist></label
  >`;

/** Who paid: the company, a driver from his custody, or our own station gave the diesel. */
const payHtml = (D) =>
  /* HTML */ `<label
      >من دفعها؟<select id="x-pay">
        ${optionsHtml(
          Object.entries(PAID_BY).filter(([k]) => k !== 'own' || D.kind === 'ديزل'),
          D.pay || '',
        )}
      </select></label
    >${
      D.pay === 'cash'
        ? /* HTML */ `<label
            >السواق<select id="x-cash">
              ${optionsHtml([['', 'اختر السواق'], ...activeDrivers().map((d) => [d.id, d.name])], D.cash || '')}
            </select></label
          >`
        : ''
    }`;

function formHtml() {
  const D = draftOf('exp'),
    trips = state.trips.filter((r) => r.truck && r.truck === D.truck).reverse(),
    more = D.no || D.note || D.driver || D.date;
  return /* HTML */ `<form id="ef">
    <div class="chips kinds" role="group" aria-label="نوع المصاريف">
      ${EXPENSE_KINDS.map((k) => `<button type="button" data-act="xkind" data-v="${k}" aria-pressed="${k === D.kind}">${k}</button>`).join('')}
    </div>
    <div class="grid pair" style="margin-top:14px">
      ${fieldHtml('x-amount', 'المبلغ', D.amount, 'inputmode="decimal" autocomplete="off"')}${D.kind === 'ديزل' ? fieldHtml('x-liters', 'عدد اللترات', D.liters, 'inputmode="decimal" autocomplete="off"') : ''}<label
        >الشاحنة أو المقطورة<select id="x-truck">
          ${optionsHtml(
            [...state.trucks, ...state.trailers].map((t) => [t.id, t.name]),
            D.truck,
          )}
        </select></label
      ><label
        >الرحلة<select id="x-trip" ${D.truck[0] === 'm' ? ' disabled' : ''}>
          ${optionsHtml([['', 'عام، غير مرتبط برحلة'], ...trips.map(tripOption)], D.trip)}
        </select></label
      >
      ${
        WORKSHOP_KINDS.includes(D.kind)
          ? namesField('shop', 'الورشة', D.shop) + namesField('job', 'العمل، مثل: هواء كفرات', D.job)
          : ''
      }${isOn('cash') ? payHtml(D) : ''}
    </div>
    <div id="x-warn" aria-live="polite">${expenseWarningsHtml(D)}</div>
    <details class="slim" ${more ? 'open' : ''}>
      <summary>التاريخ ورقم الفاتورة وملاحظة</summary>
      <div class="grid pair" style="margin-top:8px">
        ${fieldHtml('x-date', 'التاريخ', D.date || isoDate(Date.now()), `type="date" max="${isoDate(Date.now())}"`)}${fieldHtml('x-no', 'رقم الفاتورة', D.no || '', 'autocomplete="off"')}${
          D.trip
            ? ''
            : /* HTML */ `<label
                >على سواق<select id="x-driver">
                  ${optionsHtml([['', 'لا يخص سواق'], ...activeDrivers().map((d) => [d.id, d.name])], D.driver || '')}
                </select></label
              >`
        }${fieldHtml('x-note', 'ملاحظة', D.note)}
      </div>
    </details>
    <div class="row" style="margin-top:12px">
      <button class="go">حفظ المصاريف</button
      ><label class="file"
        >${D.photo ? 'تغيير الصورة' : 'صورة الفاتورة'}<input
          type="file"
          id="x-photo"
          accept="image/*"
          data-up="exp" /></label
      >${D.photo ? `<span class="ph">${pictureHtml(D.photo, 'الفاتورة')}</span>` : ''}
    </div>
  </form>`;
}

/** One expense: a short line, and its details when it is opened. */
function expenseHtml(e) {
  const open = state.xopen === e.id,
    about = [e.shop, e.job, findVehicle(e.truck)?.name, e.trip || findDriver(e.driver)?.name, e.note].filter(
      Boolean,
    );
  return /* HTML */ `<li>
    <button class="item" data-act="xopen" data-v="${e.id}" aria-expanded="${open}">
      <span
        ><b>${escapeHtml(e.kind)}</b>${e.photo ? '' : ' <em class="bad">بلا فاتورة</em>'}<br /><small
          >${formatDate(e.at)}، ${about.map(escapeHtml).join('، ')}</small
        ></span
      ><b>${money(e.amount)}</b>
    </button>
    ${
      open
        ? /* HTML */ `<div class="opened">
            ${e.photo ? `<span class="ph">${pictureHtml(e.photo, 'الفاتورة')}</span>` : ''}
            <p class="soft">
              ${[e.liters && formatInt(e.liters) + ' لتر', e.no && 'فاتورة رقم ' + escapeHtml(e.no), e.pay && 'دفعها: ' + PAID_BY[e.pay] + (e.cash ? ' (' + escapeHtml(findDriver(e.cash)?.name || '') + ')' : ''), e.wait && 'تنتظر الاعتماد'].filter(Boolean).join('، ') || 'لا توجد تفاصيل أخرى.'}
            </p>
            <div class="row">
              ${e.trip ? `<button data-act="trip" data-v="${e.trip}">فتح الرحلة ${e.trip}</button>` : ''}<button
                class="no"
                data-act="delx"
                data-v="${e.id}"
              >
                حذف
              </button>
            </div>
          </div>`
        : ''
    }
  </li>`;
}

export function renderExpenses() {
  const E = state.exps
      .filter((e) => (!state.et || e.truck === state.et) && (!state.xmiss || !e.photo))
      .sort((a, b) => b.at - a.at),
    miss = state.exps.filter((e) => !e.photo).length,
    shown = PAGE * (1 + (state.xmore || 0)),
    D = draftOf('exp');
  return /* HTML */ `<div class="in">
    <section class="sec">
      <h1>تسجيل مصاريف</h1>
      <div class="aibox aix">
        <div class="row" style="justify-content:space-between">
          <div>
            <b>صوّر الفاتورة ونملأ الخانات</b>
            <p class="soft">تُرسل الصورة إلى Claude لقراءتها.</p>
          </div>
          <label class="file">اختيار صورة الفاتورة<input type="file" id="x-scan" accept="image/*" /></label>
        </div>
        <div id="x-ai" aria-live="polite">
          ${(D.ai || []).map((x) => `<p style="margin-top:8px">${escapeHtml(x)}</p>`).join('')}
        </div>
      </div>
      ${formHtml()}
    </section>
    ${waitingHtml()}
    <section class="sec">
      <h2>آخر المصاريف</h2>
      <div class="row" style="margin-top:10px">
        <select id="et" style="width:auto" aria-label="الشاحنة أو المقطورة">
          ${optionsHtml([['', 'كل الشاحنات'], ...[...state.trucks, ...state.trailers].map((t) => [t.id, t.name])], state.et)}</select
        >${E.length ? '<button data-act="expsheet">ملف إكسل للمعتمدة</button>' : ''}${miss ? `<button data-act="xmiss" aria-pressed="${!!state.xmiss}" class="toggle">${iconSvg('bill')}بلا فاتورة <b>${miss}</b></button>` : ''}
      </div>
      <ul class="items" id="elist">
        ${E.slice(0, shown).map(expenseHtml).join('') || '<li><p class="soft" style="padding-block:12px">لا توجد مصاريف.</p></li>'}
      </ul>
      ${E.length > shown ? `<button class="wide" data-act="more" data-v="xmore">عرض المزيد (${E.length - shown})</button>` : ''}
    </section>
  </div>`;
}
