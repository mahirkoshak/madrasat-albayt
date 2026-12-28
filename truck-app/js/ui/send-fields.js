/**
 * Fields shared by the short forms of a new trip (goods and fuel): which truck, which driver, and where it stands now.
 */
import { DAY_MS, KM_PER_DAY } from '../config/constants.js';
import { TANK_TYPE } from '../config/fuel.js';
import { driverLabel, findDriver } from '../domain/drivers.js';
import { isOn } from '../domain/features.js';
import { findTruck } from '../domain/fleet.js';
import { carriesFuel } from '../domain/fuel.js';
import { checkDriver, checkDrivers, checkPair, checkPairs, jobOf } from '../domain/readiness.js';
import { $, optionsHtml } from '../lib/dom.js';
import { isoDate } from '../lib/format.js';
import { doneFieldsHtml, readDoneFields, updateDoneFields } from './done-fields.js';
import { busyItem, checkItem, checksHtml, readyOptionsHtml } from './readiness.js';
import { forgetAccepted, settle } from './settle.js';

const LATER = 'later';

/** Name of this form for ui/settle.js. */
export const FORM = 'new';

/** Statuses that are already past: what happened is recorded as it was, without checks. */
const isPast = (now) => now === 'done';

/** The trip in the form, as the checks need it. `day` is set for a later trip. */
function jobFrom({ from, to, km = 0, days, fuel }, day) {
  const length = days || Math.max(1, Math.ceil((2 * km) / KM_PER_DAY) + 1);
  return jobOf(
    { from, to, km, empty: km, days: length, need: fuel ? TANK_TYPE : '' },
    Math.max(day || 0, Date.now()) + length * DAY_MS,
  );
}

const truckOptions = (pairs, chosen, past) =>
  readyOptionsHtml(
    pairs.map((p) => ({
      value: p.truck.id,
      label: `${p.truck.name}، ${p.trailer?.name || 'بلا مقطورة'}، في ${p.truck.city}`,
      group: past && p.group !== 'closed' ? 'ready' : p.group,
      reason: past && p.group !== 'closed' ? '' : p.reasons[0],
    })),
    chosen,
  ) + `<option value="${LATER}"${chosen === LATER ? ' selected' : ''}>سأحددها لاحقًا</option>`;

/** Drivers for a truck. Of the busy ones, only the driver of this truck can be booked. */
const driverOptions = (checks, t, chosen, past) =>
  '<option value="">لم يُحدَّد</option>' +
  readyOptionsHtml(
    checks.map((c) => {
      const item = checkItem(c, driverLabel(c.x, t));
      if (past) return { ...item, group: 'ready', reason: '' };
      if (c.busy && c.x.id !== t?.driver) return busyItem(c, item.label);
      return item;
    }),
    chosen,
  );

/** Goods or fuel, when the fleet has a tank. */
export const kindSwitchHtml = (fuel) =>
  carriesFuel()
    ? /* HTML */ `<div class="seg" role="group" aria-label="نوع الحمولة">
        <button type="button" data-act="direct" aria-pressed="${!fuel}">بضاعة</button
        ><button type="button" data-act="fuel" aria-pressed="${!!fuel}">بنزين</button>
      </div>`
    : '';

/** The truck, driver and time fields. updateSendFields() fills the lists. */
export function sendFieldsHtml({ fuel, truck = '', driver = '', now }) {
  forgetAccepted(FORM);
  return /* HTML */ `<label>الشاحنة<select id="f-truck" data-prefer="${truck}"></select></label
    >${isOn('drivers') ? `<label id="f-driverl">السواق<select id="f-driver" data-prefer="${driver}"></select></label>` : ''}<label
      id="f-nowl"
      >وضعها الآن<select id="f-now">
        ${optionsHtml(
          [
            ['assigned', 'تتوجه إلى التحميل'],
            ['transit', 'خرجت محمّلة'],
            ['done', 'انتهت، أسجّلها كاملة'],
            ['booked', 'محجوزة لموعد لاحق'],
          ],
          now || (isOn('quotes') || fuel ? 'assigned' : 'transit'),
        )}
      </select></label
    ><label id="f-dayl" hidden
      >موعد التحميل<input type="date" id="f-day" min="${isoDate(Date.now())}" value="${isoDate(Date.now())}"
    /></label>`;
}

const dayValue = () => +new Date($('#f-day').value + 'T08:00') || 0;

/**
 * Fill the lists again for the trip as it is in the form now, and show the checks of the chosen ones.
 * Until the user picks a truck or driver himself, the best one is chosen: the one of the earlier trip
 * (`data-prefer`) when it is ready, else the first ready one.
 */
