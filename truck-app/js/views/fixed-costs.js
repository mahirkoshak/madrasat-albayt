/**
 * Purchase price, insurance and fees.
 */
import { fixedMonthlyCost, isTrailer } from '../domain/fleet.js';
import { escapeHtml, money } from '../lib/format.js';
import { state } from '../state/store.js';

export function renderFixedCosts() {
  return /* HTML */ `<div class="in">
    <section class="sec">
      <h1>التكلفة الثابتة</h1>
      <p class="soft">
        تدخل هذه الأرقام في حساب الربح. الاستهلاك هو سعر الشراء ناقص سعر البيع المتوقع، مقسومًا على سنوات
        الاستخدام. التأمين على الرأس فقط، ورواتب السواقين في <a class="t" href="#drivers">صفحة السواقين</a>.
        لا تضف إليه قسط التمويل حتى لا يُحسب مرتين.
      </p>
      <div class="scroll" style="overflow-x:auto;margin-top:12px">
        <table style="min-width:860px">
          <thead>
            <tr>
              <th>الشاحنة</th>
              <th>سعر الشراء</th>
              <th>سعر البيع المتوقع</th>
              <th>سنوات الاستخدام</th>
              <th>التأمين السنوي</th>
              <th>الرسوم السنوية</th>
              <th>الثابت شهريًا</th>
            </tr>
          </thead>
          <tbody>
            ${[...state.trucks, ...state.trailers].map((t) => `<tr><td>${escapeHtml(t.name)}</td>${['buy', 'resale', 'years', 'ins', 'permits'].map((k) => (isTrailer(t) && k === 'ins' ? '<td class="soft">لا ينطبق</td>' : /* HTML */ `<td><input id="f-${t.id}-${k}" data-fix="${t.id}" data-k="${k}" inputmode="decimal" value="${t[k]}" aria-label="${k}" /></td>`)).join('')}<td><b id="fx-${t.id}">${money(fixedMonthlyCost(t))}</b></td></tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="row" style="margin-top:14px">
        <button data-act="addt">إضافة رأس</button><button data-act="addm">إضافة مقطورة</button>
      </div>
    </section>
  </div>`;
}
