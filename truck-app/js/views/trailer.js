/**
 * One trailer.
 */
import { fromName, toName } from '../domain/trip-places.js';
import { TRIP_STATUS } from '../config/constants.js';
import { findTrailer, fixedMonthlyCost, headOfTrailer, monthStats, plateOf } from '../domain/fleet.js';
import { healthText, partsOf } from '../domain/parts.js';
import { activeTrip } from '../domain/trips.js';
import { optionsHtml } from '../lib/dom.js';
import { escapeHtml, formatInt, money, tripCountText } from '../lib/format.js';
import { state } from '../state/store.js';
import { cityOptions } from '../ui/fields.js';
import { partListHtml, partPanelHtml, wearFormHtml } from '../ui/parts.js';
import { foldedShowroom, showroomControls, zoomResetButton } from '../ui/vehicle.js';
import { views } from './index.js';
import { plateHtml } from '../ui/plate.js';

export function renderTrailer() {
  const m = findTrailer(state.tm) || state.trailers[0];
  if (!m) return views.trailers();
  const P = partsOf(m),
    h = headOfTrailer(m),
    r = activeTrip(m.id),
    M = monthStats(m),
    H = state.trucks.filter((t) => t === h || (!activeTrip(t.id) && !t.shop));
  return /* HTML */ `<div class="tbar">
      <div class="in row">
        <div>
          <h1>${escapeHtml(m.name)}</h1>
          ${plateHtml(plateOf(m))}
          <p data-f="care">${healthText(P)}</p>
        </div>
        <div class="row">
          <label
            >المقطورة<select id="tm" style="min-width:170px">
              ${optionsHtml(
                state.trailers.map((x) => [x.id, x.name]),
                m.id,
              )}
            </select></label
          ><label
            >مقترنة مع<select id="mh" style="min-width:190px" ${r ? ' disabled' : ''}>
              ${optionsHtml([['', 'بلا رأس، متوقفة'], ...H.map((t) => [t.id, t.name + '، في ' + t.city])], h?.id || '')}
            </select></label
          >
        </div>
      </div>
    </div>
    ${
      state.fold
        ? foldedShowroom(0, m)
        : /* HTML */ `<div class="stage" id="stage">
              <div class="load">جارٍ تجهيز المقطورة…</div>
              ${zoomResetButton()}
            </div>
            ${showroomControls('تدوير المقطورة')}`
    }${partPanelHtml(P, 0, 0)}
    <div class="in">
      ${wearFormHtml(m)}${partListHtml(P, 0, 0)}
      <section class="sec">
        <h2>بيانات المقطورة</h2>
        <div class="grid" style="margin-top:12px">
          <label>الاسم<input id="nm" data-nm="${m.id}" value="${escapeHtml(m.name)}" /></label
          ><label
            >كيلومترات المقطورة حتى الآن<input id="odo" inputmode="numeric" value="${m.odo}" /><span
              class="soft"
              >تُضاف كيلومترات كل رحلة تلقائيًا.</span
            ></label
          >
        </div>
        <button class="no" style="margin-top:14px" data-act="delu" data-v="${m.id}">حذف المقطورة</button>
      </section>
      <section class="sec">
        <h2>وضعها الآن</h2>
        <dl>
          <dt>المكان</dt>
          <dd>
            ${
              r
                ? escapeHtml(fromName(r)) + ' ← ' + escapeHtml(toName(r)) + '، ' + TRIP_STATUS[r.status]
                : h
                  ? 'مع ' + escapeHtml(h.name) + ' في ' + escapeHtml(h.city)
                  : /* HTML */ `<label style="max-width:240px"
                      >متوقفة في<select id="mcity" data-city>
                        ${cityOptions(m.city)}
                      </select></label
                    >`
            }
          </dd>
          <dt>آخر 30 يومًا</dt>
          <dd>${M.trips ? `${tripCountText(M.trips)}، ${formatInt(M.km)} كم` : 'لم تعمل'}</dd>
          <dt data-f="profit">دخل رحلاتها</dt>
          <dd data-f="profit">${money(M.rev)}</dd>
          <dt data-f="profit">الصافي</dt>
          <dd data-f="profit"><b class="${M.net < 0 ? 'bad' : 'good'}">${money(M.net)}</b></dd>
          <dt data-f="profit">تكلفتها الثابتة</dt>
          <dd data-f="profit">${money(fixedMonthlyCost(m))} شهريًا</dd>
        </dl>
        <div class="row" style="margin-top:16px">
          ${h ? `<button data-act="open" data-v="${h.id}">عرضها مع ${escapeHtml(h.name)}</button>` : ''}${r ? `<button data-act="trip" data-v="${r.id}">فتح الرحلة</button>` : `<button data-act="shop" data-v="${m.id}">${m.shop ? 'خرجت من الورشة' : 'دخلت الورشة'}</button>`}<button
            data-act="view"
            data-v="trailers"
          >
            كل المقطورات
          </button>
        </div>
      </section>
    </div>`;
}