export function updateSendFields(changed, trip) {
  const T = $('#f-truck'),
    D = $('#f-driver'),
    N = $('#f-now');
  if (!T) return; // the form was left while a question about it was open
  if (changed === 'f-truck') {
    T.dataset.hand = 1;
    if (D) delete D.dataset.hand;
  }
  if (changed === 'f-driver') D.dataset.hand = 1;
  const past = isPast(N.value),
    job = jobFrom(trip, N.value === 'booked' ? dayValue() : 0),
    pairs = checkPairs(job),
    first = T.value,
    canGo = (p) => (past ? p.group !== 'closed' : p.group === 'ready'),
    best =
      (
        pairs.find((p) => p.truck.id === T.dataset.prefer && canGo(p)) ||
        pairs.find((p) => ['ready', 'busy'].includes(p.group))
      )?.truck.id || LATER,
    chosen = T.dataset.hand && (first === LATER || findTruck(first)) ? first : best,
    pair = pairs.find((p) => p.truck.id === chosen),
    before = T.value;
  T.innerHTML = truckOptions(pairs, chosen, past);
  T.value = chosen;
  if (pair && before !== chosen && !past) {
    if (pair.checks.some((c) => c.busy)) N.value = 'booked';
    else if (N.value === 'booked' && changed === 'f-truck') N.value = 'assigned';
  }
  const later = N.value === 'booked';
  let driver;
  if (D) {
    const checks = checkDrivers(pair?.truck, job, !!trip.fuel),
      usable = (c) => past || (!c.stop.length && (!c.busy || (later && c.x.id === pair?.truck.driver))),
      wanted = D.dataset.hand
        ? D.value
        : ((
            checks.find((c) => usable(c) && c.x.id === D.dataset.prefer) ||
            checks.find((c) => usable(c) && c.x.id === pair?.truck.driver) ||
            checks.find(usable)
          )?.x.id ?? '');
    D.innerHTML = driverOptions(checks, pair?.truck, wanted, past);
    D.value = wanted;
    driver = checks.find((c) => c.x.id === wanted);
  }
  $('#f-done').hidden = !pair || !past;
  updateDoneFields(trip);
  $('#f-nowl').hidden = !pair;
  if ($('#f-driverl')) $('#f-driverl').hidden = !pair;
  $('#f-dayl').hidden = !!pair && !later;
  $('#f-checks').innerHTML =
    past || !pair
      ? pairs.length && best === LATER && !past
        ? '<p class="bad">كل الشاحنات مشغولة أو تحتاج إلى مراجعة. اختر من القائمة، والسبب مكتوب عند كل شاحنة.</p>'
        : ''
      : checksHtml([...pair.checks, ...(driver ? [driver] : [])], FORM);
  // A problem of what he has just picked is asked about at once
  const picked = past
    ? []
    : changed === 'f-truck'
      ? pair?.checks || []
      : changed === 'f-driver' && driver
        ? [driver]
        : [];
  if (picked.some((c) => c.issues.length))
    settle(
      FORM,
      picked,
      () => updateSendFields('', trip),
      () => {
        delete (changed === 'f-truck' ? T : D).dataset.hand;
        updateSendFields('', trip);
      },
    );
}

/** Details of a finished trip, shown only for one. */
export const doneSectionHtml = (fuel) =>
  /* HTML */ `<div class="box" id="f-done" hidden>
    <h3>تفاصيل الرحلة</h3>
    ${doneFieldsHtml({ fuel })}
  </div>`;

/** What the fields hold. `problem` cannot be settled; the issues of `checks` are asked about before saving. */
export function readSendFields(trip) {
  const truck = findTruck($('#f-truck').value),
    now = truck ? $('#f-now').value : LATER,
    day = ['booked', LATER].includes(now) ? dayValue() : 0,
    job = jobFrom(trip, day),
    pair = truck && checkPair(truck, job),
    driver = findDriver($('#f-driver')?.value);
  return {
    truck,
    trailer: pair?.trailer,
    driver: driver?.id || '',
    now,
    day,
    problem: truck ? sendProblem(pair, driver, now, job, trip) : '',
    done: truck && isPast(now) ? readDoneFields() : null,
    checks:
      truck && !isPast(now)
        ? [...pair.checks, ...(driver ? [checkDriver(driver, job, !!trip.fuel)] : [])]
        : [],
  };
}

/** Why this choice cannot be saved, or ''. */
function sendProblem(pair, driver, now, job, trip) {
  const later = now === 'booked',
    check = driver && checkDriver(driver, job, !!trip.fuel);
  if (isPast(now)) return trip.fuel && !pair.trailer ? pair.reasons[0] : '';
  if (!later && pair.checks.some((c) => c.busy)) return 'الشاحنة في رحلة، اختر «محجوزة لموعد لاحق»';
  if (check?.busy && !(later && driver.id === pair.truck.driver)) return `${driver.name}: في رحلة أخرى`;
  if (trip.fuel && !pair.trailer) return pair.reasons[0];
  return '';
}
