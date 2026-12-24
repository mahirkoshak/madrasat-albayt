/**
 * Messages that the office sends to customers.
 */
import { fromName, toName } from './trip-places.js';
import { amountOwed, isDelivered, paymentDueAt, paymentTermText, rateText, tripsWithDebt } from './trips.js';
import { formatDate, formatDecimal, formatInt } from '../lib/format.js';

/** Quote as a WhatsApp message. */
export function quoteMessage(r) {
  const L = [
    `السلام عليكم، عرض نقل رقم ${r.id}`,
    `من ${fromName(r)} إلى ${toName(r)}`,
    `البضاعة: ${r.cargo}، ${r.weight} طن`,
  ];
  if (r.loadDate) L.push(`التحميل: ${formatDate(r.loadDate)}`);
  L.push(
    `السعر: ${formatInt(r.price)} ريال${r.vat === undefined ? ' دون ضريبة' : ''}${r.unit !== 'trip' ? ' (' + rateText(r) + ')' : ''}`,
  );
  if (r.vat !== undefined)
    L.push(
      `الضريبة ${r.vat}%: ${formatDecimal((r.price * r.vat) / 100)} ريال`,
      `الإجمالي: ${formatDecimal(r.price * (1 + r.vat / 100))} ريال`,
    );
  L.push(
    `الدفع: ${r.dep ? `مقدم ${formatDecimal(r.dep)} ريال والباقي ${paymentTermText(r)}` : paymentTermText(r)}`,
    'للموافقة افتح الرابط: (يظهر رابط العميل هنا في النسخة النهائية)',
  );
  return L.join('\n');
}

/** Follow-up on a quote without an answer. */
export const quoteFollowUp = (r) =>
  `السلام عليكم، نتابع معكم عرض النقل رقم ${r.id} من ${fromName(r)} إلى ${toName(r)} بسعر ${formatInt(r.price)} ريال. هل يناسبكم؟`;

const STATEMENT_LINES = 20;

/** Statement of account as a WhatsApp message. Only the newest lines; the older ones are in the first balance. */
export function statementMessage(name, { opening, rows, balance }) {
  const shown = rows.slice(-STATEMENT_LINES),
    before = rows.length > shown.length ? rows[rows.length - shown.length - 1].balance : opening,
    signed = (v) => (v < 0 ? `لكم ${formatDecimal(-v)}` : formatDecimal(v));
  return [
    `السلام عليكم، كشف حساب ${name} حتى ${formatDate(Date.now())}`,
    ...(before ? [`رصيد سابق: ${signed(before)} ريال`] : []),
    ...shown.map(
      (x) =>
        `- ${formatDate(x.at)}، ${x.text}: ${x.charge ? formatDecimal(x.charge) : 'وصل ' + formatDecimal(x.paid)}`,
    ),
    balance < 0
      ? `لكم رصيد ${formatDecimal(-balance)} ريال`
      : `الرصيد المستحق: ${formatDecimal(balance)} ريال شامل الضريبة`,
  ].join('\n');
}

/** Reminder of everything a customer owes. */
export function reminderMessage(customer, trips = tripsWithDebt()) {
  const L = trips.filter((r) => r.customer === customer),
    line = (r) =>
      `- رحلة ${r.id}، ${fromName(r)} إلى ${toName(r)}: ${formatDecimal(amountOwed(r))} ريال${isDelivered(r) ? '، موعدها ' + formatDate(paymentDueAt(r)) : ' (الدفعة المقدمة)'}`,
    total = L.reduce((s, r) => s + amountOwed(r), 0);
  return [
    'السلام عليكم،',
    'نذكّركم بالمبالغ المستحقة:',
    ...L.map(line),
    `المجموع: ${formatDecimal(total)} ريال${L.some((r) => r.vat === undefined) ? '' : ' شامل الضريبة'}`,
    'شاكرين لكم تعاونكم',
  ].join('\n');
}
