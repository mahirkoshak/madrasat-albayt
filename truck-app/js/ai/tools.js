/**
 * Functions that Claude may call to answer questions. All numbers are computed here, and phone numbers, document numbers and pictures never leave.
 */
import {
  KM_PER_DAY,
  DAY_MS,
  EXPENSE_KINDS,
  TRIP_STATUS,
  TRUCK_STATE_LABEL,
  VEHICLE_DOCS,
} from '../config/constants.js';
import { TRAILER_KINDS } from '../config/vehicles.js';
import { allCities } from '../domain/cities.js';
import { estimateBreakdown, estimateCost } from '../domain/costing.js';
import {
  activeDrivers,
  driverAlerts,
  driverCity,
  driverNameOf,
  driverStats,
  findDriver,
  tripKm,
} from '../domain/drivers.js';
import { companyNet, findTruck, findVehicle, isTrailer, monthStats, vehicleState } from '../domain/fleet.js';
import { partsOf, remainingLabel } from '../domain/parts.js';
import { distanceKm } from '../domain/routes.js';
import {
  activeTrip,
  amountOwed,
  carrierCost,
  findTrip,
  isAccepted,
  isDelivered,
  isLate,
  isOverdue,
  paymentDueAt,
  tripBalance,
  tripExpenses,
  tripFixedShare,
  tripTotal,
  tripTruckName,
  tripsWithDebt,
} from '../domain/trips.js';
import {
  countValues,
  isoDate,
  isoDateOrNull,
  normalizeText,
  numberInRange,
  parseDay,
  roundOrZero,
  textMatches,
} from '../lib/format.js';
import { state } from '../state/store.js';
import { mapStateOf } from '../ui/map.js';

/** Timestamp within from_date and to_date. */
export const inDateRange = (t, a) =>
  (!parseDay(a.from_date) || t >= parseDay(a.from_date) - DAY_MS / 2) &&
  (!parseDay(a.to_date) || t <= parseDay(a.to_date) + DAY_MS / 2);

/** Schema of a date range. */
export const DATE_RANGE_SCHEMA = {
  from_date: {
    type: 'string',
    description: 'YYYY-MM-DD',
  },
  to_date: {
    type: 'string',
    description: 'YYYY-MM-DD',
  },
};

/** Schema of a text. */
export const STRING_SCHEMA = {
  type: 'string',
};

/** Build one tool. */
export const defineTool = (name, description, properties, execute, label) => ({
  name,
  description,
  label,
  inputSchema: {
    type: 'object',
    properties,
  },
  execute: (x) => execute(x && typeof x === 'object' ? x : {}),
});

