/**
 * Choosing the truck, trailer and driver of a trip: send it now, or book them for later.
 */
import { DAY_MS } from '../config/constants.js';
import { TANK_TYPE } from '../config/fuel.js';
import { driverLabel, findDriver } from '../domain/drivers.js';
import { isOn } from '../domain/features.js';
import { findTrailer, findTruck, trailerLabel } from '../domain/fleet.js';
import {
  bookProblem,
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
import { checkItem, checksHtml, readyOptionsHtml } from './readiness.js';
import { assignmentWarnings } from './trip.js';

/** A loading date further away than this is a booking, not a trip to send now. */
const BOOK_AHEAD_MS = 1.5 * DAY_MS;

const truckLabel = (t) => {
  const now = activeTrip(t.id);
  return `${t.name}، ${now ? `في رحلة حتى ${now.eta ? formatDate(now.eta) : 'التسليم'}` : 'في ' + t.city}`;
};

/** The first that is ready, else the first that can be booked. */
const bestOf = (checks) => checks.find((c) => readiness(c) !== 'no')?.x;

/** Warnings and buttons for the chosen truck, trailer and driver. */
export function assignFooterHtml(r, t, m, d) {
  const choice = { truck: t.id, trailer: m?.id, driver: d?.id },
    job = jobOf(r),
    problem = startProblem(choice, r.id),
    unfit = bookProblem(choice, job),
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
    ${checksHtml(checkChoice(choice, job))}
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
      ${unfit ? '' : later || problem ? button('book', bookText, true) + send : send + button('book', bookText)}
    </div>`;
}

/** The whole form. */
export function assignFormHtml(r) {
  const job = jobOf(r),
    trucks = checkTrucks(job),
    t = findTruck(r.truck) || bestOf(trucks);
  if (!t) return noneReadyHtml('لا يوجد رأس جاهز لهذه الرحلة', trucks);
  const trailers = checkTrailers(t, job),
    m = findTrailer(r.trailer) || bestOf(trailers);
  if (!m) return noneReadyHtml('لا توجد مقطورة جاهزة لهذه الرحلة', trailers);
  const drivers = isOn('drivers') ? checkDrivers(t, job, m.type === TANK_TYPE) : [],
    d = findDriver(r.driver) || bestOf(drivers);
  if (!d && isOn('drivers')) return noneReadyHtml('لا يوجد سواق جاهز لهذه الرحلة', drivers);
  return /* HTML */ `<p style="margin-top:4px">${r.need ? `المطلوب: ${escapeHtml(r.need)}` : ''}</p>
    <div class="grid" style="margin-top:10px">
      <label
        >الرأس<select id="a-truck" data-r="${r.id}">
          ${readyOptionsHtml(
            trucks.map((c) => checkItem(c, truckLabel(c.x))),
            t.id,
          )}
        </select></label
      ><label
        >المقطورة<select id="a-trailer" data-r="${r.id}">
          ${trailerOptions(trailers, t, m)}
        </select></label
      ><label data-f="drivers"
        >السواق<select id="a-driver" data-r="${r.id}">
          ${driverOptions(drivers, t, d)}
        </select></label
      >
      <div data-f="proof">
        ${fieldHtml('a-bayan', 'رقم وثيقة بيان', r.bayan, 'inputmode="numeric" autocomplete="off"')}
      </div>
    </div>
    <div id="a-foot">${assignFooterHtml(r, t, m, d)}</div>`;
}

/** Everything that is not ready, each with its reason. */
const noneReadyHtml = (title, checks) =>
  /* HTML */ `<p class="bad" style="margin-top:8px">${title}</p>
    ${checksHtml(checks.map((c) => ({ ...c, valid: [], unknown: [] })))}`;

const trailerOptions = (checks, t, m) =>
  readyOptionsHtml(
    checks.map((c) => checkItem(c, trailerLabel(c.x, t))),
    m?.id,
  );

/** Of the busy drivers, only the one on this truck can be booked with it. */
export const driverOptions = (checks, t, d) =>
  readyOptionsHtml(
    checks.map((c) => {
      const item = checkItem(c, driverLabel(c.x, t));
      return item.group === 'busy' && c.x.id !== t.driver && c.x.id !== d?.id
        ? { ...item, group: 'no', reason: 'في رحلة أخرى' }
        : item;
    }),
    d?.id,
  );

/** What the form holds now. */
export const assignChoice = () => ({
  truck: $('#a-truck').value,
  trailer: $('#a-trailer').value,
  driver: isOn('drivers') ? $('#a-driver').value : '',
  bayan: $('#a-bayan').value.trim(),
});

/** Refresh the lists after the truck changed, and always the warnings and buttons. */
export function updateAssignForm(r, truckChanged) {
  const job = jobOf(r),
    t = findTruck($('#a-truck').value);
  if (truckChanged) {
    const trailers = checkTrailers(t, job);
    $('#a-trailer').innerHTML = trailerOptions(trailers, t, bestOf(trailers));
    if (isOn('drivers')) {
      const drivers = checkDrivers(t, job, bestOf(trailers)?.type === TANK_TYPE);
      $('#a-driver').innerHTML = driverOptions(drivers, t, bestOf(drivers));
    }
  }
  $('#a-foot').innerHTML = assignFooterHtml(
    r,
    t,
    findTrailer($('#a-trailer').value),
    findDriver(assignChoice().driver),
  );
}
