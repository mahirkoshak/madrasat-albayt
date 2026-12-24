/**
 * Short form of a trip that is already agreed (by phone or WhatsApp): no quote, no link and no approval.
 */
import { agreedPrice, clientTrips, findClient, PLACEHOLDER_CUSTOMERS } from '../domain/clients.js';
import { isOn } from '../domain/features.js';
import { findTrailer, findTruck } from '../domain/fleet.js';
import { distanceKm, vatRateFor } from '../domain/routes.js';
import { $, fieldHtml } from '../lib/dom.js';
import { escapeHtml, formatInt, money, moneyExact, parseNumber } from '../lib/format.js';
import { iconSvg, normalizePhone } from '../lib/phone.js';
import { setCurrentView } from '../state/store.js';
import { agreedPriceHtml, fillAgreedPrice, keepTypedPrice } from '../ui/agreed-price.js';
import { cityField, historyField } from '../ui/fields.js';
import { kindSwitchHtml, sendFieldsHtml, updateSendFields } from '../ui/send-fields.js';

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
          }<label id="f-phonel" hidden
            >جوال العميل (اختياري)<input
              id="f-phone"
              inputmode="tel"
              dir="ltr"
              autocomplete="off"
              placeholder="05xxxxxxxx"
          /></label>
        </div>
        <div id="f-last"></div>
        <div class="grid pair" style="margin-top:14px;align-items:start">
          ${cityField('f-from', 'من', preset.from || '', 'required')}${cityField('f-to', 'إلى', preset.to || '', 'required')}
        </div>
        <div class="grid" style="margin-top:14px;align-items:start">
          <label id="f-kml" hidden>المسافة بالكيلومترات<input id="f-km" inputmode="decimal" /></label>
          ${hasCustomer() ? fieldHtml('f-price', 'السعر دون ضريبة', preset.price || '', 'inputmode="decimal" required') : ''}
          ${fieldHtml('f-cargo', 'البضاعة (اختياري)', preset.cargo || '', 'maxlength="80" autocomplete="off"')}
        </div>
        <div class="chips" id="f-agreed"></div>
        <p class="soft" id="f-sum" style="margin-top:10px" aria-live="polite"></p>
        <div class="grid" style="margin-top:14px;align-items:start">
          ${sendFieldsHtml({ truck: preset.truck })}
        </div>
        <div id="f-checks"></div>
        <div class="row savebar">
          <button class="go">حفظ الرحلة</button><button type="button" data-act="back">إلغاء</button>
        </div>
      </form>
    </section>
  </div>`;
  updateTripForm();
  scrollTo(0, 0);
}

/** Offer the customer's last trip while the road is still empty. */
function lastTripHtml(customer) {
  if (!customer || (value('from') && value('to'))) return '';
  const last = clientTrips(customer).find((r) => r.price && !r.liters);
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
  return { from, to, km: (from && to && distanceKm(from, to)) || parseNumber(value('km')) };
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
  $('#f-phonel').hidden = !customer || !!normalizePhone(findClient(customer).phone);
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
    known && `${formatInt(known)} كم`,
    p &&
      `يدفع العميل ${moneyExact(Math.round(p * (100 + vat)) / 100)}${vat ? ' شامل الضريبة' : '، نقل دولي'}`,
  ]
    .filter(Boolean)
    .join('، ');
}
