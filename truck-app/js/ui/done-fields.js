/**
 * Everything about a finished trip in one form, for a driver who does not use the program:
 * times, names, pictures, shortage, spending and payment. Only the times are needed.
 */
import { isOn } from '../domain/features.js';
import { $, fieldHtml, shrinkImage } from '../lib/dom.js';
import { parseNumber } from '../lib/format.js';
import { keepPicture } from '../lib/pictures.js';

const HOUR = 36e5,
  KM_PER_HOUR = 70;

/** Expense kind → its field. */
const SPENDING = { ديزل: 'diesel', 'رسوم وجمارك': 'fees', 'مصاريف سواق': 'driver', أخرى: 'other' };

/** Pictures chosen in the open form. */
let pictures = [];

const localTime = (t) => new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
const typed = (k) => $('#dn-' + k)?.value.trim() || '';
const timeOf = (k) => +new Date(typed(k)) || 0;
const loadedBefore = (end, km) => end - Math.max(1, Math.round((km || 0) / KM_PER_HOUR)) * HOUR;

const timeField = (k, label, value = 0) =>
  fieldHtml(
    'dn-' + k,
    label,
    value ? localTime(value) : '',
    `type="datetime-local" max="${localTime(Date.now())}"`,
  );
const amountField = (k, label) => fieldHtml('dn-' + k, label, '', 'inputmode="decimal"');

/** r: a running trip, or undefined for a new one. liters: how many were loaded, when that is known. */
export function doneFieldsHtml({
  km = 0,
  liters = 0,
  own = false,
  fuel = false,
  startAt = 0,
  bayan = '',
} = {}) {
  pictures = [];
  const now = Date.now();
  return /* HTML */ `<p class="soft">الوقتان فقط مطلوبان، والباقي اختياري.</p>
    <div class="grid" style="margin-top:8px">
      ${timeField('load', 'وقت التحميل', startAt || loadedBefore(now, km))}${timeField('end', 'وقت التسليم', now)}
    </div>
    <div class="grid pair" style="margin-top:14px;align-items:end">
      ${fieldHtml('dn-giver', 'من سلّم البضاعة؟', '', 'autocomplete="off" maxlength="60"')}${fieldHtml('dn-taker', 'اسم المستلم', '', 'autocomplete="off" maxlength="60"')}
      <div data-f="proof">
        ${fieldHtml('dn-bayan', 'رقم وثيقة بيان', bayan, 'inputmode="numeric" autocomplete="off"')}
      </div>
      <div id="dn-gotl" ${fuel && liters ? '' : 'hidden'}>
        ${fieldHtml('dn-got', 'اللترات المستلمة', '', 'inputmode="decimal"')}
      </div>
    </div>
    <label class="ck"><input type="checkbox" id="dn-bad" />يوجد نقص أو تلف</label>
    ${fieldHtml('dn-note', 'ملاحظة', '', 'maxlength="200" autocomplete="off"')}
    <div class="row" style="margin-top:12px">
      <label class="file"
        ><span id="dn-count">صور الرحلة أو الوثائق</span
        ><input type="file" id="dn-photos" accept="image/*" multiple
      /></label>
    </div>
    <details data-f="profit">
      <summary>مصاريف الرحلة</summary>
      <div class="grid pair" style="margin-top:8px;align-items:end">
        ${amountField('diesel', 'ديزل')}${amountField('liters', 'لترات الديزل')}${amountField('fees', 'رسوم وجمارك')}${amountField('driver', 'مصاريف سواق')}${amountField('other', 'أخرى')}
      </div>
    </details>
    <div data-f="due" id="dn-paidl" ${own ? 'hidden' : ''} style="margin-top:12px">
      ${amountField('paid', 'المبلغ المدفوع من العميل، شامل الضريبة')}
    </div>
    <details>
      <summary>أوقات الانتظار</summary>
      <div class="grid" style="margin-top:8px">
        ${timeField('atload', 'وصلت إلى التحميل')}${timeField('atend', 'وصلت إلى التسليم')}
      </div>
    </details>`;
}

/** Keep what depends on the trip up to date in the form of a new one. */
export function updateDoneFields({ km, liters, own }) {
  if (!$('#dn-load')) return;
  if (!$('#dn-load').dataset.hand)
    $('#dn-load').value = localTime(loadedBefore(timeOf('end') || Date.now(), km));
  $('#dn-gotl').hidden = !liters;
  $('#dn-paidl').hidden = !!own;
}

/** Pictures were chosen: shrink and keep them. */
export function addDonePictures(files) {
  for (const file of files)
    shrinkImage(
      file,
      (url) =>
        keepPicture(url).then((kept) => {
          pictures.push(kept);
          if ($('#dn-count')) $('#dn-count').textContent = `الصور: ${pictures.length}`;
        }),
      1100,
      0.7,
    );
}

/** What was typed: { ..., problem }. */
export function readDoneFields() {
  const loaded = timeOf('load'),
    end = timeOf('end'),
    atLoad = timeOf('atload') || loaded,
    atEnd = timeOf('atend') || end,
    bad = $('#dn-bad').checked,
    note = typed('note');
  return {
    loaded,
    end,
    atLoad,
    atEnd,
    bad,
    note,
    giver: typed('giver'),
    taker: typed('taker'),
    bayan: typed('bayan'),
    got: parseNumber(typed('got')),
    paid: parseNumber(typed('paid')),
    pictures,
    spending: Object.entries(SPENDING)
      .map(([kind, k]) => ({
        kind,
        amount: isOn('profit') ? parseNumber(typed(k)) : 0,
        liters: kind === 'ديزل' ? parseNumber(typed('liters')) : 0,
      }))
      .filter((x) => x.amount),
    problem:
      !loaded || !end
        ? 'اكتب وقت التحميل ووقت التسليم'
        : end > Date.now() + 6e4
          ? 'وقت التسليم لم يأتِ بعد'
          : !(atLoad <= loaded && loaded <= atEnd && atEnd <= end)
            ? 'راجع الأوقات: التحميل ثم الوصول ثم التسليم'
            : bad && !note
              ? 'اكتب ما النقص أو التلف في الملاحظة'
              : '',
  };
}
