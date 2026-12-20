/**
 * Lists and panels of consumable parts.
 */
import { WEAR_LEVELS } from '../config/constants.js';
import { PART_DEFS, PART_SPOTS, TYRE_PARTS } from '../config/vehicles.js';
import { findTrailer, findTruck, isTrailer, monthStats } from '../domain/fleet.js';
import {
  partUse,
  partsOf,
  remainingLabel,
  remainingText,
  timeUntilText,
  tyrePosition,
  tyreRemaining,
} from '../domain/parts.js';
import { fieldHtml, optionsHtml } from '../lib/dom.js';
import { escapeHtml, formatInt, money } from '../lib/format.js';
import { currentView, state } from '../state/store.js';

/** Numbered tyres seen from above, front of the truck at the top. */
export function tyreGridHtml(x) {
  const n = x.k === 'steer' ? 2 : 4,
    life = x.o.parts[x.k].life,
    sel = state.ty?.startsWith(x.o.id + x.k + ':') ? +state.ty.split(':')[1] : -1,
    y = x.ty[sel];
  let h = '';
  for (let a = 0; a < x.ty.length; a += n)
    h += `<div class="ax">${x.ty
      .slice(a, a + n)
      .map((q, j) => {
        const i = a + j,
          f = tyreRemaining(x, i) / life;
        return /* HTML */ `<button
          type="button"
          data-act="tyre"
          data-v="${x.o.id + x.k}:${i}"
          class="${f < 0.1 ? 'x' : f < 0.25 ? 'w' : ''}"
          aria-pressed="${sel === i}"
          aria-label="${tyrePosition(x.k, i)}${q.no ? '، رقم ' + escapeHtml(q.no) : ''}"
        >
          <i style="height:${Math.max(4, Math.min(100, f * 100))}%"></i>
        </button>`;
      })
      .join('')}</div>`;
  return `<div class="tyres"><div class="axs">${h}</div>${
    y
      ? /* HTML */ `<div class="tyi">
          <b>${tyrePosition(x.k, sel)}</b>
          <p class="soft">
            ${remainingText(
              {
                time: 0,
              },
              tyreRemaining(x, sel),
            ).replace(/^(?!تجاوز)/, 'بقي ')}،
            وقطع ${formatInt(x.o.odo - y.last)} كم
          </p>
          <div class="grid">
            <label
              >رقم الكفر<input
                id="ty-no"
                data-ty="${x.k}:${sel}"
                value="${escapeHtml(y.no)}"
                autocomplete="off" /></label
            ><label
              >تبديل مكانه مع<select id="ty-sw" data-ty="${x.k}:${sel}">
                ${optionsHtml(
                  [
                    ['', 'اختر المكان'],
                    ...TYRE_PARTS.filter((k) => x.o.parts[k]?.ty)
                      .flatMap((k) =>
                        x.o.parts[k].ty.map((q, i) => [
                          k + ':' + i,
                          (k === 'steer' ? 'الأمام، ' : k === 'drive' ? 'الدفع، ' : '') +
                            tyrePosition(k, i) +
                            (q.no ? ' (' + q.no + ')' : ''),
                        ]),
                      )
                      .filter(([v]) => v !== x.k + ':' + sel),
                  ],
                  '',
                )}
              </select></label
            >
          </div>
          <button data-act="tynew" data-v="${x.k}:${sel}">تم تركيب كفر جديد هنا</button>
        </div>`
      : /* HTML */ `<p class="soft">
          اضغط على أي كفر لمعرفة رقمه وما بقي من عمره. الأحمر اقترب موعد تغييره.
        </p>`
  }</div>`;
}

