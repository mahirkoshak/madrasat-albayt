/**
 * Messages that the office sends to customers.
 */
import { amountOwed, isDelivered, paymentDueAt, paymentTermText, rateText, tripsWithDebt } from './trips.js';
import { formatDate, formatDecimal, formatInt } from '../lib/format.js';

/** Quote as a WhatsApp message. */
export function quoteMessage(r) {
  const L = [
    `السلام عليكم، عرض نقل رقم ${r.id}`,
    `من ${r.from} إلى ${r.to}`,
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
  `السلام عليكم، نتابع معكم عرض النقل رقم ${r.id} من ${r.from} إلى ${r.to} بسعر ${formatInt(r.price)} ريال. هل يناسبكم؟`;

/** Reminder of everything a customer owes. */
export function reminderMessage(customer, trips = tripsWithDebt()) {
  const L = trips.filter((r) => r.customer === customer),
    line = (r) =>
      `- رحلة ${r.id}، ${r.from} إلى ${r.to}: ${formatDecimal(amountOwed(r))} ريال${isDelivered(r) ? '، موعدها ' + formatDate(paymentDueAt(r)) : ' (الدفعة المقدمة)'}`,
    total = L.reduce((s, r) => s + amountOwed(r), 0);
  return [
    'السلام عليكم،',
    'نذكّركم بالمبالغ المستحقة:',
    ...L.map(line),
    `المجموع: ${formatDecimal(total)} ريال${L.some((r) => r.vat === undefined) ? '' : ' شامل الضريبة'}`,
    'شاكرين لكم تعاونكم',
  ].join('\n');
}
