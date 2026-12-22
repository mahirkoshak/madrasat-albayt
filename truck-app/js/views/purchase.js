/**
 * Before buying a truck or trailer: its price, what it can earn and when the money comes back.
 */
import { TRAILER_KINDS } from '../config/vehicles.js';
import {
  fleetPace,
  newPurchase,
  PURCHASE_KINDS,
  purchaseDefaults,
  purchaseWarnings,
  studyPurchase,
} from '../domain/purchase.js';
import { $, fieldHtml, optionsHtml } from '../lib/dom.js';
import { escapeHtml, formatInt, formatMonth, money, monthsText } from '../lib/format.js';
import { state } from '../state/store.js';

/** What to check before paying. */
const CHECKLIST = [
  'افحصها في مركز فحص مستقل: المحرك وناقل الحركة والشاصي والفرامل.',
  'طابق رقم الهيكل مع الاستمارة، وتأكد أنها غير مرهونة لجهة تمويل ولا عليها مخالفات.',
  'اقرأ تاريخ صنع الكفرات وعمق مداسها، واطلب سجل الصيانة وقارنه بالعداد.',
  'تأكد أن ارتفاع صحن الرأس يناسب المقطورة، وأن حمولتها تناسب بضاعتك.',
  'اسأل عن سعر التأمين وتوفر قطع الغيار قبل الاتفاق.',
  'اسأل محاسبك هل تسترد ضريبة القيمة المضافة. إن كنت تستردها فاكتب السعر دونها.',
];

const current = () => state.buy || newPurchase();

const chips = (act, list, value) =>
  `<div class="chips">${list
    .map(
      ([k, label]) =>
        `<button type="button" data-act="buyset" data-v="${act}:${k}" aria-pressed="${k === value}">${label}</button>`,
    )
    .join('')}</div>`;

const paybackText = (months) =>
  months === null ? 'لا يرجع' : months > 600 ? 'أكثر من 50 سنة' : monthsText(months);

/** Money still missing, month by month, until it is back. */
function chartHtml({ total, net, months, v }) {
  const life = Math.max(1, v.years) * 12,
    W = 600,
    H = 200,
    end = net * life - total,
    top = Math.max(end, total * 0.25),
    y = (value) => 12 + ((top - value) / (top + total)) * (H - 24),
    x = (month) => W - (month / life) * W, // time runs from right to left, like the text
    back = months !== null && months <= life;
  return /* HTML */ `<figure class="payback">
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
      <path
        class="lost"
        d="M${W} ${y(0)}L${W} ${y(-total)}L${x(back ? total / net : life)} ${y(back ? 0 : end)}L${x(back ? total / net : life)} ${y(0)}z"
      />
      ${back ? `<path class="won" d="M${x(total / net)} ${y(0)}L0 ${y(end)}L0 ${y(0)}z" />` : ''}
      <path class="zero" d="M0 ${y(0)}H${W}" />
      <path class="line" d="M${W} ${y(-total)}L0 ${y(end)}" />
    </svg>
    ${back ? `<b class="mark" style="right:${Math.min(80, Math.max(12, (total / net / life) * 100))}%;top:${(y(0) / H) * 100}%">يرجع هنا</b>` : ''}
    <figcaption>
      <span>اليوم<br /><b class="bad">ثمنها كاملًا ${money(total)}</b></span
      ><span
        >بعد ${monthsText(life)}<br /><b class="${end < 0 ? 'bad' : 'good'}"
          >${end < 0 ? 'ينقص' : 'زاد لك'} ${money(Math.abs(end))}</b
        ></span
      >
    </figcaption>
  </figure>`;
}

