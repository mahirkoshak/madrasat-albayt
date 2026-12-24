/**
 * Short form of a trip that is already agreed (by phone or WhatsApp): no quote, no link and no approval.
 */
import { UNKNOWN_CARGO } from '../config/constants.js';
import { TRAILER_KINDS } from '../config/vehicles.js';
import { agreedPrice, clientTrips, PLACEHOLDER_CUSTOMERS } from '../domain/clients.js';
import { isOn } from '../domain/features.js';
import { isFuelRun } from '../domain/fuel.js';
import { findTrailer, findTruck } from '../domain/fleet.js';
import { distanceKm, vatRateFor } from '../domain/routes.js';
import { $, fieldHtml, optionsHtml } from '../lib/dom.js';
import { escapeHtml, formatInt, money, moneyExact, parseNumber } from '../lib/format.js';
import { iconSvg } from '../lib/phone.js';
import { setCurrentView } from '../state/store.js';
import { agreedPriceHtml, fillAgreedPrice, keepTypedPrice } from '../ui/agreed-price.js';
import { askPhone, cityField, historyField, phoneField } from '../ui/fields.js';
import { doneSectionHtml, kindSwitchHtml, sendFieldsHtml, updateSendFields } from '../ui/send-fields.js';

const value = (k) => $('#f-' + k)?.value.trim() || '';

/** Customers matter only when prices are followed. */
const hasCustomer = () => ['quotes', 'due', 'profit'].some(isOn);

export function openTripForm(preset = {}) {
  setCurrentView('trips');
  $('#app').innerHTML = /* HTML */ `<div class="in">
    <section class="sec">
      <h1>${isOn('quotes') ? 'رحلة مباشرة' : 'رحلة جديدة'}</h1>
      ${kindSwitchHtml(false)}
      <form id="tf">
        <div class="grid" style="margin-top:14px;align-items:start">
          ${
            hasCustomer()
              ? historyField(
                  'f-customer',
                  'العميل',
                  'customer',
                  PLACEHOLDER_CUSTOMERS.includes(preset.customer) ? '' : preset.customer || '',
                  PLACEHOLDER_CUSTOMERS,
                  'عميل جديد',
                )
              : ''
          }${phoneField('f')}
        </div>
        <div id="f-last"></div>
        <div class="grid pair" style="margin-top:14px;align-items:start">
          ${cityField('f-from', 'من', preset.from || '', 'required')}${cityField('f-to', 'إلى', preset.to || '', 'required')}
        </div>
        <div class="grid" style="margin-top:14px;align-items:start">
          <label id="f-kml" hidden>المسافة بالكيلومترات<input id="f-km" inputmode="decimal" /></label>
          ${hasCustomer() ? fieldHtml('f-price', 'السعر دون ضريبة', preset.price || '', 'inputmode="decimal" required') : ''}
          ${fieldHtml('f-cargo', 'البضاعة (اختياري)', preset.cargo === UNKNOWN_CARGO ? '' : preset.cargo || '', 'maxlength="80" autocomplete="off"')}
        </div>
        ${moreHtml(preset)}
        <div class="chips" id="f-agreed"></div>
        <p class="soft" id="f-sum" style="margin-top:10px" aria-live="polite"></p>
        <div class="grid" style="margin-top:14px;align-items:start">${sendFieldsHtml(preset)}</div>
        <div id="f-checks"></div>
        ${doneSectionHtml(false)}
        <div class="row savebar">
          <button class="go">حفظ الرحلة</button><button type="button" data-act="back">إلغاء</button>
        </div>
      </form>
    </section>
  </div>`;
  updateTripForm();
  scrollTo(0, 0);
}

const TERMS = [0, 15, 30, 45, 60, 90];
const stopsText = (L) => L.map((x) => x.city).join('، ');

/** What the repeated trip has and this short form has no field for: extra stops, waiting terms, and its own distance. */
let repeated = {};

