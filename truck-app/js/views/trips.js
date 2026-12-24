/**
 * Trip list.
 */
import { findTrip } from '../domain/trips.js';
import { state } from '../state/store.js';
import { TRIP_FILTERS, tripListHtml } from '../ui/trip-list.js';
import { iconSvg } from '../lib/phone.js';
import { escapeHtml } from '../lib/format.js';
import { renderTripDetail } from './trip-detail.js';
import { isOn } from '../domain/features.js';

export function renderTrips() {
  if (state.sel && findTrip(state.sel)) return renderTripDetail(findTrip(state.sel));
  const chosen = TRIP_FILTERS[state.tf] ? state.tf : 'open';
  return /* HTML */ `<div class="in">
    <section class="sec list-head">
      <div class="row" style="justify-content:space-between">
        <h1>الرحلات</h1>
        <div class="row">
          <button class="go" data-act="newq">${isOn('quotes') ? 'عرض سعر جديد' : 'رحلة جديدة'}</button
          ><button data-act="direct" data-f="quotes">رحلة مباشرة</button>
        </div>
      </div>
      <div class="find-in">
        ${iconSvg('search')}<input
          id="q"
          type="search"
          autocomplete="off"
          aria-label="بحث في الرحلات"
          placeholder="المدينة أو العميل أو الرقم"
          value="${escapeHtml(state.q)}"
        />
      </div>
      <div class="tabs-row" role="group" aria-label="حالة الرحلات">
        ${Object.entries(TRIP_FILTERS)
          .filter(([k]) => k !== 'quote' || isOn('quotes'))
          .map(
            ([k, [label, test]]) =>
              /* HTML */ `<button data-act="tfilt" data-v="${k}" aria-pressed="${k === chosen}">
                ${label} <b>${state.trips.filter(test).length}</b>
              </button>`,
          )
          .join('')}
      </div>
    </section>
    <div id="tl">${tripListHtml()}</div>
  </div>`;
}
