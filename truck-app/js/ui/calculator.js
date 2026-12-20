/**
 * Result box of the price calculator.
 */
import { calculatePrice } from '../domain/costing.js';
import { pairName } from '../domain/fleet.js';
import { partsFailingOnTrip } from '../domain/parts.js';
import { escapeHtml, formatInt, money, moneyText } from '../lib/format.js';
import { state } from '../state/store.js';

/** Suggested price, profit or loss, and cost lines. */
export function calculatorResultHtml() {
  const c = state.calc,
    { t, m, P, tot, lit, ask, pr, emp } = calculatePrice(),
    mx = Math.max(...P.map((x) => x[1]), 1),
    r = Math.ceil(ask / 50) * 50,
    W = partsFailingOnTrip(t, m, c.km + c.empty, c.days);
  return /* HTML */ `<div class="verdict ${pr < 0 ? 'b' : ''}">
      <span
        >${c.price ? (pr < 0 ? 'بالسعر الحالي تخسر في الرحلة' : 'بالسعر الحالي تربح في الرحلة') : 'أقل سعر يغطي التكلفة'}</span
      ><strong>${money(c.price ? Math.abs(pr) : tot)}</strong
      ><span>التكلفة ${money(tot)}، والسعر المقترح ${money(r)} لتربح ${formatInt(c.margin)}%</span>
    </div>
    <div class="fig">
      <div><span class="soft">الذهاب</span><strong class="num">${formatInt(c.km)} كم</strong></div>
      <div><span class="soft">الرجوع فاضي</span><strong class="num">${formatInt(c.empty)} كم</strong></div>
      <div><span class="soft">الديزل</span><strong class="num">${formatInt(lit)} لتر</strong></div>
    </div>
    ${W.length ? /* HTML */ `<p class="bad" style="margin-top:14px"><b>قبل انطلاق ${escapeHtml(pairName(t, m))} غيّر: ${W.map((x) => x.n).join('، ')}.</b></p>` : ''}
    <div style="margin-top:14px">
      ${P.map(
        ([l, v]) =>
          /* HTML */ `<div class="cost">
            <span>${l}</span>
            <div><i style="width:${(v / mx) * 100}%"></i></div>
            ${money(v)}
          </div>`,
      ).join('')}
    </div>
    ${emp > 0 ? /* HTML */ `<p style="margin-top:16px">الرجوع فاضي يكلفك وحده ${money(emp)} من الديزل والكفرات والزيوت. أي حمولة عودة تزيد على هذا المبلغ ومصاريفها تحسّن الرحلة.</p>` : ''}<button
      class="go"
      style="margin-top:16px"
      data-act="toq"
      data-v="${r}"
    >
      إنشاء عرض سعر بـ ${moneyText(r)}
    </button>`;
}
