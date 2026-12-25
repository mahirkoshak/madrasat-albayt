/**
 * The sheet behind the + and search buttons: start anything, find anything, from any page.
 */
import { fromName, toName } from '../domain/trip-places.js';
import { NAV_SECTIONS } from '../config/constants.js';
import { clientNames, findClient } from '../domain/clients.js';
import { activeDrivers, driverCity } from '../domain/drivers.js';
import { carriesFuel } from '../domain/fuel.js';
import { plateOf, trailerCity } from '../domain/fleet.js';
import { plateSearchText } from '../domain/plates.js';
import { amountOwed, isDelivered, isOverdue, tripsWithDebt, tripTruckName } from '../domain/trips.js';
import { $ } from '../lib/dom.js';
import { searchKey } from '../lib/arabic.js';
import { escapeHtml, moneyExact } from '../lib/format.js';
import { formatPhone, iconSvg } from '../lib/phone.js';
import { state } from '../state/store.js';
import { isOn, isViewOn } from '../domain/features.js';
import { canDo } from '../domain/access.js';

export { searchKey };

const RESULT_LIMIT = 9;

/** The jobs done most often: [icon, label, action, argument]. */
const JOBS = [
  ['trip', 'عرض سعر', 'newq', '', ['quotes']],
  ['direct', 'رحلة مباشرة', 'direct', '', ['quotes']],
  ['done', 'رحلة انتهت', 'donetrip', ''],
  ['bill', 'مصاريف', 'newexp', '', ['profit']],
  ['cash', 'دفعة وصلت', 'quickpay', '', ['due']],
  ['calc', 'حساب سعر', 'view', 'price', ['quotes']],
  ['client', 'عميل', 'addclient', '', ['quotes', 'due']],
  ['driver', 'سواق', 'dwedit', ':1', ['drivers']],
  ['truck', 'رأس', 'addt', ''],
  ['trailer', 'مقطورة', 'addm', ''],
];

/** The jobs of the features that are on. Without quotes the first job is a trip. */
const jobs = () =>
  [
    ...(isOn('quotes') ? [] : [['trip', 'رحلة', 'newq', '']]),
    ...(carriesFuel() ? [['fuel', 'نقلة بنزين', 'fuel', '']] : []),
    ...JOBS.filter(([, , , , needs]) => !needs || needs.some(isOn)),
  ].filter((x) => canDo(x[2]) && (x[2] !== 'view' || isViewOn(x[3])));

/** Everything that can be found: [kind, title, note, action, argument, extra words]. */
function searchIndex() {
  const pages = NAV_SECTIONS.flatMap(([section, tabs]) =>
      tabs
        .filter(([view]) => isViewOn(view))
        .map(([view, label]) => ['صفحة', label || section, '', 'view', view]),
    ),
    newest = [...state.trips].sort((a, b) => b.created - a.created);
  return [
    ...(isViewOn('truck') ? state.trucks : []).map((t) => [
      'شاحنة',
      t.name,
      t.city,
      'open',
      t.id,
      plateSearchText(t.plate),
    ]),
    ...(isViewOn('trailers') ? state.trailers : []).map((m) => [
      'مقطورة',
      m.name,
      trailerCity(m),
      'openm',
      m.id,
      `${m.type} ${plateSearchText(plateOf(m))}`,
    ]),
    ...(isViewOn('drivers') ? activeDrivers() : []).map((d) => [
      'سواق',
      d.name,
      driverCity(d),
      'dfile',
      d.id,
      formatPhone(d.phone),
    ]),
    ...(isViewOn('client') ? clientNames() : []).map((n) => [
      'عميل',
      n,
      findClient(n).person || '',
      'client',
      n,
      formatPhone(findClient(n).phone),
    ]),
    ...(isViewOn('trips') ? newest : []).map((r) => [
      'رحلة',
      `${fromName(r)} ← ${toName(r)}`,
      `${r.id}، ${r.customer}`,
      'trip',
      r.id,
      `${r.cargo} ${r.bayan} ${r.order || ''} ${r.slip || ''} ${tripTruckName(r)}`,
    ]),
    ...pages,
    ...(isViewOn('features') ? [['صفحة', 'المميزات', 'تشغيل وإيقاف', 'view', 'features', '']] : []),
    ...(isViewOn('users') ? [['صفحة', 'المستخدمون والصلاحيات', '', 'view', 'users', '']] : []),
  ];
}

