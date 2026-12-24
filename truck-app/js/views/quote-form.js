/**
 * New quote form. Distance, days and VAT fill themselves; what the user types stays until the route changes.
 */
import { TRAILER_KINDS } from '../config/vehicles.js';
import { estimateCost } from '../domain/costing.js';
import { distanceKm, googleMapsUrl, roadBetween, vatRateFor } from '../domain/routes.js';
import { agreedPrice, clientTrips, PLACEHOLDER_CUSTOMERS } from '../domain/clients.js';
import { priceQuantity } from '../domain/trips.js';
import { $, clearFieldError, fieldHtml, optionsHtml, setFieldValue } from '../lib/dom.js';
import {
  daysText,
  escapeHtml,
  formatDate,
  formatDecimal,
  formatInt,
  isoDate,
  money,
  moneyExact,
  parseNumber,
} from '../lib/format.js';
import { iconSvg } from '../lib/phone.js';
import { setCurrentView, state } from '../state/store.js';
import { agreedPriceHtml, fillAgreedPrice } from '../ui/agreed-price.js';
import { askPhone, phoneField, chipField, cityField, historyField, stopField } from '../ui/fields.js';
import { KM_PER_DAY } from '../config/constants.js';

/** Stops chosen in the form. */
export const quoteStops = () => {
  const g = (k) =>
      [...document.querySelectorAll('#pts-' + k + ' select')]
        .map((x) => x.value)
        .filter((x) => x && x !== '+'),
    c = (k) => {
      const v = $('#q-' + k).value;
      return v === '+' ? '' : v;
    };
  return [c('from'), ...g('loads'), ...g('more'), c('to')];
};

/** Recalculate after the route changed. */
export function resetRouteFields() {
  for (const k of ['km', 'empty', 'days']) delete $('#q-' + k).dataset.hand;
  updateRouteFields();
}

/** Fill distance, return, days and VAT rate. */
export function updateRouteFields(src) {
  if (!$('#qf')) return;
  const P = quoteStops(),
    a = P[0],
    b = P[P.length - 1],
    K = $('#q-km'),
    E = $('#q-empty'),
    D = $('#q-days'),
    V = $('#q-vat'),
    N = $('#q-kmn'),
    load = $('#q-ret').value === 'load',
    R = P.slice(1).map((x, i) => roadBetween(P[i], x)),
    L = R.map((x) => x.km),
    sum = a && b && !L.includes(null) ? L.reduce((s, x) => s + x, 0) : 0,
    hand = (e) => !!e.dataset.hand;
  if (!hand(K) && src !== 'q-km') K.value = sum || '';
  const km = parseNumber(K.value),
    back = distanceKm(b, a);
  E.readOnly = load;
  if (load) E.value = 0;
  else if (!hand(E) && src !== 'q-empty') E.value = !km ? '' : hand(K) || !back ? km : back;
  if (!hand(D) && src !== 'q-days')
    D.value = km ? Math.ceil((km + parseNumber(E.value)) / KM_PER_DAY) + 1 : '';
  if (V && !hand(V))
    V.value = String(
      vatRateFor({
        from: a,
        to: b,
        loads: P.slice(1, -1),
      }),
    );
  for (const e of [K, D]) if (e.value) clearFieldError(e);
  const link =
      a && b
        ? `<a class="t" target="_blank" rel="noopener" href="${escapeHtml(googleMapsUrl(P.filter(Boolean)))}">خرائط قوقل</a>`
        : '',
    unknown = R.findIndex((x) => x.km === null),
    from = (source) => R.some((x) => x.source === source),
    origin = from('near')
      ? `المسافة تقريبية، راجعها في ${link}.`
      : from('trip')
        ? `المسافة من رحلة سابقة. ${link}`
        : `المسافة من خريطة الطرق <a class="t" target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>. ${link}`;
  N.innerHTML =
    !a || !b
      ? ''
      : unknown >= 0
        ? `المسافة بين ${escapeHtml(P[unknown])} و${escapeHtml(P[unknown + 1])} غير معروفة، اكتبها من ${link}.`
        : !sum
          ? 'اكتب المسافة بينهما.'
          : `${escapeHtml(P.filter((x, i) => x !== P[i - 1]).join(' ← '))}: ${formatInt(sum)} كم${L.length > 1 ? ` (${L.map(formatInt).join(' + ')})` : ''}. ${origin}${hand(K) || hand(E) || hand(D) ? ' <button type="button" data-act="autokm" style="min-height:36px;padding:2px 12px">إعادة الحساب التلقائي</button>' : ''}`;
}

