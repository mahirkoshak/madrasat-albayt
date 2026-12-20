/**
 * Actions: Payments, reminders and expenses. Each key is the data-act of a button.
 */
import { findVehicle } from '../domain/fleet.js';
import {
  amountOwed,
  findTrip,
  inLast30Days,
  isDelivered,
  paidAmount,
  paymentDueAt,
  tripBalance,
  tripGross,
  tripTotal,
  tripsWithDebt,
} from '../domain/trips.js';
import { copyText } from '../lib/dom.js';
import { formatDate, formatDecimal, isoDate } from '../lib/format.js';
import { commit, state } from '../state/store.js';

export const moneyActions = {
  delx(v) {
    const x = state.exps.find((e) => e.id === v);
    if (!x) return;
    commit(
      `حُذف المصروف: ${x.kind} ${formatDecimal(x.amount)} ريال، ${findVehicle(x.truck)?.name || ''}`,
      () => (state.exps = state.exps.filter((e) => e.id !== v)),
    );
  },
  delpay(v) {
    const [id, x] = v.split(':');
    commit('حُذفت الدفعة', () => {
      const r = findTrip(id);
      r.pays = r.pays.filter((q) => q.id !== x);
    });
  },
  remind(v) {
    const L = tripsWithDebt().filter((r) => r.customer === v),
      m = `السلام عليكم،\nنذكّركم بالمبالغ المستحقة:\n${L.map((r) => `- رحلة ${r.id}، ${r.from} إلى ${r.to}: ${formatDecimal(amountOwed(r))} ريال${isDelivered(r) ? '، موعدها ' + formatDate(paymentDueAt(r)) : ' (الدفعة المقدمة)'}`).join('\n')}\nالمجموع: ${formatDecimal(L.reduce((s, r) => s + amountOwed(r), 0))} ريال${L.some((r) => r.vat === undefined) ? '' : ' شامل الضريبة'}\nشاكرين لكم تعاونكم`;
    copyText(m, 'نُسخت رسالة التذكير');
  },
  sheet() {
    const R = state.trips
      .filter((r) => isDelivered(r) && inLast30Days(r.endAt))
      .sort((a, b) => a.endAt - b.endAt);
    copyText(
      [
        [
          'الرحلة',
          'العميل',
          'من',
          'إلى',
          'تاريخ التسليم',
          'السعر',
          'غرامة تأخير',
          'خصم',
          'الإجمالي دون ضريبة',
          'نسبة الضريبة',
          'الإجمالي شامل الضريبة',
          'المدفوع',
          'الباقي',
          'رقم بيان',
        ],
        ...R.map((r) => [
          r.id,
          r.customer,
          r.from,
          r.to,
          isoDate(r.endAt),
          r.price,
          r.wfee || 0,
          r.ded || 0,
          tripTotal(r),
          r.vat ?? '',
          tripGross(r),
          paidAmount(r),
          tripBalance(r),
          r.bayan,
        ]),
      ]
        .map((x) =>
          x
            .map((c) =>
              String(c)
                .replace(/[\t\n]/g, ' ')
                .replace(/^[=+@-]/, "'$&"),
            )
            .join('\t'),
        )
        .join('\n'),
      'نُسخ الجدول، الصقه في الإكسل',
    );
  },
};
