/**
 * One truck: showroom, parts, driver and trailer.
 */
import { fromName, toName } from '../domain/trip-places.js';
import { TYRE_PARTS } from '../config/vehicles.js';
import { tripLitres } from '../domain/costing.js';
import { availableDrivers, driverLabel, driverNameOf } from '../domain/drivers.js';
import { availableTrailers, findTrailer, findTruck, trailerLabel } from '../domain/fleet.js';
import { healthText, partsOf, wearCostPerKm } from '../domain/parts.js';
import { activeTrip } from '../domain/trips.js';
import { optionsHtml } from '../lib/dom.js';
import { escapeHtml, formatInt, money } from '../lib/format.js';
import { iconSvg } from '../lib/phone.js';
import { state } from '../state/store.js';
import { cityField, cityOptions, returnField } from '../ui/fields.js';
import { plateFieldHtml, plateHtml } from '../ui/plate.js';
import { partListHtml, partPanelHtml, wearFormHtml } from '../ui/parts.js';
import { HEADS } from '../showroom/heads.js';
import { foldedShowroom, makeOptions, showroomControls, zoomResetButton } from '../ui/vehicle.js';
import { isOn } from '../domain/features.js';

/** One tap between a few trucks, a list for many. */
const pickerHtml = (t) =>
  state.trucks.length > 8
    ? `<label>الشاحنة<select id="tk" style="min-width:190px">${optionsHtml(
        state.trucks.map((x) => [x.id, x.name + (activeTrip(x.id) ? '، ' + driverNameOf(x) : '')]),
        t.id,
      )}</select></label>`
    : state.trucks.length > 1
      ? `<div class="strip" role="group" aria-label="الشاحنة">${state.trucks.map((x) => `<button data-act="open" data-v="${x.id}" aria-pressed="${x === t}">${escapeHtml(x.name)}</button>`).join('')}</div>`
      : '';