/** Expected cost and profit, for the owner. */
export function updateEstimate() {
  const v = (k) => parseNumber($('#q-' + k).value),
    e = $('#q-est');
  if (!v('km') || !state.trucks.length) {
    e.textContent = '';
    return;
  }
  const o = {
      unit: $('#q-unit').value,
      weight: v('weight'),
      days: Math.max(1, v('days')),
      km: v('km'),
      empty: v('empty'),
      need: $('#q-need').value,
    },
    c = estimateCost(o),
    p = Math.round(priceQuantity(o) * v('rate'));
  e.innerHTML = `لك وحدك: التكلفة التقديرية ${money(c)} دون الرسوم${p ? `، ${p < c ? '<b class="bad">والخسارة المتوقعة' : '<b class="good">والربح المتوقع'} ${money(Math.abs(p - c))}</b>` : ''}.`;
}

/** A part of the form that is ready filled: closed, with its values in the title. */
const fold = (id, title, html) =>
  /* HTML */ `<details id="q-f-${id}">
    <summary><span>${title}</span><span class="soft" id="q-s-${id}"></span></summary>
    <div class="fold-in">${html}</div>
  </details>`;

/** Values shown in the titles of the closed parts. */
function updateFoldTitles() {
  const v = (k) => $('#q-' + k).value,
    chosen = (k) => $('#q-' + k).selectedOptions[0]?.textContent || '',
    set = (id, parts) => ($('#q-s-' + id).textContent = parts.filter(Boolean).join('، '));
  set('dist', [v('km') && `${v('km')} كم`, v('days') && daysText(parseNumber(v('days')))]);
  set('req', [v('date') && formatDate(+new Date(v('date') + 'T08:00')), v('need')]);
  set('pay', [`${v('vat')}%`, v('dep') && `مقدم ${v('dep')}`, chosen('term')]);
  set('wait', [`${v('free')} ساعة مجانًا`, v('late') && `${v('late')} بعدها`]);
  // a distance we do not know must be typed, so its part opens by itself
  if (v('from') && v('to') && !v('km')) $('#q-f-dist').open = true;
}

const agreedNow = () =>
  $('#q-unit').value === 'trip'
    ? agreedPrice($('#q-customer').value, $('#q-from').value, $('#q-to').value, $('#q-need').value)
    : undefined;

/** Fill the price agreed with the customer for this road, unless the user typed another. */
export function updateAgreedPrice() {
  if ($('#q-unit').value !== 'trip') return;
  const v = (k) => $('#q-' + k).value;
  fillAgreedPrice($('#q-rate'), v('customer'), v('from'), v('to'), v('need'));
}

