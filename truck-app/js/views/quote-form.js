/**
 * New quote form. Distance, days and VAT fill themselves; what the user types stays until the route changes.
 */
import { DISTANCE_CITIES } from '../config/roads.js';
import { TRAILER_KINDS } from '../config/vehicles.js';
import { estimateCost } from '../domain/costing.js';
import { distanceKm, vatRateFor } from '../domain/routes.js';
import { priceQuantity } from '../domain/trips.js';
import { $, clearFieldError, fieldHtml, optionsHtml } from '../lib/dom.js';
import {
  escapeHtml,
  formatDecimal,
  formatInt,
  isoDate,
  money,
  moneyExact,
  parseNumber,
} from '../lib/format.js';
import { setCurrentView, state } from '../state/store.js';
import { chipField, cityField, historyField, stopField } from '../ui/fields.js';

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
    L = P.slice(1).map((x, i) => distanceKm(P[i], x)),
    sum = a && b && !L.includes(null) ? L.reduce((s, x) => s + x, 0) : 0,
    hand = (e) => !!e.dataset.hand;
  if (!hand(K) && src !== 'q-km') K.value = sum || '';
  const km = parseNumber(K.value),
    back = distanceKm(b, a);
  E.readOnly = load;
  if (load) E.value = 0;
  else if (!hand(E) && src !== 'q-empty') E.value = !km ? '' : hand(K) || !back ? km : back;
  if (!hand(D) && src !== 'q-days') D.value = km ? Math.ceil((km + parseNumber(E.value)) / 700) + 1 : '';
  if (V && !hand(V))
    V.value = String(
      vatRateFor({
        from: a,
        to: b,
        loads: P.slice(1, -1),
      }),
    );
  for (const e of [K, D]) if (e.value) clearFieldError(e);
  const bad = [...new Set(P.filter((c) => c && !DISTANCE_CITIES.includes(c)))],
    g =
      a && b
        ? /* HTML */ `<a
            class="t"
            target="_blank"
            rel="noopener"
            href="${escapeHtml('https://www.google.com/maps/dir/?api=1&travelmode=driving&origin=' + encodeURIComponent(a) + '&destination=' + encodeURIComponent(b) + (P.length > 2 ? '&waypoints=' + encodeURIComponent(P.slice(1, -1).join('|')) : ''))}"
            >خرائط قوقل</a
          >`
        : '';
  N.innerHTML =
    !a || !b
      ? 'اختر المدينتين لتُحسب المسافة والأيام تلقائيًا.'
      : bad.length
        ? `لا نعرف المسافة إلى ${escapeHtml(bad.join(' و'))}. خذها من ${g} واكتبها هنا.`
        : !sum
          ? 'الموقعان في المدينة نفسها، فاكتب المسافة بينهما.'
          : `${escapeHtml(P.filter((x, i) => x !== P[i - 1]).join(' ← '))}: ${formatInt(sum)} كم${L.length > 1 ? ` (${L.map(formatInt).join(' + ')})` : ''}. المسافة من خريطة الطرق <a class="t" target="_blank" rel="noopener" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> بين وسط المدن، وقد يطول طريق الشاحنات. قارنها مع ${g}.${hand(K) || hand(E) || hand(D) ? ' <button type="button" data-act="autokm" style="min-height:36px;padding:2px 12px">إعادة الحساب التلقائي</button>' : ''}`;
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

