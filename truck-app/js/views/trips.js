/**
 * Trip list.
 */
import { TRIP_STATUS, TRIP_STATUS_ORDER } from '../config/constants.js';
import { findTrip } from '../domain/trips.js';
import { fieldHtml, optionsHtml } from '../lib/dom.js';
import { state } from '../state/store.js';
import { tripListHtml } from '../ui/trip.js';
import { renderTripDetail } from './trip-detail.js';

export function renderTrips() {
  if (state.sel && findTrip(state.sel)) return renderTripDetail(findTrip(state.sel));
  return /* HTML */ `<div class="in">
    <section class="sec">
      <div class="row" style="justify-content:space-between">
        <h1>الرحلات</h1>
        <button class="go" data-act="newq">عرض سعر جديد</button>
      </div>
      <div class="grid" style="margin-top:16px">
        <label
          >الحالة<select id="tf">
            ${optionsHtml([['open', 'المفتوحة'], ['closed', 'المقفلة'], ['all', 'الكل'], ...TRIP_STATUS_ORDER.slice(0, 7).map((k) => [k, TRIP_STATUS[k]])], state.tf)}
          </select></label
        >${fieldHtml('q', 'بحث بالعميل أو المدينة أو الرقم', state.q, 'type="search"')}
      </div>
    </section>
    <div id="tl">${tripListHtml()}</div>
  </div>`;
}
