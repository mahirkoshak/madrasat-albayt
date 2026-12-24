/**
 * Form for a new truck or trailer.
 */
import { PAINT_COLORS, TRAILER_KINDS } from '../config/vehicles.js';
import { availableTrailers, trailerLabel } from '../domain/fleet.js';
import { fieldHtml, optionsHtml } from '../lib/dom.js';
import { state } from '../state/store.js';
import { cityField } from '../ui/fields.js';
import { plateFieldHtml } from '../ui/plate.js';
import { makeOptions, showroomControls, zoomResetButton } from '../ui/vehicle.js';

export function renderAddVehicle() {
  const n = state.nt,
    M = n.mode === 'm',
    f = (k, l, x = 'inputmode="numeric"') => fieldHtml('n-' + k, l, n[k], x);
  return /* HTML */ `<div class="tbar">
      <div class="in row">
        <div>
          <h1>${M ? 'إضافة مقطورة' : 'إضافة رأس'}</h1>
          <p data-f="buy">
            <a class="t" href="#buy" data-act="view" data-v="buy" style="color:inherit"
              >لم تشترِ بعد؟ ادرس الشراء</a
            >
          </p>
        </div>
        <div class="row">
          ${
            M
              ? /* HTML */ `<label
                  >نوع المقطورة<select id="n-type" style="min-width:170px">
                    ${optionsHtml(
                      Object.keys(TRAILER_KINDS).map((k) => [k, k]),
                      n.type,
                    )}
                  </select></label
                >`
              : /* HTML */ `<label
                    >نوع الرأس<select id="n-make" style="min-width:120px">
                      ${makeOptions(n.make)}
                    </select></label
                  ><label
                    >المقطورة المقترنة<select id="n-trailer" style="min-width:190px">
                      ${optionsHtml([['', 'بلا مقطورة'], ...availableTrailers().map((m) => [m.id, trailerLabel(m)])], n.trailer)}
                    </select></label
                  >`
          }
          <div class="sw" role="group" aria-label="${M ? 'لون المقطورة' : 'لون الرأس'}">
            ${PAINT_COLORS.map((c, i) => /* HTML */ `<button type="button" data-act="paint" data-v="${c}" style="background:${c}" aria-label="${['أبيض', 'أحمر', 'أزرق', 'برتقالي', 'رمادي غامق', 'أصفر'][i]}" aria-pressed="${n.paint === c}"></button>`).join('')}
          </div>
        </div>
      </div>
    </div>
    <div class="stage" id="stage">
      <div class="load">جارٍ تجهيز المعرض…</div>
      ${zoomResetButton()}
    </div>
    ${showroomControls(M ? 'تدوير المقطورة' : 'تدوير الشاحنة', 0)}
    <div class="in">
      <form id="nf" class="sec">
        <h2>${M ? 'بيانات المقطورة' : 'بيانات الرأس'}</h2>
        ${M ? '' : `<div style="margin-top:12px">${plateFieldHtml('new', n.plate)}</div>`}
        <div class="grid" style="margin-top:12px">
          ${f('name', M ? 'اسم المقطورة' : 'اسم الرأس', 'required')}${M ? cityField('n-city', 'مكانها الآن', n.city) + f('odo', 'ما قطعته بالكيلومترات (اختياري)') : (n.trailer ? '' : cityField('n-city', 'مدينته الآن', n.city)) + f('odo', 'قراءة العداد الآن (كم)') + f('norm', 'استهلاكه المعتاد: لتر لكل 100 كم')}
        </div>
        <details style="margin-top:18px">
          <summary>التكلفة والوثائق (يمكنك إكمالها لاحقًا)</summary>
          <h2 style="margin-top:26px">تكلفتها الثابتة</h2>

          <div class="grid" style="margin-top:12px">
            ${f('buy', 'سعر الشراء')}${f('resale', 'سعر البيع المتوقع')}${f('years', 'سنوات الاستخدام')}${M ? '' : f('ins', 'التأمين السنوي')}${f('permits', 'الرسوم السنوية')}
          </div>
          <h2 style="margin-top:26px">انتهاء الوثائق</h2>
          <div class="grid" style="margin-top:12px">
            ${M ? '' : f('card', 'بطاقة التشغيل', 'type="date"') + f('insd', 'التأمين', 'type="date"')}${f('insp', 'الفحص', 'type="date"')}
          </div>
        </details>

        <div class="row" style="margin-top:14px">
          <button class="go">حفظ</button
          ><button type="button" data-act="view" data-v="${M ? 'trailers' : 'fleet'}">إلغاء</button>
        </div>
      </form>
    </div>`;
}