/** Everything that changes while typing. */
export function purchaseResultHtml() {
  const p = current(),
    s = studyPurchase(p);
  if (!s)
    return `<div class="verdict"><span>اكتب السعر وعدد الرحلات وسعر الرحلة، ويظهر لك هنا متى يرجع رأس المال وكم تربح.</span></div>`;
  const { v } = s,
    line = ([label, amount, plus]) =>
      `<div class="sumline"><span>${label}</span><b class="${plus ? 'good' : ''}">${plus ? '' : '− '}${money(amount)}</b></div>`;
  return /* HTML */ `<div class="verdict ${s.months === null || s.profit < 0 ? 'b' : ''}">
      <span>${s.months === null ? 'رأس المال' : 'يرجع رأس المال بعد'}</span
      ><strong>${paybackText(s.months)}</strong
      ><span
        >${
          s.months === null || s.months > 600
            ? `تخسر ${money(Math.abs(s.profit))} في الشهر`
            : `أي في ${formatMonth(s.months)} إذا بدأت العمل هذا الشهر`
        }</span
      >
    </div>
    <div class="fig">
      <div>
        <span class="soft">يدخل لك شهريًا</span
        ><strong class="num ${s.net < 0 ? 'bad' : ''}">${money(s.net)}</strong>
      </div>
      <div>
        <span class="soft">الربح الحقيقي شهريًا</span
        ><strong class="num ${s.profit < 0 ? 'bad' : ''}">${money(s.profit)}</strong>
      </div>
      <div>
        <span class="soft">العائد في السنة</span
        ><strong class="num ${s.profit < 0 ? 'bad' : ''}">${formatInt(s.yearly * 100)}%</strong>
      </div>
    </div>
    <p class="soft">الربح الحقيقي هو ما يدخل لك بعد خصم نقص قيمتها كل شهر.</p>
    ${purchaseWarnings(p, s)
      .map(([bad, text]) => `<p class="hint ${bad ? 'warn' : ''}">${escapeHtml(text)}</p>`)
      .join('')}
    ${chartHtml(s)}
    <h3>قبل أن تتفق على السعر</h3>
    <dl class="nego">
      <dt>أعلى سعر يناسبك ليرجع رأس المال خلال ${monthsText(Math.round(v.goal * 12))}</dt>
      <dd>${s.bestPrice ? money(s.bestPrice) : 'لا يوجد'}</dd>
      <dt>أقل عدد رحلات في الشهر حتى لا تخسر</dt>
      <dd>${s.leastTrips ?? 'لا يوجد'}</dd>
      <dt>أقل سعر للرحلة حتى لا تخسر</dt>
      <dd>${money(s.leastRate)}</dd>
      ${s.financing ? `<dt>زيادة التقسيط على السعر</dt><dd>${money(s.financing)}</dd>` : ''}
      ${s.afterInstalment === null ? '' : `<dt>يبقى لك كل شهر بعد القسط</dt><dd class="${s.afterInstalment < 0 ? 'bad' : ''}">${money(s.afterInstalment)}</dd>`}
      <dt>ربحك كله بعد ${monthsText(Math.max(1, v.years) * 12)} وبيعها</dt>
      <dd class="${s.lifetime < 0 ? 'bad' : ''}">${money(s.lifetime)}</dd>
    </dl>
    <h3>ماذا لو تغيرت الأرقام؟</h3>
    <div class="ifs">
      ${s.scenarios
        .map(
          (x) =>
            /* HTML */ `<div>
              <span>${x.label}</span><b class="${x.months === null ? 'bad' : ''}">${paybackText(x.months)}</b
              ><small class="${x.net < 0 ? 'bad' : ''}">${money(x.net)} شهريًا</small>
            </div>`,
        )
        .join('')}
    </div>
    <details class="slim">
      <summary>كيف حُسب الشهر؟</summary>
      ${[
        [`${formatInt(v.trips * 10) / 10} رحلات بـ ${money(v.rate)}`, s.income, 1],
        ['ديزل', s.fuel * v.trips],
        ['كفرات وزيوت وقطع', s.wear * v.trips],
        ['رسوم الطريق ومصروف السواق', v.fees * v.trips],
        ['راتب السواق', v.salary],
        ['التأمين والرسوم', (v.ins + v.permits) / 12],
        ['احتياطي الأعطال', v.reserve],
      ]
        .filter((x) => x[1])
        .map(line)
        .join('')}
      <div class="sumline"><b>يدخل لك</b><b>${money(s.net)}</b></div>
      ${line(['نقص قيمتها', s.loss])}
      <div class="sumline"><b>الربح الحقيقي</b><b>${money(s.profit)}</b></div>
    </details>
    <div class="row" style="margin-top:18px">
      <button class="go" data-act="buysave">${p.id ? 'حفظ التعديل' : 'حفظ للمقارنة'}</button>
      ${p.kind === 'trailer' ? '' : '<button data-act="bought" data-v="t">اشتريته، أضف الرأس</button>'}${p.kind === 'head' ? '' : '<button data-act="bought" data-v="m">اشتريتها، أضف المقطورة</button>'}
    </div>`;
}

