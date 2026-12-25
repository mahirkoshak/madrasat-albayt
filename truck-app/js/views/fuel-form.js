/**
 * Short form of a fuel run: from a loading plant to one of our stations, or to a customer.
 */
import { FUEL_PRODUCTS, SITE_KINDS } from '../config/fuel.js';
import { PLACEHOLDER_CUSTOMERS } from '../domain/clients.js';
import { isOn } from '../domain/features.js';
import { findSite, knownDistance, lastRun, runDays, siteDistance, sitesOf } from '../domain/fuel.js';
import { googleMapsUrl } from '../domain/routes.js';
import { $, fieldHtml, optionsHtml } from '../lib/dom.js';
import { escapeHtml, moneyExact, parseNumber } from '../lib/format.js';
import { keepPaper } from '../lib/papers.js';
import { setCurrentView, state } from '../state/store.js';
import { askPhone, cityField, historyField, phoneField } from '../ui/fields.js';
import { doneSectionHtml, kindSwitchHtml, sendFieldsHtml, updateSendFields } from '../ui/send-fields.js';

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

/** The order that the manager placed on the site of the plant. */
const orderHtml = (preset) =>
  /* HTML */ `<div class="grid pair" style="margin-top:14px;align-items:end">
    ${fieldHtml('f-order', 'رقم طلب أرامكو (اختياري)', '', 'maxlength="40" autocomplete="off"')}<label
      id="f-hourl"
      >ساعة التعبئة<input type="time" id="f-hour" value="${preset.loadHour || ''}"
    /></label>
    <label class="file"
      ><span id="f-papern">ملف الطلب (PDF أو صورة)</span
      ><input type="file" id="f-paper" accept="image/*,application/pdf"
    /></label>
  </div>`;

/** The file chosen in the open form. */
let orderPaper = null;
export const chosenOrderPaper = () => orderPaper;

export function addOrderPaper(file) {
  keepPaper(file, (paper) => {
    orderPaper = paper;
    if ($('#f-papern')) $('#f-papern').textContent = 'اختير الملف';
  });
}

export function openFuelForm(preset = {}) {
  orderPaper = null;
  setCurrentView('trips');
  const load = siteByName(preset.fromSite, ['load']) || sitesOf('load')[0],
    drop = siteByName(preset.toSite, ['own', 'customer']);
  $('#app').innerHTML = /* HTML */ `<div class="in">
    <section class="sec">
      <h1>نقلة بنزين</h1>
      ${kindSwitchHtml(true)}
      <form id="ff">
        ${orderHtml(preset)}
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
        <div class="grid" style="margin-top:14px">${phoneField('f')}</div>
        <div class="grid pair" style="margin-top:14px;align-items:start">
          <label
            >النوع<select id="f-product" ${preset.cargo ? 'data-hand="1"' : ''}>
              ${optionsHtml(
                FUEL_PRODUCTS.map((x) => [x, x]),
                preset.cargo || 'ديزل',
              )}
            </select></label
          ><label
            >الكمية<select id="f-amount">
              ${optionsHtml(
                [
                  ['full', 'حمولة كاملة'],
                  ['part', 'أحدد اللترات'],
                ],
                preset.liters ? 'part' : 'full',
              )}
            </select></label
          >${fieldHtml('f-liters', 'الكمية باللتر', preset.liters || '', 'inputmode="decimal"')}
          ${fieldHtml('f-km', 'المسافة (كم، اختياري)', preset.km || '', 'inputmode="decimal"')}
        </div>
        <p class="soft" id="f-kmn" style="margin-top:8px"></p>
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
          ${sendFieldsHtml({ fuel: true, truck: preset.truck, driver: preset.driver, now: preset.now })}
        </div>
        <div id="f-checks"></div>
        ${doneSectionHtml(true)} ${savedSitesHtml()}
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
    unit = val('unit'),
    // a price for each litre needs the litres
    full = val('amount') === 'full' && (own || unit !== 'liter'),
    liters = full ? 0 : parseNumber(val('liters')),
    rate = own ? 0 : parseNumber(val('rate'));
  return {
    load,
    drop,
    own,
    full,
    liters,
    unit: own ? 'trip' : unit,
    rate,
    price: Math.round((unit === 'liter' ? liters * rate : rate) * 100) / 100,
    product: val('product'),
    km: parseNumber(val('km')),
    kmTyped: !!$('#f-km').dataset.hand && !!val('km'),
  };
}

/** The road as the checks of trucks and drivers need it. */
export const fuelRoute = (x) => ({
  from: x.load?.city || '',
  to: x.drop?.city || '',
  km: x.km,
  days: runDays(x.km),
  fuel: true,
  liters: x.liters,
  own: x.own,
});

/** Fill what earlier runs to the same place tell, without touching what the user typed. */
function fillFromLastRun({ load, drop }) {
  const last = drop && !drop.isNew && lastRun(load, drop),
    put = (k, v) => {
      const e = $('#f-' + k);
      if (!e.dataset.hand && v) e.value = v;
    };
  if (last) {
    $('#f-truck').dataset.prefer = last.truck || '';
    if ($('#f-driver')) $('#f-driver').dataset.prefer = last.driver || '';
    put('product', last.cargo);
    if (!$('#f-amount').dataset.hand) {
      $('#f-amount').value = last.liters ? 'part' : 'full';
      put('liters', last.liters);
    }
    if (!$('#f-rate').dataset.hand && last.rate) {
      $('#f-rate').value = last.rate;
      $('#f-unit').value = last.unit;
    }
  }
}

/** Where the suggested distance comes from, with a link to check it on the map. */
function distanceNote({ load, drop, km }) {
  if (!load?.city || !drop?.city) return '';
  const place = (s) => (s.name ? `${s.name}، ${s.city}` : s.city),
    link = `<a class="t" target="_blank" rel="noopener" href="${escapeHtml(googleMapsUrl([place(load), place(drop)]))}">خرائط قوقل</a>`;
  if ($('#f-km').dataset.hand && km) return link;
  return `${knownDistance(load, drop) ? 'المسافة من نقلة سابقة.' : load.city === drop.city ? `تقدير لداخل ${escapeHtml(load.city)}، عدّلها مرة واحدة وسنتذكرها.` : 'المسافة بين المدينتين.'} ${link}`;
}

export function updateFuelForm(changed) {
  if (!$('#ff')) return;
  const id = changed?.id || '';
  if (['f-product', 'f-amount', 'f-liters', 'f-rate', 'f-km'].includes(id)) changed.dataset.hand = 1;
  let x = readFuelForm();
  for (const end of ['load', 'drop']) $(`#f-${end}new`).hidden = !x[end]?.isNew;
  $('#f-dropc').hidden = x.drop?.kind !== 'customer';
  askPhone(x.drop?.kind === 'customer' ? x.drop.customer : '', 'f');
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
  $('#f-liters').closest('label').hidden = x.full;
  $('#f-liters').required = !x.full;
  $('#f-kmn').innerHTML = distanceNote(x);
  updateSendFields(id, fuelRoute(x));
  $('#f-hourl').hidden = $('#f-now').value === 'done';
  $('#f-sum').innerHTML = x.own
    ? 'إلى محطاتنا: تُحسب تكلفتها فقط، بلا سعر.'
    : x.price
      ? `السعر ${moneyExact(x.price)}، ويدفع العميل ${moneyExact(Math.round(x.price * 115) / 100)} شامل الضريبة.`
      : '';
}
