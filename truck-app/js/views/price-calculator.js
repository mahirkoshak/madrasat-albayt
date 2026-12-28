/**
 * What a trip costs and what to charge.
 */
import { KM_PER_DAY } from '../config/constants.js';
import { findTrailer, findTruck, pairName } from '../domain/fleet.js';
import { googleMapsUrl, roadBetween } from '../domain/routes.js';
import { fieldHtml, MONEY, optionsHtml } from '../lib/dom.js';
import { escapeHtml, moneyText } from '../lib/format.js';
import { state } from '../state/store.js';
import { calculatorResultHtml } from '../ui/calculator.js';
import { cityField, returnField } from '../ui/fields.js';
import { tripImpactHtml } from '../ui/parts.js';

/** Values that are ready filled and rarely changed. */
const DETAILS = [
  ['km', 'كيلومترات الذهاب'],
  ['empty', 'كيلومترات الرجوع فاضي'],
  ['days', 'أيام الرحلة كاملة'],
  ['diesel', 'سعر لتر الديزل'],
  ['l100', 'لتر لكل 100 كم محمّلًا'],
  ['l100e', 'لتر لكل 100 كم فاضي'],
  ['fees', 'رسوم طريق وجمارك'],
  ['allow', 'مصاريف السواق'],
  ['margin', 'الربح المطلوب %'],
];

/** Where the distance comes from, by roadBetween().source. */
const SOURCE_TEXT = {
  map: 'المسافة من OpenStreetMap.',
  trip: 'المسافة من رحلة سابقة.',
  near: 'المسافة تقريبية، راجعها.',
};

/** Those that are amounts of riyals. */
const AMOUNTS = ['diesel', 'fees', 'allow', 'price'];

const number = ([k, label]) =>
  fieldHtml('c-' + k, label, state.calc[k], AMOUNTS.includes(k) ? MONEY : 'inputmode="decimal"');

export function renderPriceCalculator() {
  const c = state.calc,
    t = findTruck(c.truck) || state.trucks[0],
    m = findTrailer(c.trailer),
    { source } = roadBetween(c.from, c.to),
    unknown = !source && !c.km;
  return /* HTML */ `<div class="in">
    <section class="sec">
      <h1>كم تكلفني الرحلة؟</h1>
      <div class="two" style="margin-top:18px">
        <form id="cf">
          <div class="grid pair">
            ${cityField('c-from', 'من', c.from)}${cityField('c-to', 'إلى', c.to)}<label
              >الشاحنة<select id="c-truck">
                ${optionsHtml(
                  state.trucks.map((t) => [t.id, t.name]),
                  c.truck,
                )}
              </select></label
            ><label
              >المقطورة<select id="c-trailer">
                ${optionsHtml(
                  state.trailers.map((m) => [m.id, m.name]),
                  c.trailer,
                )}
              </select></label
            >${returnField()}${number(['price', 'السعر الذي تأخذه الآن'])}
          </div>
          ${
            unknown ? /* HTML */ `<p class="bad" style="margin-top:12px">المسافة غير معروفة، اكتبها.</p>` : ''
          }
          <details data-more="calc" ${state.more?.calc || unknown ? 'open' : ''}>
            <summary>المسافة والديزل والمصاريف</summary>
            <div class="grid pair" style="margin-top:6px">${DETAILS.map(number).join('')}</div>
            <p class="soft" style="margin-top:12px">
              ${SOURCE_TEXT[source] || ''}
              <a
                class="t"
                id="gm"
                target="_blank"
                rel="noopener"
                href="${escapeHtml(googleMapsUrl([c.from, c.to]))}"
                >قارنها بخرائط قوقل</a
              >، وقد يكون طريق الشاحنات أطول. حُسبت الأيام على ${KM_PER_DAY} كم في اليوم مع يوم للتحميل
              والتنزيل. سعر لتر الديزل ${moneyText(1.79)} داخل المملكة لعام 2026، ويُراجَع مع بداية كل سنة.
              الأسعار دون ضريبة. الراتب هنا متوسط رواتب السواقين، لأن السواق يُحدَّد عند الرحلة.
            </p>
          </details>
        </form>
        <div id="co">${calculatorResultHtml()}</div>
      </div>
    </section>
    <section class="sec">
      <h2>تأثير الرحلة على ${escapeHtml(pairName(t, m))}</h2>

      <div class="parts" id="ci">${tripImpactHtml()}</div>
      <button style="margin-top:16px" data-act="open" data-v="${t.id}">فتح حالة الشاحنة</button>
    </section>
  </div>`;
}
