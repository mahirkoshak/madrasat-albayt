/**
 * Profit of the company, and of every truck, trailer and trip.
 */
import { activeDrivers } from '../domain/drivers.js';
import { companyNet, findTrailer, findTruck, isTrailer, monthStats, pairName } from '../domain/fleet.js';
import {
  carrierCost,
  inLast30Days,
  isDelivered,
  tripExpenses,
  tripFixedShare,
  tripTotal,
} from '../domain/trips.js';
import { escapeHtml, formatInt, money, tripCountText } from '../lib/format.js';
import { state } from '../state/store.js';
import { truckThumb } from '../ui/vehicle.js';

const TRIPS_SHOWN = 6;

/** Cost parts of a vehicle: [key, label for a head, label for a trailer, colour]. */
const COSTS = [
  ['fuel', 'ديزل', 'ديزل', '#7a5620'],
  ['fix', 'صيانة وكفرات', 'صيانة وكفرات', '#c08a3e'],
  ['oth', 'رسوم ومصاريف', 'رسوم ومصاريف', '#e2cda6'],
  ['pay', 'نصيب السواق', 'نصيب السواق', '#4d7392'],
  ['fixed', 'استهلاك الرأس وتأمينه', 'استهلاك المقطورة ورسومها', '#6f7680'],
  ['pair', 'نصيب المقطورة', 'نصيب الرأس', '#aab1ba'],
];

/** One vehicle: result and bar, and the amounts when it is opened. */
function vehicleHtml(m, scale) {
  const trailer = isTrailer(m.t),
    parts = COSTS.filter(([k]) => m[k] > 0),
    overuse = m.t.norm && m.l100 > m.t.norm * 1.12;
  return /* HTML */ `<details class="tr">
    <summary>
      <div class="row">
        ${trailer ? truckThumb(0, m.t) : truckThumb(m.t, findTrailer(m.t.trailer))}
        <div style="margin-inline-end:auto">
          <h3>${escapeHtml(m.t.name)}</h3>
          <span class="soft"
            >${m.trips ? `${tripCountText(m.trips)}، ${formatInt(m.km)} كم` : 'لم تعمل'}</span
          >
        </div>
        <span class="net ${m.net < 0 ? 'bad' : 'good'}"
          >${m.net < 0 ? 'خسارة ' : 'ربح '}${money(Math.abs(m.net))}</span
        >
      </div>
      <div class="bar">
        <div>
          ${parts.map(([k, , , c]) => `<i style="width:${(m[k] / scale) * 100}%;background:${c}"></i>`).join('')}
        </div>
        <u style="inset-inline-start:${Math.min(99.5, (m.rev / scale) * 100)}%"></u>
      </div>
      ${overuse ? /* HTML */ `<p class="bad" style="margin-top:8px">تستهلك ${m.l100.toFixed(0)} لترًا لكل 100 كم، والمعتاد لها ${m.t.norm}.</p>` : ''}
    </summary>
    <table class="sums">
      <tbody>
        <tr>
          <td>الدخل</td>
          <td>${money(m.rev)}</td>
        </tr>
        ${parts.map(([k, head, trl, c]) => `<tr><td><i style="background:${c}"></i>${trailer ? trl : head}</td><td>− ${money(m[k])}</td></tr>`).join('')}
      </tbody>
    </table>
    ${overuse ? '<p class="soft">راجع فواتير الديزل أو حالة المحرك.</p>' : ''}
    <button data-act="${trailer ? 'openm' : 'open'}" data-v="${m.t.id}">صفحة ${escapeHtml(m.t.name)}</button>
  </details>`;
}

/** One trip with its result. */
const tripHtml = ({ r, spent, share, net }) =>
  /* HTML */ `<li>
    <button class="item" data-act="trip" data-v="${r.id}">
      <span
        ><b>${escapeHtml(r.from)} ← ${escapeHtml(r.to)}</b><br /><small
          >${escapeHtml(r.customer)}،
          ${r.ext ? escapeHtml(r.ext.name) + '، خارجية' : escapeHtml(pairName(findTruck(r.truck), findTrailer(r.trailer)))}${r.run ? '، مضمومة إلى ' + r.run : ''}${r.empty > r.km * 0.5 ? '، عادت فاضية' : ''}<br />${money(tripTotal(r))}
          − ${money(spent)} مصاريف − ${money(share)} أيام</small
        ></span
      ><b class="${net < 0 ? 'bad' : 'good'}">${money(net)}</b>
    </button>
  </li>`;

/** What is still missing for a true result. */
function missingHtml() {
  const missing = [
    state.trucks.some((t) => !t.buy) && '<a class="t" href="#fixed">سعر شراء الشاحنات</a>',
    activeDrivers().some((d) => !d.salary) && '<a class="t" href="#drivers">رواتب السواقين</a>',
  ].filter(Boolean);
  return missing.length
    ? `<p class="note"><b>الربح هنا أعلى من الحقيقي</b> لأنه ينقص ${missing.join(' و')}.</p>`
    : '';
}

