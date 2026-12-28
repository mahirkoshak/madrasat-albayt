/**
 * Choosing the truck, trailer and driver of a trip: send it now, or book them for later.
 */
import { DAY_MS } from '../config/constants.js';
import { TANK_TYPE } from '../config/fuel.js';
import { driverLabel, findDriver } from '../domain/drivers.js';
import { isOn } from '../domain/features.js';
import { findTrailer, findTruck, trailerLabel } from '../domain/fleet.js';
import {
  checkChoice,
  checkDrivers,
  checkTrailers,
  checkTrucks,
  jobOf,
  readiness,
  startProblem,
} from '../domain/readiness.js';
import { fromName, toName } from '../domain/trip-places.js';
import { activeTrip } from '../domain/trips.js';
import { conflictsOf, returnLoadOf, returnLoadSaving } from '../domain/workflow.js';
import { $, fieldHtml } from '../lib/dom.js';
import { daysText, escapeHtml, formatDate, formatInt } from '../lib/format.js';
import { state } from '../state/store.js';
import { busyItem, checkItem, checksHtml, readyOptionsHtml } from './readiness.js';
import { settle } from './settle.js';
import { assignmentWarnings } from './trip.js';

/** A loading date further away than this is a booking, not a trip to send now. */
const BOOK_AHEAD_MS = 1.5 * DAY_MS;

const truckLabel = (t) => {
  const now = activeTrip(t.id);
  return `${t.name}، ${now ? `في رحلة حتى ${now.eta ? formatDate(now.eta) : 'التسليم'}` : 'في ' + t.city}`;
};

/** The first in the list that can be chosen. The ready ones stand first. */
const bestOf = (checks) => checks[0]?.x;

/** Of the busy drivers, only the one on this truck can be booked with it. */
const driversFor = (t, job, m, chosen = '') =>
  checkDrivers(t, job, m?.type === TANK_TYPE).map((c) => ({
    ...c,
    closed: c.busy && c.x.id !== t.driver && c.x.id !== chosen,
  }));
const bestDriver = (checks) => checks.find((c) => !c.closed)?.x;

/** Warnings and buttons for the chosen truck, trailer and driver. */
function assignFooterHtml(r, t, m, d) {
  const choice = { truck: t.id, trailer: m?.id, driver: d?.id },
    job = jobOf(r),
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
    ${checksHtml(checkChoice(choice, job), r.id)}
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
    ${problem ? `<p>${escapeHtml(problem)}.</p>` : later ? `<p>التحميل ${formatDate(r.loadDate)}</p>` : ''}
    <div class="row" style="margin-top:12px">
      ${later || problem ? button('book', bookText, true) + send : send + button('book', bookText)}
    </div>`;
}

/** The truck and driver of the customer's last trip on the same road. */
const usualFor = (r) =>
  [...state.trips]
    .reverse()
    .find((x) => x !== r && x.truck && x.customer === r.customer && x.from === r.from && x.to === r.to) || {};
const readyOne = (checks, id) => checks.find((c) => c.x.id === id && readiness(c) === 'ready')?.x;

/** The whole form. */
export function assignFormHtml(r) {
  const job = jobOf(r),
    trucks = checkTrucks(job),
    usual = usualFor(r),
    t = findTruck(r.truck) || readyOne(trucks, usual.truck) || bestOf(trucks);
  if (!t) return '<p class="bad">لا يوجد رأس متاح الآن.</p>';
  const trailers = checkTrailers(t, job),
    m = findTrailer(r.trailer) || bestOf(trailers);
  if (!m) return '<p class="bad">لا توجد مقطورة متاحة الآن.</p>';
  const drivers = isOn('drivers') ? driversFor(t, job, m, r.driver) : [],
    d = findDriver(r.driver) || readyOne(drivers, usual.driver) || bestDriver(drivers);
  if (!d && isOn('drivers')) return '<p class="bad">لا يوجد سواق متاح الآن.</p>';
  return /* HTML */ `<p style="margin-top:4px">${r.need ? `المطلوب: ${escapeHtml(r.need)}` : ''}</p>
    <div class="grid" style="margin-top:10px">
      <label
        >الرأس<select id="a-truck" data-r="${r.id}">
          ${truckOptions(trucks, t)}
        </select></label
      ><label
        >المقطورة<select id="a-trailer" data-r="${r.id}">
          ${trailerOptions(trailers, t, m)}
        </select></label
      ><label data-f="drivers"
        >السواق<select id="a-driver" data-r="${r.id}">
          ${driverOptions(drivers, t, d?.id)}
        </select></label
      >
      <div data-f="proof">
        ${fieldHtml('a-bayan', 'رقم وثيقة بيان', r.bayan, 'inputmode="numeric" autocomplete="off"')}
      </div>
    </div>
    <div id="a-foot">${assignFooterHtml(r, t, m, d)}</div>`;
}

const truckOptions = (checks, t) =>
  readyOptionsHtml(
    checks.map((c) => checkItem(c, truckLabel(c.x))),
    t.id,
  );

const trailerOptions = (checks, t, m) =>
  readyOptionsHtml(
    checks.map((c) => checkItem(c, trailerLabel(c.x, t))),
    m?.id,
  );

const driverOptions = (checks, t, chosen) =>
  readyOptionsHtml(
    checks.map((c) => (c.closed ? busyItem : checkItem)(c, driverLabel(c.x, t))),
    chosen,
  );

/** What the form holds now. */
export const assignChoice = () => ({
  truck: $('#a-truck').value,
  trailer: $('#a-trailer').value,
  driver: isOn('drivers') ? $('#a-driver').value : '',
  bayan: $('#a-bayan').value.trim(),
});

/** Fill the lists again after a change, and ask about a problem of what was just picked. */
export function updateAssignForm(r, changed) {
  const job = jobOf(r),
    [T, M, D] = ['#a-truck', '#a-trailer', '#a-driver'].map((s) => $(s));
  if (!T) return; // the page was left while a question about it was open
  const trucks = checkTrucks(job),
    t = findTruck(T.value),
    trailers = checkTrailers(t, job),
    m = changed === 'a-truck' ? bestOf(trailers) : findTrailer(M.value) || bestOf(trailers),
    drivers = isOn('drivers') ? driversFor(t, job, m) : [],
    kept = changed !== 'a-truck' && drivers.some((c) => c.x.id === D.value && !c.closed) && D.value,
    d = findDriver(kept || bestDriver(drivers)?.id);
  T.innerHTML = truckOptions(trucks, t);
  M.innerHTML = trailerOptions(trailers, t, m);
  if (isOn('drivers')) D.innerHTML = driverOptions(drivers, t, d?.id);
  $('#a-foot').innerHTML = assignFooterHtml(r, t, m, d);
  const list = { 'a-truck': trucks, 'a-trailer': trailers, 'a-driver': drivers }[changed],
    picked = list?.filter((c) => c.x.id === $('#' + changed).value) || [];
  if (picked.some((c) => c.issues.length))
    settle(
      r.id,
      picked,
      () => updateAssignForm(r),
      () => {
        const other = list.find((c) => !c.closed && c.x.id !== picked[0].x.id && !c.issues.length);
        if (other) $('#' + changed).value = other.x.id;
        updateAssignForm(r, other && changed === 'a-truck' ? changed : '');
      },
    );
}
