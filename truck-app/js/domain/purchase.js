/**
 * Study of a truck or trailer before buying it: what it earns, when its price comes back, and what to be careful about.
 * Only what the user typed is stored; every other value is an average of his own fleet and trips.
 */
import { DAY_MS } from '../config/constants.js';
import { HEAD_PARTS, PART_DEFS, TRAILER_KINDS, TRAILER_PARTS } from '../config/vehicles.js';
import { averageSalary } from './drivers.js';
import { headOfTrailer, vehicleState } from './fleet.js';
import { wearCostPerKm } from './parts.js';
import { isDelivered, tripTotal } from './trips.js';
import { parseNumber } from '../lib/format.js';
import { state } from '../state/store.js';

const DAYS_BACK = 90;

/** Heavy trucks may carry goods for 20 years from their making (Transport General Authority). */
export const HEAD_AGE_LIMIT = 20;

export const PURCHASE_KINDS = { head: 'رأس', trailer: 'مقطورة', both: 'رأس مع مقطورة' };

export const newPurchase = () => ({ kind: 'head', type: 'سطحة', pay: 'cash' });

/** Make a stored study safe to use. */
export const cleanPurchase = (p) => ({
  ...p,
  kind: Object.hasOwn(PURCHASE_KINDS, p.kind) ? p.kind : 'head',
  type: Object.hasOwn(TRAILER_KINDS, p.type) ? p.type : 'سطحة',
  pay: p.pay === 'inst' ? 'inst' : 'cash',
});

const average = (list, value) => (list.length ? list.reduce((s, x) => s + value(x), 0) / list.length : 0),
  hasHead = (p) => p.kind !== 'trailer',
  hasTrailer = (p) => p.kind !== 'head',
  defaultWear = (parts) => parts.reduce((s, k) => s + PART_DEFS[k][2] / PART_DEFS[k][1], 0),
  wearParts = HEAD_PARTS.filter((k) => k !== 'batt');

/** What one truck did in the last three months: trips a month, and the average trip. Null without enough trips. */
export function fleetPace(type = '') {
  const since = Date.now() - DAYS_BACK * DAY_MS,
    all = state.trips.filter((r) => isDelivered(r) && !r.ext && r.truck && r.endAt > since && r.km > 0),
    typeOf = (r) => state.trailers.find((m) => m.id === r.trailer)?.type,
    same = type ? all.filter((r) => typeOf(r) === type) : all,
    list = same.length >= 3 ? same : all;
  if (list.length < 3) return null;
  const days = Math.max(30, (Date.now() - Math.min(...all.map((r) => r.endAt))) / DAY_MS),
    ids = new Set(list.map((r) => r.id)),
    road = state.exps.filter((e) => ids.has(e.trip) && ['رسوم وجمارك', 'مصروف سواق'].includes(e.kind));
  return {
    trips: all.length / new Set(all.map((r) => r.truck)).size / (days / 30),
    rate: average(list, tripTotal),
    km: average(list, (r) => r.km),
    empty: average(list, (r) => r.empty || 0),
    days: average(list, (r) => r.days || 1),
    fees: road.reduce((s, e) => s + e.amount, 0) / list.length,
  };
}

