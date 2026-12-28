/**
 * Purchase price, insurance and fees.
 */
import { fixedMonthlyCost, isTrailer } from '../domain/fleet.js';
import { MONEY } from '../lib/dom.js';
import { escapeHtml, money } from '../lib/format.js';
import { state } from '../state/store.js';

/** Columns of the table. */
const FIELDS = {
  buy: 'سعر الشراء',
  resale: 'سعر البيع المتوقع',
  years: 'سنوات الاستخدام',
  ins: 'التأمين السنوي',
  permits: 'الرسوم السنوية',
};

export function renderFixedCosts() {
  return /* HTML */ `<div class="in">
    <section class="sec">
      <h1>التكلفة الثابتة</h1>
      <p class="soft">لا تضف قسط التمويل، حتى لا يُحسب مرتين.</p>
      <label style="margin-top:14px;max-width:340px"
        >كم يومًا في الشهر تكون الشاحنة على رحلة؟<input
          id="cfgdays"
          inputmode="numeric"
          value="${state.cfg.days}"
      /></label>
      <div class="scroll" style="overflow-x:auto;margin-top:12px">
        <table class="stack fixed">
          <thead>
            <tr>
              <th>الشاحنة</th>
              ${Object.values(FIELDS)
                .map((label) => `<th>${label}</th>`)
                .join('')}
              <th>الثابت شهريًا</th>
            </tr>
          </thead>
          <tbody>
            ${[...state.trucks, ...state.trailers]
              .map(
                (t) =>
                  `<tr><td><b>${escapeHtml(t.name)}</b></td>${Object.entries(FIELDS)
                    .map(([k, label]) =>
                      isTrailer(t) && k === 'ins'
                        ? `<td data-l="${label}" class="soft">لا ينطبق</td>`
                        : /* HTML */ `<td data-l="${label}">
                            <input
                              id="f-${t.id}-${k}"
                              data-fix="${t.id}"
                              data-k="${k}"
                              ${k === 'years' ? 'inputmode="decimal"' : MONEY}
                              value="${t[k]}"
                              aria-label="${label}، ${escapeHtml(t.name)}"
                            />
                          </td>`,
                    )
                    .join(
                      '',
                    )}<td data-l="الثابت شهريًا"><b id="fx-${t.id}">${money(fixedMonthlyCost(t))}</b></td></tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>
      <div class="row" style="margin-top:14px">
        <button data-act="addt">إضافة رأس</button><button data-act="addm">إضافة مقطورة</button>
      </div>
    </section>
  </div>`;
}
