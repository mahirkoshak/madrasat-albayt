/**
 * Cost of a trip before it happens.
 */
import { HEAD_PARTS, TRAILER_PARTS, TYRE_PARTS } from '../config/vehicles.js';
import { averageSalary } from './drivers.js';
import { EMPTY_FUEL, findTrailer, findTruck, fixedMonthlyCost } from './fleet.js';
import { wearCostPerKm } from './parts.js';
import { formatInt, moneyText } from '../lib/format.js';
import { state } from '../state/store.js';

/** Expected cost lines from fleet averages. */
export function estimateBreakdown(r) {
  const av = (L, f) => (L.length ? L.reduce((s, x) => s + f(x), 0) / L.length : 0),
    T = state.trucks,
    M = state.trailers.filter((m) => !r.need || m.type === r.need),
    n = av(T, (t) => t.norm),
    km = r.km + r.empty,
    w = (ks) =>
      km *
      (av(T, (t) => wearCostPerKm(t, HEAD_PARTS.filter(ks))) +
        av(M, (m) => wearCostPerKm(m, TRAILER_PARTS.filter(ks)))),
    D = (x) => (x / Math.max(1, state.cfg.days)) * r.days,
    ty = (k) => TYRE_PARTS.includes(k);
  return [
    [
      'ديزل',
      ((r.km * n + r.empty * n * EMPTY_FUEL) / 100) * state.calc.diesel,
      `${formatInt(km)} كم، منها ${formatInt(r.empty)} فاضي، واللتر بـ ${moneyText(state.calc.diesel)}`,
    ],
    ['كفرات', w(ty), 'ثمنها مقسوم على عمرها بالكيلومترات'],
    ['زيوت وقطع', w((k) => !ty(k) && k !== 'batt'), 'بالطريقة نفسها'],
    ['راتب السواق', D(averageSalary()), `متوسط الرواتب ÷ ${state.cfg.days} يوم عمل × ${r.days}`],
    [
      'الشاحنة والمقطورة',
      D(av(T, fixedMonthlyCost) + av(M, fixedMonthlyCost)),
      `نقص قيمتهما والتأمين والرسوم ÷ ${state.cfg.days} × ${r.days}`,
    ],
  ];
}

/** Expected cost of a quote. */
export const estimateCost = (r) => estimateBreakdown(r).reduce((s, x) => s + x[1], 0);

/** Diesel for the calculator route. */
export const tripLitres = (t) => {
  const c = state.calc;
  return t.id === c.truck
    ? (c.km * c.l100 + c.empty * c.l100e) / 100
    : (c.km * t.norm + c.empty * Math.round(t.norm * EMPTY_FUEL)) / 100;
};

/** Full result of the price calculator. */
export function calculatePrice() {
  const c = state.calc,
    t = findTruck(c.truck) || state.trucks[0],
    m = findTrailer(c.trailer),
    km = c.km + c.empty,
    lit = tripLitres(t),
    ty = wearCostPerKm(t, TYRE_PARTS) + wearCostPerKm(m, TYRE_PARTS),
    ot =
      wearCostPerKm(
        t,
        HEAD_PARTS.filter((k) => !TYRE_PARTS.includes(k) && k !== 'batt'),
      ) + wearCostPerKm(m, ['tbrake']);
  const P = [
      ['ديزل', lit * c.diesel],
      ['كفرات', km * ty],
      ['زيوت وقطع', km * ot + (t.parts.batt.cost / Math.max(1, t.parts.batt.life * 30)) * c.days],
      ['رسوم وجمارك', c.fees],
      ['مصاريف السواق', c.allow],
      [
        'راتب واستهلاك وتأمين',
        ((fixedMonthlyCost(t) + (m ? fixedMonthlyCost(m) : 0) + averageSalary()) /
          Math.max(1, state.cfg.days)) *
          c.days,
      ],
    ],
    tot = P.reduce((s, x) => s + x[1], 0);
  return {
    t,
    m,
    P,
    tot,
    lit,
    ask: tot / (1 - Math.min(90, c.margin) / 100),
    pr: c.price - tot,
    emp: c.empty * ((c.l100e / 100) * c.diesel + ty + ot),
  };
}