/** Results of a search, every typed word must match. */
export function searchLedger(query) {
  const words = searchKey(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  return searchIndex()
    .filter((x) => {
      const text =
        searchKey([x[0], x[1], x[2], x[5] || ''].join(' ')) + ' ' + searchKey(x[5] || '').replace(/\s/g, '');
      return words.every((w) => text.includes(w));
    })
    .slice(0, RESULT_LIMIT);
}

const resultsHtml = (query) =>
  searchLedger(query)
    .map(
      ([kind, title, note, action, value]) =>
        /* HTML */ `<button type="button" class="hit" data-act="${action}" data-v="${escapeHtml(value)}">
          <span
            ><b>${escapeHtml(title)}</b>${note ? ` <span class="soft">${escapeHtml(note)}</span>` : ''}</span
          ><span class="tag">${kind}</span>
        </button>`,
    )
    .join('') || '<p class="soft" style="padding:12px 4px">لا توجد نتائج.</p>';

const jobsHtml = () =>
  `<div class="jobs">${jobs()
    .map(
      ([icon, label, action, value]) =>
        `<button type="button" data-act="${action}" data-v="${value}"><i>${iconSvg(icon)}</i>${label}</button>`,
    )
    .join('')}</div>`;

/** Show the results, or the jobs again when the search is empty. */
export function updateSearch() {
  const query = $('#find').value;
  $('#found').innerHTML = query.trim() ? resultsHtml(query) : jobsHtml();
}

/** Fill the sheet and open it. */
export function showSheet(html, label) {
  const sheet = $('#sheet');
  sheet.setAttribute('aria-label', label);
  sheet.innerHTML = html;
  if (!sheet.open) sheet.showModal();
}

/** Title and close button of the sheet. */
export const sheetHead = (title) =>
  /* HTML */ `<div class="row sheet-head">
    <h2>${title}</h2>
    <button type="button" data-act="closesheet" aria-label="إغلاق">${iconSvg('close')}</button>
  </div>`;

/** Open the sheet: with the keyboard for a search, or with the jobs to start. */
export function openQuickSheet(searching) {
  showSheet(
    /* HTML */ `<div class="sheet-head find">
        ${iconSvg('search')}<input
          id="find"
          type="search"
          autocomplete="off"
          enterkeyhint="search"
          aria-label="بحث"
          placeholder="شاحنة، سواق، عميل، مدينة، رقم رحلة"
          ${searching ? 'autofocus' : ''}
        /><button type="button" data-act="closesheet" aria-label="إغلاق">${iconSvg('close')}</button>
      </div>
      <div id="found" ${searching ? '' : 'autofocus tabindex="-1"'}>${jobsHtml()}</div>
      <div class="row peek">
        ${isViewOn('features') ? '<button type="button" data-act="view" data-v="features">المميزات</button><button type="button" data-act="view" data-v="users">الصلاحيات</button>' : ''}${isViewOn('driver') ? '<button type="button" data-act="view" data-v="driver">شاشة السواق</button>' : ''}${isViewOn('customer') ? '<button type="button" data-act="view" data-v="customer">شاشة العميل</button>' : ''}
      </div>`,
    'بحث وإضافة',
  );
  if (searching) $('#find').focus();
}

/** Money that is expected, of everyone or of one customer. Each line is recorded in one tap. */
export function openPaymentSheet(customer) {
  const L = tripsWithDebt()
    .filter((r) => !customer || r.customer === customer)
    .sort((a, b) => isOverdue(b) - isOverdue(a) || (a.endAt || 9e15) - (b.endAt || 9e15));
  showSheet(
    sheetHead('أي دفعة وصلت؟') +
      (L.map(
        (r) =>
          /* HTML */ `<div class="line">
            <button type="button" class="hit" data-act="trip" data-v="${r.id}">
              <span
                ><b>${escapeHtml(r.customer)}</b><br /><span class="${isOverdue(r) ? 'bad' : 'soft'}"
                  >${escapeHtml(fromName(r))} ←
                  ${escapeHtml(toName(r))}${isDelivered(r) ? (isOverdue(r) ? '، متأخرة' : '') : '، المقدم'}</span
                ></span
              >
            </button>
            <button type="button" class="go" data-act="payfull" data-v="${r.id}">
              وصل ${moneyExact(amountOwed(r))}
            </button>
          </div>`,
      ).join('') || '<p style="padding-block:12px">لا توجد مبالغ مستحقة.</p>') +
      '',
    'تسجيل دفعة',
  );
}

export function closeSheet() {
  $('#sheet')?.close();
}
