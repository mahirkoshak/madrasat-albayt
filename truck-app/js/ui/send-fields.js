/**
 * Fields shared by the short forms of a new trip (goods and fuel): which truck, which driver, and where it stands now.
 */
import { TANK_TYPE } from '../config/fuel.js';
import { availableDrivers, driverLabel, findDriver } from '../domain/drivers.js';
import { isOn } from '../domain/features.js';
import { findTrailer, findTruck } from '../domain/fleet.js';
import { carriesFuel } from '../domain/fuel.js';
import { distanceKm } from '../domain/routes.js';
import { activeTrip } from '../domain/trips.js';
import { $, optionsHtml } from '../lib/dom.js';
import { isoDate } from '../lib/format.js';
import { state } from '../state/store.js';

export const LATER = 'later';

const isTank = (t) => findTrailer(t.trailer)?.type === TANK_TYPE;

/** Trucks for the list: those with the right trailer, then the free ones, then the nearest. */
function trucksFor(from, fuel) {
  const far = (t) => distanceKm(t.city, from) ?? 9e9;
  return state.trucks
    .filter((t) => !t.shop)
    .sort(
      (a, b) =>
        (fuel ? isTank(b) - isTank(a) : 0) || !!activeTrip(a.id) - !!activeTrip(b.id) || far(a) - far(b),
    );
}

const truckOptions = (from, fuel, chosen) =>
  optionsHtml(
    [
      ...trucksFor(from, fuel).map((t) => [
        t.id,
        `${t.name}، ${findTrailer(t.trailer)?.name || 'بلا مقطورة'}، ${activeTrip(t.id) ? 'في رحلة' : 'في ' + t.city}`,
      ]),
      [LATER, 'سأحددها لاحقًا'],
    ],
    chosen,
  );

const driverOptions = (t, chosen) =>
  optionsHtml(
    [['', 'لم يُحدَّد'], ...(t ? availableDrivers(t).map((d) => [d.id, driverLabel(d, t)]) : [])],
    chosen,
  );

/** Goods or fuel, when the fleet has a tank. */
export const kindSwitchHtml = (fuel) =>
  carriesFuel()
    ? /* HTML */ `<div class="seg" role="group" aria-label="نوع الحمولة">
        <button type="button" data-act="direct" aria-pressed="${!fuel}">بضاعة</button
        ><button type="button" data-act="fuel" aria-pressed="${!!fuel}">وقود</button>
      </div>`
    : '';

/** The truck, driver and time fields. */
export function sendFieldsHtml({ from, fuel, truck }) {
  const first = findTruck(truck) || trucksFor(from, fuel)[0],
    busy = first && activeTrip(first.id);
  return /* HTML */ `<label
      >الشاحنة<select id="f-truck" ${truck ? 'data-hand="1"' : ''}>
        ${truckOptions(from, fuel, first?.id || LATER)}
      </select></label
    >${isOn('drivers') ? `<label id="f-driverl">السواق<select id="f-driver">${driverOptions(first, first?.driver)}</select></label>` : ''}<label
      id="f-nowl"
      >وضعها الآن<select id="f-now">
        ${optionsHtml(
          [
            ['assigned', 'تتوجه إلى التحميل'],
            ['transit', 'خرجت محمّلة'],
            ['done', 'سلّمت وانتهت'],
            ['booked', 'محجوزة لموعد لاحق'],
          ],
          busy ? 'booked' : isOn('quotes') || fuel ? 'assigned' : 'transit',
        )}
      </select></label
    ><label id="f-dayl" ${busy ? '' : 'hidden'}
      >موعد التحميل<input type="date" id="f-day" min="${isoDate(Date.now())}" value="${isoDate(Date.now())}"
    /></label>`;
}

/** Keep the fields together after one of them changed. */
export function updateSendFields(changed, from, fuel) {
  const T = $('#f-truck');
  if (changed === 'f-truck') T.dataset.hand = 1;
  else if (!T.dataset.hand) {
    // the nearest truck follows the loading place until the user picks one
    const nearest = trucksFor(from, fuel)[0]?.id || LATER;
    if (T.value !== nearest) {
      T.value = nearest;
      changed = 'f-truck';
    }
  }
  const t = findTruck(T.value);
  if (changed === 'f-truck') {
    if ($('#f-driver')) $('#f-driver').innerHTML = driverOptions(t, t?.driver);
    const N = $('#f-now');
    if (t && activeTrip(t.id)) N.value = 'booked';
    else if (N.value === 'booked') N.value = 'assigned';
  }
  $('#f-nowl').hidden = !t;
  if ($('#f-driverl')) $('#f-driverl').hidden = !t;
  $('#f-dayl').hidden = !!t && $('#f-now').value !== 'booked';
}

/** What the fields hold: { truck, driver, now, day }. */
export function readSendFields() {
  const t = findTruck($('#f-truck').value),
    now = t ? $('#f-now').value : LATER;
  return {
    truck: t,
    driver: findDriver($('#f-driver')?.value)?.id || '',
    now,
    day: ['booked', LATER].includes(now) ? +new Date($('#f-day').value + 'T08:00') || 0 : 0,
  };
}
