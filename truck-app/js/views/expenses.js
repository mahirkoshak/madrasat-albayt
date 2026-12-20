/**
 * Record and list expenses.
 */
import { expenseWarningsHtml } from '../ai/invoice.js';
import { EXPENSE_KINDS } from '../config/constants.js';
import { activeDrivers, findDriver } from '../domain/drivers.js';
import { findVehicle } from '../domain/fleet.js';
import { fieldHtml, optionsHtml } from '../lib/dom.js';
import { escapeHtml, formatDate, formatInt, isoDate, money, moneyExact } from '../lib/format.js';
import { state } from '../state/store.js';

/** Expenses that drivers sent and nobody checked. They already count in the profit. */
function waitingHtml() {
  const L = state.exps.filter((e) => e.wait).sort((a, b) => b.at - a.at);
  if (!L.length) return '';
  return /* HTML */ `<section class="sec" id="xwait">
    <h2>من السواقين، وتنتظر مراجعتك</h2>
    ${L.map(
      (e) =>
        /* HTML */ `<div class="line">
          <div class="row">
            ${e.photo ? `<span class="ph"><img src="${escapeHtml(e.photo)}" alt="الفاتورة"></span>` : ''}
            <span
              ><b>${escapeHtml(e.kind)} ${moneyExact(e.amount)}</b
              >${e.liters ? `، ${formatInt(e.liters)} لتر` : ''}<br /><span class="soft"
                >${escapeHtml(findDriver(e.by)?.name || '')}، ${escapeHtml(e.trip)}،
                ${formatDate(e.at)}${e.note ? '، ' + escapeHtml(e.note) : ''}</span
              ></span
            >
          </div>
          <div class="row">
            <button class="go" data-act="okexp" data-v="${e.id}">اعتماد</button
            ><button class="no" data-act="delx" data-v="${e.id}">رفض وحذف</button>
          </div>
        </div>`,
    ).join('')}
  </section>`;
}

export function renderExpenses() {
  const E = state.exps.filter((e) => !state.et || e.truck === state.et).sort((a, b) => b.at - a.at),
    miss = state.exps.filter((e) => !e.photo).length;
  const D = state.draft.exp || {
    truck: 't1',
    trip: '',
    kind: 'ديزل',
    amount: '',
    liters: '',
    note: '',
    photo: '',
  };
  return /* HTML */ `<div class="in">
    <section class="sec">
      <h1>المصاريف</h1>
      <h2 style="margin-top:18px">تسجيل مصروف</h2>
      <div class="aibox aix">
        <div class="row" style="justify-content:space-between">
          <div>
            <b>صوّر الفاتورة ونملأ الخانات</b>
            <p class="soft">
              نقرأ المبلغ واللترات والتاريخ، وأنت تراجع قبل الحفظ. تُرسل الصورة إلى Claude لقراءتها.
            </p>
          </div>
          <label class="file">اختيار صورة الفاتورة<input type="file" id="x-scan" accept="image/*" /></label>
        </div>
        <div id="x-ai" aria-live="polite">
          ${(D.ai || []).map((x) => `<p style="margin-top:8px">${escapeHtml(x)}</p>`).join('')}
        </div>
      </div>
      <form id="ef">
        <div class="grid" style="margin-top:10px">
          <label
            >الشاحنة أو المقطورة<select id="x-truck">
              ${optionsHtml(
                [...state.trucks, ...state.trailers].map((t) => [t.id, t.name]),
                D.truck,
              )}
            </select></label
          ><label
            >الرحلة<select id="x-trip" ${D.truck[0] === 'm' ? ' disabled' : ''}>
              ${optionsHtml(
                [
                  ['', 'عام، غير مرتبط برحلة'],
                  ...state.trips
                    .filter((r) => r.truck === D.truck)
                    .reverse()
                    .map((r) => [r.id, r.id + ' ' + r.from + ' ← ' + r.to]),
                ],
                D.trip,
              )}
            </select></label
          >
          <label
            >النوع<select id="x-kind">
              ${optionsHtml(
                EXPENSE_KINDS.map((k) => [k, k]),
                D.kind,
              )}
            </select></label
          >${fieldHtml('x-amount', 'المبلغ', D.amount, 'inputmode="decimal"')}${
            D.trip
              ? ''
              : /* HTML */ `<label
                  >السواق (إن كان المصروف عليه)<select id="x-driver">
                    ${optionsHtml([['', 'لا يخص سواق'], ...activeDrivers().map((d) => [d.id, d.name])], D.driver || '')}
                  </select></label
                >`
          }${D.kind === 'ديزل' ? fieldHtml('x-liters', 'عدد اللترات', D.liters, 'inputmode="decimal"') : ''}${fieldHtml('x-date', 'التاريخ', D.date || isoDate(Date.now()), `type="date" max="${isoDate(Date.now())}"`)}${fieldHtml('x-no', 'رقم الفاتورة (اختياري)', D.no || '', 'autocomplete="off"')}${fieldHtml('x-note', 'ملاحظة', D.note)}
        </div>
        <div id="x-warn" aria-live="polite">${expenseWarningsHtml(D)}</div>
        <div class="row" style="margin-top:12px">
          <label class="file"
            >صورة الفاتورة<input type="file" id="x-photo" accept="image/*" data-up="exp" /></label
          >${D.photo ? `<span class="ph"><img src="${escapeHtml(D.photo)}" alt="الفاتورة"></span>` : ''}<button
            class="go"
          >
            حفظ المصروف
          </button>
        </div>
      </form>
    </section>
    ${waitingHtml()}
    <section class="sec">
      <div class="row" style="justify-content:space-between">
        <h2>آخر المصاريف</h2>
        <label
          >الشاحنة أو المقطورة<select id="et">
            ${optionsHtml([['', 'الكل'], ...[...state.trucks, ...state.trailers].map((t) => [t.id, t.name])], state.et)}
          </select></label
        >
      </div>
      ${miss ? `<p class="bad">${miss} مصاريف بلا صورة فاتورة.</p>` : ''}
      <table class="stack" id="elist">
        <thead>
          <tr>
            <th>التاريخ</th>
            <th>الشاحنة</th>
            <th>النوع</th>
            <th>المبلغ</th>
            <th>الفاتورة</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          ${E.slice(0, 14)
            .map(
              (e) =>
                /* HTML */ `<tr>
                  <td data-l="التاريخ">${formatDate(e.at)}</td>
                  <td data-l="الشاحنة">
                    <span
                      >${escapeHtml(findVehicle(e.truck)?.name)}${e.trip ? ` <span class="soft">${escapeHtml(e.trip)}</span>` : ''}${!e.trip && findDriver(e.driver) ? ` <span class="soft">${escapeHtml(findDriver(e.driver).name)}</span>` : ''}</span
                    >
                  </td>
                  <td data-l="النوع">
                    <span
                      >${escapeHtml(e.kind)}${e.liters ? ` <span class="soft num">${formatInt(e.liters)} لتر</span>` : ''}${e.note ? ` <span class="soft">${escapeHtml(e.note)}</span>` : ''}</span
                    >
                  </td>
                  <td data-l="المبلغ">${money(e.amount)}</td>
                  <td data-l="الفاتورة">${e.photo ? 'موجودة' : '<b class="bad">ناقصة</b>'}</td>
                  <td><button class="no" data-act="delx" data-v="${e.id}">حذف</button></td>
                </tr>`,
            )
            .join('')}
        </tbody>
      </table>
      ${E.length > 14 ? `<p class="soft" style="margin-top:8px">تظهر آخر 14 من ${E.length}.</p>` : ''}
    </section>
  </div>`;
}
