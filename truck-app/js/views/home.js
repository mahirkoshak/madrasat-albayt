/**
 * Home: the fleet at a glance, what needs the owner, the map and all trucks.
 */
import { fromName, toName } from '../domain/trip-places.js';
import { TRUCK_STATE_LABEL } from '../config/constants.js';
import { driverContactHtml, driverNameOf, findDriver } from '../domain/drivers.js';
import { findTrailer, vehicleState } from '../domain/fleet.js';
import {
  amountOwed,
  arrivalTime,
  isLate,
  isOverdue,
  lastReport,
  tripBalance,
  tripProgress,
  tripsWithDebt,
} from '../domain/trips.js';
import { bookingsOf, emptyReturnOf } from '../domain/workflow.js';
import { daysText, escapeHtml, formatDate, formatDateTime, money } from '../lib/format.js';
import { iconSvg } from '../lib/phone.js';
import { state } from '../state/store.js';
import { fleetHeroHtml, HERO_SIZE } from '../ui/fleet-hero.js';
import { fleetMapHtml, mapStateOf } from '../ui/map.js';
import { setupChecklistHtml } from '../ui/setup.js';
import { todoHtml } from '../ui/todo.js';
import { truckPicture } from '../ui/vehicle.js';
import { recordedBy } from '../ui/trip.js';
import { plateHtml } from '../ui/plate.js';
import { isOn, isViewOn } from '../domain/features.js';
import { tripOnSide, truckOnSide } from '../domain/sections.js';
import { sideSwitchHtml } from '../ui/sections.js';

/** Filters of the trucks: key → [label, test]. */
const FILTERS = {
  all: ['كل الشاحنات', () => true],
  transit: ['في رحلة', (s) => ['transit', 'assigned'].includes(s.k)],
  arrived: ['وصلت ولم تُسلَّم', (s) => s.k === 'arrived'],
  late: ['متأخرة', (s) => !!s.r && isLate(s.r)],
  empty: ['فاضية', (s) => s.k === 'empty'],
  shop: ['في الورشة', (s) => s.k === 'shop'],
};

/** Order in which trucks are listed: those with a problem first. */
const URGENCY = ['late', 'arrived', 'transit', 'assigned', 'empty', 'shop'];
const urgency = (x) => URGENCY.indexOf(mapStateOf(x.s));

/** A name search helps only when the list is longer than a screen or two. */
const SEARCH_FROM = 9;

function truckCardHtml({ t, s }) {
  const r = s.r,
    k = mapStateOf(s),
    m = findTrailer(t.trailer),
    progress = r && s.k !== 'assigned' ? Math.round(tripProgress(r).share * 100) : 0,
    report = r && lastReport(r),
    back = s.k === 'empty' && emptyReturnOf(t),
    booking = bookingsOf(t.id)[0],
    when = r
      ? r.status === 'arrived'
        ? 'وصلت ' + formatDateTime(arrivalTime(r))
        : r.eta
          ? 'الموعد ' + formatDate(r.eta)
          : 'بلا موعد محدد'
      : s.k === 'empty'
        ? back
          ? `عائدة فاضية إلى ${escapeHtml(back.to)}، تقديرًا حتى ${formatDate(back.at)}`
          : s.idle
            ? 'بلا عمل منذ ' + daysText(s.idle)
            : 'جاهزة للتحميل'
        : 'لا يمكنها التحميل';
  return /* HTML */ `<article
    class="card s-${k}"
    data-act="${r ? 'trip' : 'open'}"
    data-v="${r ? r.id : t.id}"
  >
    <a class="shot" href="#truck" data-act="open" data-v="${t.id}" aria-label="صفحة ${escapeHtml(t.name)}"
      >${truckPicture(t, m)}</a
    >
    <div class="cb">
      <div class="hd">
        <h3>
          <a href="#${r ? 'trips' : 'truck'}" data-act="${r ? 'trip' : 'open'}" data-v="${r ? r.id : t.id}"
            >${escapeHtml(t.name)}</a
          >${plateHtml(t.plate)}
        </h3>
        <span class="tag"
          ><i class="st"></i
          >${r?.hold ? TRUCK_STATE_LABEL.hold : k === 'late' ? TRUCK_STATE_LABEL[s.k] + '، متأخرة' : TRUCK_STATE_LABEL[k]}</span
        >
      </div>
      ${
        r
          ? /* HTML */ `<div class="way">
              <span>${escapeHtml(fromName(r))}</span>
              <div>
                <i style="width:${progress}%"></i
                ><u style="inset-inline-start:calc(${progress}% - ${progress * 0.14}px)"></u>
              </div>
              <span>${escapeHtml(toName(r))}</span>
            </div>`
          : `<b class="where">في ${escapeHtml(t.city)}</b>`
      }
      <p class="soft">
        ${r ? (isOn('drivers') ? escapeHtml(driverNameOf(t)) + '، ' : '') : ''}${m ? escapeHtml(m.name) : 'بلا مقطورة'}،
        ${when}
      </p>
      ${report && r.status !== 'arrived' ? `<p class="soft">${escapeHtml(report.text)}، ${formatDateTime(report.at)}${recordedBy(report.by)}</p>` : ''}${back ? `<button data-act="cameback" data-v="${t.id}" style="margin-top:8px">عادت إلى ${escapeHtml(back.to)}</button>` : ''}${booking ? `<p class="soft">محجوزة بعدها: <a class="t" href="#trips" data-act="trip" data-v="${booking.id}">${escapeHtml(booking.from)} ← ${escapeHtml(booking.to)}</a>${booking.loadDate ? '، ' + formatDate(booking.loadDate) : ''}</p>` : ''}
    </div>
    <div class="end">
      ${r ? driverContactHtml(findDriver(t.driver), r) : `<button data-act="shop" data-v="${t.id}">${t.shop ? 'خرجت من الورشة' : 'دخلت الورشة'}</button>`}
    </div>
  </article>`;
}

