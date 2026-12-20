/**
 * Money that customers owe.
 */
import { DAY_MS } from '../config/constants.js';
import {
  amountOwed,
  carrierCost,
  isDelivered,
  isOverdue,
  paymentDueAt,
  tripsWithDebt,
} from '../domain/trips.js';
import { daysText, escapeHtml, formatDate, money, moneyExact } from '../lib/format.js';
import { state } from '../state/store.js';
import { paymentForm } from '../ui/trip.js';

export function renderReceivables() {
  const O = tripsWithDebt(),
    G = {};
  for (const r of O) (G[r.customer] ??= []).push(r);
  const sum = (L, f = amountOwed) => L.reduce((s, r) => s + f(r), 0),
    C = Object.entries(G)
      .map(([c, L]) => ({
        c,
        L: L.sort((a, b) => isOverdue(b) - isOverdue(a) || (a.endAt || 9e15) - (b.endAt || 9e15)),
        t: sum(L),
        o: sum(L.filter(isOverdue)),
      }))
      .sort((a, b) => b.o - a.o || b.t - a.t),
    late = sum(O.filter(isOverdue)),
    X = state.trips.filter((r) => r.ext && !r.ext.paid && isDelivered(r));
  return /* HTML */ `<div class="top">
      <div class="in">
        <h1>لك عند العملاء ${money(sum(O))}</h1>
        <p style="font-size:17px">
          ${late ? `منها ${money(late)} تأخر سدادها` : 'لا توجد مبالغ متأخرة'}. المبالغ شاملة الضريبة، وتصدر
          الفاتورة من رواء.
        </p>
      </div>
    </div>
    <div class="in">
      ${
        C.map(
          ({ c, L, t, o }) =>
            /* HTML */ `<div class="cust">
              <div class="row" style="justify-content:space-between">
                <div>
                  <h2>${escapeHtml(c)}</h2>
                  <p class="${o ? 'bad' : 'soft'}">${money(t)}${o ? `، منها ${money(o)} متأخرة` : ''}</p>
                </div>
                <button data-act="remind" data-v="${escapeHtml(c)}">نسخ رسالة تذكير</button>
              </div>
              ${L.map(
                (r) =>
                  /* HTML */ `<div class="own">
                    <div>
                      <a class="t" href="#trips" data-act="trip" data-v="${r.id}"
                        >${escapeHtml(r.from)} ← ${escapeHtml(r.to)}</a
                      >
                      <p class="soft">
                        ${r.id}،
                        ${isDelivered(r) ? (isOverdue(r) ? `<span class="bad">متأخرة منذ ${daysText(Math.floor((Date.now() - paymentDueAt(r)) / DAY_MS))}</span>` : 'موعدها ' + formatDate(paymentDueAt(r))) : 'لم يصل المقدم'}
                      </p>
                    </div>
                    <b>${moneyExact(amountOwed(r))}</b>${paymentForm(r)}
                  </div>`,
              ).join('')}
            </div>`,
        ).join('') || '<p class="sec">لا توجد مستحقات، وكل الرحلات مدفوعة.</p>'
      }
      ${
        X.length
          ? /* HTML */ `<section class="sec">
              <h2>عليك لشاحنات خارجية: ${money(sum(X, carrierCost))}</h2>
              ${X.map(
                (r) =>
                  /* HTML */ `<div class="cust" style="padding-block:6px">
                    <div class="row" style="justify-content:space-between">
                      <span>${escapeHtml(r.ext.name)}، ${r.id}، ${money(carrierCost(r))}</span
                      ><button data-act="extpay" data-v="${r.id}">تم الدفع له</button>
                    </div>
                  </div>`,
              ).join('')}
            </section>`
          : ''
      }
      <section class="sec">
        <h2>للمحاسب</h2>
        <p class="soft">
          رحلات آخر 30 يومًا بأسعارها ومدفوعاتها. انسخها والصقها في الإكسل، لتُصدَر منها الفواتير في رواء.
        </p>
        <button style="margin-top:12px" data-act="sheet">نسخ جدول الرحلات</button>
      </section>
    </div>`;
}