/** VAT, total and payment text. */
export function updateTotals() {
  updateEstimate();
  updateFoldTitles();
  $('#q-before').innerHTML = agreedPriceHtml(agreedNow()) || earlierPricesHtml();
  const v = (k) => parseNumber($('#q-' + k).value),
    u = $('#q-unit').value,
    o = {
      unit: u,
      weight: v('weight'),
      days: Math.max(1, v('days')),
    },
    p = Math.round(priceQuantity(o) * v('rate')),
    t = v('vat'),
    g = Math.round(p * (100 + t)) / 100,
    dep = v('dep'),
    T = $('#q-term'),
    n = (x) => (x ? formatDecimal(x) : '');
  $('#q-ratel').textContent = {
    trip: 'سعر الرحلة دون ضريبة',
    ton: 'سعر الطن دون ضريبة',
    day: 'سعر اليوم دون ضريبة',
  }[u];
  $('#q-vatv').value = p ? formatDecimal(g - p) : '';
  $('#q-total').value = n(g);
  $('#q-vatn').hidden = t > 0;
  $('#q-sum').innerHTML = !p
    ? ''
    : `${u === 'trip' ? '' : `السعر ${money(p)} (${formatInt(priceQuantity(o))} ${u === 'ton' ? 'طن' : 'يوم'} × ${formatDecimal(v('rate'))}). `}${dep > g ? '<span class="bad">المقدم أكبر من الإجمالي.</span>' : `يدفع العميل ${moneyExact(g)}${dep ? `: المقدم ${moneyExact(dep)}، والباقي ${moneyExact(g - dep)}` : ''} ${T.value === '0' ? 'عند التسليم' : T.selectedOptions[0].textContent + ' من التسليم'}.`}`;
}

/** What a new quote takes from an earlier trip. */
export const presetFromTrip = (r) =>
  Object.fromEntries(
    [
      'customer',
      'cargo',
      'weight',
      'need',
      'from',
      'to',
      'km',
      'empty',
      'days',
      'unit',
      'rate',
      'vat',
      'term',
      'free',
      'late',
    ].map((k) => [k, r[k] ?? (k === 'rate' ? r.price : undefined)]),
  );

/** Offer the customer's last trip, so that a regular order takes one tap. */
export function updateLastTrip() {
  const typed = $('#q-customer')?.value.trim();
  askPhone(PLACEHOLDER_CUSTOMERS.includes(typed) ? '' : typed, 'q');
  const name = $('#q-customer')?.value,
    last =
      name &&
      !$('#qf').dataset.v &&
      clientTrips(name).find((r) => r.price && !PLACEHOLDER_CUSTOMERS.includes(r.customer));
  $('#q-last').innerHTML = last
    ? /* HTML */ `<button type="button" class="again" data-act="likelast" data-v="${last.id}">
        <span
          ><b>مثل آخر رحلة</b><br /><span class="soft"
            >${escapeHtml(last.from)} ← ${escapeHtml(last.to)}، ${escapeHtml(last.cargo)}
            ${formatInt(last.weight)} طن، ${money(last.price)}</span
          ></span
        >${iconSvg('go')}
      </button>`
    : '';
}

/** Fill the open form from an earlier trip. */
export function applyQuotePreset(x) {
  for (const k of ['cargo', 'need', 'from', 'to']) if (x[k]) setFieldValue('q-' + k, x[k]);
  for (const k of ['weight', 'rate']) $('#q-' + k).value = x[k] ?? '';
  for (const k of ['unit', 'term']) if (x[k] !== undefined) $('#q-' + k).value = String(x[k]);
  delete $('#q-rate').dataset.hand;
  updateAgreedPrice();
  resetRouteFields();
  updateTotals();
}

/** Prices taken before for the same road, newest first. */
function earlierPricesHtml() {
  const [from, to] = [$('#q-from').value, $('#q-to').value],
    before = state.trips
      .filter((r) => r.from === from && r.to === to && r.price && (r.unit || 'trip') === 'trip')
      .sort((a, b) => b.created - a.created)
      .map((r) => r.price),
    prices = [...new Set(before)].slice(0, 3);
  return prices.length && $('#q-unit').value === 'trip'
    ? `<span class="soft">أسعارك السابقة على الطريق:</span>${prices.map((p) => `<button type="button" data-act="useprice" data-v="${p}">${money(p)}</button>`).join('')}`
    : '';
}