const losingText = (n, all) =>
  `${n === 1 ? 'شاحنة واحدة تخسر' : n === 2 ? 'شاحنتان تخسران' : n + ' شاحنات تخسر'} من أصل ${all}`;

export function renderProfit() {
  const stats = (L) => L.map((t) => ({ t, ...monthStats(t) })).sort((a, b) => a.net - b.net),
    M = stats(state.trucks),
    TM = stats(state.trailers),
    net = companyNet(),
    losing = M.filter((m) => m.net < 0).length,
    scale = Math.max(1, ...[...M, ...TM].map((m) => Math.max(m.rev, m.rev - m.net))),
    R = state.trips
      .filter((r) => isDelivered(r) && inLast30Days(r.endAt))
      .map((r) => {
        const spent = tripExpenses(r.id) + carrierCost(r),
          share = tripFixedShare(r);
        return { r, spent, share, net: tripTotal(r) - spent - share };
      })
      .sort((a, b) => a.net - b.net),
    income = R.reduce((s, x) => s + tripTotal(x.r), 0),
    km = M.reduce((s, m) => s + m.km, 0),
    empty = km ? Math.round((M.reduce((s, m) => s + m.emp, 0) / km) * 100) : 0,
    salaries = activeDrivers().reduce((s, d) => s + d.salary, 0),
    idlePay = Math.max(0, salaries - M.reduce((s, m) => s + m.pay, 0)),
    shown = TRIPS_SHOWN + (state.pmore || 0) * 20;
  return /* HTML */ `<div class="top">
      <div class="in">
        <h1>
          ${losing ? losingText(losing, M.length) : state.trips.some(isDelivered) ? 'كل الشاحنات رابحة' : 'لا توجد رحلات مسلّمة بعد'}
        </h1>
        <div class="kpis">
          <div><span>الدخل</span><strong>${money(income)}</strong></div>
          <div><span>التكلفة</span><strong>${money(income - net)}</strong></div>
          <div class="${net < 0 ? 'x' : 'g'}"><span>الصافي</span><strong>${money(net)}</strong></div>
          <div><span>كيلومترات بلا حمولة</span><strong>${empty}%</strong></div>
        </div>
        <p class="soft">آخر 30 يومًا، دون ضريبة</p>
      </div>
    </div>
    <div class="in">
      ${missingHtml()}
      <section class="sec">
        <h2>كل شاحنة: دخلها مقابل تكلفتها</h2>
        <p class="soft">الخط هو الدخل. إذا تجاوزه الشريط فالشاحنة تخسر. اضغط الشاحنة لترى الأرقام.</p>
        <div class="bars">${M.map((m) => vehicleHtml(m, scale)).join('')}</div>
      </section>
      <section class="sec">
        <h2>ربح كل رحلة</h2>
        <p class="soft">الأقل ربحًا أولًا.</p>
        <ul class="items">
          ${R.slice(0, shown).map(tripHtml).join('') || '<li><p class="soft">لا توجد رحلات مسلّمة.</p></li>'}
        </ul>
        ${R.length > shown ? `<button class="wide" data-act="more" data-v="pmore">عرض المزيد (${R.length - shown})</button>` : ''}
      </section>
      <section class="sec">
        <details class="slim" data-more="ptrl" ${state.more?.ptrl ? 'open' : ''}>
          <summary>المقطورات: دخل رحلاتها مقابل تكلفتها</summary>
          <p class="soft">هذا دخل الشاحنات نفسه من زاوية المقطورة، فلا تجمع القسمين.</p>
          <div class="bars">${TM.map((m) => vehicleHtml(m, scale)).join('')}</div>
        </details>
        <details class="slim" data-more="phow" ${state.more?.phow ? 'open' : ''}>
          <summary>كيف نحسب الربح؟</summary>
          <p>
            السعر دون ضريبة، ناقص مصاريف الرحلة المسجلة، ناقص نصيب أيامها من راتب السواق وتكلفة الرأس
            والمقطورة. ربح الشاحنة في الشهر هو مجموع رحلاتها ناقص كل مصاريفها، ومنها الصيانة والكفرات،
            وتكلفتها الثابتة للشهر كاملًا ولو كانت متوقفة.
          </p>
          <p style="margin-top:8px">
            مجموع الرواتب ${money(salaries)} شهريًا، منها ${money(idlePay)} عن أيام بلا رحلات، وهي محسوبة في
            الصافي دون أن تُحمَّل على شاحنة معينة.
          </p>
          <label style="margin-top:10px;max-width:220px"
            >أيام العمل في الشهر<input id="cfgdays" inputmode="numeric" value="${state.cfg.days}"
          /></label>
        </details>
      </section>
    </div>`;
}