/** Values to start from. A trailer alone has no usual number of trips: only the owner knows what it will add. */
export function purchaseDefaults(p) {
  const pace = fleetPace(hasTrailer(p) ? p.type : ''),
    { trucks, trailers, calc } = state,
    sameType = trailers.filter((m) => m.type === p.type),
    models = sameType.length ? sameType : trailers,
    bought = [...(hasHead(p) ? trucks : []), ...(hasTrailer(p) ? models : [])].filter((x) => x.buy > 0),
    kept = bought.reduce((s, x) => s + (x.resale || 0), 0) / bought.reduce((s, x) => s + x.buy, 0) || 0,
    price = parseNumber(p.price) + (p.kind === 'both' ? parseNumber(p.price2) : 0),
    sum = (key) =>
      (hasHead(p) ? average(trucks, (t) => t[key] || 0) : 0) +
      (hasTrailer(p) ? average(models, (m) => m[key] || 0) : 0),
    wear =
      (trucks.length ? average(trucks, (t) => wearCostPerKm(t, wearParts)) : defaultWear(wearParts)) +
      (models.length ? average(models, (m) => wearCostPerKm(m, TRAILER_PARTS)) : defaultWear(TRAILER_PARTS));
  return {
    price: '',
    price2: '',
    setup: 0,
    down: 0,
    inst: '',
    months: 36,
    last: 0,
    trips: hasHead(p) && pace ? Math.round(pace.trips * 2) / 2 : '',
    rate: pace ? Math.round(pace.rate / 10) * 10 : '',
    km: pace ? Math.round(pace.km) : '',
    empty: pace ? Math.round(pace.empty) : '',
    days: pace ? Math.round(pace.days * 2) / 2 : '',
    l100: Math.round(average(trucks, (t) => t.norm)) || 40,
    diesel: calc.diesel,
    fees: Math.round(pace ? pace.fees : calc.fees + calc.allow),
    wear: Math.round(wear * 100) / 100,
    salary: hasHead(p) ? Math.round(averageSalary()) : 0,
    ins: Math.round(sum('ins')),
    permits: Math.round(sum('permits')),
    reserve: 0,
    years: Math.round(average(bought, (x) => x.years)) || (hasHead(p) ? 8 : 10),
    resale: Math.round((price * Math.min(kept, 0.9)) / 1000) * 1000,
    goal: 3,
  };
}

/** Typed values over the starting ones. */
export function purchaseValues(p) {
  const defaults = purchaseDefaults(p),
    values = {};
  for (const [k, v] of Object.entries(defaults))
    values[k] = parseNumber(p[k] === undefined || p[k] === '' ? v : p[k]);
  if (p.kind !== 'both') values.price2 = 0;
  return values;
}

/** Money per trip and per month. */
function monthlyOf(v) {
  const fuel = ((v.km * v.l100 + v.empty * v.l100 * 0.7) / 100) * v.diesel,
    wear = (v.km + v.empty) * v.wear,
    perTrip = fuel + wear + v.fees,
    fixed = v.salary + (v.ins + v.permits) / 12 + v.reserve;
  return { fuel, wear, perTrip, fixed, income: v.trips * v.rate, net: v.trips * (v.rate - perTrip) - fixed };
}

const paybackMonths = (total, net) => (net > 0 ? Math.max(1, Math.ceil(total / net - 1e-9)) : null);

/** The whole study, or null while price, trips or trip price are missing. */
export function studyPurchase(p) {
  const v = purchaseValues(p),
    cost = v.price + v.price2;
  if (!cost || !v.trips || !v.rate) return null;
  const inst = p.pay === 'inst',
    financing = inst ? Math.max(0, v.down + v.inst * v.months + v.last - cost) : 0,
    unpaid = inst ? Math.max(0, cost - (v.down + v.inst * v.months + v.last)) : 0,
    total = cost + v.setup + financing,
    life = Math.max(1, v.years) * 12,
    m = monthlyOf(v),
    loss = Math.max(0, total - v.resale) / life,
    profit = m.net - loss,
    margin = v.rate - m.perTrip,
    scenario = (label, change) => {
      const net = change.net ?? monthlyOf({ ...v, ...change }).net;
      return { label, net, months: paybackMonths(total, net) };
    };
  return {
    ...m,
    v,
    cost,
    total,
    financing,
    unpaid,
    loss,
    profit,
    margin,
    months: paybackMonths(total, m.net),
    lifetime: profit * life,
    yearly: (profit * 12) / total,
    afterInstalment: inst ? m.net - v.inst : null,
    leastTrips: margin > 0 ? Math.ceil((m.fixed + loss) / margin - 1e-9) : null,
    leastRate: m.perTrip + (m.fixed + loss) / v.trips,
    bestPrice: Math.max(0, m.net * v.goal * 12 - v.setup - financing),
    scenarios: [
      scenario('كما توقعت', {}),
      scenario('الرحلات أقل بـ 20%', { trips: v.trips * 0.8 }),
      scenario('سعر الرحلة أقل بـ 10%', { rate: v.rate * 0.9 }),
      scenario('الديزل أغلى بـ 20%', { diesel: v.diesel * 1.2 }),
      scenario('تتوقف شهرين كل سنة', { trips: (v.trips * 10) / 12 }),
    ],
  };
}

