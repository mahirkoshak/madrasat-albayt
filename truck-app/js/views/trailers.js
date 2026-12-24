/**
 * All trailers.
 */
import { fromName, toName } from '../domain/trip-places.js';
import { headOfTrailer, monthStats, plateOf, vehicleState } from '../domain/fleet.js';
import { partStatus, remainingLabel } from '../domain/parts.js';
import { daysText, escapeHtml, money } from '../lib/format.js';
import { state } from '../state/store.js';
import { statusTag } from '../ui/trip.js';
import { truckThumb } from '../ui/vehicle.js';
import { plateHtml } from '../ui/plate.js';

export function renderTrailers() {
  const L = state.trailers.map((m) => ({
      m,
      s: vehicleState(m),
      h: headOfTrailer(m),
      M: monthStats(m),
    })),
    c = (f) => L.filter(f).length,
    w = c((x) => x.s.r),
    hk = c((x) => !x.s.r && x.h),
    pk = c((x) => !x.s.r && !x.h);
  return /* HTML */ `<div class="top">
      <div class="in row" style="justify-content:space-between">
        <div>
          <h1>أين مقطوراتي الآن؟</h1>
          <p style="font-size:17px">${w} في رحلات، و${hk} مقترنة وفاضية، و${pk} متوقفة بلا رأس</p>
        </div>
        <button data-act="addm">إضافة مقطورة</button>
      </div>
    </div>
    <div class="in">
      ${
        L.map(({ m, s, h, M }) => {
          const x = partStatus(m, 'trail');
          return /* HTML */ `<div class="trl">
            <a
              class="t pic"
              href="#trailer"
              data-act="openm"
              data-v="${m.id}"
              aria-label="${escapeHtml(m.name)}"
              >${truckThumb(0, m)}</a
            >
            <div>
              <h3>
                <a class="t" href="#trailer" data-act="openm" data-v="${m.id}">${escapeHtml(m.name)}</a
                >${plateHtml(plateOf(m))}
              </h3>
              <p class="soft">
                ${m.name.startsWith(m.type) ? '' : escapeHtml(m.type) + '، '}${h ? 'مع ' + escapeHtml(h.name) + (s.r ? '' : ' في ' + escapeHtml(h.city)) : 'متوقفة في ' + escapeHtml(m.city)}
              </p>
            </div>
            <div>
              ${s.r ? statusTag(s.r) : m.shop ? '<span class="tag">في الورشة</span>' : `<span class="tag e">${h ? 'مقترنة وفاضية' : 'بلا رأس'}</span>`}
              <p class="soft">
                ${s.r ? escapeHtml(fromName(s.r)) + ' ← ' + escapeHtml(toName(s.r)) : s.idle ? 'بلا عمل منذ ' + daysText(s.idle) : 'جاهزة للتحميل'}
              </p>
            </div>
            <div data-f="care">
              <p class="soft">الكفرات: ${remainingLabel(x)}</p>
              <div class="gauge">
                <i class="${x.c}" style="width:${Math.max(0, Math.min(100, x.f * 100))}%"></i>
              </div>
            </div>
            <div data-f="profit">
              <span class="soft">آخر 30 يومًا</span> <br /><b class="${M.net < 0 ? 'bad' : 'good'}"
                >${M.net < 0 ? 'خسارة' : 'ربح'} ${money(Math.abs(M.net))}</b
              >
            </div>
          </div>`;
        }).join('') || '<p class="sec">لا توجد مقطورات. أضف أول مقطورة.</p>'
      }
    </div>`;
}