/** VAT, total and payment text. */
export function updateTotals() {
  updateEstimate();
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

/** Show the form, empty or for a trip. */
export function openQuoteForm(r) {
  const x = {
    unit: 'trip',
    term: 30,
    dep: '',
    free: state.cfg.free,
    late: state.cfg.late,
    loads: [],
    more: [],
    ...(r || {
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
      <h1>${r ? 'تعديل عرض السعر' : 'عرض سعر جديد'}</h1>
      <details class="aibox aix" ${r ? '' : ' open'}>
        <summary>املأ العرض من رسالة العميل</summary>
        <textarea
          id="q-msg"
          rows="3"
          maxlength="4000"
          aria-label="رسالة العميل"
          placeholder="ألصق رسالة الواتساب هنا. مثال: أبغى سطحة من جدة للرياض، حديد 24 طن، الخميس"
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
          ${historyField('q-customer', 'العميل', 'customer', nv(x.customer, 'عميل جديد'), ['عميل جديد', 'عميل غير مسجّل'], 'عميل جديد')}${historyField('q-cargo', 'البضاعة', 'cargo', nv(x.cargo, 'بضاعة عامة'), ['بضاعة عامة', 'غير مسجّلة'], 'بضاعة جديدة')}${F(['weight', 'الوزن بالطن'])}<label
            >نوع المقطورة المطلوب<select id="q-need">
              ${optionsHtml([['', 'أي نوع'], ...Object.keys(TRAILER_KINDS).map((k) => [k, k])], x.need || '')}
            </select></label
          >${fieldHtml('q-date', 'موعد التحميل (اختياري)', x.loadDate ? isoDate(x.loadDate) : '', 'type="date"')}${fieldHtml('q-note', 'ملاحظة على الطلب (اختياري)', x.memo || '', 'maxlength="200" autocomplete="off"')}
        </div>
        <h2 style="margin-top:26px">الطريق</h2>
        <div class="grid" style="margin-top:12px;align-items:start">
          ${cityField('q-from', 'من', x.from, 'required')}${cityField('q-to', 'إلى (آخر موقع)', x.to, 'required')}
        </div>
        <div class="pts" id="pts-loads">
          ${x.loads.map((p, i) => stopField('loads', p.city, 'l' + i)).join('')}
        </div>
        <div class="pts" id="pts-more">
          ${x.more.map((p, i) => stopField('more', p.city, 'm' + i)).join('')}
        </div>
        <div class="row" style="margin-top:12px">
          <button type="button" data-act="addpt" data-v="loads">إضافة موقع تحميل</button
          ><button type="button" data-act="addpt" data-v="more">إضافة موقع تنزيل</button>
        </div>
        <div class="grid" style="margin-top:14px;align-items:start">
          ${F(['km', 'كيلومترات بالحمولة'])}<label
            >العودة<select id="q-ret">
              ${optionsHtml(
                [
                  ['empty', 'يعود فاضي'],
                  ['load', 'يعود بحمولة أخرى'],
                ],
                r && r.km && !r.empty ? 'load' : 'empty',
              )}
            </select></label
          >${F(['empty', 'كيلومترات الرجوع فاضي', 'inputmode="decimal"'])}${F(['days', 'أيام الرحلة مع العودة'])}
        </div>
        <p class="soft" id="q-kmn" style="margin-top:8px" aria-live="polite"></p>
        <h2 style="margin-top:26px">السعر والدفع</h2>
        <p class="soft">
          السعر مقابل النقل من موقع الاستلام إلى موقع التسليم. اكتبه دون ضريبة، ونحسب الضريبة والإجمالي.
        </p>
        <div class="grid" style="margin-top:12px;align-items:start">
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
            ><span id="q-ratel"></span
            ><input id="q-rate" inputmode="decimal" required value="${escapeHtml(x.rate)}" /></label
          ><label
            >نسبة الضريبة<select
              id="q-vat"
              ${r && r.vat !== undefined && r.vat !== vatRateFor(r) ? ' data-hand="1"' : ''}
            >
              ${optionsHtml(
                [
                  ['15', '15%، نقل داخل المملكة'],
                  ['0', 'صفر، نقل دولي'],
                ],
                String(r?.vat ?? 15),
              )}
            </select></label
          >${fieldHtml('q-vatv', 'قيمة الضريبة', '', 'readonly tabindex="-1"')}${fieldHtml('q-total', 'الإجمالي شامل الضريبة', '', 'readonly tabindex="-1"')}
        </div>
        <p class="soft" id="q-vatn" style="margin-top:8px" hidden>
          للنقل الدولي نسبة صفر بشروط من هيئة الزكاة والضريبة والجمارك، فأكّدها مع المحاسب.
        </p>
        <div class="grid" style="margin-top:14px;align-items:start">
          ${F(['dep', 'المقدم (من الإجمالي)', 'inputmode="decimal" placeholder="0"'])}<label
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
        <p id="q-sum" style="margin-top:12px" aria-live="polite"></p>
        <p id="q-est" class="soft"></p>
        <h2 style="margin-top:26px">التوقف عند التحميل والتنزيل</h2>
        <div class="grid" style="margin-top:12px;align-items:start">
          ${chipField('free', 'المهلة المجانية بالساعات', [2, 4, 6, 12, 24, 48], x.free)}${F(['late', 'غرامة كل ساعة بعدها', 'inputmode="decimal"'])}
        </div>
        <div class="row" style="margin-top:22px">
          <button class="go">حفظ العرض</button><button type="button" data-act="back">إلغاء</button>
        </div>
      </form>
    </section>
  </div>`;
  if (r) {
    const P = quoteStops(),
      L = P.slice(1).map((c, i) => distanceKm(P[i], c)),
      sum = L.includes(null) ? null : L.reduce((s, c) => s + c, 0),
      H = (k, v) => {
        if (r[k] && r[k] !== v) $('#q-' + k).dataset.hand = 1;
      };
    H('km', sum);
    H('empty', distanceKm(r.to, r.from));
    H('days', Math.ceil((r.km + r.empty) / 700) + 1);
  }
  updateRouteFields();
  updateTotals();
  scrollTo(0, 0);
}
