/**
 * City, customer and cargo lists.
 */
import { PAYMENT_TERMS } from '../config/constants.js';
import { CITY_ORDER } from '../config/roads.js';
import { TRAILER_KINDS } from '../config/vehicles.js';
import { countryOf, isForeign } from '../domain/cities.js';
import { findClient } from '../domain/clients.js';
import { $, fieldHtml, optionsHtml } from '../lib/dom.js';
import { normalizePhone, PHONE_HELP, tidyPhone } from '../lib/phone.js';
import { countValues, daysText, escapeHtml } from '../lib/format.js';
import { state } from '../state/store.js';

/** How often each city is on a trip: Map of name → count. */
export const cityUse = () =>
  countValues(
    state.trips
      .flatMap((r) => [r.from, r.to, ...(r.loads || []), ...(r.more || [])])
      .map((x) => x?.city || x)
      .filter(Boolean),
  );

/** City with its country, when it is abroad. */
export const cityLabel = (c) => {
  const country = countryOf(c);
  return country && country !== c ? `${c}، ${country}` : c;
};

/**
 * City options: most used first, inside the kingdom and then abroad.
 * A tap opens the searchable list instead (ui/city-picker.js); "+" opens it from the keyboard.
 */
export function cityOptions(v, blank = '') {
  const use = cityUse(),
    main = CITY_ORDER.length,
    order = (c) => (CITY_ORDER.includes(c) ? CITY_ORDER.indexOf(c) : main),
    L = [...new Set([...CITY_ORDER, ...use.keys(), ...(v ? [v] : [])])].sort(
      (a, b) => (use.get(b) || 0) - (use.get(a) || 0) || order(a) - order(b),
    ),
    group = (label, list) =>
      list.length
        ? `<optgroup label="${label}">${optionsHtml(
            list.map((c) => [c, cityLabel(c)]),
            v,
          )}</optgroup>`
        : '';
  return (
    (v && !blank ? '' : `<option value="">${blank || 'اختر المدينة'}</option>`) +
    group(
      'داخل المملكة',
      L.filter((c) => !isForeign(c)),
    ) +
    group('خارج المملكة', L.filter(isForeign)) +
    '<option value="+">كل المدن…</option>'
  );
}

/** City list with a label. */
export const cityField = (id, l, v, x = '') =>
  `<label>${l}<select id="${id}" data-city ${x}>${cityOptions(v)}</select></label>`;

/** List of earlier values with "add new". */
export const historyField = (id, l, k, v, skip, nw) => {
  const n = countValues(state.trips.map((r) => r[k])),
    L = [...n.keys()].filter((x) => !skip.includes(x)).sort((a, b) => n.get(b) - n.get(a));
  if (v && !L.includes(v)) L.unshift(v);
  return L.length
    ? /* HTML */ `<label
        >${l}<select id="${id}" data-nw="${nw}" required>
          <option value="">اختر أو أضف جديدًا</option>
          <option value="+">+ ${nw}</option>
          ${optionsHtml(
            L.map((x) => [x, x]),
            v,
          )}
        </select></label
      >`
    : fieldHtml(id, l, '', 'required autocomplete="off"');
};

/** Types of trailers. `blank` is the text of "any", or nothing when a type must be chosen. */
export const trailerTypeOptions = (value, blank) =>
  optionsHtml(
    [...(blank ? [['', blank]] : []), ...Object.keys(TRAILER_KINDS).map((k) => [k, k])],
    value || '',
  );

/** When the rest is paid. A number of days that is not in the list stays as it was agreed. */
export const paymentTermOptions = (value, blank) =>
  optionsHtml(
    [
      ...(blank ? [['', blank]] : []),
      ...[...new Set([...PAYMENT_TERMS, ...(value ? [+value] : [])])]
        .sort((a, b) => a - b)
        .map((n) => [String(n), n ? `بعد ${daysText(n)}` : 'عند التسليم']),
    ],
    value === undefined ? '' : String(value),
  );

/** Empty or loaded return. */
export const returnField = () =>
  `<label>العودة<select id="c-ret">${optionsHtml(
    [
      ['empty', 'يعود فاضي'],
      ['load', 'يعود بحمولة أخرى'],
    ],
    state.calc.ret,
  )}</select></label>`;

/** An extra loading or unloading stop. */
export const stopField = (k, c, i) =>
  /* HTML */ `<div id="pt-${i}">
    ${cityField('pc-' + i, k === 'loads' ? 'موقع تحميل إضافي' : 'موقع تنزيل قبل الأخير', c, 'required')}<button
      type="button"
      class="no"
      data-act="rmpt"
      data-v="pt-${i}"
    >
      إزالة
    </button>
  </div>`;

/** Quick choices with "other". */
export const chipField = (k, l, A, v) => {
  const on = A.includes(+v);
  return /* HTML */ `<div role="group" aria-label="${l}">
    <span class="lb">${l}</span>
    <div class="chips">
      ${A.map((a) => /* HTML */ `<button type="button" data-act="chip" data-v="${k}:${a}" aria-pressed="${a === +v}">${a}</button>`).join('')}<button
        type="button"
        data-act="chip"
        data-v="${k}:+"
        aria-pressed="${!on}"
      >
        أخرى</button
      ><input
        id="q-${k}"
        inputmode="decimal"
        aria-label="${l}"
        value="${escapeHtml(v)}"
        ${on ? ' hidden' : ''}
      />
    </div>
  </div>`;
};

/** The customer's mobile, asked for while it is not in his file. askPhone() shows or hides it. */
export const phoneField = (form) =>
  /* HTML */ `<label id="${form}-phonel" hidden
    >جوال العميل<input
      id="${form}-phone"
      inputmode="tel"
      dir="ltr"
      autocomplete="off"
      placeholder="05xxxxxxxx"
  /></label>`;

export function askPhone(customer, form) {
  const needed = !!customer && !normalizePhone(findClient(customer).phone);
  $(`#${form}-phonel`).hidden = !needed;
  $(`#${form}-phone`).required = needed;
}

/** What was typed: { phone, problem }. */
export function readPhone(form) {
  if ($(`#${form}-phonel`).hidden) return { phone: '', problem: '' };
  const phone = tidyPhone($(`#${form}-phone`).value);
  return { phone, problem: normalizePhone(phone) ? '' : PHONE_HELP };
}
