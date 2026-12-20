/**
 * Blocks of the driver file, wizard and comparison.
 */
import { DRIVER_DOCS, TRIP_STATUS } from '../config/constants.js';
import {
  activeDrivers,
  compareTrip,
  driverStats,
  driverTrips,
  findDriver,
  inSelectedPeriod,
  tripKm,
  tripLitresRecorded,
} from '../domain/drivers.js';
import { findTruck } from '../domain/fleet.js';
import { isDelivered, tripExpenses } from '../domain/trips.js';
import { optionsHtml } from '../lib/dom.js';
import { escapeHtml, formatDate, formatInt, hijriText, money, tripCountText } from '../lib/format.js';
import { normalizePhone } from '../lib/phone.js';
import { pictureThumbHtml } from '../lib/pictures.js';
import { state } from '../state/store.js';

/** Help under a wizard field. */
export function wizardHint(k, v) {
  if (k.endsWith('.exp') || k === 'start' || k === 'end') return v ? hijriText(v) : '';
  if (k === 'phone' || k === 'sos')
    return !v
      ? ''
      : normalizePhone(v)
        ? ''
        : 'الرقم غير مكتمل. مثال: 0512345678، أو برمز الدولة لغير السعودي';
  if (k === 'docs.iqama.no')
    return !v || /^[12]\d{9}$/.test(String(v).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      ? ''
      : 'الرقم عادةً 10 خانات تبدأ بـ 2، أو بـ 1 للسعودي';
  return '';
}

/** Wizard input. */
export const wizardField = (k, l, x = '') => {
  const a = k.split('.'),
    v = (a.length > 1 ? state.dw.d.docs[a[1]] : state.dw.d)[a[a.length - 1]],
    id = 'dw-' + a.slice(-2).join('-');
  return /* HTML */ `<label
    >${l}<input
      id="${id}"
      data-dw="${k}"
      value="${escapeHtml(v)}"
      autocomplete="off"
      aria-describedby="h-${id}"
      ${x}
    /><span class="soft" id="h-${id}">${wizardHint(k, v)}</span></label
  >`;
};

/** One document in the wizard. */
export const wizardDocument = (k, why) => {
  const l = DRIVER_DOCS[k][0],
    p = state.dw.d.docs[k].pic;
  return /* HTML */ `<section class="dd">
    <h2>${l}</h2>
    ${why ? `<p class="soft">${why}</p>` : ''}
    <div class="grid">
      ${wizardField(`docs.${k}.no`, DRIVER_DOCS[k][1], k === 'pass' || k === 'med' ? '' : 'inputmode="numeric"')}${wizardField(`docs.${k}.exp`, 'تاريخ الانتهاء (ميلادي)', 'type="date"')}
      <div class="row">
        ${pictureThumbHtml(p, l)}<label class="file"
          >${p ? 'تغيير الصورة' : 'إضافة صورة'}<input
            type="file"
            id="dwp-${k}"
            accept="image/*"
            data-dwp="${k}" /></label
        >${p ? /* HTML */ `<button type="button" class="no" data-act="dwnop" data-v="${k}">حذف الصورة</button>` : ''}
      </div>
    </div>
  </section>`;
};

/** Result of compareTrip as text. */
export const comparisonText = (c) =>
  !c
    ? '<span class="soft">لا رحلة لغيره على هذا الطريق</span>'
    : Math.abs(c.p) < 4
      ? 'مثل غيره'
      : `<span class="${c.p > 10 ? 'bad' : c.p < -3 ? 'good' : ''}">${c.v > 0 ? 'أكثر' : 'أقل'} من غيره بـ ${money(Math.abs(c.v))}</span>`;

/** Period list. */
export const periodField = () =>
  `<label>الفترة<select id="dp">${optionsHtml(
    [
      ['all', 'كل الفترات'],
      ['30', 'آخر 30 يومًا'],
    ],
    state.dp || 'all',
  )}</select></label>`;

/** Summary, trips and expenses of a driver. */
export function driverActivityHtml(d, tab) {
  const s = driverStats(d),
    L = driverTrips(d)
      .filter((r) => !isDelivered(r) || inSelectedPeriod(r.endAt))
      .sort((a, b) => (b.endAt || 9e15) - (a.endAt || 9e15)),
    K = {};
  for (const e of s.X) K[e.kind] = (K[e.kind] || 0) + e.amount;
  const ks = Object.entries(K).sort((a, b) => b[1] - a[1]),
    mx = ks[0]?.[1] || 1,
    big = state.dmore === d.id,
    X = [...s.X].sort((a, b) => b.at - a.at);
  return /* HTML */ `<section class="sec">
      <div class="row" style="justify-content:space-between">
        <h2>ملخص عمله</h2>
        ${periodField()}
      </div>
      <dl class="kv">
        <div>
          <dt>رحلات مسلّمة</dt>
          <dd>${s.R.length}</dd>
        </div>
        <div>
          <dt>الكيلومترات</dt>
          <dd>${formatInt(s.km)}</dd>
        </div>
        <div>
          <dt>صرفه</dt>
          <dd>${money(s.all)}</dd>
        </div>
        <div>
          <dt>صرفه لكل 100 كم دون الرسوم</dt>
          <dd>${s.per === null ? '—' : money(s.per)}</dd>
        </div>
        <div>
          <dt>ديزل لكل 100 كم</dt>
          <dd class="${s.l100 > s.norm * 1.12 ? 'bad' : ''}">
            ${s.l100 === null ? '—' : `${s.l100.toFixed(1)} لتر`}
          </dd>
          ${s.l100 ? `<span class="soft">المعتاد لشاحناته ${s.norm.toFixed(1)}</span>` : ''}
        </div>
        <div>
          <dt>صافي رحلاته</dt>
          <dd class="${s.net < 0 ? 'bad' : 'good'}">${money(s.net)}</dd>
        </div>
        <div>
          <dt>وصل متأخرًا</dt>
          <dd>${s.late ? tripCountText(s.late) : 'لا يوجد'}</dd>
        </div>
        <div>
          <dt>نقص أو تلف</dt>
          <dd class="${s.bad ? 'bad' : ''}">${s.bad ? tripCountText(s.bad) : 'لا يوجد'}</dd>
        </div>
      </dl>
    </section>
    ${
      tab === 'exp'
        ? ''
        : /* HTML */ `<section class="sec">
            <h2>كل رحلاته</h2>
            <p class="soft">المقارنة بمتوسط صرف السواقين الآخرين لكل كيلومتر على الطريق نفسه.</p>
            ${
              L.length
                ? /* HTML */ `<table class="stack" style="margin-top:12px">
                    <thead>
                      <tr>
                        <th>الرحلة</th>
                        <th>الشاحنة</th>
                        <th>المسافة</th>
                        <th>صرفها</th>
                        <th>الديزل لكل 100 كم</th>
                        <th>مقارنة بغيره</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${L.map((r) => {
                        const l = tripLitresRecorded(r),
                          q = l && isDelivered(r) ? (l / tripKm(r)) * 100 : 0,
                          m = findTruck(r.truck)?.norm;
                        return /* HTML */ `<tr>
                          <td data-l="الرحلة">
                            <span
                              ><a class="t" href="#trips" data-act="trip" data-v="${r.id}"
                                >${escapeHtml(r.from)} ← ${escapeHtml(r.to)}</a
                              ><br /><span class="soft"
                                >${isDelivered(r) ? r.id + '، ' + formatDate(r.endAt) : r.id + '، ' + TRIP_STATUS[r.status]}</span
                              ></span
                            >
                          </td>
                          <td data-l="الشاحنة">${escapeHtml(findTruck(r.truck)?.name || '—')}</td>
                          <td data-l="المسافة">${formatInt(tripKm(r))} كم</td>
                          <td data-l="صرفها">
                            ${tripExpenses(r.id) ? money(tripExpenses(r.id)) : '<span class="soft">لم يُسجَّل</span>'}
                          </td>
                          <td data-l="ديزل/100 كم">
                            ${q ? `<span class="${m && q > m * 1.12 ? 'bad' : ''}">${q.toFixed(1)} لتر</span>` : '—'}
                          </td>
                          <td data-l="مقارنة بغيره">
                            ${isDelivered(r) ? (tripExpenses(r.id) ? comparisonText(compareTrip(r)) : '—') : '<span class="soft">بعد التسليم</span>'}
                          </td>
                        </tr>`;
                      }).join('')}
                    </tbody>
                  </table>`
                : '<p class="soft" style="margin-top:10px">لم يقد أي رحلة بعد.</p>'
            }
          </section>`
    }${
      tab !== 'exp'
        ? ''
        : /* HTML */ `<section class="sec">
            <div class="row" style="justify-content:space-between">
              <h2>كل مصاريفه</h2>
              <button data-act="dexp" data-v="${d.id}">تسجيل مصروف عليه</button>
            </div>
            <p class="soft">مصاريف رحلاته، وما سُجّل عليه دون رحلة مثل الغرامات.</p>
            ${
              X.length
                ? /* HTML */ `<div style="margin-top:12px">
                      ${ks
                        .map(
                          ([k, v]) =>
                            /* HTML */ `<div class="cost">
                              <span>${escapeHtml(k)}</span>
                              <div><i style="width:${(v / mx) * 100}%"></i></div>
                              ${money(v)}
                            </div>`,
                        )
                        .join('')}
                    </div>
                    <table class="stack" style="margin-top:16px">
                      <thead>
                        <tr>
                          <th>التاريخ</th>
                          <th>النوع</th>
                          <th>الرحلة</th>
                          <th>المبلغ</th>
                          <th>الفاتورة</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${X.slice(0, big ? 1e4 : 8)
                          .map(
                            (e) =>
                              /* HTML */ `<tr>
                                <td data-l="التاريخ">${formatDate(e.at)}</td>
                                <td data-l="النوع">
                                  <span
                                    >${escapeHtml(e.kind)}${e.liters ? ` <span class="soft">${formatInt(e.liters)} لتر</span>` : ''}${e.note ? ` <span class="soft">${escapeHtml(e.note)}</span>` : ''}</span
                                  >
                                </td>
                                <td data-l="الرحلة">
                                  ${e.trip ? `<a class="t" href="#trips" data-act="trip" data-v="${e.trip}">${e.trip}</a>` : '<span class="soft">دون رحلة</span>'}
                                </td>
                                <td data-l="المبلغ">${money(e.amount)}</td>
                                <td data-l="الفاتورة">${e.photo ? 'موجودة' : '<b class="bad">ناقصة</b>'}</td>
                              </tr>`,
                          )
                          .join('')}
                      </tbody>
                    </table>
                    ${X.length > 8 && !big ? /* HTML */ `<button style="margin-top:10px" data-act="dmore" data-v="${d.id}">عرض كل المصاريف (${X.length})</button>` : ''}`
                : '<p class="soft" style="margin-top:10px">لا توجد مصاريف مسجلة.</p>'
            }
          </section>`
    }`;
}

/** Who spends more, overall and on the same route. */
export function driverComparisonHtml() {
  const A = activeDrivers()
    .map(driverStats)
    .filter((x) => x.R.length)
    .sort((a, b) => b.per - a.per);
  if (A.length < 2) return '';
  const km = A.reduce((s, x) => s + x.km, 0),
    av = (A.reduce((s, x) => s + x.tx, 0) / Math.max(1, km)) * 100,
    mx = Math.max(1, ...A.map((x) => x.per)),
    G = {};
  for (const r of state.trips)
    if (
      isDelivered(r) &&
      !r.ext &&
      !r.run &&
      findDriver(r.driver) &&
      inSelectedPeriod(r.endAt) &&
      tripExpenses(r.id)
    ) {
      const g = (G[r.from + ' ← ' + r.to] ??= {});
      (g[r.driver] ??= []).push(r);
    }
  const W = Object.entries(G)
    .filter(([, g]) => Object.keys(g).length > 1)
    .map(([w, g]) => [
      w,
      Object.entries(g)
        .map(([id, L]) => ({
          d: findDriver(id),
          n: L.length,
          c: L.reduce((s, r) => s + tripExpenses(r.id), 0) / L.length,
          km: L.reduce((s, r) => s + tripKm(r), 0) / L.length,
          e: L.every((r) => r.empty > r.km * 0.5),
        }))
        .sort((a, b) => b.c - a.c),
    ]);
  return /* HTML */ `<section class="sec">
    <div class="row" style="justify-content:space-between">
      <h2>من يصرف أكثر؟</h2>
      ${periodField()}
    </div>
    <p class="soft">
      صرف الرحلات المسلّمة لكل 100 كم، دون الرسوم والجمارك لأن الطريق يفرضها لا السواق. المتوسط ${money(av)}،
      والبرتقالي أعلى منه بأكثر من 10%. ثقل الحمولة ونوع الشاحنة يؤثران أيضًا، فراجع رحلاته قبل الحكم.
    </p>
    <div style="margin-top:14px">
      ${A.map(
        (x) =>
          /* HTML */ `<div class="cmp">
            <a class="t" href="#dfile" data-act="dfile" data-v="${x.d.id}">${escapeHtml(x.d.name)}</a>
            <div><i class="${x.per > av * 1.1 ? 'x' : ''}" style="width:${(x.per / mx) * 100}%"></i></div>
            <b>${money(x.per)}</b
            ><span class="soft"
              >${tripCountText(x.R.length)}، ${formatInt(x.km)}
              كم${x.l100 ? `، ديزل ${x.l100.toFixed(1)} لتر` : ''}${x.fee ? `، رسوم ${money(x.fee)}` : ''}${x.fine ? `، غرامات ${money(x.fine)}` : ''}</span
            >
          </div>`,
      ).join('')}
    </div>
    ${
      W.length
        ? /* HTML */ `<h2 style="margin-top:28px">الفرق على الطريق نفسه</h2>
            <p class="soft">متوسط صرف الرحلة الواحدة لكل سواق.</p>
            ${W.map(([w, L]) => {
              const m = Math.max(1, ...L.map((x) => x.c));
              return /* HTML */ `<h3 style="margin-top:18px">${escapeHtml(w)}</h3>
                ${L.map(
                  (x) =>
                    /* HTML */ `<div class="cmp">
                      <a class="t" href="#dfile" data-act="dfile" data-v="${x.d.id}"
                        >${escapeHtml(x.d.name)}</a
                      >
                      <div><i style="width:${(x.c / m) * 100}%"></i></div>
                      <b>${money(x.c)}</b
                      ><span class="soft"
                        >${tripCountText(x.n)}، ${formatInt(x.km)} كم${x.e ? '، وعاد فاضي' : ''}</span
                      >
                    </div>`,
                ).join('')}
                <p class="soft" style="margin-top:4px">
                  الفرق بين الأعلى والأقل ${money(L[0].c - L[L.length - 1].c)} في الرحلة.
                </p>`;
            }).join('')}`
        : ''
    }
  </section>`;
}