/** One part with its settings. */
export function partDetailHtml(x, use, mode) {
  const t = x.o;
  const after = x.rem - use,
    w = (v) => Math.max(0, Math.min(100, (v / x.life) * 100)),
    bad = use > 0 && after < 0 && x.rem >= 0,
    mk = monthStats(t).km,
    M = isTrailer(t);
  return /* HTML */ `<div class="part${state.part === x.k ? ' on' : ''}">
    <button class="hd" data-act="part" data-v="${x.k}">
      <b><span class="dot ${x.c}"></span>${x.n}</b
      ><span class="${x.c === 'x' ? 'bad' : ''}">${remainingLabel(x)}</span>
    </button>
    <div class="gauge">
      <i class="${x.c}" style="width:${x.q ? 0 : w(x.rem)}%"></i
      >${use > 0 && x.rem > 0 ? `<u style="inset-inline-start:${w(after)}%;width:${w(x.rem) - w(after)}%"></u>` : ''}
    </div>
    ${
      x.q && !mode
        ? /* HTML */ `<p style="margin-top:8px">لم يُسجَّل آخر تغيير. ما حالتها الآن تقريبًا؟</p>
            <div class="row" style="margin:8px 0">
              ${WEAR_LEVELS.slice(1)
                .map(([v, l]) => `<button type="button" data-act="wear" data-v="${x.k}:${v}">${l}</button>`)
                .join('')}
            </div>`
        : ''
    }
    <p class="soft">
      ${x.q ? 'إلى أن تسجّلها نعدّها جديدة، ولن يصلك تنبيه عنها.' : use > 0 ? `${after < 0 ? `<b class="bad">${bad ? 'ينتهي أثناء الرحلة، غيّره قبل الانطلاق' : 'بعد الرحلة: ' + remainingText(x, after)}</b>` : 'يبقى بعد الرحلة ' + remainingText(x, after)}${mode ? `، ونصيبها منه ${money((x.cost * use) / x.life)}` : ''}` : x.time || !mk ? `العمر الكامل ${x.time ? Math.round(x.life / 30) + ' شهر' : formatInt(x.life) + ' كم'}` : x.rem > 0 ? `يكفي بمعدل السير الحالي ${timeUntilText(x)}` : 'انتهى عمره، غيّره الآن'}
    </p>
    ${mode || !x.ty ? '' : tyreGridHtml(x)}${mode ? '' : /* HTML */ `<details${state.part === x.k ? ' open' : ''}><summary>${x.ty ? 'عمرها وتكلفتها، أو تسجيل تغييرها كلها' : 'تعديل أو تسجيل تغيير'}</summary><div class="grid" style="margin-top:6px">${x.time || x.ty ? '' : fieldHtml(`p-${x.k}-last`, M ? 'كيلومترات المقطورة عند آخر تغيير' : 'قراءة العداد عند آخر تغيير', t.parts[x.k].last, `data-p="${x.k}" data-k="last" inputmode="numeric"`)}${fieldHtml(`p-${x.k}-life`, x.time ? 'العمر بالشهور' : 'العمر بالكيلومترات', t.parts[x.k].life, `data-p="${x.k}" data-k="life" inputmode="numeric"`)}${fieldHtml(`p-${x.k}-cost`, 'تكلفة التغيير', t.parts[x.k].cost, `data-p="${x.k}" data-k="cost" inputmode="numeric"`)}</div><button style="margin-top:10px" data-act="fixed" data-v="${x.k}">${x.ty ? 'تم تغييرها كلها اليوم' : 'تم التغيير اليوم'}</button></details>`}
  </div>`;
}

/** First questions about a new vehicle. */
export function wearFormHtml(o) {
  const K = (isTrailer(o) ? ['trail', 'tbrake'] : ['oil', 'steer', 'drive', 'brake', 'batt']).filter(
    (k) => o.parts[k].q,
  );
  if (!o.unk || !K.length) return '';
  return /* HTML */ `<section class="sec" id="wearS">
    <h2>ما حالة ${escapeHtml(o.name)} الآن؟</h2>
    <p class="soft">أجب بما تعرفه، لنحسب موعد تغيير كل قطعة وننبهك إليه.</p>
    <form id="wf" data-v="${o.id}">
      <div class="grid" style="margin-top:14px">
        ${K.map((k) => (k === 'oil' ? /* HTML */ `<label>قراءة العداد عند آخر تغيير للزيت<input name="oil" inputmode="numeric" placeholder="مكتوبة على ملصق الزيت" /></label>` : `<label>${PART_DEFS[k][0].replace(/ \(\d+\)/, '')}<select name="${k}">${optionsHtml(WEAR_LEVELS, '')}</select></label>`)).join('')}
      </div>
      <div class="row" style="margin-top:14px">
        <button class="go">حفظ</button><button type="button" data-act="nowear" data-v="${o.id}">لاحقًا</button>
      </div>
    </form>
  </section>`;
}

