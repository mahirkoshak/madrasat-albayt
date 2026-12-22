/**
 * Actions: Payments, reminders and expenses. Each key is the data-act of a button.
 */
import { reminderMessage } from '../domain/messages.js';
import { findVehicle } from '../domain/fleet.js';
import {
  findTrip,
  inLast30Days,
  isDelivered,
  paidAmount,
  tripBalance,
  tripGross,
  tripTotal,
} from '../domain/trips.js';
import { copyText } from '../lib/dom.js';
import { formatDecimal, isoDate, moneyText } from '../lib/format.js';
import { commit, state } from '../state/store.js';

import { ask } from '../ui/confirm.js';

export const moneyActions = {
  delx(v) {
    const x = state.exps.find((e) => e.id === v);
    if (!x) return;
    ask(
      {
        title: `حذف ${x.kind} بـ ${moneyText(x.amount)}؟`,
        note: findVehicle(x.truck)?.name,
        yes: 'نعم، احذف',
        danger: true,
      },
      () =>
        commit(
          `حُذفت المصاريف: ${x.kind} ${formatDecimal(x.amount)} ريال، ${findVehicle(x.truck)?.name || ''}`,
          () => (state.exps = state.exps.filter((e) => e.id !== v)),
        ),
    );
  },
  delpay(v) {
    const [id, x] = v.split(':'),
      r = findTrip(id);
    ask(
      {
        title: `حذف دفعة ${moneyText(r.pays.find((q) => q.id === x).amount)}؟`,
        note: `سيعود المبلغ إلى المستحق على ${r.customer}.`,
        yes: 'نعم، احذف',
        danger: true,
      },
      () => commit('حُذفت الدفعة', () => (r.pays = r.pays.filter((q) => q.id !== x))),
    );
  },
  remind(v) {
    copyText(reminderMessage(v), 'نُسخت رسالة التذكير');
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
