/**
 * Choosing the truck, trailer and driver of a trip: send it now, or book them for later.
 */
import { fromName, toName } from '../domain/trip-places.js';
import { DAY_MS } from '../config/constants.js';
import { availableDrivers, driverLabel, findDriver, suggestDriver } from '../domain/drivers.js';
import { findTrailer, findTruck, suggestTrailer } from '../domain/fleet.js';
import { partsFailingOnTrip } from '../domain/parts.js';
import { distanceKm } from '../domain/routes.js';
import { activeTrip } from '../domain/trips.js';
import { conflictsOf, returnLoadOf, returnLoadSaving, startProblem } from '../domain/workflow.js';
import { $, fieldHtml, optionsHtml } from '../lib/dom.js';
import { daysText, escapeHtml, formatDate, formatInt } from '../lib/format.js';
import { state } from '../state/store.js';
import { assignmentWarnings, failingPartText, trailerOptions } from './trip.js';
import { isOn } from '../domain/features.js';

/** A loading date further away than this is a booking, not a trip to send now. */
const BOOK_AHEAD_MS = 1.5 * DAY_MS;

const truckLabel = (t, r) => {
  const now = activeTrip(t.id);
  return `${t.name}، ${now ? `في رحلة حتى ${now.eta ? formatDate(now.eta) : 'التسليم'}` : 'في ' + t.city}${failingPartText(partsFailingOnTrip(t, 0, r.km + r.empty, r.days))}`;
};

/** The truck to suggest: free and with the needed trailer, then any free one, then a busy one; the nearest of each. */
function suggestTruck(r, trucks) {
  const far = (t) => distanceKm(t.city, r.from) ?? Infinity,
    near = [...trucks].sort((a, b) => far(a) - far(b) || 0),
    free = near.filter((t) => !activeTrip(t.id)),
    fits = (t) => r.need && findTrailer(t.trailer)?.type === r.need && !findTrailer(t.trailer).shop;
  return free.find(fits) || free[0] || near.find(fits) || near[0];
}

/** Warnings and buttons for the chosen truck, trailer and driver. */
export function assignFooterHtml(r, t, m, d) {
  const choice = { truck: t.id, trailer: m?.id, driver: d?.id },
    problem = startProblem(choice, r.id),
    later = r.loadDate > Date.now() + BOOK_AHEAD_MS,
    clash = conflictsOf(r, [t.id, m?.id, d?.id].filter(Boolean)),
    last = !problem && returnLoadOf(r, t),
    saving = last && returnLoadSaving(r, last),
    button = (act, text, main) =>
      `<button ${main ? 'class="go"' : ''} data-act="${act}" data-v="${r.id}">${text}</button>`,
    bookText = r.status === 'booked' ? 'حفظ الحجز' : 'حجز الشاحنة',
    send = problem
      ? ''
      : button('assign', isOn('drivers') ? 'إرسال الرحلة إلى السواق' : 'بدء الرحلة', !later);
  return /* HTML */ `<p class="bad">${assignmentWarnings(r, t, m, d)}</p>
    ${
      clash.length
        ? `<p class="bad">في الوقت نفسه: ${clash.map((x) => `${x.id} من ${escapeHtml(fromName(x))} إلى ${escapeHtml(toName(x))}`).join('، ')}.</p>`
        : ''
    }${
      last
        ? /* HTML */ `<label class="ck"
              ><input type="checkbox" id="a-ret" checked />هذه حمولة عودة للرحلة ${last.id}</label
            >
            <p class="soft">
              ${escapeHtml(t.name)} في ${escapeHtml(t.city)} بعد تسليم ${last.id}. نوفّر
              ${formatInt(saving.km)} كم
              فاضي${last.days + r.days - saving.lastDays - saving.days > 0 ? ` و${daysText(last.days + r.days - saving.lastDays - saving.days)}` : ''}.
            </p>`
        : ''
    }
    ${problem ? `<p>${problem}.</p>` : later ? `<p>التحميل ${formatDate(r.loadDate)}</p>` : ''}
    <div class="row" style="margin-top:12px">
      ${later || problem ? button('book', bookText, true) + send : send + button('book', bookText)}
    </div>`;
}

/** The whole form. */
export function assignFormHtml(r) {
  const trucks = state.trucks
    .filter((t) => !t.shop || t.id === r.truck)
    .sort((a, b) => !!activeTrip(a.id) - !!activeTrip(b.id));
  if (!trucks.length) return '<p class="bad">لا يوجد رأس متاح الآن.</p>';
  const t = findTruck(r.truck) || suggestTruck(r, trucks),
    m = findTrailer(r.trailer) || suggestTrailer(t, r.need),
    d = isOn('drivers') ? findDriver(r.driver) || suggestDriver(t) : undefined;
  if (!m) return '<p class="bad">لا توجد مقطورة متاحة الآن.</p>';
  if (!d && isOn('drivers')) return '<p class="bad">لا يوجد سواق متاح الآن.</p>';
  return /* HTML */ `<p style="margin-top:4px">${r.need ? `المطلوب: ${escapeHtml(r.need)}` : ''}</p>
    <div class="grid" style="margin-top:10px">
      <label
        >الرأس<select id="a-truck" data-r="${r.id}">
          ${optionsHtml(
            trucks.map((x) => [x.id, truckLabel(x, r)]),
            t.id,
          )}
        </select></label
      ><label
        >المقطورة<select id="a-trailer" data-r="${r.id}">
          ${trailerOptions(r, t, m)}
        </select></label
      ><label data-f="drivers"
        >السواق<select id="a-driver" data-r="${r.id}">
          ${driverOptions(t, d)}
        </select></label
      >
      <div data-f="proof">
        ${fieldHtml('a-bayan', 'رقم وثيقة بيان', r.bayan, 'inputmode="numeric" autocomplete="off"')}
      </div>
    </div>
    <div id="a-foot">${assignFooterHtml(r, t, m, d)}</div>`;
}

/** Drivers for a truck; the chosen one stays in the list even when he is busy. */
export function driverOptions(t, d) {
  const L = availableDrivers(t);
  if (d && !L.includes(d)) L.unshift(d);
  return optionsHtml(
    L.map((x) => [x.id, driverLabel(x, t)]),
    d?.id,
  );
}

/** What the form holds now. */
export const assignChoice = () => ({
  truck: $('#a-truck').value,
  trailer: $('#a-trailer').value,
  driver: isOn('drivers') ? $('#a-driver').value : '',
  bayan: $('#a-bayan').value.trim(),
});

/** Refresh the lists after the truck changed, and always the warnings and buttons. */
export function updateAssignForm(r, truckChanged) {
  const t = findTruck($('#a-truck').value);
  if (truckChanged) {
    $('#a-trailer').innerHTML = trailerOptions(r, t, suggestTrailer(t, r.need));
    $('#a-driver').innerHTML = driverOptions(t, suggestDriver(t));
  }
  $('#a-foot').innerHTML = assignFooterHtml(
    r,
    t,
    findTrailer($('#a-trailer').value),
    findDriver(assignChoice().driver),
  );
}
