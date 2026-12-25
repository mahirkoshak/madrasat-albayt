/**
 * The fuel side in one page: the quota of the month, the orders that are open, and the register of the runs.
 */
import { quotaName, quotaStatus, filledAt, monthStart } from '../domain/quota.js';
import { amountText, isFuelRun } from '../domain/fuel.js';
import { findDriver } from '../domain/drivers.js';
import { findTrailer, findTruck } from '../domain/fleet.js';
import { toName } from '../domain/trip-places.js';
import { isDelivered } from '../domain/trips.js';
import { daysText, escapeHtml, formatDate, formatInt } from '../lib/format.js';
import { optionsHtml } from '../lib/dom.js';
import { state } from '../state/store.js';
import { statusTag } from '../ui/trip.js';

const PAGE = 15;

const quotaHtml = (q) => {
  const s = quotaStatus(q),
    share = (n) => Math.min(100, (n / Math.max(1, q.n)) * 100);
  return /* HTML */ `<div class="quota${s.urgent ? ' hot' : ''}">
    <div class="row" style="justify-content:space-between">
      <h3>${escapeHtml(quotaName(q))}</h3>
      <button class="lnk" data-act="delquota" data-v="${q.id}" data-p="approve">حذف</button>
    </div>
    <p class="big"><strong>${s.used}</strong> من ${q.n}</p>
    <div class="meter" role="img" aria-label="${s.used} من ${q.n}">
      <i style="width:${share(s.used)}%"></i><u style="width:${share(Math.min(s.planned, s.left))}%"></u>
    </div>
    <p class="${s.urgent ? 'bad' : 'soft'}">
      ${
        s.left
          ? `بقي ${s.left}، والشهر ينتهي بعد ${daysText(s.days)}${s.planned ? `، ومجدول منها ${Math.min(s.planned, s.left)}` : ''}`
          : s.over
            ? `اكتملت، وزادت ${s.over}`
            : 'اكتملت كوتا هذا الشهر'
      }
    </p>
  </div>`;
};

const quotaFormHtml = () =>
  /* HTML */ `<details class="slim" ${state.quotas.length ? '' : 'open'}>
    <summary>${state.quotas.length ? 'إضافة كوتا أو تعديلها' : 'حدّد كوتا أرامكو الشهرية'}</summary>
    <div class="grid pair" style="margin-top:8px;align-items:end">
      <label
        >لمن؟<select id="u-for">
          ${optionsHtml(
            [
              ['', 'كل الشركة'],
              ...[...new Set(state.sites.filter((s) => s.customer).map((s) => s.customer))].map((c) => [
                c,
                c,
              ]),
            ],
            '',
          )}
        </select></label
      ><label>عدد التانكات في الشهر<input id="u-n" inputmode="numeric" autocomplete="off" /></label
      ><button data-act="setquota">حفظ الكوتا</button>
    </div>
  </details>`;

/** What an open run still waits for. */
const waitsFor = (r) =>
  r.hold
    ? 'معبّأة وتنتظر العميل'
    : !filledAt(r)
      ? r.driver
        ? 'تنتظر التعبئة'
        : 'تحتاج إلى سواق'
      : isDelivered(r)
        ? 'تحتاج إلى مراجعة'
        : 'تنتظر سند الاستلام';

const openRunHtml = (r) =>
  /* HTML */ `<li>
    <button class="item" data-act="trip" data-v="${r.id}">
      <span
        ><b>${escapeHtml(toName(r))}</b> ${statusTag(r)}<br /><small
          >${[
            r.order ? `طلب ${escapeHtml(r.order)}` : 'بلا رقم طلب',
            `${escapeHtml(r.cargo)}، ${amountText(r)}`,
            escapeHtml(findDriver(r.driver)?.name || ''),
            r.loadDate && !filledAt(r)
              ? formatDate(r.loadDate) + (r.loadHour ? ' الساعة ' + escapeHtml(r.loadHour) : '')
              : '',
          ]
            .filter(Boolean)
            .join('، ')}</small
        ></span
      ><b class="wait">${waitsFor(r)}</b>
    </button>
  </li>`;

const missing = '<span class="bad">ناقص</span>';

const rowHtml = (r) =>
  /* HTML */ `<tr>
    <td>
      <button class="lnk" data-act="trip" data-v="${r.id}">${formatDate(filledAt(r))}</button>
    </td>
    <td>${escapeHtml(r.order) || missing}</td>
    <td>${escapeHtml(r.slip) || missing}</td>
    <td>${r.liters ? formatInt(r.liters) : missing}</td>
    <td>${escapeHtml(toName(r))}</td>
    <td>${escapeHtml(findDriver(r.driver)?.name || r.ext?.driver || '')}</td>
    <td>${escapeHtml(findTruck(r.truck)?.name || r.ext?.name || '')}</td>
    <td>${escapeHtml(findTrailer(r.trailer)?.name || '')}</td>
  </tr>`;

/** Filled runs of a period, newest first. */
export const filledRuns = (from = 0) =>
  state.trips
    .filter((r) => isFuelRun(r) && filledAt(r) && filledAt(r) >= from && r.status !== 'canceled')
    .sort((a, b) => filledAt(b) - filledAt(a));

export function renderFuel() {
  const runs = state.trips.filter(isFuelRun),
    open = runs
      .filter((r) => !['closed', 'canceled', 'rejected'].includes(r.status))
      .sort((a, b) => (a.loadDate || a.created) - (b.loadDate || b.created)),
    done = filledRuns(),
    shown = PAGE * (1 + (state.umore || 0));
  return /* HTML */ `<div class="in">
    <section class="sec">
      <div class="row" style="justify-content:space-between">
        <h1>البنزين</h1>
        <div class="row">
          <button class="go" data-act="fuel">طلب أرامكو جديد</button
          ><button data-act="fueldone">نقلة انتهت، من السند</button>
        </div>
      </div>
      <h2 style="margin-top:18px">كوتا هذا الشهر</h2>
      <div class="quotas">${state.quotas.map(quotaHtml).join('')}</div>
      <div data-p="admin">${quotaFormHtml()}</div>
    </section>
    <section class="sec">
      <h2>الطلبات المفتوحة</h2>
      <ul class="items">
        ${open.map(openRunHtml).join('') || '<li><p class="soft" style="padding-block:12px">لا توجد طلبات مفتوحة.</p></li>'}
      </ul>
    </section>
    <section class="sec">
      <div class="row" style="justify-content:space-between">
        <h2>سجل النقلات</h2>
        <div class="row">
          ${
            done.length
              ? /* HTML */ `<button data-act="fuelsheet" data-v="month">ملف إكسل لهذا الشهر</button
                  ><button data-act="fuelsheet" data-v="">ملف إكسل للكل</button>`
              : ''
          }
        </div>
      </div>
      <p class="soft">${filledRuns(monthStart()).length} هذا الشهر</p>
      ${
        done.length
          ? /* HTML */ `<div class="scroll">
              <table class="reg">
                <thead>
                  <tr>
                    ${['التاريخ', 'رقم الطلب', 'رقم السند', 'اللترات', 'إلى', 'السواق', 'الرأس', 'المقطورة'].map((x) => `<th>${x}</th>`).join('')}
                  </tr>
                </thead>
                <tbody>
                  ${done.slice(0, shown).map(rowHtml).join('')}
                </tbody>
              </table>
            </div>`
          : ''
      }${done.length > shown ? `<button class="wide" data-act="more" data-v="umore">عرض المزيد (${done.length - shown})</button>` : ''}
    </section>
  </div>`;
}