/** What the owner should know before he pays: [bad, text]. */
export function purchaseWarnings(p, study) {
  const { v } = study,
    W = [],
    idleHeads = state.trucks.filter((t) => vehicleState(t).k === 'empty').length,
    freeTrailers = state.trailers.filter((m) => !m.shop && !headOfTrailer(m)),
    pace = fleetPace(hasTrailer(p) ? p.type : ''),
    workDays = v.trips * v.days,
    madeIn = parseNumber(p.made),
    yearsLeft = madeIn ? madeIn + HEAD_AGE_LIMIT - new Date().getFullYear() : null;
  if (study.net <= 0) W.push([1, 'بهذه الأرقام لا يغطي الدخل مصاريف التشغيل، فلن يرجع رأس المال.']);
  else if (study.months > Math.max(1, v.years) * 12)
    W.push([1, 'يحتاج رأس المال إلى مدة أطول من سنوات الاستخدام حتى يرجع.']);
  if (study.afterInstalment !== null && study.net > 0 && study.afterInstalment < 0)
    W.push([1, 'القسط أكبر من الصافي الشهري، فستدفع الفرق من جيبك كل شهر حتى تنتهي الأقساط.']);
  if (study.unpaid > 1) W.push([1, 'مجموع الدفعات أقل من السعر. راجع القسط وعدد الأشهر.']);
  if (workDays > state.cfg.days)
    W.push([1, `هذه الرحلات تحتاج إلى ${Math.round(workDays)} يوم عمل في الشهر، والمتاح ${state.cfg.days}.`]);
  if (hasHead(p) && yearsLeft !== null && yearsLeft < v.years)
    W.push([
      1,
      yearsLeft <= 0
        ? `موديل ${madeIn} بلغ ${HEAD_AGE_LIMIT} سنة، وهي الحد النظامي للعمل في نقل البضائع. راجع هيئة النقل قبل الشراء.`
        : `موديل ${madeIn} يبلغ الحد النظامي (${HEAD_AGE_LIMIT} سنة) عام ${madeIn + HEAD_AGE_LIMIT}، فاجعل سنوات الاستخدام ${yearsLeft} أو أقل.`,
    ]);
  if (p.kind === 'head' && !freeTrailers.length)
    W.push([1, 'لا توجد لديك مقطورة بلا رأس، فستحتاج إلى مقطورة معه. احسبهما معًا باختيار «رأس مع مقطورة».']);
  if (hasHead(p) && idleHeads > 1)
    W.push([0, `لديك الآن ${idleHeads} رؤوس فاضية. تأكد أن الذي ينقصك شاحنة، وليس الرحلات.`]);
  if (p.kind === 'trailer') {
    W.push([0, 'المقطورة لا تعمل وحدها. اكتب الرحلات الزائدة التي ستأتي بسببها فقط، لا كل رحلات الرأس.']);
    const free = freeTrailers.filter((m) => m.type === p.type).length;
    if (free)
      W.push([
        0,
        `لديك الآن ${free === 1 ? `${p.type} متوقفة` : `${free} من نوع ${p.type} متوقفة`} بلا رأس.`,
      ]);
  }
  if (pace && hasHead(p) && v.trips > pace.trips * 1.25)
    W.push([
      0,
      `توقعت رحلات أكثر من المعتاد لديك، فمتوسط الشاحنة الواحدة ${Math.round(pace.trips * 10) / 10} في الشهر.`,
    ]);
  if (pace && v.rate > pace.rate * 1.25)
    W.push([0, 'سعر الرحلة الذي توقعته أعلى من متوسط رحلاتك بأكثر من الربع.']);
  return W;
}