/** The rest of the agreement. Open when the repeated trip has something in it. */
function moreHtml(p) {
  repeated = p;
  const extra = [
      p.loads?.length && `تحميل إضافي: ${stopsText(p.loads)}`,
      p.more?.length && `تنزيل إضافي: ${stopsText(p.more)}`,
    ].filter(Boolean),
    filled = p.weight || p.dep || p.memo || p.need || extra.length;
  return /* HTML */ `<details ${filled ? 'open' : ''}>
    <summary>تفاصيل أكثر (اختياري)</summary>
    <div class="grid pair" style="margin-top:8px;align-items:start">
      ${fieldHtml('f-weight', 'الوزن بالطن', p.weight || '', 'inputmode="decimal"')}<label
        >نوع المقطورة المطلوب<select id="f-need">
          ${optionsHtml([['', 'أي نوع'], ...Object.keys(TRAILER_KINDS).map((k) => [k, k])], p.need || '')}
        </select></label
      >${hasCustomer() ? fieldHtml('f-dep', 'المقدم (من الإجمالي)', p.dep || '', 'inputmode="decimal"') : ''}<label
        data-f="due"
        >يُدفع الباقي<select id="f-term">
          ${optionsHtml(
            [
              ['', 'كالمعتاد مع العميل'],
              ...TERMS.map((n) => [String(n), n ? `بعد ${n} يومًا` : 'عند التسليم']),
            ],
            p.term === undefined ? '' : String(p.term),
          )}
        </select></label
      >${fieldHtml('f-memo', 'ملاحظة', p.memo || '', 'maxlength="200" autocomplete="off"')}
    </div>
    ${extra.length ? `<label class="ck"><input type="checkbox" id="f-stops" checked />${escapeHtml(extra.join('، '))}</label>` : ''}
  </details>`;
}

/** What the "more" part holds, as fields of a trip. */
export function readMore() {
  const term = value('term'),
    p = repeated,
    keep = $('#f-stops')?.checked,
    sameRoad =
      p.km &&
      p.from === value('from') &&
      p.to === value('to') &&
      !!keep === !!(p.loads?.length || p.more?.length),
    copy = (L) => (keep ? L.map((x) => ({ city: x.city })) : []);
  return {
    weight: parseNumber(value('weight')),
    need: value('need'),
    dep: parseNumber(value('dep')),
    memo: value('memo'),
    loads: copy(p.loads || []),
    more: copy(p.more || []),
    ...(term ? { term: +term } : {}),
    ...(p.free !== undefined ? { free: p.free, late: p.late } : {}),
    ...(sameRoad ? { km: p.km, empty: p.empty, days: p.days } : {}),
  };
}

/** Offer the customer's last trip while the road is still empty. */
function lastTripHtml(customer) {
  if (!customer || (value('from') && value('to'))) return '';
  const last = clientTrips(customer).find((r) => r.price && !isFuelRun(r));
  return last
    ? /* HTML */ `<button type="button" class="again" data-act="directlike" data-v="${last.id}">
        <span
          ><b>مثل آخر رحلة</b><br /><span class="soft"
            >${escapeHtml(last.from)} ← ${escapeHtml(last.to)}، ${escapeHtml(last.cargo)}،
            ${money(last.price)}</span
          ></span
        >${iconSvg('go')}
      </button>`
    : '';
}

/** The road as the checks of trucks and drivers need it. */
export const readTripRoute = () => {
  const from = value('from'),
    to = value('to');
  return { from, to, km: readMore().km || (from && to && distanceKm(from, to)) || parseNumber(value('km')) };
};

/** Fill what follows from the field that changed. */
export function updateTripForm(changed) {
  if (!$('#tf')) return;
  const customer = value('customer'),
    from = value('from'),
    to = value('to'),
    price = $('#f-price'),
    known = from && to ? distanceKm(from, to) : null;
  if (changed === price) keepTypedPrice(price);
  updateSendFields(changed?.id, readTripRoute());
  askPhone(customer, 'f');
  $('#f-kml').hidden = !(from && to) || !!known;
  $('#f-last').innerHTML = lastTripHtml(customer);
  if (price) {
    const need = findTrailer(findTruck(value('truck'))?.trailer)?.type || '';
    fillAgreedPrice(price, customer, from, to, need);
    $('#f-agreed').innerHTML = agreedPriceHtml(agreedPrice(customer, from, to, need));
  }
  const p = parseNumber(price?.value),
    vat = from && to ? vatRateFor({ from, to }) : 15;
  $('#f-sum').innerHTML = [
    known && `${formatInt(readMore().km || known)} كم`,
    p &&
      `يدفع العميل ${moneyExact(Math.round(p * (100 + vat)) / 100)}${vat ? ' شامل الضريبة' : '، نقل دولي'}`,
  ]
    .filter(Boolean)
    .join('، ');
}