/** All tools. */
export const createTools = () => [
  defineTool(
    'overview',
    'الوضع الآن: أماكن الشاحنات والتنبيهات والمستحقات وصافي آخر 30 يومًا',
    {},
    () => ({
      today: isoDate(Date.now()),
      trucks: state.trucks.map((t) => {
        const s = vehicleState(t);
        return {
          truck: t.name,
          state: TRUCK_STATE_LABEL[mapStateOf(s)] || s.k,
          city: t.city,
          trip: s.r?.id || null,
          route: s.r ? s.r.from + ' ← ' + s.r.to : null,
          driver: s.r ? driverNameOf(t) : null,
          idle_days: s.r ? 0 : s.idle,
        };
      }),
      owed_by_customers: roundOrZero(tripsWithDebt().reduce((s, r) => s + amountOwed(r), 0)),
      overdue: roundOrZero(
        tripsWithDebt()
          .filter(isOverdue)
          .reduce((s, r) => s + tripBalance(r), 0),
      ),
      net_last_30_days: roundOrZero(companyNet()),
      waiting_owner_approval: state.trips.filter((r) => r.status === 'draft').map((r) => r.id),
      approved_without_truck: state.trips.filter((r) => r.status === 'approved').map((r) => r.id),
      late_trips: state.trips.filter(isLate).map((r) => r.id),
    }),
    'الوضع الآن',
  ),
  defineTool(
    'trips',
    'الرحلات مع مجاميعها. revenue دون ضريبة، وnet بعد المصاريف ونصيب الأيام. owed شامل الضريبة',
    {
      customer: STRING_SCHEMA,
      driver: STRING_SCHEMA,
      truck: STRING_SCHEMA,
      city: STRING_SCHEMA,
      status: {
        type: 'string',
        enum: ['open', 'delivered', 'all'],
      },
      unpaid_only: {
        type: 'boolean',
      },
      ...DATE_RANGE_SCHEMA,
    },
    (a) => {
      const L = state.trips.filter(
          (r) =>
            r.status !== 'rejected' &&
            textMatches(r.customer, a.customer) &&
            textMatches(findDriver(r.driver)?.name || r.ext?.driver || '', a.driver) &&
            textMatches(findTruck(r.truck)?.name || '', a.truck) &&
            textMatches([r.from, r.to, ...(r.more || []).map((x) => x.city)].join(' '), a.city) &&
            (a.status === 'open' ? !isDelivered(r) : a.status === 'delivered' ? isDelivered(r) : 1) &&
            (!a.unpaid_only || (isAccepted(r) && amountOwed(r) > 0)) &&
            inDateRange(r.endAt || r.startAt || r.created, a),
        ),
        D = L.filter(isDelivered),
        net = (r) => tripTotal(r) - tripExpenses(r.id) - carrierCost(r) - tripFixedShare(r);
      return {
        count: L.length,
        delivered: D.length,
        delivered_revenue: roundOrZero(D.reduce((s, r) => s + tripTotal(r), 0)),
        delivered_expenses: roundOrZero(D.reduce((s, r) => s + tripExpenses(r.id) + carrierCost(r), 0)),
        delivered_net: roundOrZero(D.reduce((s, r) => s + net(r), 0)),
        km: roundOrZero(D.reduce((s, r) => s + tripKm(r), 0)),
        owed: roundOrZero(L.filter(isAccepted).reduce((s, r) => s + amountOwed(r), 0)),
        list: L.sort((x, y) => (y.endAt || y.created) - (x.endAt || x.created))
          .slice(0, 30)
          .map((r) => ({
            id: r.id,
            customer: r.customer,
            route: r.from + ' ← ' + r.to,
            cargo: r.cargo,
            truck: tripTruckName(r) || null,
            driver: findDriver(r.driver)?.name || null,
            status: TRIP_STATUS[r.status],
            delivered: isoDateOrNull(isDelivered(r) && r.endAt),
            due_date: isoDateOrNull(r.eta),
            price: roundOrZero(tripTotal(r)),
            expenses: roundOrZero(tripExpenses(r.id)),
            net: isDelivered(r) ? roundOrZero(net(r)) : null,
            owed: isAccepted(r) ? roundOrZero(amountOwed(r)) : null,
            overdue_days: isOverdue(r) ? Math.floor((Date.now() - paymentDueAt(r)) / DAY_MS) : 0,
          })),
      };
    },
    'الرحلات',
  ),
  defineTool(
    'expenses',
    'المصاريف مع مجاميعها حسب النوع',
    {
      kind: {
        type: 'string',
        enum: EXPENSE_KINDS,
      },
      driver: STRING_SCHEMA,
      truck: STRING_SCHEMA,
      missing_photo: {
        type: 'boolean',
      },
      ...DATE_RANGE_SCHEMA,
    },
    (a) => {
      const who = (e) => findDriver(e.trip ? findTrip(e.trip)?.driver : e.driver)?.name || '',
        L = state.exps.filter(
          (e) =>
            (!a.kind || e.kind === a.kind) &&
            textMatches(who(e), a.driver) &&
            textMatches(findVehicle(e.truck)?.name || '', a.truck) &&
            (!a.missing_photo || !e.photo) &&
            inDateRange(e.at, a),
        ),
        K = {};
      for (const e of L) K[e.kind] = (K[e.kind] || 0) + e.amount;
      for (const k in K) K[k] = roundOrZero(K[k]);
      return {
        count: L.length,
        total: roundOrZero(L.reduce((s, e) => s + e.amount, 0)),
        liters: roundOrZero(L.reduce((s, e) => s + (e.liters || 0), 0)),
        by_kind: K,
        list: [...L]
          .sort((x, y) => y.amount - x.amount)
          .slice(0, 25)
          .map((e) => ({
            date: isoDateOrNull(e.at),
            kind: e.kind,
            amount: roundOrZero(e.amount),
            truck: findVehicle(e.truck)?.name,
            trip: e.trip || null,
            driver: who(e) || null,
            note: e.note,
          })),
      };
    },
    'المصاريف',
  ),
  defineTool(
    'drivers',
    'كل سواق: رحلاته وصرفه وديزله وتأخيره، وما يقترب انتهاؤه من وثائقه',
    {
      last_30_days: {
        type: 'boolean',
      },
    },
    (a) => {
      const p = state.dp;
      state.dp = a.last_30_days ? '30' : 'all';
      try {
        return activeDrivers().map((d) => {
          const s = driverStats(d),
            q = activeTrip(d.id);
          return {
            driver: d.name,
            now: q ? `في رحلة ${q.id}` : 'متاح في ' + driverCity(d),
            delivered_trips: s.R.length,
            km: roundOrZero(s.km),
            expenses: roundOrZero(s.all),
            cost_per_100km_without_tolls: s.per === null ? null : roundOrZero(s.per),
            liters_per_100km: s.l100 ? +s.l100.toFixed(1) : null,
            normal_liters: s.norm ? +s.norm.toFixed(1) : null,
            fines: roundOrZero(s.fine),
            late_arrivals: s.late,
            damage_or_shortage: s.bad,
            trips_net: roundOrZero(s.net),
            documents: driverAlerts(d),
          };
        });
      } finally {
        state.dp = p;
      }
    },
    'السواقين',
  ),
  defineTool(
    'trucks',
    'كل شاحنة ومقطورة: دخلها وصافيها آخر 30 يومًا، وأقرب القطع إلى التغيير، ووثائقها',
    {},
    () =>
      [...state.trucks, ...state.trailers].map((t) => {
        const m = monthStats(t);
        return {
          name: t.name,
          type: isTrailer(t) ? 'مقطورة' : 'رأس',
          revenue: roundOrZero(m.rev),
          net: roundOrZero(m.net),
          trips: m.trips,
          km: roundOrZero(m.km),
          fuel: roundOrZero(m.fuel),
          maintenance_and_tyres: roundOrZero(m.fix),
          liters_per_100km: m.l100 ? +m.l100.toFixed(1) : null,
          normal_liters: t.norm || null,
          fixed_cost_month: roundOrZero(m.fixed),
          parts_due: partsOf(t)
            .filter((x) => !x.q)
            .slice(0, 3)
            .map((x) => `${x.n}: ${remainingLabel(x)}`),
          documents: VEHICLE_DOCS.filter(([k]) => t.docs[k]).map(
            ([k, l]) => `${l} حتى ${isoDate(t.docs[k])}`,
          ),
        };
      }),
    'الشاحنات',
  ),
  defineTool(
    'customers',
    'كل عميل: عدد رحلاته ودخله وصافيه والمستحق والمتأخر عليه',
    {},
    () =>
      [...countValues(state.trips.filter((r) => r.status !== 'rejected').map((r) => r.customer)).keys()].map(
        (c) => {
          const L = state.trips.filter((r) => r.customer === c),
            D = L.filter(isDelivered),
            O = L.filter(isAccepted);
          return {
            customer: c,
            trips: L.length,
            delivered: D.length,
            revenue: roundOrZero(D.reduce((s, r) => s + tripTotal(r), 0)),
            net: roundOrZero(
              D.reduce(
                (s, r) => s + tripTotal(r) - tripExpenses(r.id) - carrierCost(r) - tripFixedShare(r),
                0,
              ),
            ),
            owed: roundOrZero(O.reduce((s, r) => s + amountOwed(r), 0)),
            overdue: roundOrZero(O.filter(isOverdue).reduce((s, r) => s + tripBalance(r), 0)),
          };
        },
      ),
    'العملاء',
  ),
  defineTool(
    'estimate_trip',
    'تكلفة رحلة جديدة وسعرها المقترح، من المسافة ومتوسط تكلفة الأسطول. لا يشمل الرسوم والجمارك',
    {
      from: STRING_SCHEMA,
      to: STRING_SCHEMA,
      trailer: {
        type: 'string',
        enum: Object.keys(TRAILER_KINDS),
      },
      returns_empty: {
        type: 'boolean',
      },
      margin_percent: {
        type: 'number',
      },
    },
    (a) => {
      const c = (x) => allCities().find((q) => normalizeText(q) === normalizeText(x)),
        f = c(a.from),
        t = c(a.to),
        km = f && t ? distanceKm(f, t) : 0;
      if (!km) throw new Error('المسافة بين هاتين المدينتين غير معروفة');
      const e = a.returns_empty === false ? 0 : distanceKm(t, f),
        r = {
          km,
          empty: e,
          days: Math.ceil((km + e) / KM_PER_DAY) + 1,
          need: TRAILER_KINDS[a.trailer] ? a.trailer : '',
        },
        k = estimateCost(r),
        m = numberInRange(a.margin_percent, 0, 200) ?? state.calc.margin,
        P = state.trips.filter((x) => isAccepted(x) && x.from === f && x.to === t);
      return {
        km,
        empty_km: e,
        days: r.days,
        estimated_cost: roundOrZero(k),
        margin_percent: m,
        suggested_price: Math.ceil((k * (1 + m / 100)) / 50) * 50,
        previous_prices: P.map((x) => ({
          id: x.id,
          customer: x.customer,
          price: x.price,
        })).slice(-6),
        breakdown: estimateBreakdown(r).map(([l, v]) => [l, roundOrZero(v)]),
      };
    },
    'تقدير السعر',
  ),
];
