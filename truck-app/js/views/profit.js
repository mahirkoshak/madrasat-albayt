/**
 * Profit per truck, trailer and trip.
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
import { escapeHtml, formatInt, money } from '../lib/format.js';
import { state } from '../state/store.js';
import { truckThumb } from '../ui/vehicle.js';

export function renderProfit() {
  const M = state.trucks
      .map((t) => ({
        t,
        ...monthStats(t),
      }))
      .sort((a, b) => a.net - b.net),
    TM = state.trailers
      .map((t) => ({
        t,
        ...monthStats(t),
      }))
      .sort((a, b) => a.net - b.net),
    net = companyNet(),
    loss = M.filter((m) => m.net < 0);
  const mx = Math.max(1, ...[...M, ...TM].map((m) => Math.max(m.rev, m.rev - m.net))),
    C = [
      ['fuel', 'ديزل', '#7a5620'],
      ['fix', 'صيانة وكفرات', '#c08a3e'],
      ['oth', 'رسوم ومصاريف', '#e2cda6'],
      ['pay', 'نصيب السواق', '#4d7392'],
      ['fixed', 'استهلاك الرأس وتأمينه', '#6f7680'],
      ['pair', 'نصيب المقطورة', '#aab1ba'],
    ],
    CM = C.map((x) =>
      x[0] === 'fixed'
        ? ['fixed', 'استهلاك المقطورة ورسومها', x[2]]
        : x[0] === 'pair'
          ? ['pair', 'نصيب الرأس', x[2]]
          : x,
    );
  const bars = (L, C) =>
    L.map(
      (m) =>
        /* HTML */ `<div class="tr">
          <div class="row">
            ${isTrailer(m.t) ? truckThumb(0, m.t) : truckThumb(m.t, findTrailer(m.t.trailer))}
            <div style="margin-inline-end:auto">
              <h3>${escapeHtml(m.t.name)}</h3>
              <span class="soft"
                >${!m.trips ? 'لم تعمل' : m.trips === 1 ? 'رحلة واحدة' : m.trips === 2 ? 'رحلتان' : m.trips + (m.trips > 10 ? ' رحلة' : ' رحلات')}،
                ${formatInt(m.km)} كم</span
              >
            </div>
            <span class="net ${m.net < 0 ? 'bad' : 'good'}"
              >${m.net < 0 ? 'خسارة ' : 'ربح '}${money(Math.abs(m.net))}</span
            >
          </div>
          <div class="bar">
            <div>
              ${C.map(([k, , c]) => `<i style="width:${(m[k] / mx) * 100}%;background:${c}"></i>`).join('')}
            </div>
            <u style="inset-inline-start:${Math.min(99.5, (m.rev / mx) * 100)}%"></u>
          </div>
          <div class="keys">
            <span>الدخل ${money(m.rev)}</span
            >${C.map(([k, l, c]) => `<span><b style="background:${c}"></b>${l} ${money(m[k])}</span>`).join('')}
          </div>
          ${m.t.norm && m.l100 > m.t.norm * 1.12 ? /* HTML */ `<p class="bad" style="margin-top:8px">تستهلك ${m.l100.toFixed(0)} لترًا لكل 100 كم، والمعتاد لها ${m.t.norm}. راجع فواتير الديزل أو حالة المحرك.</p>` : ''}
        </div>`,
    ).join('');
  const R = state.trips
    .filter((r) => isDelivered(r) && inLast30Days(r.endAt))
    .map((r) => {
      const d = tripExpenses(r.id),
        f = tripFixedShare(r);
      return {
        r,
        d: d + carrierCost(r),
        f,
        p: tripTotal(r) - d - carrierCost(r) - f,
      };
    })
    .sort((a, b) => a.p - b.p);
  const km = M.reduce((s, m) => s + m.km, 0),
    emp = M.reduce((s, m) => s + m.emp, 0);
  return /* HTML */ `<div class="top">
      <div class="in">
        <h1>
          ${loss.length ? `${loss.length === 1 ? 'شاحنة واحدة تخسر' : loss.length === 2 ? 'شاحنتان تخسران' : loss.length + ' شاحنات تخسر'} من أصل ${M.length}` : state.trips.some(isDelivered) ? 'كل الشاحنات رابحة' : 'لا توجد رحلات مسلّمة بعد'}
        </h1>
        <p class="soft" style="font-size:17px">
          الصافي لآخر 30 يومًا ${money(net)}، و${km ? Math.round((emp / km) * 100) : 0}% من الكيلومترات قُطعت
          دون حمولة
        </p>
      </div>
    </div>
    <div class="in">
      ${state.trucks.some((t) => !t.buy) || activeDrivers().some((d) => !d.salary) ? /* HTML */ `<p class="note"><b>الربح هنا أعلى من الحقيقي</b> لأنه ينقص ${[state.trucks.some((t) => !t.buy) && '<a class="t" href="#fixed">سعر شراء الشاحنات</a>', activeDrivers().some((d) => !d.salary) && '<a class="t" href="#drivers">رواتب السواقين</a>'].filter(Boolean).join(' و')}.</p>` : ''}
      <section class="sec">
        <h2>كيف نحسب الربح؟</h2>
        <p>
          السعر دون ضريبة، ناقص مصاريف الرحلة المسجلة (ديزل ورسوم وغيرها)، ناقص نصيب أيامها من راتب السواق
          وتكلفة الرأس والمقطورة.
        </p>
        <p class="soft" style="margin-top:6px">
          ربح الشاحنة في الشهر هو مجموع رحلاتها ناقص كل مصاريفها، ومنها الصيانة والكفرات، وتكلفتها الثابتة
          للشهر كاملًا ولو كانت متوقفة. لرؤية الأرقام افتح أي رحلة واضغط «كيف حُسب؟».
        </p>
      </section>
      <section class="sec">
        <h2>كل شاحنة: دخلها مقابل تكلفتها</h2>
        <p class="soft">الخط الأسود هو الدخل. إذا تجاوزه الشريط فالشاحنة تخسر.</p>
        ${(() => {
          const a = activeDrivers().reduce((s, d) => s + d.salary, 0),
            i = Math.max(0, a - M.reduce((s, m) => s + m.pay, 0));
          return /* HTML */ `<p class="soft">
            يُحسب راتب السواق على الشاحنة التي قادها بعدد أيام الرحلة. مجموع الرواتب ${money(a)} شهريًا، منها
            ${money(i)} عن أيام بلا رحلات، وهي محسوبة في الصافي أعلاه دون أن تُحمَّل على شاحنة معينة.
          </p>`;
        })()}
        <div class="bars">${bars(M, C)}</div>
      </section>
      <section class="sec">
        <h2>كل مقطورة: دخل رحلاتها مقابل تكلفتها</h2>
        <p class="soft">
          هذا دخل الشاحنات نفسه من زاوية المقطورة، فلا تجمع القسمين. تظهر هنا المقطورات التي لا تعمل.
        </p>
        <div class="bars">${bars(TM, CM)}</div>
      </section>
      <section class="sec">
        <h2>ربح كل رحلة</h2>
        <p class="soft">
          نصيب الأيام هو راتب السواق والاستهلاك والتأمين مقسومةً على
          <input
            id="cfgdays"
            inputmode="numeric"
            value="${state.cfg.days}"
            aria-label="أيام العمل في الشهر"
            style="width:64px;min-height:38px;padding:2px 8px;display:inline-block;text-align:center"
          />
          يوم عمل في الشهر.
        </p>
        <table class="stack" style="margin-top:12px">
          <thead>
            <tr>
              <th>الرحلة</th>
              <th>السعر</th>
              <th>مصاريفها</th>
              <th>نصيب الأيام</th>
              <th>الصافي</th>
            </tr>
          </thead>
          <tbody>
            ${R.map(
              (x) =>
                /* HTML */ `<tr>
                  <td data-l="الرحلة">
                    <span
                      >${escapeHtml(x.r.from)} ← ${escapeHtml(x.r.to)}<br /><span class="soft"
                        >${escapeHtml(x.r.customer)}،
                        ${x.r.ext ? escapeHtml(x.r.ext.name) + '، خارجية' : escapeHtml(pairName(findTruck(x.r.truck), findTrailer(x.r.trailer)))}${x.r.run ? '، مضمومة إلى ' + x.r.run : ''}${x.r.empty > x.r.km * 0.5 ? '، عادت فاضية' : ''}</span
                      ></span
                    >
                  </td>
                  <td data-l="السعر">${money(tripTotal(x.r))}</td>
                  <td data-l="مصاريفها">${money(x.d)}</td>
                  <td data-l="نصيب الأيام">${money(x.f)}</td>
                  <td data-l="الصافي"><b class="${x.p < 0 ? 'bad' : 'good'}">${money(x.p)}</b></td>
                </tr>`,
            ).join('')}
          </tbody>
        </table>
      </section>
    </div>`;
}
