/**
 * Four steps to add or edit a driver.
 */
import { DRIVER_LANGUAGES } from '../config/constants.js';
import { findDriver } from '../domain/drivers.js';
import { activeTrip } from '../domain/trips.js';
import { optionsHtml } from '../lib/dom.js';
import { escapeHtml } from '../lib/format.js';
import { state } from '../state/store.js';
import { wizardDocument, wizardField } from '../ui/driver.js';
import { cityOptions } from '../ui/fields.js';

export function renderDriverWizard() {
  const { id, step: n, d } = state.dw,
    H = [
      ['بيانات التواصل', 'الاسم وحده مطلوب، والباقي يمكنك إكماله لاحقًا.'],
      ['الوثائق الأساسية', 'ننبهك قبل انتهاء كل وثيقة بشهر.'],
      ['وثائق حسب نوع العمل', 'كلها اختيارية. سجّل ما يخص هذا السواق فقط.'],
      ['بيانات العمل', 'يدخل الراتب في حساب ربح كل رحلة يقودها.'],
    ][n - 1];
  const B =
    n === 1
      ? /* HTML */ `<div class="grid">
          ${wizardField('name', 'الاسم كاملًا')}${wizardField('phone', 'رقم الجوال', 'type="tel" inputmode="tel" dir="ltr" placeholder="05xxxxxxxx"')}<label
            >لغة شاشة السواق<select id="dw-lang" data-dw="lang">
              ${optionsHtml(DRIVER_LANGUAGES, d.lang)}
            </select></label
          ><label
            >أين هو الآن<select
              id="dw-city"
              data-city
              data-dw="city"
              ${id && activeTrip(id) ? ' disabled' : ''}
            >
              ${cityOptions(d.city)}
            </select></label
          >${wizardField('sos', 'رقم قريب للطوارئ (اختياري)', 'type="tel" inputmode="tel" dir="ltr"')}
        </div>`
      : n === 2
        ? wizardDocument('iqama') +
          wizardDocument('lic', 'تأكد أنها رخصة نقل ثقيل.') +
          wizardDocument('card', 'تصدرها الهيئة العامة للنقل.')
        : n === 3
          ? wizardDocument('pass', 'للرحلات خارج المملكة.') +
            wizardDocument('haz', 'لمن يقود تانك الوقود.') +
            wizardDocument('med')
          : /* HTML */ `<div class="grid">
                ${wizardField('salary', 'الراتب الشهري', 'inputmode="decimal"')}${wizardField('start', 'تاريخ بدء العمل', 'type="date"')}${wizardField('end', 'تاريخ انتهاء العقد', 'type="date"')}
              </div>
              <label style="margin-top:14px"
                >ملاحظات<textarea id="dw-note" data-dw="note" rows="3">${escapeHtml(d.note)}</textarea>
              </label>`;
  return /* HTML */ `<div class="obh">
      <div class="in">
        <div class="obp" role="img" aria-label="الخطوة ${n} من 4">
          ${[1, 2, 3, 4].map((i) => `<i class="${i < n ? 'd' : i === n ? 'n' : ''}"></i>`).join('')}
        </div>
        <div class="row" style="justify-content:space-between">
          <p class="soft">
            ${id ? 'ملف ' + escapeHtml(findDriver(id)?.name) : 'سواق جديد'}، الخطوة ${n} من 4
          </p>
          <button type="button" data-act="dwx">إلغاء</button>
        </div>
        <h1>${H[0]}</h1>
        <p>${H[1]}</p>
      </div>
    </div>
    <div class="in obb">
      ${B}${n === 2 || n === 3 ? '<p class="soft" style="margin-top:16px">تبقى الأرقام والصور في هذا الجهاز فقط.</p>' : ''}
    </div>
    <div class="obn">
      <div class="in">
        ${n > 1 ? /* HTML */ `<button type="button" data-act="dwgo" data-v="${n - 1}">رجوع</button>` : ''}${n < 4 ? /* HTML */ `<button type="button" data-act="dwok">حفظ وإنهاء</button><button type="button" class="go" data-act="dwgo" data-v="${n + 1}">التالي</button>` : '<button type="button" class="go" data-act="dwok">حفظ السواق</button>'}
      </div>
    </div>`;
}
