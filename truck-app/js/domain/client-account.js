/**
 * What passed between us and one customer: the statement of account, and the record of problems.
 */
import { fromName, toName } from './trip-places.js';
import { DAY_MS } from '../config/constants.js';
import { formatInt, hoursText, moneyText } from '../lib/format.js';
import { clientTrips } from './clients.js';
import {
  arrivedLate,
  damagedStops,
  extraWaitHours,
  isAccepted,
  isDelivered,
  tripGross,
  waitingFee,
} from './trips.js';
import { isOn } from './features.js';

const halalas = (v) => Math.round(v * 100) / 100;

/** What changed the price of a trip after the agreement. */
const priceNote = (r) =>
  [r.wfee && `تشمل غرامة انتظار ${formatInt(r.wfee)}`, r.ded && `بعد خصم ${formatInt(r.ded)}`]
    .filter(Boolean)
    .join('، ');

/** Every charge and payment, oldest first. A trip is charged on the day it was delivered. */
function movements(name) {
  const L = [];
  for (const r of clientTrips(name)) {
    if (isDelivered(r))
      L.push({
        at: r.endAt || r.created,
        trip: r.id,
        text: `رحلة ${r.id}، ${fromName(r)} إلى ${toName(r)}`,
        note: priceNote(r),
        charge: tripGross(r),
        paid: 0,
      });
    for (const p of r.pays || [])
      L.push({
        at: p.at,
        trip: r.id,
        text: `${p.amount < 0 ? 'مبلغ أُعيد إليكم' : p.note === 'مقدم' ? 'مقدم' : 'دفعة'} عن ${r.id}`,
        note: '',
        charge: p.amount < 0 ? -p.amount : 0,
        paid: Math.max(0, p.amount),
      });
  }
  return L.sort((a, b) => a.at - b.at || b.charge - a.charge);
}

/**
 * Statement of account with VAT: { opening, rows, charged, paid, balance }.
 * `days` limits it to the last days; what came before is in `opening`. A negative balance is money of the customer.
 */
export function clientStatement(name, days = 0) {
  const from = days ? Date.now() - days * DAY_MS : 0,
    rows = [];
  let balance = 0,
    opening = 0,
    charged = 0,
    paid = 0;
  for (const x of movements(name)) {
    balance = halalas(balance + x.charge - x.paid);
    if (x.at < from) {
      opening = balance;
      continue;
    }
    charged += x.charge;
    paid += x.paid;
    rows.push({ ...x, balance });
  }
  return { opening, rows, charged: halalas(charged), paid: halalas(paid), balance };
}

/** Problems with a customer, newest first: { at, trip, kind, text }. */
export function clientProblems(name) {
  const L = [];
  for (const r of clientTrips(name)) {
    const put = (kind, at, text) => L.push({ kind, at: at || r.created, trip: r.id, text });
    if (r.status === 'canceled' && !['draft', 'quote'].includes(r.cancel?.was))
      put('إلغاء', r.cancel?.at, r.cancel?.why || 'السبب غير مسجّل');
    if (!isAccepted(r)) continue;
    for (const x of damagedStops(r))
      put(
        'نقص أو تلف',
        x.p.at,
        [x.p.note, r.dec && `القرار: ${r.dec}`, r.ded && `خُصم ${moneyText(r.ded)}`]
          .filter(Boolean)
          .join('، '),
      );
    const extra = extraWaitHours(r);
    if (extra)
      put(
        'انتظار',
        r.endAt || r.arrivedAt || r.loadAt,
        [
          `${hoursText(extra)} فوق المهلة`,
          isOn('due') &&
            waitingFee(r) > 0 &&
            (r.wfee ? `غرامتها ${moneyText(r.wfee)}` : r.wfee === 0 ? 'أُعفي من غرامتها' : 'لم تُحسم غرامتها'),
        ]
          .filter(Boolean)
          .join('، '),
      );
    if (arrivedLate(r)) put('تأخر الوصول', r.arrivedAt, 'وصلنا بعد الموعد المتفق عليه');
  }
  return L.sort((a, b) => b.at - a.at);
}
