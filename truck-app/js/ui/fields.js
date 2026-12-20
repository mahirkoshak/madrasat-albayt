/**
 * City, customer and cargo lists.
 */
import { CITY_ORDER, FOREIGN_CITIES } from '../config/roads.js';
import { fieldHtml, optionsHtml } from '../lib/dom.js';
import { countValues, escapeHtml } from '../lib/format.js';
import { state } from '../state/store.js';

/** City options: most used first, inside the kingdom and then abroad. */
export function cityOptions(v, blank = '', other = 1) {
  const n = countValues(
      state.trips.flatMap((r) =>
        [r.from, r.to, ...(r.loads || []), ...(r.more || [])].map((x) => x?.city || x),
      ),
    ),
    by = (a, b) => (n.get(b) || 0) - (n.get(a) || 0) || CITY_ORDER.indexOf(a) - CITY_ORDER.indexOf(b),
    mine = [...new Set([...n.keys(), v])].filter((c) => c && !CITY_ORDER.includes(c)),
    g = (l, L) =>
      L.length
        ? `<optgroup label="${l}">${optionsHtml(
            L.sort(by).map((c) => [
              c,
              FOREIGN_CITIES[c] && FOREIGN_CITIES[c] !== c ? c + '، ' + FOREIGN_CITIES[c] : c,
            ]),
            v,
          )}</optgroup>`
        : '';
  return (
    (v && !blank ? '' : `<option value="">${blank || 'اختر المدينة'}</option>`) +
    g(
      'داخل المملكة',
      CITY_ORDER.filter((c) => !FOREIGN_CITIES[c]),
    ) +
    g(
      'خارج المملكة',
      CITY_ORDER.filter((c) => FOREIGN_CITIES[c]),
    ) +
    (other || mine.includes(v) ? g('مدن أضفتها', mine) : '') +
    (other ? '<option value="+">مدينة أخرى…</option>' : '')
  );
}

/** City list with a label. */
export const cityField = (id, l, v, x = '', other = 1) =>
  `<label>${l}<select id="${id}" ${x}>${cityOptions(v, '', other)}</select></label>`;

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
