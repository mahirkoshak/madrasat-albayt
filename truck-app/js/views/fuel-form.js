/**
 * Short form of a fuel run: from a loading plant to one of our stations, or to a customer.
 */
import { FUEL_PRODUCTS, SITE_KINDS } from '../config/fuel.js';
import { PLACEHOLDER_CUSTOMERS } from '../domain/clients.js';
import { isOn } from '../domain/features.js';
import { findSite, lastRun, runDays, siteDistance, sitesOf } from '../domain/fuel.js';
import { $, fieldHtml, optionsHtml } from '../lib/dom.js';
import { escapeHtml, moneyExact, parseNumber } from '../lib/format.js';
import { setCurrentView, state } from '../state/store.js';
import { cityField, historyField } from '../ui/fields.js';
import { kindSwitchHtml, sendFieldsHtml, updateSendFields } from '../ui/send-fields.js';

const NEW = 'new:'; // value of the "add" options: new:<kind>
const val = (k) => $('#f-' + k)?.value.trim() || '';

/** Prices matter only when quotes, debts or profit are followed. */
export const followsPrices = () => ['quotes', 'due', 'profit'].some(isOn);

const siteLabel = (s) => (s.customer && s.customer !== s.name ? `${s.customer}، ${s.name}` : s.name);
const siteOptions = (kind) => sitesOf(kind).map((s) => [s.id, siteLabel(s)]);
const group = (kind, add, chosen) =>
  `<optgroup label="${SITE_KINDS[kind]}">${optionsHtml([...siteOptions(kind), [NEW + kind, '+ ' + add]], chosen)}</optgroup>`;

/** Fields of a site that is not in the list yet. */
const newSiteHtml = (end) =>
  /* HTML */ `<div class="box" id="f-${end}new" hidden>
    <div class="grid" style="align-items:start">
      ${end === 'drop' ? `<div id="f-dropc">${historyField('f-customer', 'العميل', 'customer', '', PLACEHOLDER_CUSTOMERS, 'عميل جديد')}</div>` : ''}
      ${fieldHtml(`f-${end}name`, 'اسم الموقع', '', 'maxlength="60" autocomplete="off"')}${cityField(`f-${end}city`, 'المدينة', '')}
    </div>
  </div>`;

const siteByName = (name, kinds) => state.sites.find((s) => s.name === name && kinds.includes(s.kind));

const savedSitesHtml = () =>
  /* HTML */ `<details>
    <summary>المواقع المحفوظة</summary>
    <ul class="items">
      ${state.sites
        .map(
          (s) =>
            /* HTML */ `<li class="item">
              <span>${escapeHtml(siteLabel(s))}<br /><small>${escapeHtml(s.city)}</small></span
              ><button type="button" class="no" data-act="delsite" data-v="${s.id}">حذف</button>
            </li>`,
        )
        .join('')}
    </ul>
  </details>`;

export function openFuelForm(preset = {}) {
  setCurrentView('trips');
  const load = siteByName(preset.fromSite, ['load']) || sitesOf('load')[0],
    drop = siteByName(preset.toSite, ['own', 'customer']);
  $('#app').innerHTML = /* HTML */ `<div class="in">
    <section class="sec">
      <h1>نقلة وقود</h1>
      ${kindSwitchHtml(true)}
      <form id="ff">
        <div class="grid pair" style="margin-top:14px;align-items:start">
          <label
            >التعبئة من<select id="f-load" required>
              ${optionsHtml([...siteOptions('load'), [NEW + 'load', '+ موقع تعبئة']], load?.id)}
            </select></label
          ><label
            >التوصيل إلى<select id="f-drop" required>
              <option value="">اختر المكان</option>
              ${group('own', 'محطة لنا', drop?.id)}${group('customer', 'مصنع أو شركة', drop?.id)}
            </select></label
          >
        </div>
        ${newSiteHtml('load')}${newSiteHtml('drop')}
        <div class="grid pair" style="margin-top:14px;align-items:start">
          <label
            >النوع<select id="f-product" ${preset.cargo ? 'data-hand="1"' : ''}>
              ${optionsHtml(
                FUEL_PRODUCTS.map((x) => [x, x]),
                preset.cargo || 'ديزل',
              )}
            </select></label
          >${fieldHtml('f-liters', 'الكمية باللتر', preset.liters || '', `inputmode="decimal" required ${preset.liters ? 'data-hand="1"' : ''}`)}
          ${fieldHtml('f-km', 'المسافة بالكيلومترات', preset.km || '', 'inputmode="decimal" required')}
        </div>
        <div class="grid pair" id="f-pay" style="margin-top:14px;align-items:start">
          ${fieldHtml('f-rate', 'السعر دون ضريبة', preset.rate || '', `inputmode="decimal" ${preset.rate ? 'data-hand="1"' : ''}`)}<label
            >طريقة حساب السعر<select id="f-unit">
              ${optionsHtml(
                [
                  ['trip', 'للنقلة كاملة'],
                  ['liter', 'لكل لتر'],
                ],
                preset.unit === 'liter' ? 'liter' : 'trip',
              )}
            </select></label
          >
        </div>
        <p class="soft" id="f-sum" style="margin-top:10px" aria-live="polite"></p>
        <div class="grid" style="margin-top:14px;align-items:start">
          ${sendFieldsHtml({ fuel: true, truck: preset.truck })}
        </div>
        <div id="f-checks"></div>
        ${savedSitesHtml()}
        <div class="row savebar">
          <button class="go">حفظ النقلة</button><button type="button" data-act="back">إلغاء</button>
        </div>
      </form>
    </section>
  </div>`;
  updateFuelForm();
  scrollTo(0, 0);
}