/** Studies kept to compare, the fastest to pay back first. */
function savedHtml() {
  const list = (state.buys || [])
    .map((p) => ({ p, s: studyPurchase(p) }))
    .sort((a, b) => (a.s?.months ?? 1e9) - (b.s?.months ?? 1e9));
  if (!list.length) return '';
  return /* HTML */ `<section class="sec">
    <h2>العروض المحفوظة</h2>
    ${list
      .map(
        ({ p, s }, i) =>
          /* HTML */ `<div class="line offer">
            <button type="button" class="hit" data-act="buyopen" data-v="${p.id}">
              <span
                ><b>${escapeHtml(p.name)}</b>
                ${i === 0 && list.length > 1 && s?.months ? '<span class="tag e">الأسرع</span>' : ''}<br /><span
                  class="soft"
                  >${s ? `${money(s.cost)}، يرجع رأس المال بعد ${paybackText(s.months)}، والربح ${money(s.profit)} شهريًا` : 'ناقص'}</span
                ></span
              >
            </button>
            <button
              type="button"
              class="no"
              data-act="buydel"
              data-v="${p.id}"
              aria-label="حذف ${escapeHtml(p.name)}"
            >
              حذف
            </button>
          </div>`,
      )
      .join('')}
  </section>`;
}

export function renderPurchase() {
  const p = current(),
    defaults = purchaseDefaults(p),
    pace = fleetPace(p.kind === 'head' ? '' : p.type),
    f = (k, label, extra = '') =>
      fieldHtml(
        'by-' + k,
        label,
        p[k] ?? defaults[k] ?? '',
        `inputmode="decimal" autocomplete="off" ${extra}`,
      ),
    both = p.kind === 'both',
    trailerOnly = p.kind === 'trailer';
  return /* HTML */ `<div class="in">
    <section class="sec">
      <div class="row" style="justify-content:space-between">
        <h1>هل أشتريها؟</h1>
        ${p.id || p.price ? '<button data-act="buynew">دراسة جديدة</button>' : ''}
      </div>
      <p class="soft">اكتب السعر وما تتوقعه من العمل، وترى متى يرجع رأس المال وكم تربح.</p>
      <div class="two" style="margin-top:18px">
        <form id="byf">
          ${chips('kind', Object.entries(PURCHASE_KINDS), p.kind)}
          <div class="grid pair" style="margin-top:14px">
            ${
              p.kind === 'head'
                ? ''
                : `<label>نوع المقطورة<select id="by-type">${optionsHtml(
                    Object.keys(TRAILER_KINDS).map((k) => [k, k]),
                    p.type,
                  )}</select></label>`
            }${f('price', both ? 'سعر الرأس' : 'السعر')}${both ? f('price2', 'سعر المقطورة') : ''}
          </div>
          <h3>العمل المتوقع</h3>
          <div class="grid pair">
            ${f('trips', trailerOnly ? 'الرحلات الزائدة في الشهر' : 'الرحلات في الشهر')}${f('rate', 'سعر الرحلة دون ضريبة')}
          </div>
          <p class="soft" style="margin-top:8px">
            ${
              pace
                ? `في رحلاتك: ${Math.round(pace.trips * 10) / 10} في الشهر للشاحنة الواحدة، ومتوسط الرحلة ${money(pace.rate)}.`
                : 'لا توجد رحلات كافية لحساب المعتاد لديك، فاكتب ما تتوقعه.'
            }
          </p>
          <h3>الدفع</h3>
          ${chips(
            'pay',
            [
              ['cash', 'نقدًا'],
              ['inst', 'أقساط'],
            ],
            p.pay,
          )}
          ${
            p.pay === 'inst'
              ? `<div class="grid pair" style="margin-top:14px">${f('down', 'الدفعة الأولى')}${f('inst', 'القسط الشهري')}${f('months', 'عدد الأشهر')}${f('last', 'الدفعة الأخيرة')}</div>`
              : ''
          }
          <details class="slim" data-more="buy" ${state.more?.buy ? 'open' : ''}>
            <summary>المسافات والمصاريف وسنوات الاستخدام</summary>
            <p class="soft">عبأناها من متوسطات شاحناتك ورحلاتك، فعدّل ما يختلف.</p>
            <div class="grid pair" style="margin-top:10px">
              ${f('km', 'كيلومترات الرحلة بالحمولة')}${f('empty', 'كيلومترات الرجوع فاضي')}${f('days', 'أيام الرحلة كاملة')}${f('l100', 'لتر لكل 100 كم')}${f('diesel', 'سعر لتر الديزل')}${f('wear', 'كفرات وصيانة لكل كم')}${f('fees', 'رسوم ومصروف السواق للرحلة')}${f('salary', trailerOnly ? 'راتب سواق إضافي إن لزم' : 'راتب السواق')}${f('ins', 'التأمين السنوي')}${f('permits', 'الرسوم السنوية')}${f('reserve', 'احتياطي أعطال شهري')}${f('setup', 'فحص ونقل ملكية وتجهيز')}${f('years', 'سنوات الاستخدام')}${f('resale', 'سعر بيعها بعد ذلك')}${trailerOnly ? '' : f('made', 'سنة الصنع (للمستعمل)')}${f('goal', 'تريد رأس مالك خلال كم سنة؟')}
            </div>
            <p class="soft" style="margin-top:10px">المستعملة تتعطل أكثر، فضع لها احتياطيًا شهريًا.</p>
          </details>
        </form>
        <div id="byo" aria-live="polite">${purchaseResultHtml()}</div>
      </div>
    </section>
    ${savedHtml()}
    <section class="sec">
      <details class="slim">
        <summary>ما الذي تفحصه قبل الدفع؟</summary>
        <ul class="checks">
          ${CHECKLIST.map((x) => `<li>${x}</li>`).join('')}
          <li>
            الحد النظامي لعمر الشاحنة في نقل البضائع 20 سنة من الصنع، ورفعته هيئة النقل مؤقتًا إلى 22 سنة حتى
            26 مارس 2027. والمستوردة لا يزيد عمرها على 5 سنوات. راجع
            <a class="t" target="_blank" rel="noopener" href="https://www.tga.gov.sa">الهيئة العامة للنقل</a>
            قبل الشراء.
          </li>
        </ul>
      </details>
    </section>
  </div>`;
}

/** Show the new result without touching the field that is being typed in. */
export const updatePurchase = () => {
  const open = $('#byo details')?.open,
    resale = $('#by-resale');
  if (current().resale === undefined) resale.value = purchaseDefaults(current()).resale; // follows the price
  $('#byo').innerHTML = purchaseResultHtml();
  if (open) $('#byo details').open = true;
};