/** Show the form: for a trip to edit, for a preset, or empty. */
export function openQuoteForm(trip, preset) {
  const r = trip,
    source = trip || preset;
  const x = {
    unit: 'trip',
    term: 30,
    dep: '',
    free: state.cfg.free,
    late: state.cfg.late,
    loads: [],
    more: [],
    ...(source || {
      customer: '',
      from: '',
      to: '',
      cargo: '',
      weight: '',
      rate: '',
      km: '',
      empty: '',
      days: '',
    }),
  };
  setCurrentView('trips');
  const F = ([k, l, q = 'inputmode="decimal" required']) => fieldHtml('q-' + k, l, x[k] ?? '', q),
    nv = (v, d) => (v === d ? '' : v);
  $('#app').innerHTML = /* HTML */ `<div class="in">
    <section class="sec">
      <div class="row" style="justify-content:space-between">
        <h1>${r ? 'تعديل عرض السعر' : 'عرض سعر جديد'}</h1>
        ${r ? '' : '<button type="button" data-act="direct">اتفقنا، رحلة مباشرة</button>'}
      </div>
      <details class="aibox aix" ${r ? '' : ' open'}>
        <summary>املأ العرض من رسالة العميل</summary>
        <textarea
          id="q-msg"
          rows="3"
          maxlength="4000"
          aria-label="رسالة العميل"
          placeholder="مثال: أبغى سطحة من جدة للرياض، حديد 24 طن، الخميس"
        ></textarea>
        <div class="row" style="margin-top:10px">
          <button type="button" class="go" data-act="aiq">املأ الخانات</button
          ><label class="file"
            ><span id="q-imgn">أو صورة الرسالة</span><input type="file" id="q-img" accept="image/*"
          /></label>
        </div>
        <div id="q-ai" aria-live="polite" style="margin-top:10px"></div>
      </details>
      <form id="qf" data-v="${r?.id || ''}">
        <div class="grid" style="margin-top:16px;align-items:start">
          ${historyField('q-customer', 'العميل', 'customer', nv(x.customer, 'عميل جديد'), ['عميل جديد', 'عميل غير مسجّل'], 'عميل جديد')}${phoneField('q')}
        </div>
        <div id="q-last"></div>
        <div class="grid pair" style="margin-top:14px;align-items:start">
          ${cityField('q-from', 'من', x.from, 'required')}${cityField('q-to', 'إلى', x.to, 'required')}
        </div>
        <div class="pts" id="pts-loads">
          ${x.loads.map((p, i) => stopField('loads', p.city, 'l' + i)).join('')}
        </div>
        <div class="pts" id="pts-more">
          ${x.more.map((p, i) => stopField('more', p.city, 'm' + i)).join('')}
        </div>
        <div class="grid pair" style="margin-top:14px;align-items:start">
          ${historyField('q-cargo', 'البضاعة', 'cargo', nv(x.cargo, 'بضاعة عامة'), ['بضاعة عامة', 'غير مسجّلة'], 'بضاعة جديدة')}${F(['weight', 'الوزن بالطن'])}
        </div>
        <label style="margin-top:14px"
          ><span id="q-ratel"></span
          ><input id="q-rate" inputmode="decimal" required value="${escapeHtml(x.rate)}"
        /></label>
        <div class="chips" id="q-before"></div>
        <p id="q-sum" style="margin-top:10px" aria-live="polite"></p>
        <p id="q-est" class="soft"></p>
        <div class="folds">
          ${fold(
            'dist',
            'المسافة والأيام',
            /* HTML */ `<div class="grid pair" style="align-items:start">
                ${F(['km', 'كيلومترات بالحمولة'])}<label
                  >العودة<select id="q-ret">
                    ${optionsHtml(
                      [
                        ['empty', 'يعود فاضي'],
                        ['load', 'يعود بحمولة أخرى'],
                      ],
                      source?.km && !source.empty ? 'load' : 'empty',
                    )}
                  </select></label
                >${F(['empty', 'كيلومترات الرجوع فاضي', 'inputmode="decimal"'])}${F(['days', 'أيام الرحلة مع العودة'])}
              </div>
              <p class="soft" id="q-kmn" style="margin-top:8px" aria-live="polite"></p>`,
          )}${fold(
            'req',
            'الموعد والمقطورة ومواقع إضافية',
            /* HTML */ `<div class="grid" style="align-items:start">
                ${fieldHtml('q-date', 'موعد التحميل (اختياري)', x.loadDate ? isoDate(x.loadDate) : '', 'type="date"')}<label
                  >نوع المقطورة المطلوب<select id="q-need">
                    ${optionsHtml([['', 'أي نوع'], ...Object.keys(TRAILER_KINDS).map((k) => [k, k])], x.need || '')}
                  </select></label
                >${fieldHtml('q-note', 'ملاحظة على الطلب (اختياري)', x.memo || '', 'maxlength="200" autocomplete="off"')}
              </div>
              <div class="row" style="margin-top:12px">
                <button type="button" data-act="addpt" data-v="loads">إضافة موقع تحميل</button
                ><button type="button" data-act="addpt" data-v="more">إضافة موقع تنزيل</button>
              </div>`,
          )}${fold(
            'pay',
            'الدفع والضريبة',
            /* HTML */ `<div class="grid pair" style="align-items:start">
                <label
                  >طريقة حساب السعر<select id="q-unit">
                    ${optionsHtml(
                      [
                        ['trip', 'للرحلة كاملة'],
                        ['ton', 'بالطن'],
                        ['day', 'باليوم'],
                      ],
                      x.unit,
                    )}
                  </select></label
                ><label
                  >نسبة الضريبة<select
                    id="q-vat"
                    ${source?.vat !== undefined && source?.vat !== vatRateFor(source) ? ' data-hand="1"' : ''}
                  >
                    ${optionsHtml(
                      [
                        ['15', '15%، داخل المملكة'],
                        ['0', 'صفر، نقل دولي'],
                      ],
                      String(source?.vat ?? 15),
                    )}
                  </select></label
                >${fieldHtml('q-vatv', 'قيمة الضريبة', '', 'readonly tabindex="-1"')}${fieldHtml('q-total', 'الإجمالي شامل الضريبة', '', 'readonly tabindex="-1"')}${F(['dep', 'المقدم (من الإجمالي)', 'inputmode="decimal" placeholder="0"'])}<label
                  >يُدفع الباقي<select id="q-term">
                    ${optionsHtml(
                      [
                        ['0', 'عند التسليم'],
                        ['15', 'بعد 15 يومًا'],
                        ['30', 'بعد 30 يومًا'],
                        ['45', 'بعد 45 يومًا'],
                        ['60', 'بعد 60 يومًا'],
                        ['90', 'بعد 90 يومًا'],
                      ],
                      String(x.term),
                    )}
                  </select></label
                >
              </div>
              <p class="soft" id="q-vatn" style="margin-top:8px" hidden>
                نسبة الصفر لها شروط، أكّدها مع المحاسب.
              </p>`,
          )}${fold(
            'wait',
            'التوقف عند التحميل والتنزيل',
            /* HTML */ `<div class="grid" style="align-items:start">
              ${chipField('free', 'المهلة المجانية بالساعات', [2, 4, 6, 12, 24, 48], x.free)}${F(['late', 'غرامة كل ساعة بعدها', 'inputmode="decimal"'])}
            </div>`,
          )}
        </div>
        <div class="row savebar">
          <button class="go" value="quote">اعتماد وإرسال</button><button value="draft">حفظ كمسودة</button
          ><button type="button" data-act="back">إلغاء</button>
        </div>
      </form>
    </section>
  </div>`;
  if (source?.km) {
    const P = quoteStops(),
      L = P.slice(1).map((c, i) => distanceKm(P[i], c)),
      sum = L.includes(null) ? null : L.reduce((s, c) => s + c, 0),
      H = (k, v) => {
        if (source[k] && source[k] !== v) $('#q-' + k).dataset.hand = 1;
      };
    H('km', sum);
    H('empty', distanceKm(source.to, source.from));
    H('days', Math.ceil((source.km + source.empty) / KM_PER_DAY) + 1);
  }
  // a price of this quote, or one worked out before the customer was chosen, is not replaced
  if (x.rate && (r || !x.customer)) $('#q-rate').dataset.hand = 1;
  updateAgreedPrice();
  updateRouteFields();
  updateTotals();
  updateLastTrip();
  scrollTo(0, 0);
}