/** The site of one end: a saved one, or what was typed for a new one ({ isNew: true }). */
function readSite(end) {
  const v = val(end);
  if (!v.startsWith(NEW)) return findSite(v);
  const kind = v.slice(NEW.length),
    customer = kind === 'customer' ? val('customer') : '';
  return { isNew: true, kind, customer, name: val(end + 'name') || customer, city: val(end + 'city') };
}

/** Everything in the form, for the update and for saving. */
export function readFuelForm() {
  const load = readSite('load'),
    drop = readSite('drop'),
    own = drop?.kind === 'own',
    liters = parseNumber(val('liters')),
    unit = val('unit'),
    rate = own ? 0 : parseNumber(val('rate'));
  return {
    load,
    drop,
    own,
    liters,
    unit: own ? 'trip' : unit,
    rate,
    price: Math.round((unit === 'liter' ? liters * rate : rate) * 100) / 100,
    product: val('product'),
    km: parseNumber(val('km')),
  };
}

/** The road as the checks of trucks and drivers need it. */
export const fuelRoute = (x) => ({
  from: x.load?.city || '',
  to: x.drop?.city || '',
  km: x.km,
  days: runDays(x.km),
  fuel: true,
});

/** Fill what earlier runs to the same place tell, without touching what the user typed. */
function fillFromLastRun({ load, drop }) {
  const last = drop && !drop.isNew && lastRun(load, drop),
    put = (k, v) => {
      const e = $('#f-' + k);
      if (!e.dataset.hand && v) e.value = v;
    };
  if (last) {
    put('product', last.cargo);
    put('liters', last.liters);
    if (!$('#f-rate').dataset.hand && last.rate) {
      $('#f-rate').value = last.rate;
      $('#f-unit').value = last.unit;
    }
  }
}

export function updateFuelForm(changed) {
  if (!$('#ff')) return;
  const id = changed?.id || '';
  if (['f-product', 'f-liters', 'f-rate', 'f-km'].includes(id)) changed.dataset.hand = 1;
  let x = readFuelForm();
  for (const end of ['load', 'drop']) $(`#f-${end}new`).hidden = !x[end]?.isNew;
  $('#f-dropc').hidden = x.drop?.kind !== 'customer';
  // hidden fields must not stop the form
  if ($('#f-customer')) $('#f-customer').required = !!x.drop?.isNew && x.drop.kind === 'customer';
  const priced = !!x.drop && !x.own && followsPrices();
  $('#f-pay').hidden = !priced;
  $('#f-rate').required = priced;
  if (id === 'f-load' || id === 'f-drop') {
    delete $('#f-km').dataset.hand;
    fillFromLastRun(x);
  }
  if (!$('#f-km').dataset.hand && /^f-(load|drop)/.test(id))
    $('#f-km').value = siteDistance(x.load, x.drop) || '';
  x = readFuelForm();
  updateSendFields(id, fuelRoute(x));
  $('#f-sum').innerHTML = x.own
    ? 'إلى محطاتنا: تُحسب تكلفتها فقط، بلا سعر.'
    : x.price
      ? `السعر ${moneyExact(x.price)}، ويدفع العميل ${moneyExact(Math.round(x.price * 115) / 100)} شامل الضريبة.`
      : '';
}
