/**
 * First run: four steps from nothing to a ledger.
 */
import { DEFAULT_LIVERY, PAINT_COLORS, TRAILER_KINDS } from '../config/vehicles.js';
import { optionsHtml } from '../lib/dom.js';
import { escapeHtml } from '../lib/format.js';
import { state } from '../state/store.js';
import { cityOptions } from '../ui/fields.js';
import {
  driverCountText,
  FEATURES_STEP,
  onboardingDrivers,
  onboardingSteps,
  onboardingTrailers,
} from '../ui/onboarding.js';
import { makeOptions, truckPicture } from '../ui/vehicle.js';
import { plateFieldHtml } from '../ui/plate.js';
import { isOn } from '../domain/features.js';
import { featureSwitchesHtml } from '../ui/features.js';

export function renderOnboarding() {
  const o = state.ob,
    n = o.step;
  if (!n)
    return /* HTML */ `<div class="ob0">
      <picture
        ><source media="(max-width:720px)" srcset="img/fleet-s.webp" />
        <img src="img/fleet.webp" width="2880" height="1200" alt=""
      /></picture>
      <div class="in">
        <h1>أهلًا، هذا دفتر شاحناتك</h1>
        <p>خطوات قصيرة ونبدأ.</p>
        <div class="row">
          <button class="go" data-act="obgo" data-v="${FEATURES_STEP}">ابدأ بشاحناتي</button
          ><button data-act="demo">عرضه ببيانات تجريبية</button>
        </div>
      </div>
    </div>`;
  const steps = onboardingSteps(),
    at = steps.indexOf(n),
    nav = (x, l) =>
      /* HTML */ `<div class="obn">
        <div class="in">
          ${/* HTML */ `<button type="button" data-act="obgo" data-v="${steps[at - 1] || 0}">رجوع</button>`}<button
            type="button"
            class="go"
            data-act="${x}"
            data-v="${steps[at + 1] || ''}"
          >
            ${l}
          </button>
        </div>
      </div>`,
    head = (h, p) =>
      /* HTML */ `<div class="obh">
        <div class="in">
          <div class="obp" role="img" aria-label="الخطوة ${at + 1} من ${steps.length}">
            ${steps.map((_, i) => `<i class="${i < at ? 'd' : i === at ? 'n' : ''}"></i>`).join('')}
          </div>
          <p class="soft">الخطوة ${at + 1} من ${steps.length}</p>
          <h1>${h}</h1>
          <p>${p}</p>
        </div>
      </div>`;
  if (n === FEATURES_STEP)
    return (
      head('ماذا تريد أن تتابع؟', 'اختر ما تحتاجه الآن، ويمكنك تشغيل الباقي أو إيقافه في أي وقت.') +
      `<div class="in obb">${featureSwitchesHtml()}</div>` +
      nav('obnext', 'التالي: الشاحنات')
    );
  if (n === 1)
    return (
      head('كم شاحنة لديك؟', 'الرؤوس فقط، والمقطورات بعدها.') +
      /* HTML */ `<div class="in obb">
        <div class="cnt">
          <button type="button" data-act="obt" data-v="-1" aria-label="أقل">−</button
          ><b aria-live="polite">${o.T.length}</b
          ><button type="button" data-act="obt" data-v="1" aria-label="أكثر">+</button>
        </div>
        ${o.T.map(
          (t, i) =>
            /* HTML */ `<div class="obt">
              ${truckPicture(t, 0)}
              <div class="grid">
                ${plateFieldHtml('ob:' + i, t.plate)}
                <label
                  >النوع<select data-ob="T:${i}:make">
                    ${makeOptions(t.make)}
                  </select></label
                ><label
                  >الاسم<input
                    data-ob="T:${i}:name"
                    value="${escapeHtml(t.name)}"
                    autocomplete="off" /></label
                ><label
                  >قراءة العداد الآن (كم)<input
                    data-ob="T:${i}:odo"
                    inputmode="numeric"
                    value="${escapeHtml(t.odo)}"
                    placeholder="مثال: 412000"
                /></label>
              </div>
              <div class="sw lt" role="group" aria-label="لون ${escapeHtml(t.name)}">
                ${PAINT_COLORS.map((c, k) => /* HTML */ `<button type="button" data-act="obc" data-v="${i}:${c}" style="background:${c}" aria-label="${['أبيض', 'أحمر', 'أزرق', 'برتقالي', 'رمادي غامق', 'أصفر'][k]}" aria-pressed="${t.paint === c}"></button>`).join('')}
              </div>
            </div>`,
        ).join('')}
      </div>` +
      nav('obnext', 'التالي: المقطورات')
    );
  if (n === 2)
    return (
      head('ما المقطورات التي لديك؟', '') +
      `<div class="in obb"><div class="obm">${Object.keys(TRAILER_KINDS)
        .map(
          (k) =>
            /* HTML */ `<div class="${o.M[k] ? 'on' : ''}">
              ${truckPicture(0, {
                type: k,
                paint: DEFAULT_LIVERY[k],
              })}<b>${k}</b>
              <div class="cnt">
                <button
                  type="button"
                  data-act="obk"
                  data-v="${k}:-1"
                  aria-label="${k}، أقل"
                  ${o.M[k] ? '' : ' disabled'}
                >
                  −</button
                ><b>${o.M[k] || 0}</b
                ><button type="button" data-act="obk" data-v="${k}:1" aria-label="${k}، أكثر">+</button>
              </div>
            </div>`,
        )
        .join('')}</div></div>` +
      nav('obnext', isOn('drivers') ? 'التالي: السواقين' : 'التالي: أين كل شاحنة؟')
    );
  if (n === 3) {
    const L = onboardingDrivers();
    return (
      head('من السواقين لديك؟', 'كل اسم في سطر') +
      /* HTML */ `<div class="in obb">
        <label
          >أسماء السواقين<textarea
            id="ob-d"
            data-ob="D"
            rows="8"
            placeholder="محمد إقبال
عبدالله حسن"
          >
${escapeHtml(o.D)}</textarea>
        </label>
        <p id="ob-n" class="soft" aria-live="polite" style="margin-top:8px">${driverCountText(L.length)}</p>
      </div>` +
      nav('obnext', 'التالي: أين كل شاحنة؟')
    );
  }
  const D = onboardingDrivers(),
    Ms = onboardingTrailers();
  return (
    head('أين كل شاحنة الآن؟', '') +
    `<div class="in obb">${o.T.map((t, i) => {
      const q = o.R[i],
        mm = Ms[q.m];
      return /* HTML */ `<div class="obt s4">
        ${truckPicture(t, mm)}
        <div>
          <h2>${escapeHtml(t.name)}</h2>
          ${
            Ms.length
              ? /* HTML */ `<div class="grid">
                  <label
                    >المقطورة<select data-ob="R:${i}:m">
                      ${optionsHtml([['', 'بلا مقطورة'], ...Ms.map((m, k) => [String(k), m.name])], q.m)}
                    </select></label
                  >
                </div>`
              : ''
          }
          <div class="seg" role="group" aria-label="وضع ${escapeHtml(t.name)}">
            ${[
              ['empty', 'فاضية'],
              ['trip', 'في رحلة'],
              ['shop', 'في الورشة'],
            ]
              .map(
                ([k, l]) =>
                  /* HTML */ `<button
                    type="button"
                    data-act="obs"
                    data-v="${i}:${k}"
                    aria-pressed="${q.s === k}"
                  >
                    ${l}
                  </button>`,
              )
              .join('')}
          </div>
          <div class="grid">
            ${
              q.s === 'trip'
                ? `${['from', 'to'].map((k, j) => `<label>${j ? 'إلى' : 'من'}<select data-city data-ob="R:${i}:${k}">${cityOptions(q[k])}</select></label>`).join('')}${
                    D.length && isOn('drivers')
                      ? /* HTML */ `<label
                          >السواق في هذه الرحلة<select data-ob="R:${i}:d">
                            ${optionsHtml([['', 'لم يُحدَّد'], ...D.map((d, k) => [String(k), d])], q.d)}
                          </select></label
                        >`
                      : ''
                  }<label>العميل<input data-ob="R:${i}:c" value="${escapeHtml(q.c)}" autocomplete="off"></label><label>سعر الرحلة دون ضريبة (إن كنت تعرفه)<input data-ob="R:${i}:p" inputmode="decimal" value="${escapeHtml(q.p)}"></label>`
                : /* HTML */ `<label
                    >في أي مدينة؟<select data-city data-ob="R:${i}:city">
                      ${cityOptions(q.city)}
                    </select></label
                  >`
            }
          </div>
        </div>
      </div>`;
    }).join('')}</div>` +
    nav('obdone', 'إنهاء وفتح الدفتر')
  );
}
