/**
 * Money that customers owe.
 */
import { fromName, toName } from '../domain/trip-places.js';
import { DAY_MS } from '../config/constants.js';
import { contactFor } from '../domain/clients.js';
import { reminderMessage } from '../domain/messages.js';
import {
  amountOwed,
  carrierCost,
  isDelivered,
  isOverdue,
  paymentDueAt,
  tripsWithDebt,
} from '../domain/trips.js';
import { daysText, escapeHtml, formatDate, money, moneyExact } from '../lib/format.js';
import { contactButtonsHtml } from '../lib/phone.js';
import { state } from '../state/store.js';
import { paymentForm } from '../ui/trip.js';

const sum = (L, f = amountOwed) => L.reduce((s, r) => s + f(r), 0);

/** One unpaid trip: recorded in full with one tap, or in part. */
function debtHtml(r) {
  const days = daysText(Math.floor((Date.now() - paymentDueAt(r)) / DAY_MS)),
    when = !isDelivered(r)
      ? 'لم يصل المقدم'
      : isOverdue(r)
        ? `<span class="bad">متأخرة منذ ${days}</span>`
        : 'موعدها ' + formatDate(paymentDueAt(r));
  return /* HTML */ `<div class="debt">
    <button class="item" data-act="trip" data-v="${r.id}">
      <span
        ><b>${escapeHtml(fromName(r))} ← ${escapeHtml(toName(r))}</b><br /><small
          >${r.id}، ${when}</small
        ></span
      ><b>${moneyExact(amountOwed(r))}</b>
    </button>
    <div class="row">
      <button data-act="payfull" data-v="${r.id}">وصل المبلغ</button>
      <details class="slim">
        <summary>وصل جزء منه</summary>
        ${paymentForm(r)}
      </details>
    </div>
  </div>`;
}

function customerHtml({ name, trips, owed, late }) {
  const c = contactFor(name, 'accounts');
  return /* HTML */ `<div class="cust">
    <div class="row" style="justify-content:space-between">
      <div>
        <h2>
          <a class="t" href="#client" data-act="client" data-v="${escapeHtml(name)}">${escapeHtml(name)}</a>
        </h2>
        <p class="${late ? 'bad' : 'soft'}">
          ${money(owed)}${late && late < owed ? `، منها ${money(late)} متأخرة` : late ? ' متأخرة' : ''}
        </p>
      </div>
      <div class="row">
        ${contactButtonsHtml(c.phone, c.name, reminderMessage(name, trips), 0, c.fake)}<button
          data-act="remind"
          data-v="${escapeHtml(name)}"
        >
          نسخ التذكير
        </button>
      </div>
    </div>
    ${trips.map(debtHtml).join('')}
  </div>`;
}

export function renderReceivables() {
  const all = tripsWithDebt(),
    byName = {};
  for (const r of all) (byName[r.customer] ??= []).push(r);
  const customers = Object.entries(byName)
      .map(([name, L]) => ({
        name,
        trips: L.sort((a, b) => isOverdue(b) - isOverdue(a) || (a.endAt || 9e15) - (b.endAt || 9e15)),
        owed: sum(L),
        late: sum(L.filter(isOverdue)),
      }))
      .sort((a, b) => b.late - a.late || b.owed - a.owed),
    late = sum(all.filter(isOverdue)),
    total = sum(all),
    carriers = state.trips.filter((r) => r.ext && !r.ext.paid && isDelivered(r));
  const deposits = sum(all.filter((r) => !isDelivered(r))),
    later = total - late - deposits;
  return /* HTML */ `<div class="top">
      <div class="in">
        <h1>لك عند العملاء ${money(total)}</h1>
        ${
          total
            ? /* HTML */ `<div class="split" role="img" aria-label="المتأخر من المستحق">
                  <i style="width:${(late / total) * 100}%"></i>
                </div>
                <p>
                  ${[
                    late ? `<b>${money(late)}</b> متأخرة` : 'لا توجد مبالغ متأخرة',
                    deposits > 0 && `${money(deposits)} مقدم لم يصل`,
                    later > 0 && `${money(later)} لم يحن موعدها`,
                  ]
                    .filter(Boolean)
                    .join('، و')}
                </p>`
            : ''
        }
      </div>
    </div>
    <div class="in">
      ${customers.map(customerHtml).join('') || '<p class="sec">لا توجد مستحقات</p>'}
      ${
        carriers.length
          ? /* HTML */ `<section class="sec">
              <h2>عليك لشاحنات خارجية: ${money(sum(carriers, carrierCost))}</h2>
              ${carriers
                .map(
                  (r) =>
                    /* HTML */ `<div class="cust" style="padding-block:6px">
                      <div class="row" style="justify-content:space-between">
                        <span>${escapeHtml(r.ext.name)}، ${r.id}، ${money(carrierCost(r))}</span
                        ><button data-act="extpay" data-v="${r.id}">تم الدفع له</button>
                      </div>
                    </div>`,
                )
                .join('')}
            </section>`
          : ''
      }
      <section class="sec">
        <h2>للمحاسب</h2>
        <p class="soft">آخر 30 يومًا، للصق في الإكسل.</p>
        <button style="margin-top:12px" data-act="sheet">نسخ جدول الرحلات</button>
      </section>
    </div>`;
}