export function renderTruck() {
  const t = findTruck(state.tk) || state.trucks[0],
    m = findTrailer(t.trailer),
    r = activeTrip(t.id),
    lock = r && r.status !== 'assigned',
    c = state.calc,
    P = partsOf(t, m),
    km = c.km + c.empty,
    on = state.sim;
  const { credit } = HEADS[t.make] || HEADS.man;
  return /* HTML */ `<div class="tbar">
      <div class="in row">
        <div>
          <h1>${escapeHtml(t.name)}</h1>
          ${plateHtml(t.plate)}
          <p data-f="care">${healthText(P)}</p>
          <div class="row shortcuts">
            ${r ? `<button data-act="trip" data-v="${r.id}">${iconSvg('trip')}${escapeHtml(fromName(r))} ← ${escapeHtml(toName(r))}</button>` : `<button data-act="shop" data-v="${t.id}">${iconSvg('tool')}${t.shop ? 'خرجت من الورشة' : 'دخلت الورشة'}</button>`}<button
              data-act="newexp"
              data-f="profit"
              data-v="${t.id}"
            >
              ${iconSvg('bill')}مصاريف
            </button>
          </div>
        </div>
        <div class="row">${pickerHtml(t)}<button data-act="addt">إضافة رأس</button></div>
      </div>
    </div>
    ${
      state.fold
        ? foldedShowroom(t, m)
        : /* HTML */ `<div class="stage" id="stage">
              <div class="load">جارٍ تجهيز الشاحنة…</div>
              ${zoomResetButton()}
            </div>
            ${showroomControls()}`
    }${partPanelHtml(P, km, on)}
    <div class="in">
      ${wearFormHtml(t)}${partListHtml(P, km, on)}
      <section class="sec">
        <h2>${r && isOn('drivers') ? 'السواق والمقطورة' : 'المقطورة'}</h2>

        <div class="grid" style="margin-top:12px">
          ${!r || !isOn('drivers') ? '' : `<label>${t.driver ? 'تبديل السواق أثناء الرحلة' : 'سواق هذه الرحلة'}<select id="sd">${optionsHtml([...(t.driver ? [] : [['', 'اختر السواق']]), ...availableDrivers(t).map((d) => [d.id, driverLabel(d, t)])], t.driver || '')}</select></label>`}<label
            >${lock ? 'المقطورة (لا يمكن تبديلها قبل التسليم)' : 'تبديل المقطورة'}<select
              id="hk"
              ${lock ? ' disabled' : ''}
            >
              ${optionsHtml([...(r ? [] : [['', 'بلا مقطورة']]), ...availableTrailers(t).map((x) => [x.id, trailerLabel(x, t)])], t.trailer || '')}
            </select></label
          >
        </div>
        ${m ? /* HTML */ `<button style="margin-top:12px" data-act="openm" data-v="${m.id}">فتح صفحة ${escapeHtml(m.name)}</button>` : ''}
      </section>
      <section class="sec" data-f="care">
        <h2>تجربة رحلة</h2>
        <div class="box">
          <div class="grid" style="align-items:end">
            ${cityField('c-from', 'جرّب رحلة من', c.from)}${cityField('c-to', 'إلى', c.to)}${returnField()}<button
              data-act="sim"
              class="${on ? '' : 'go'}"
            >
              ${on ? 'إلغاء التجربة' : 'عرض أثرها على القطع'}
            </button>
          </div>
          ${on ? /* HTML */ `<p style="margin-top:12px"><b>${escapeHtml(c.from)} ← ${escapeHtml(c.to)}: ${formatInt(km)} كم</b>، ديزل ${formatInt(tripLitres(t))} لترًا بـ ${money(tripLitres(t) * c.diesel)}، وكفرات بـ ${money((wearCostPerKm(t, TYRE_PARTS) + wearCostPerKm(m, TYRE_PARTS)) * km)}. <a class="t" href="#price" data-act="toprice">الحساب الكامل</a></p>` : ''}
        </div>
      </section>
      <section class="sec">
        <h2>بيانات الرأس</h2>
        <div style="margin-top:12px">${plateFieldHtml(t.id, t.plate)}</div>
        <div class="grid" style="margin-top:12px">
          <label>الاسم<input id="nm" data-nm="${t.id}" value="${escapeHtml(t.name)}" /></label
          ><label>قراءة العداد (كم)<input id="odo" inputmode="numeric" value="${t.odo}" /></label
          ><label
            >النوع<select data-mk="${t.id}">
              ${makeOptions(t.make)}
            </select></label
          >${r ? '' : `<label>المدينة الآن<select data-city data-ct="${t.id}">${cityOptions(t.city)}</select></label>`}
        </div>
        <button class="no" style="margin-top:14px" data-act="delu" data-v="${t.id}">حذف الرأس</button>
        <p class="soft" style="margin-top:16px">
          الأعمار تقديرية، عدّلها حسب كتيب الشاحنة. والحكم في الكفر لعمق المداس وتاريخ الصنع.
        </p>
        <p class="soft" style="margin-top:8px">
          مجسم الرأس:
          <a class="t" target="_blank" rel="noopener" href="https://sketchfab.com/3d-models/${credit.id}"
            >${credit.title}</a
          >
          من ${credit.by}، والكفرات:
          <a
            class="t"
            target="_blank"
            rel="noopener"
            href="https://sketchfab.com/3d-models/truck-wheels-43876b554e364239baff169fbb40548c"
            >Truck Wheels</a
          >
          من HGowl، برخصة
          <a class="t" target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/"
            >CC BY 4.0</a
          >. عدّلنا الألوان والحجم وأضفنا المقطورات والشعار. صوت المحرك والبوق من تسجيلات
          <a class="t" target="_blank" rel="noopener" href="https://bigsoundbank.com/">BigSoundBank</a> برخصة
          CC0.
        </p>
      </section>
    </div>`;
}
