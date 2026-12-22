/**
 * The list behind every city field: tap, type a few letters, choose. A city that is not in the list is added from here.
 */
import { CITY_ORDER } from '../config/roads.js';
import { allCities, cleanCityName, countryOf, isForeign } from '../domain/cities.js';
import { $ } from '../lib/dom.js';
import { escapeHtml } from '../lib/format.js';
import { saveState, state } from '../state/store.js';
import { cityLabel, cityUse } from './fields.js';
import { closeSheet, searchKey, sheetHead, showSheet } from './quick-sheet.js';

const USED_LIMIT = 8;

/** Other names people type for a city. */
const OTHER_NAMES = {
  مكة: 'مكة المكرمة',
  المدينة: 'المدينة المنورة',
  بريدة: 'القصيم',
  أبها: 'عسير',
  جازان: 'جيزان',
  سكاكا: 'الجوف',
  عرعر: 'الحدود الشمالية',
  الأحساء: 'الحسا',
  الهفوف: 'الأحساء',
  الخرج: 'السيح',
  المنامة: 'مملكة البحرين',
};

/** The city field that is being filled. */
let field = null;

const chips = (cities) =>
  `<div class="cities">${cities
    .map(
      (c) =>
        `<button type="button" data-act="pickcity" data-v="${escapeHtml(c)}" aria-pressed="${field?.value === c}">${escapeHtml(cityLabel(c))}</button>`,
    )
    .join('')}</div>`;

const group = (title, cities) => (cities.length ? `<h3>${title}</h3>${chips(cities)}` : '');

function allCitiesHtml() {
  const use = cityUse(),
    used = [...use.keys()].sort((a, b) => use.get(b) - use.get(a)).slice(0, USED_LIMIT),
    rest = allCities().filter((c) => !used.includes(c)),
    inside = rest.filter((c) => !isForeign(c)),
    abroad = rest.filter(isForeign).sort((a, b) => countryOf(a).localeCompare(countryOf(b), 'ar')),
    isMain = (c) => CITY_ORDER.includes(c);
  return (
    group('الأكثر في رحلاتك', used) +
    group('المدن الرئيسية', inside.filter(isMain)) +
    group('خارج المملكة', abroad) +
    group(
      'مدن ومحافظات أخرى',
      inside.filter((c) => !isMain(c)),
    )
  );
}

/** Cities that match, those that start with the typed letters first, also without "ال". */
export function searchCities(text) {
  const key = searchKey(text).trim(),
    starts = (c) => [searchKey(c), searchKey(c).replace(/^ال/, '')].some((k) => k.startsWith(key));
  return [...new Set([...allCities(), ...cityUse().keys()])]
    .filter((c) => searchKey(`${c} ${countryOf(c)} ${OTHER_NAMES[c] || ''}`).includes(key))
    .sort((a, b) => starts(b) - starts(a));
}

function resultsHtml(text) {
  const found = searchCities(text),
    name = cleanCityName(text),
    key = searchKey(name),
    exact = found.some((c) => searchKey(c) === key || searchKey(OTHER_NAMES[c]) === key);
  return (
    (found.length ? chips(found) : '') +
    (exact || name.length < 2
      ? ''
      : /* HTML */ `<div class="add-city">
          <p>
            <b>${found.length ? 'ليست بينها؟' : 'ليست في القائمة.'}</b> أضف «${escapeHtml(name)}» وستبقى في
            قائمتك:
          </p>
          <div class="row">
            <button
              type="button"
              class="${found.length ? '' : 'go'}"
              data-act="addcity"
              data-v="0:${escapeHtml(name)}"
            >
              داخل المملكة</button
            ><button type="button" data-act="addcity" data-v="1:${escapeHtml(name)}">خارج المملكة</button>
          </div>
        </div>`)
  );
}

/** Show what matches the typed letters, or the whole list again. */
export function updateCitySearch() {
  const text = $('#city-find').value;
  $('#city-list').innerHTML = text.trim() ? resultsHtml(text) : allCitiesHtml();
}

/** Open the list for a city field. */
export function openCityPicker(select) {
  field = select;
  const label = select.closest('label')?.firstChild?.textContent.trim() || 'المدينة';
  showSheet(
    sheetHead(escapeHtml(label)) +
      /* HTML */ `<input
          id="city-find"
          type="search"
          autocomplete="off"
          enterkeyhint="done"
          aria-label="بحث عن مدينة"
          placeholder="اكتب اسم المدينة"
        />
        <div id="city-list" tabindex="-1" autofocus></div>`,
    'اختيار المدينة',
  );
  updateCitySearch();
  $('#sheet').scrollTop = 0;
  if (matchMedia('(pointer: fine)').matches) $('#city-find').focus(); // on a phone the keyboard would cover the list
}

/** Put a city in the field, as if it was chosen from it. */
export function pickCity(city) {
  const select = field;
  closeSheet();
  if (!select?.isConnected) return;
  if (![...select.options].some((o) => o.value === city)) select.add(new Option(cityLabel(city), city), 1);
  select.value = city;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Remember a new city, then choose it. Outside the kingdom means VAT at zero. */
export function addCity(name, out) {
  const city = cleanCityName(name);
  if (!city) return;
  if (!allCities().includes(city)) {
    (state.places ??= []).push({ name: city, out: out ? 1 : 0 });
    saveState();
  }
  pickCity(city);
}
