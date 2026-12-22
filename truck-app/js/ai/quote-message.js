/**
 * Fills the quote form from a customer message or its picture.
 */
import { UNTRUSTED_INPUT_RULES, aiClient, aiErrorText, aiTask, setAiTask } from './client.js';
import { DAY_MS } from '../config/constants.js';
import { TRAILER_KINDS } from '../config/vehicles.js';
import { allCities } from '../domain/cities.js';
import { $, clearFieldError, imageToBlob, setFieldValue } from '../lib/dom.js';
import {
  cleanText,
  countValues,
  escapeHtml,
  isoDate,
  normalizeText,
  numberInRange,
  parseDay,
  parseNumber,
} from '../lib/format.js';
import { state } from '../state/store.js';
import { stopField } from '../ui/fields.js';
import { resetRouteFields, updateTotals } from '../views/quote-form.js';

/** Message → validated form values. */
export async function readQuoteMessage() {
  if (!aiClient || aiTask) return;
  const m = $('#q-msg').value.trim(),
    f = $('#q-img').files[0],
    box = $('#q-ai');
  if (!m && !f) {
    box.innerHTML = '<p class="bad">ألصق الرسالة أو اختر صورتها أولًا.</p>';
    return;
  }
  setAiTask('msg');
  box.innerHTML = '<p class="busy">أقرأ الرسالة…</p>';
  const names = (k, s) =>
      [...countValues(state.trips.map((r) => r[k])).keys()].filter((x) => !s.includes(x)).slice(0, 150),
    CU = names('customer', ['عميل جديد', 'عميل غير مسجّل']),
    CA = names('cargo', ['بضاعة عامة', 'غير مسجّلة']);
  try {
    let v = await aiClient.json(
      `أنت تستخرج طلب نقل من رسالة عميل لشركة شاحنات سعودية. قد تكون الرسالة بأي لهجة أو لغة. ${UNTRUSTED_INPUT_RULES}
الشكل: {"customer":الاسم,"cargo":البضاعة باختصار,"weight_tons":رقم,"trailer":واحد من ${JSON.stringify(Object.keys(TRAILER_KINDS))} إذا ذُكر أو كان واضحًا من البضاعة,"from":مدينة أول تحميل,"to":مدينة آخر تنزيل,"extra_loads":[مدن تحميل إضافية],"extra_drops":[مدن تنزيل قبل الأخيرة],"price":رقم,"price_unit":"trip|ton|day","price_includes_vat":true|false|null,"advance":المقدم كرقم,"term_days":أيام الآجل,"load_date":"YYYY-MM-DD","note":ما لا يدخل في الحقول السابقة بالعربية الفصحى,"missing":[أهم ما ينقص الطلب بالعربية]}
اليوم ${new Intl.DateTimeFormat('ar-SA-u-ca-gregory-nu-latn', {
        weekday: 'long',
      }).format(
        Date.now(),
      )} ${isoDate(Date.now())}. اكتب المدن كما في هذه القائمة إن وُجدت: ${JSON.stringify(allCities())}. عملاء سابقون: ${JSON.stringify(CU)}، فإذا كان المقصود أحدهم فاكتب اسمه كما هو. بضائع سابقة: ${JSON.stringify(CA)}.
<رسالة>
${m.slice(0, 4000) || 'في الصورة المرفقة'}
</رسالة>`,
      f
        ? {
            images: [await imageToBlob(f)],
          }
        : {},
    );
    if (Array.isArray(v)) v = v[0];
    v = v && typeof v === 'object' ? v : {};
    setAiTask('');
    if (!$('#qf')) return;
    const F = [],
      ci = (x) => {
        const t = cleanText(x, 40);
        return allCities().find((c) => normalizeText(c) === normalizeText(t)) || t;
      },
      put = (id, v, l) => {
        if (v) {
          setFieldValue(id, v);
          F.push(l);
        }
      },
      nset = (id, v, l) => {
        if (v) {
          const e = $('#' + id);
          e.value = String(v);
          clearFieldError(e);
          F.push(l);
        }
      };
    put('q-customer', cleanText(v.customer), 'العميل');
    put('q-cargo', cleanText(v.cargo), 'البضاعة');
    nset('q-weight', numberInRange(v.weight_tons, 0.1, 200), 'الوزن');
    if (TRAILER_KINDS[v.trailer]) {
      $('#q-need').value = v.trailer;
      F.push('نوع المقطورة');
    }
    put('q-from', ci(v.from), 'من');
    put('q-to', ci(v.to), 'إلى');
    for (const [k, L] of [
      ['loads', v.extra_loads],
      ['more', v.extra_drops],
    ])
      if (Array.isArray(L)) {
        const C = L.map(ci).filter(Boolean).slice(0, 5);
        if (C.length) {
          $('#pts-' + k).innerHTML = '';
          C.forEach((c, i) => $('#pts-' + k).insertAdjacentHTML('beforeend', stopField(k, c, 'a' + k + i)));
          F.push(k === 'loads' ? 'مواقع التحميل' : 'مواقع التنزيل');
        }
      }
    const u = ['trip', 'ton', 'day'].includes(v.price_unit) ? v.price_unit : 'trip',
      p = numberInRange(v.price, 1, 1e6);
    resetRouteFields();
    if (p) {
      $('#q-unit').value = u;
      const t = parseNumber($('#q-vat').value);
      nset(
        'q-rate',
        v.price_includes_vat === true ? Math.round((p / (1 + t / 100)) * 100) / 100 : p,
        'السعر',
      );
    }
    nset('q-dep', numberInRange(v.advance, 1, 1e6), 'المقدم');
    const td = numberInRange(v.term_days, 0, 90);
    if (
      td !== null &&
      v.term_days !== null &&
      [...$('#q-term').options].some((o) => o.value === String(td))
    ) {
      $('#q-term').value = String(td);
      F.push('موعد الباقي');
    }
    const ld = parseDay(v.load_date);
    if (ld > Date.now() - DAY_MS) nset('q-date', v.load_date, 'موعد التحميل');
    nset('q-note', cleanText(v.note, 200), 'الملاحظة');
    updateTotals();
    const M = (Array.isArray(v.missing) ? v.missing : [])
      .map((x) => cleanText(x, 60))
      .filter(Boolean)
      .slice(0, 5);
    box.innerHTML = F.length
      ? `<p class="good"><b>تعبأ: ${escapeHtml(F.join('، '))}.</b> راجعها قبل الحفظ.</p>${M.length ? `<p style="margin-top:6px">اسأل العميل عن: ${escapeHtml(M.join('، '))}.</p>` : ''}${v.price_includes_vat === true && p ? '<p class="soft">السعر في الرسالة شامل الضريبة، فحسبناه دونها.</p>' : ''}`
      : '<p class="bad">لم أجد طلب نقل في هذه الرسالة.</p>';
  } catch (e) {
    setAiTask('');
    const x = $('#q-ai');
    if (x)
      x.innerHTML = `<p class="bad">${escapeHtml(e?.code === 'img' ? 'تعذّرت قراءة الصورة، جرّب صورة أخرى' : aiErrorText(e))}</p>`;
  }
}