/** The trucks in the picture: all of them when they fit, else those that need attention. */
const heroTrucksOf = (L) =>
  (L.length > HERO_SIZE ? [...L].sort((a, b) => urgency(a) - urgency(b)).slice(0, HERO_SIZE) : L).map(
    (x) => x.t,
  );

export function renderHome() {
  const L = state.trucks.filter(truckOnSide).map((t) => ({ t, s: vehicleState(t) })),
    chosen = FILTERS[state.filt] ? state.filt : 'all',
    shown = L.filter((x) => FILTERS[chosen][1](x.s)),
    debts = tripsWithDebt().filter(tripOnSide),
    owed = debts.reduce((s, r) => s + amountOwed(r), 0),
    overdue = debts.filter(isOverdue).reduce((s, r) => s + tripBalance(r), 0);
  return /* HTML */ `<div class="hero">
      ${fleetHeroHtml(heroTrucksOf(L))}
      <div class="in cap">
        <div class="row">
          <div>
            <h1>أين شاحناتي الآن؟</h1>
            <p data-f="due">
              لك عند العملاء
              <a href="#due">${money(owed)}</a>${overdue ? `، منها ${money(overdue)} تأخر سدادها` : ''}
            </p>
          </div>
          <div class="row acts">
            <button class="go" data-act="newq">${isOn('quotes') ? 'عرض سعر جديد' : 'رحلة جديدة'}</button
            ><button data-act="direct" data-f="quotes">رحلة مباشرة</button
            ><button data-act="newexp" data-f="profit">تسجيل مصاريف</button
            ><button data-act="quickpay" data-f="due">دفعة وصلت</button>
          </div>
        </div>
        <form class="hask aix" id="hask">
          <input
            id="hask-t"
            maxlength="600"
            autocomplete="off"
            aria-label="اسأل دفترك"
            placeholder="اسأل دفترك: من العميل الأكثر ربحًا؟"
          /><button class="go">اسأل</button>
        </form>
        ${sideSwitchHtml()}
        <div class="filt" role="group" aria-label="حالة الشاحنات">
          ${Object.entries(FILTERS)
            .map(([k, [label, test]]) => {
              const n = L.filter((x) => test(x.s)).length;
              return /* HTML */ `<button
                data-act="filt"
                data-v="${k}"
                aria-pressed="${chosen === k}"
                class="${n ? 'f-' + k : 'zero'}"
              >
                <strong>${n}</strong>${label}
              </button>`;
            })
            .join('')}
        </div>
      </div>
    </div>
    <div class="in">
      ${isViewOn('users') ? setupChecklistHtml() : ''}
      <section class="sec duo">
        <div>
          <h2>يحتاج منك إجراء</h2>
          ${todoHtml()}
        </div>
        <div class="stick">
          <h2>على الخريطة</h2>
          ${fleetMapHtml(shown)}
        </div>
      </section>
      <section class="sec" id="trucks">
        <div class="row" style="justify-content:space-between">
          <h2>${FILTERS[chosen][0]}</h2>
          ${chosen === 'all' ? `<button data-act="addt">إضافة رأس</button>` : '<button data-act="filt" data-v="all">عرض الكل</button>'}
        </div>
        ${shown.length >= SEARCH_FROM ? /* HTML */ `<div class="find-in">${iconSvg('search')}<input id="tq" type="search" autocomplete="off" aria-label="بحث في الشاحنات" placeholder="اسم الشاحنة أو السواق أو المدينة" /></div>` : ''}
        <div class="cards">
          ${
            shown
              .sort((a, b) => urgency(a) - urgency(b))
              .map(truckCardHtml)
              .join('') || '<p class="soft">لا توجد شاحنات في هذه الحالة.</p>'
          }
        </div>
      </section>
    </div>`;
}
