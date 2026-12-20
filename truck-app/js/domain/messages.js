/**
 * Messages that the office sends to customers.
 */
import { paymentTermText, rateText } from './trips.js';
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
