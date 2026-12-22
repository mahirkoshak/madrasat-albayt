/**
 * All drivers and their comparison.
 */
import {
  activeDrivers,
  driverAlerts,
  driverCity,
  driverContactHtml,
  missingDriverInfo,
  tripLitresRecorded,
  truckOfDriver,
} from '../domain/drivers.js';
import { findTruck, vehicleState } from '../domain/fleet.js';
import { inLast30Days, isDelivered } from '../domain/trips.js';
import { daysText, escapeHtml, formatInt } from '../lib/format.js';
import { normalizePhone } from '../lib/phone.js';
import { state } from '../state/store.js';
import { driverComparisonHtml } from '../ui/driver.js';
import { statusTag } from '../ui/trip.js';

export function renderDrivers() {
  const L = activeDrivers().map((d) => {
      const R = state.trips.filter((r) => r.driver === d.id && isDelivered(r) && inLast30Days(r.endAt)),
        km = R.reduce((s, r) => s + r.km + r.empty, 0),
        lit = R.reduce((s, r) => s + tripLitresRecorded(r), 0),
        ex = R.reduce((s, r) => s + ((r.km + r.empty) * (findTruck(r.truck)?.norm || 40)) / 100, 0);
      return {
        d,
        s: vehicleState(d),
        h: truckOfDriver(d),
        n: R.length,
        km,
        v: lit && ex ? Math.round((lit / ex - 1) * 100) : null,
        tr: new Set(R.map((r) => r.truck)).size,
      };
    }),
    w = L.filter((x) => x.s.r).length;
  return /* HTML */ `<div class="top">
      <div class="in row" style="justify-content:space-between">
        <div>
          <h1>من المتاح من السواقين؟</h1>
          <p style="font-size:17px">
            ${w} في رحلات، و${L.length - w} بلا رحلة. يُحدَّد السواق مع كل رحلة، ولا يرتبط بشاحنة معينة.
          </p>
        </div>
        <button data-act="dwedit" data-v=":1">إضافة سواق</button>
      </div>
    </div>
    <div class="in">
      ${
        L.map(
          ({ d, s, h, n, km, v, tr }) =>
            /* HTML */ `<div class="trl drv">
              <div>
                <h3>
                  <a class="t" href="#dfile" data-act="dfile" data-v="${d.id}">${escapeHtml(d.name)}</a>
                </h3>
                <p class="soft">
                  ${s.r && h ? 'على ' + escapeHtml(h.name) : 'في ' + escapeHtml(driverCity(d))}
                </p>
              </div>
              <div>
                ${s.r ? `<a href="#trips" data-act="trip" data-v="${s.r.id}" class="t">${statusTag(s.r)}</a>` : '<span class="tag e">متاح</span>'}
                <p class="soft">
                  ${s.r ? escapeHtml(s.r.from) + ' ← ' + escapeHtml(s.r.to) : s.idle ? 'بلا رحلة منذ ' + daysText(s.idle) : 'جاهز'}
                </p>
              </div>
              <div>
                <span class="soft">آخر 30 يومًا</span><br /><b
                  >${n ? `${n === 1 ? 'رحلة واحدة' : n === 2 ? 'رحلتان' : n + (n > 10 ? ' رحلة' : ' رحلات')}، ${formatInt(km)} كم` : 'لم يقد أي رحلة'}</b
                >${tr > 1 ? `<p class="soft">على ${tr === 2 ? 'شاحنتين' : tr + ' شاحنات'}</p>` : ''}
              </div>
              <div>
                <span class="soft">استهلاك الديزل</span
                ><br />${v === null ? '<span class="soft">لا توجد بيانات</span>' : `<b class="${v > 12 ? 'bad' : ''}">${v > 3 ? `أعلى من المعتاد بـ ${v}%` : v < -3 ? `أقل من المعتاد بـ ${-v}%` : 'طبيعي'}</b>`}
              </div>
              <div class="row">
                ${normalizePhone(d.phone) ? driverContactHtml(d, s.r) : `<button data-act="dwedit" data-v="${d.id}:1">إضافة الجوال</button>`}<button
                  data-act="dfile"
                  data-v="${d.id}"
                >
                  الملف
                </button>
              </div>
              ${((A) => (A.length ? `<p class="bad dw">${A.join('، ')}</p>` : ((M) => (M.length ? `<p class="soft dw">لم يُسجَّل: ${M.join('، ')}</p>` : ''))(missingDriverInfo(d))))(driverAlerts(d))}
            </div>`,
        ).join('') || '<p class="sec">لا يوجد سواقين. أضف أول سواق.</p>'
      }
      <details class="slim" data-more="dcmp" ${state.more?.dcmp ? 'open' : ''}>
        <summary>مقارنة الصرف بين السواقين</summary>
        <p class="soft">
          يُقارن استهلاك الديزل بالمعتاد لكل شاحنة قادها. قد يكون الفرق بسبب الحمولة أو الشاحنة، فقارنه بسواق
          آخر على الشاحنة نفسها.
        </p>
        ${state.more?.dcmp ? driverComparisonHtml() : ''}
      </details>
    </div>`;
}
