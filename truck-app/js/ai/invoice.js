/**
 * Reads an invoice picture into the expense form. Nothing is saved until the user saves the form.
 */
import { UNTRUSTED_INPUT_RULES, aiClient, aiErrorText, aiTask, setAiTask } from './client.js';
import { CURRENCY_NAMES, DAY_MS, EXPENSE_KINDS } from '../config/constants.js';
import { leavesKingdom } from '../domain/cities.js';
import { findTrip } from '../domain/trips.js';
import { highPrice } from '../domain/workshops.js';
import { $, imageToBlob, shrinkImage } from '../lib/dom.js';
import {
  cleanText,
  escapeHtml,
  formatDate,
  formatDecimal,
  isoDate,
  normalizeText,
  numberInRange,
  parseDay,
  parseNumber,
} from '../lib/format.js';
import { currentView, saveState, state } from '../state/store.js';
import { draftOf } from '../ui/drafts.js';
import { render } from '../ui/render.js';
import { toast } from '../ui/toast.js';

/** Picture → validated form values. */
export async function readInvoice(file) {
  if (!aiClient || aiTask) return;
  setAiTask('bill');
  const box = $('#x-ai');
  if (box) box.innerHTML = '<p class="busy">أقرأ الفاتورة…</p>';
  try {
    const b = await imageToBlob(file);
    let v = await aiClient.json(
      `أنت تستخرج بيانات فاتورة مصاريف لشركة شاحنات سعودية من الصورة المرفقة. ${UNTRUSTED_INPUT_RULES}
الشكل: {"is_bill":true|false,"kind":واحد من ${JSON.stringify(EXPENSE_KINDS)},"total":المبلغ النهائي شامل الضريبة كرقم,"currency":"SAR|AED|KWD|QAR|BHD|OMR|JOD","liters":عدد اللترات أو null,"date":"YYYY-MM-DD ميلادي، وحوّل الهجري","number":رقم الفاتورة,"vendor":اسم المحطة أو المحل,"plate":لوحة المركبة إن ظهرت,"unsure":[أسماء الحقول غير الواضحة]}
اليوم ${isoDate(Date.now())}.`,
      {
        images: [b],
      },
    );
    if (Array.isArray(v)) v = v[0];
    v = v && typeof v === 'object' ? v : {};
    if (v.is_bill === false)
      throw {
        msg: 'لم أجد فاتورة في هذه الصورة. جرّب صورة أوضح.',
      };
    const D = draftOf('exp'),
      un = Array.isArray(v.unsure) ? v.unsure.map((x) => cleanText(x, 12)) : [],
      cur = CURRENCY_NAMES[v.currency] ? v.currency : 'SAR',
      a = numberInRange(v.total, 0.01, 1e6),
      l = numberInRange(v.liters, 0.1, 3000),
      t = parseDay(v.date),
      pl = cleanText(v.plate, 20).replace(/\D/g, ''),
      W = [];
    if (pl.length > 2) {
      const T = state.trucks.filter((x) => (x.plate?.n || x.name.replace(/\D/g, '')) === pl);
      if (T.length === 1) D.truck = T[0].id;
    }
    if (EXPENSE_KINDS.includes(v.kind)) D.kind = v.kind;
    D.amount = a && cur === 'SAR' ? String(a) : '';
    D.liters = l ? String(l) : '';
    D.date = t && t < Date.now() + DAY_MS ? v.date : '';
    D.no = cleanText(v.number, 30);
    D.note = cleanText(v.vendor, 50);
    if (cur !== 'SAR')
      W.push(
        `المبلغ في الفاتورة ${formatDecimal(a || 0)} ${CURRENCY_NAMES[cur]}، فاكتب قيمته بالريال السعودي.`,
      );
    else if (!a) W.push('لم يتضح المبلغ، اكتبه بنفسك.');
    const wt = t || Date.now();
    const C = state.trips.filter(
      (r) =>
        r.truck === D.truck &&
        !r.ext &&
        r.startAt &&
        wt >= r.startAt - DAY_MS &&
        wt <= (r.endAt || Date.now()) + DAY_MS,
    );
    D.trip = '';
    if (C.length === 1) {
      D.trip = C[0].id;
      W.push(`رُبطت بالرحلة ${C[0].id} (${C[0].from} ← ${C[0].to}) حسب التاريخ.`);
    } else if (C.length > 1) W.push('توجد أكثر من رحلة في هذا التاريخ، فاختر الرحلة.');
    const N = {
        total: 'المبلغ',
        liters: 'اللترات',
        date: 'التاريخ',
        number: 'رقم الفاتورة',
        kind: 'النوع',
        vendor: 'اسم المحل',
      },
      u = un.map((x) => N[x]).filter(Boolean);
    if (u.length) W.push('غير واضح في الصورة: ' + u.join('، ') + '.');
    D.ai = W;
    await new Promise((ok) =>
      shrinkImage(file, (p) => {
        D.photo = p;
        ok();
      }),
    );
    saveState();
    setAiTask('');
    if (currentView === 'costs') render();
    toast('قُرئت الفاتورة، راجع الخانات ثم احفظ');
  } catch (e) {
    setAiTask('');
    const m = e?.msg || (e?.code === 'img' ? 'تعذّرت قراءة الصورة، جرّب صورة أخرى' : aiErrorText(e)),
      x = $('#x-ai');
    if (x) x.innerHTML = `<p class="bad">${escapeHtml(m)}</p>`;
  }
}

/** Fixed checks of any expense: litre price, duplicate, old date. */
export function expenseWarnings(D) {
  const W = [],
    a = parseNumber(D.amount),
    l = parseNumber(D.liters),
    t = parseDay(D.date) || Date.now(),
    r = findTrip(D.trip),
    out = r && leavesKingdom(r);
  if (a && D.kind === 'ديزل' && l && !out) {
    const p = a / l,
      q = state.calc.diesel;
    if (Math.abs(p / q - 1) > 0.12)
      W.push(`سعر اللتر هنا ${formatDecimal(p)} ريال، والمعتاد ${formatDecimal(q)}. راجع المبلغ واللترات.`);
  }
  const high = highPrice({ ...D, amount: a, at: t });
  if (high)
    W.push(
      `${D.job}: المعتاد ${formatDecimal(high.usual)} ريال، وهنا ${formatDecimal(a)}. اسأل الورشة عن الفرق.`,
    );
  if (a) {
    const x = state.exps.find(
      (e) =>
        (D.no && e.no && normalizeText(e.no) === normalizeText(D.no) && Math.abs(e.amount - a) < 1) ||
        (Math.abs(e.amount - a) < 0.5 &&
          e.kind === D.kind &&
          e.truck === D.truck &&
          Math.abs(e.at - t) < 1.5 * DAY_MS),
    );
    if (x)
      W.push(
        `قد تكون مكررة: ${x.kind} بالمبلغ نفسه مسجّل يوم ${formatDate(x.at)}${x.trip ? ' على ' + x.trip : ''}.`,
      );
  }
  if (parseDay(D.date) && t < Date.now() - 45 * DAY_MS) W.push('تاريخ الفاتورة قديم، قبل أكثر من شهر ونصف.');
  return W;
}

/** The checks as HTML. */
export const expenseWarningsHtml = (D) =>
  expenseWarnings(D)
    .map((x) => `<p class="bad" style="margin-top:8px">${escapeHtml(x)}</p>`)
    .join('');