/** One line of the priority list. */
export const partListItem = (x, use, big) => {
  const a = x.rem - use,
    w = (v) => Math.max(0, Math.min(100, (v / x.life) * 100)),
    fail = use > 0 && a < 0 && x.rem >= 0,
    c = fail ? 'x' : x.c;
  return /* HTML */ `<li class="pr ${c}${state.part === x.k ? ' on' : ''}">
    <button type="button" data-act="part" data-v="${x.k}">
      <span class="nm"
        ><b
          >${(isTrailer(x.o) && currentView === 'truck' ? x.n.replace(' المقطورة', '') : x.n).replace(/ \(\d+\)/, '')}</b
        >${isTrailer(x.o) && currentView === 'truck' ? ' <em>المقطورة</em>' : ''}</span
      ><span class="gauge"
        ><i class="${c}" style="width:${x.q ? 0 : Math.max(2, w(x.rem))}%"></i
        >${use > 0 && x.rem > 0 ? `<u style="inset-inline-start:${w(a)}%;width:${w(x.rem) - w(a)}%"></u>` : ''}</span
      ><span class="rm">${remainingLabel(x)}</span
      ><span class="wh"
        >${x.q ? 'سجّل حالتها' : fail ? 'ينتهي أثناء الرحلة' : x.rem < 0 ? 'غيّره الآن' : x.time && x.days <= 60 ? '' : timeUntilText(x)}</span
      ></button
    >${big && !x.q ? (x.ty ? /* HTML */ `<button type="button" class="dn" data-act="part" data-v="${x.k}">عرض الكفرات</button>` : /* HTML */ `<button type="button" class="dn" data-act="fixed" data-v="${x.k}">تم التغيير</button>`) : ''}
  </li>`;
};

/** Priority list: urgent first, the rest folded. */
export function partListHtml(P, km, on) {
  const U = (x) => (on ? partUse(x, km, state.calc.days) : 0),
    bad = (x) => x.c || (on && x.rem - U(x) < 0),
    A = [...P].sort((a, b) =>
      on ? (b.rem - U(b) < 0) - (a.rem - U(a) < 0) || a.days - b.days : a.days - b.days,
    );
  let N = A.filter(bad);
  const any = N.length;
  if (!any) N = A.slice(0, 3);
  const R = A.filter((x) => !N.includes(x)),
    open = state.rest || R.some((x) => x.k === state.part);
  return /* HTML */ `<section class="sec" id="plist">
    <h2>${any ? 'ابدأ بتغيير هذه' : P.every((x) => x.q) ? 'القطع' : 'لا شيء عاجل، وهذه الأقرب'}</h2>
    <p class="soft">مرتبة حسب الأقرب موعدًا، بمعدل سير الشاحنة الحالي.</p>
    <ul class="prs big">
      ${N.map((x) => partListItem(x, U(x), 1)).join('')}
    </ul>
    ${
      R.length
        ? /* HTML */ `<details class="rest" ${open ? ' open' : ''}>
            <summary>
              ${((u) => (u ? `بقية القطع (${R.length})، منها ${u} لم تُسجَّل حالتها` : `${any ? 'بقية القطع بحالة جيدة' : 'الباقي'}، ${R.length} ${R.length > 10 ? 'قطعة' : 'قطع'}`))(R.filter((x) => x.q).length)}
            </summary>
            <ul class="prs">
              ${R.map((x) => partListItem(x, U(x), 0)).join('')}
            </ul>
          </details>`
        : ''
    }
  </section>`;
}

/** Panel of the part chosen on the model. */
export function partPanelHtml(P, km, on) {
  const x = P.find((p) => p.k === state.part);
  if (!x) return '';
  const sib = P.filter((p) => PART_DEFS[p.k][3] === PART_DEFS[x.k][3]);
  return /* HTML */ `<div class="in">
    <div class="pnl">
      <div class="row" style="justify-content:space-between;flex-wrap:nowrap">
        <h2>${PART_SPOTS[PART_DEFS[x.k][3]]}</h2>
        <button type="button" data-act="part" data-v="${x.k}">إغلاق</button>
      </div>
      ${sib.length > 1 ? `<div class="sib">${sib.map((p) => /* HTML */ `<button type="button" data-act="pick" data-v="${p.k}" aria-pressed="${p === x}"><span class="dot ${p.c}"></span>${p.n}</button>`).join('')}</div>` : ''}${partDetailHtml(x, on ? partUse(x, km, state.calc.days) : 0, 0)}
    </div>
  </div>`;
}

/** What the calculator trip uses of each part. */
export function tripImpactHtml() {
  const c = state.calc,
    t = findTruck(c.truck) || state.trucks[0],
    km = c.km + c.empty;
  return partsOf(t, findTrailer(c.trailer))
    .sort(
      (a, b) =>
        TYRE_PARTS.includes(b.k) - TYRE_PARTS.includes(a.k) ||
        (a.rem - partUse(a, km, c.days)) / a.life - (b.rem - partUse(b, km, c.days)) / b.life,
    )
    .slice(0, 8)
    .map((x) => partDetailHtml(x, partUse(x, km, c.days), 1))
    .join('');
}
