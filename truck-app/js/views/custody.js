/**
 * Custody of the drivers: what each one holds, what he spent from it, and what to transfer to him.
 */
import { activeDrivers, findDriver } from '../domain/drivers.js';
import { findVehicle } from '../domain/fleet.js';
import { custodyOf, hasCustody } from '../domain/custody.js';
import { optionsHtml } from '../lib/dom.js';
import { escapeHtml, formatDate, money, moneyExact } from '../lib/format.js';
import { state } from '../state/store.js';

const MOVES = 12;

const moveHtml = (x) => {
  const paid = !!x.kind;
  return /* HTML */ `<li class="item">
    <span
      ><b>${paid ? escapeHtml([x.kind, x.shop].filter(Boolean).join('، ')) : escapeHtml(x.note || 'عهدة')}</b
      >${paid ? ` ${x.wait ? '<em class="bad">تنتظر الاعتماد</em>' : x.paidBack ? '<em class="good">حُوّلت</em>' : '<em>معتمدة</em>'}` : ''}<br /><small
        >${formatDate(x.at)}${paid && findVehicle(x.truck) ? '، ' + escapeHtml(findVehicle(x.truck).name) : ''}</small
      ></span
    ><b class="${paid || x.amount < 0 ? '' : 'good'}"
      >${paid || x.amount < 0 ? '− ' : '+ '}${moneyExact(Math.abs(x.amount))}</b
    >
  </li>`;
};

const driverHtml = ({ d, c }) =>
  /* HTML */ `<div class="cust">
    <div class="row" style="justify-content:space-between">
      <div>
        <h2>${escapeHtml(d.name)}</h2>
        <p class="${c.balance < 0 ? 'bad' : 'soft'}">
          ${c.balance < 0 ? `صرف من جيبه ${money(-c.balance)}` : `معه ${money(c.balance)}`}${c.waiting.length ? `، و${c.waiting.length === 1 ? 'فاتورة' : c.waiting.length + ' فواتير'} تنتظر الاعتماد` : ''}
        </p>
      </div>
      ${
        c.due
          ? /* HTML */ `<button class="go" data-act="returnspent" data-p="approve" data-v="${d.id}">
              تحويل ${moneyExact(c.due)}
            </button>`
          : ''
      }
    </div>
    <details class="slim">
      <summary>الحركات</summary>
      <ul class="items">
        ${c.moves.slice(0, MOVES).map(moveHtml).join('')}
      </ul>
    </details>
  </div>`;

export function renderCustody() {
  const people = state.drivers.filter((d) => hasCustody(d.id)).map((d) => ({ d, c: custodyOf(d.id) })),
    total = (f) => people.reduce((s, x) => s + f(x.c), 0),
    due = total((c) => c.due),
    waiting = total((c) => c.waiting.length);
  return /* HTML */ `<div class="top">
      <div class="in">
        <h1>عهد السواقين</h1>
        <div class="kpis">
          <div><span>معهم الآن</span><strong>${money(total((c) => c.balance))}</strong></div>
          <div class="${due ? 'x' : ''}"><span>للتحويل</span><strong>${money(due)}</strong></div>
          <div><span>تنتظر الاعتماد</span><strong>${waiting}</strong></div>
        </div>
      </div>
    </div>
    <div class="in">
      ${waiting ? '<p class="note"><a class="t" href="#costs">مراجعة الفواتير التي تنتظر الاعتماد</a></p>' : ''}
      <div class="two">
        ${people
          .sort((a, b) => b.c.due - a.c.due || a.c.balance - b.c.balance)
          .map(driverHtml)
          .join('')}
      </div>
      <section class="sec" data-p="approve">
        <h2>تسليم عهدة</h2>
        <div class="grid pair" style="margin-top:12px;align-items:end">
          <label
            >السواق<select id="g-driver">
              ${optionsHtml(
                activeDrivers().map((d) => [d.id, d.name]),
                state.gdriver || '',
              )}
            </select></label
          ><label
            >الحركة<select id="g-way">
              ${optionsHtml(
                [
                  ['1', 'أعطيته'],
                  ['-1', 'أعاد إلينا'],
                ],
                '1',
              )}
            </select></label
          ><label>المبلغ<input id="g-amount" inputmode="decimal" autocomplete="off" /></label
          ><button class="go" data-act="givecash">حفظ</button>
        </div>
      </section>
    </div>`;
}

/** Name of a driver, for messages. */
export const driverName = (id) => findDriver(id)?.name || '';
