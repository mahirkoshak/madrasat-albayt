/**
 * Makes stored data safe and brings older versions up to date. Never remove a step: people may still have that version saved.
 */
import { CONTACT_ROLES, DAY_MS, DEFAULT_WORK_DAYS, EXPENSE_KINDS, TRIP_STATUS } from '../config/constants.js';
import {
  DEFAULT_LIVERY,
  DEMO_FLEET,
  DEMO_MAKES,
  DEMO_NOTES,
  HEAD_MAKES,
  PAINT_COLORS,
  PART_DEFS,
  TRAILER_KINDS,
} from '../config/vehicles.js';
import { cleanCityName } from '../domain/cities.js';
import { cleanPlate } from '../domain/plates.js';
import { cleanPurchase } from '../domain/purchase.js';
import { vatRateFor } from '../domain/routes.js';
import { parseNumber } from '../lib/format.js';
import { PERMISSIONS, ROLES } from '../config/access.js';
import { PAID_BY } from '../domain/custody.js';
import { SITE_KINDS, TANK_TYPE } from '../config/fuel.js';
import { startingSites } from '../domain/fuel.js';
import { complete, dropBroken } from './shape.js';
import { addDemoFuel, addDemoOffice, DEFAULT_CALC, DEMO_DEALS, demoClients } from './seed.js';

/** Earlier versions stored other words for the same things. Stored word → word used now. */
const RENAMED = {
  جرافة: 'شيول',
  إطارات: 'كفرات',
  'مصروف سائق': 'مصاريف سواق',
  'إطاران خلفيان': 'كفرين خلفية',
  'جير، في الورشة': 'ناقل الحركة، في الورشة',
  'غيار زيت': 'تغيير زيت',
  'كونتينر 40 قدم': 'حاوية 40 قدمًا',
  'رمل وبحص': 'رمل وحصى',
  'ما انكتبت': 'غير مسجّلة',
  'عميل غير مكتوب': 'عميل غير مسجّل',
};

function renameWords(s) {
  const rename = (v) => (typeof v === 'string' ? RENAMED[v] || v.replace(/^إطار /, 'كفر ') : v),
    renameFields = (list, fields) =>
      list?.forEach((x) => fields.forEach((k) => x[k] && (x[k] = rename(x[k]))));
  renameFields(s.exps, ['kind', 'note']);
  renameFields(s.trailers, ['type', 'name']);
  renameFields(s.trucks, ['type']);
  renameFields(s.trips, ['need', 'cargo', 'customer']);
}

/** The tank was called by other names before. Its type is also its key, so it is renamed everywhere. */
function renameTank(s) {
  const now = (v) => (typeof v === 'string' ? v.replace(/(صهريج|تانك) وقود/, TANK_TYPE) : v);
  for (const x of [...(s.trailers || []), ...(s.trucks || []), s.nt].filter(Boolean))
    for (const k of ['type', 'name']) if (x[k]) x[k] = now(x[k]);
  for (const x of [...(s.trips || []), ...(s.clients || []).flatMap((c) => c?.prices || [])])
    if (x?.need) x.need = now(x.need);
  const counts = s.ob?.M;
  for (const old of Object.keys(counts || {}))
    if (now(old) !== old) {
      counts[now(old)] = counts[old];
      delete counts[old];
    }
}

const knownPermissions = (v) => (Array.isArray(v) ? v : []).filter((k) => PERMISSIONS[k]);

/** Lists of the office: quotas, custody and users. */
function cleanOffice(s) {
  const list = (v) => (Array.isArray(v) ? v : []).filter((x) => x?.id);
  s.quotas = list(s.quotas)
    .map((q) => ({ id: q.id, n: Math.round(+q.n) || 0, customer: String(q.customer || '') }))
    .filter((q) => q.n > 0);
  s.advances = list(s.advances).filter((a) => a.driver && +a.amount);
  s.users = list(s.users).filter((u) => ROLES[u.role]);
  if (!s.users.some((u) => u.role === 'owner')) s.users.unshift({ id: 'w1', name: 'المالك', role: 'owner' });
  for (const u of s.users) if (u.perms) u.perms = knownPermissions(u.perms);
  if (!s.users.some((u) => u.id === s.as)) s.as = '';
  for (const e of s.exps) {
    if (e.pay && !PAID_BY[e.pay]) delete e.pay;
    if (e.cash && e.pay !== 'cash') delete e.cash;
  }
}

/** Upgrade any stored ledger to the current shape. onDamage() is called when something in it could not be used. */
export function migrate(s, onDamage) {
  sanitize(s);
  if (dropBroken(s)) onDamage?.();
  renameTank(s);
  if (s.fs !== 2) {
    s.fs = 2;
    renameWords(s);
    s.draft = {};
  }
  for (const e of [...(s.exps || []), s.draft?.exp, s.draft?.road])
    if (e?.kind === 'مصروف سواق') e.kind = 'مصاريف سواق';
  s.exps?.forEach((e) => {
    if (!EXPENSE_KINDS.includes(e.kind)) e.kind = 'أخرى';
  });
  if (s.demo === undefined)
    s.demo = s.trips.some((t) => t.id === 'R-1001') && s.trucks[0]?.name === 'شاحنة 1' ? 1 : 0;
  const base = DEFAULT_CALC.calc;
  s.calc = {
    ...base,
    ...s.calc,
  };
  s.tk = s.tk || 't1';
  for (const t of s.trucks) if (t.plate) t.plate = cleanPlate(t.plate);
  for (const m of s.trailers || []) delete m.plate; // a trailer shows the plate of its head
  s.trucks.forEach((t, i) => {
    t.make ??= (s.demo && DEMO_MAKES[t.id]) || 'man';
    t.paint = t.paint || PAINT_COLORS[i % PAINT_COLORS.length];
    if (!t.parts) {
      t.parts = {};
      Object.entries(PART_DEFS).forEach(([k, [, life, cost]], j) => {
        const u = (((i * 37 + j * 29) % 72) + 8) / 100;
        t.parts[k] =
          k === 'batt'
            ? {
                life,
                cost,
                last: Date.now() - u * life * 30 * DAY_MS,
              }
            : {
                life,
                cost,
                last: Math.round(
                  Math.max(
                    0,
                    k === 'oil'
                      ? (t.oil ?? t.odo + life) - life
                      : k === 'drive'
                        ? (t.tyres ?? t.odo + life) - life
                        : t.odo - u * life,
                  ),
                ),
              };
      });
    }
    delete t.oil;
    delete t.tyres;
  });
  if (!s.livery) {
    s.livery = 1;
    s.trucks.forEach((t) => {
      const f = DEMO_FLEET[t.id];
      if (f) t.type = f[0];
      t.paint = DEFAULT_LIVERY[t.type] || t.paint;
      if (t.parts.drive.cost === 9600) t.parts.drive.cost = 4800;
    });
    s.trips.forEach((r) => {
      if (+r.id.slice(2) <= 1025) {
        if (DEMO_FLEET[r.truck]) r.cargo = DEMO_FLEET[r.truck][1];
        for (const k of ['pickup', 'drop']) if (r[k]) r[k].note = DEMO_NOTES[r[k].note] ?? r[k].note;
      }
    });
  }
  if (!s.trailers) {
    const n = {};
    delete s.nt;
    s.part = '';
    s.trailers = s.trucks.map((t, i) => {
      const ty = TRAILER_KINDS[t.type] ? t.type : 'سطحة',
        p = t.parts,
        cut = (f) => {
          const v = Math.round((+t[f] || 0) * 0.3);
          t[f] = (+t[f] || 0) - v;
          return v;
        };
      n[ty] = (n[ty] || 0) + 1;
      if (!p.tbrake) {
        const c = Math.round(p.brake.cost * 0.6);
        p.tbrake = {
          ...p.brake,
          cost: c,
        };
        p.brake.cost -= c;
      }
      const m = {
        id: 'm' + (i + 1),
        name: ty + ' ' + n[ty],
        type: ty,
        paint: t.paint,
        buy: cut('buy'),
        resale: cut('resale'),
        years: t.years,
        ins: 0,
        permits: cut('permits'),
        odo: t.odo,
        docs: {
          insp: t.docs.insp,
        },
        shop: false,
        city: t.city,
        parts: {
          trail: p.trail,
          tbrake: p.tbrake,
        },
      };
      delete p.trail;
      delete p.tbrake;
      delete t.type;
      t.trailer = m.id;
      return m;
    });
    for (const r of s.trips) {
      r.trailer = s.trucks.find((t) => t.id === r.truck)?.trailer || '';
      if (!r.truck)
        r.need =
          {
            شيول: 'لوبد',
            'مواد بناء': 'سطحة',
          }[r.cargo] || '';
    }
    if (s.trucks[0]?.name === 'شاحنة 1' && s.trucks.length > 5)
      s.trailers.push({
        id: 'm' + (s.trailers.length + 1),
        name: 'لوبد 2',
        type: 'لوبد',
        paint: DEFAULT_LIVERY['لوبد'],
        buy: 150000,
        resale: 60000,
        years: 10,
        ins: 0,
        permits: 900,
        odo: 212000,
        docs: {
          insp: Date.now() + 45 * DAY_MS,
        },
        shop: false,
        city: 'جدة',
        since: Date.now() - 12 * DAY_MS,
        parts: {
          trail: {
            life: 100000,
            cost: 13200,
            last: 150000,
          },
          tbrake: {
            life: 70000,
            cost: 1440,
            last: 171000,
          },
        },
      });
  }
  if (!s.drivers) {
    delete s.nt;
    for (const m of s.trailers) {
      const h = s.trucks.find((t) => t.id === 't' + m.id.slice(1));
      if (m.ins && h && Math.abs(m.ins / (m.ins + h.ins) - 0.3) < 0.01) h.ins += m.ins;
      m.ins = 0;
      delete m.docs.ins;
    }
    s.drivers = [];
    for (const t of s.trucks) {
      const n = (t.driver || '').trim();
      if (n && n !== 'بلا سائق') {
        const d = {
          id: 'd' + (s.drivers.length + 1),
          name: n,
          salary: +t.salary || 0,
          city: t.city,
        };
        s.drivers.push(d);
        t.driver = d.id;
      } else t.driver = '';
      delete t.salary;
    }
    for (const r of s.trips) r.driver = s.trucks.find((t) => t.id === r.truck)?.driver || '';
    s.drv = s.trucks.find((t) => t.id === s.drv)?.driver || s.drivers[0]?.id || '';
    if (s.trucks[0]?.name === 'شاحنة 1' && s.trucks.length > 5 && s.drivers.length === 6) {
      s.drivers.push({
        id: 'd7',
        name: 'بلال خان',
        salary: 4200,
        city: 'جدة',
        since: Date.now() - 3 * DAY_MS,
      });
      for (const [k, v] of [
        ['R-1002', 'd7'],
        ['R-1005', 'd5'],
        ['R-1017', 'd2'],
      ]) {
        const r = s.trips.find((r) => r.id === k);
        if (r) r.driver = v;
      }
    }
  }
  if (!s.v3) {
    s.v3 = 1;
    const demo = s.trucks[0]?.name === 'شاحنة 1' && s.trucks.length > 5,
      now = Date.now();
    s.cfg = {
      free: 24,
      late: 50,
      ...s.cfg,
    };
    s.part = '';
    if (s.filt === 'assigned') s.filt = 'all';
    s.draft = {};
    const C = {
        'مؤسسة الركن للمقاولات': [0, 30],
        'شركة نماء للتوريد': [50, 0],
        'مصنع الواحة للبلوك': [0, 0],
        'شركة المدار للمعدات': [0, 15],
        'مؤسسة البنيان': [30, 30],
        'مصنع الساحل للأنابيب': [50, 0],
      },
      un = ['R-1002', 'R-1008', 'R-1005', 'R-1010', 'R-1015', 'R-1018'];
    for (const r of s.trips) {
      const c = (demo && +r.id.slice(2) <= 1025 && C[r.customer]) || [0, 30],
        P = (v) => Math.round((r.price * v) / 100);
      Object.assign(r, {
        unit: 'trip',
        rate: r.price,
        dep: P(c[0]),
        term: c[1],
        free: s.cfg.free,
        late: s.cfg.late,
        loads: [],
        more: [],
        pays: [],
        ...r,
      });
      if (demo && +r.id.slice(2) <= 1025 && r.approvedAt) {
        if (c[0] && r.id !== 'R-1025')
          r.pays.push({
            id: r.id + 'a',
            amount: r.dep,
            at: r.approvedAt,
            note: 'مقدم',
          });
        if (r.status === 'closed' && !un.includes(r.id))
          r.pays.push({
            id: r.id + 'b',
            amount: r.price - r.pays.reduce((a, x) => a + x.amount, 0),
            at: Math.min(now, r.endAt + c[1] * 0.6 * DAY_MS),
            note: '',
          });
        if (r.status === 'delivered') {
          r.arrivedAt = r.endAt - 30.5 * 3600000;
          if (r.drop?.note) r.drop.bad = true;
        }
        if (r.id === 'R-1012') {
          r.unit = 'ton';
          r.rate = r.price / r.weight;
        }
      }
      if (r.status === 'quote' && !demo) r.ok = now;
    }
    if (demo) {
      const b = {
        truck: '',
        trailer: '',
        driver: '',
        bayan: '',
        prog: 0,
        loads: [],
        more: [],
        pays: [],
        free: 24,
        late: 50,
        created: now - 0.05 * DAY_MS,
      };
      s.trips.push(
        {
          ...b,
          id: 'R-' + s.next++,
          customer: 'شركة نماء للتوريد',
          from: 'جدة',
          to: 'الرياض',
          cargo: 'كيابل ومحولات',
          weight: 20,
          unit: 'ton',
          rate: 170,
          price: 3400,
          km: 950,
          empty: 950,
          days: 4,
          status: 'draft',
          need: 'سطحة',
          dep: 1700,
          term: 0,
          eta: now + 6 * DAY_MS,
        },
        {
          ...b,
          id: 'R-' + s.next++,
          customer: 'مصنع الساحل للأنابيب',
          from: 'الدمام',
          to: 'الدوحة',
          cargo: 'أنابيب',
          weight: 23,
          unit: 'trip',
          rate: 9800,
          price: 9800,
          km: 409,
          empty: 409,
          days: 4,
          status: 'approved',
          need: 'سطحة',
          dep: 4900,
          term: 0,
          approvedAt: now - 0.1 * DAY_MS,
          approvedBy: 'مدير المبيعات',
          eta: now + 4 * DAY_MS,
          more: [
            {
              city: 'الأحساء',
            },
          ],
        },
      );
    }
    const N = {
      steer: 2,
      drive: 4,
      trail: 12,
    };
    let q = 100;
    for (const t of [...s.trucks, ...s.trailers])
      for (const k in N) {
        const p = t.parts[k];
        if (p && !p.ty)
          p.ty = Array.from(
            {
              length: N[k],
            },
            (_, i) => ({
              no: demo ? 'K-' + ++q : '',
              last:
                demo && i % 3 === 1
                  ? Math.min(t.odo, Math.round(p.last + p.life * 0.14 * (1 + (i % 2))))
                  : p.last,
            }),
          );
      }
  }
  for (const t of s.trucks)
    if (
      t.driver &&
      !s.trips.some((r) => r.truck === t.id && ['assigned', 'transit', 'arrived'].includes(r.status))
    ) {
      const d = s.drivers.find((d) => d.id === t.driver);
      if (d) {
        d.city = t.city;
        const e = s.trips.filter((r) => r.driver === d.id && r.endAt).map((r) => r.endAt);
        d.since = Math.max(d.since || 0, ...e) || Date.now();
      }
      t.driver = '';
    }
  if (!s.dd) {
    s.dd = 1;
    if (s.demo)
      for (const e of s.exps) if (e.kind === 'غرامة' && !e.trip && e.truck === 't4') e.driver = 'd4';
    s.drivers.forEach((d, i) => {
      d.docs ??= {};
      if (s.demo && /^d[1-7]$/.test(d.id)) {
        const e = (n) => Date.now() + n * DAY_MS;
        Object.assign(d, {
          fake: 1,
          phone: '050000000' + (i + 1),
          lang: ['ur', 'ar', 'hi', 'ar', 'ur', 'ar', 'ur'][i] || 'ar',
          docs: {
            iqama: {
              no: '200000000' + (i + 1),
              exp: e([140, 260, 12, 90, 310, 75, 200][i]),
            },
            lic: {
              no: '200000000' + (i + 1),
              exp: e([600, 44, 820, 400, -3, 950, 700][i]),
            },
            card: {
              no: '0000' + (i + 1),
              exp: e([120, 200, 90, 260, 150, 61, 300][i]),
            },
            pass:
              i === 2
                ? {
                    no: 'X000003',
                    exp: e(500),
                  }
                : {},
            haz:
              i === 1
                ? {
                    no: '00002',
                    exp: e(180),
                  }
                : {},
            med: {},
          },
        });
      }
    });
  }
  if (!s.vt) {
    s.vt = 1;
    if (s.demo)
      for (const r of s.trips)
        if (r.vat === undefined) {
          r.vat = vatRateFor(r);
          const f = (v) => Math.round(v * (100 + r.vat)) / 100;
          r.dep = f(r.dep || 0);
          for (const p of r.pays || []) p.amount = f(p.amount);
        }
  }
  if (!s.clients) {
    s.clients = s.demo ? demoClients() : [];
    if (s.demo) Object.assign(s.cfg, { phone: '0500000099', fake: 1 });
    s.draft = {};
  }
  for (const r of s.trips) for (const k of ['from', 'to']) if (r[k] === 'القصيم') r[k] = 'بريدة'; // a region, not a city
  s.buy = s.buy && typeof s.buy === 'object' ? cleanPurchase(s.buy) : undefined;
  s.buys = (Array.isArray(s.buys) ? s.buys : [])
    .filter((p) => p && /^b\d+$/.test(p.id))
    .map((p) => ({ ...cleanPurchase(p), name: String(p.name || '') }));
  s.places = (Array.isArray(s.places) ? s.places : [])
    .map((p) => ({ name: cleanCityName(p?.name), out: p?.out ? 1 : 0 }))
    .filter((p) => p.name);
  s.calc.trailer =
    s.calc.trailer || s.trucks.find((t) => t.id === s.calc.truck)?.trailer || s.trailers[0]?.id || '';
  if (s.off && !Array.isArray(s.off)) delete s.off;
  if (s.demo && !s.demoDeals) {
    s.demoDeals = 1;
    for (const c of s.clients) if (DEMO_DEALS[c.name] && !c.contacts) Object.assign(c, DEMO_DEALS[c.name]);
  }
  for (const c of s.clients) {
    c.contacts = (Array.isArray(c.contacts) ? c.contacts : []).filter((x) => x?.id && CONTACT_ROLES[x.role]);
    c.prices = (Array.isArray(c.prices) ? c.prices : []).filter(
      (x) => x?.id && x.from && x.to && +x.price > 0,
    );
  }
  // 22 was the first default; a number the owner wrote himself stays
  if (s.cfg.days === 22 && !s.cfg.ownDays) s.cfg.days = DEFAULT_WORK_DAYS;
  s.sites = (Array.isArray(s.sites) ? s.sites : startingSites())
    .filter((x) => x?.id && x.name && x.city && SITE_KINDS[x.kind])
    .map((x) => ({ ...x, customer: String(x.customer || '') }));
  if (s.demo && !s.demoManager) {
    s.demoManager = 1;
    s.cfg.manager ??= { name: 'أبو خالد', phone: '0500000041', fake: 1 };
    s.trucks.forEach((t, i) => (t.odoAt ??= Date.now() - (i === 3 ? 41 : 4 + i) * DAY_MS));
  }
  if (s.demo && !s.demoFuel) {
    s.demoFuel = 1;
    addDemoFuel(s);
  }
  cleanOffice(s);
  if (s.demo && !s.demoOffice) {
    s.demoOffice = 1;
    addDemoOffice(s);
  }
  if (!s.sentKnown) {
    // Before this version nobody recorded whether a quote was really sent, so older ones count as sent
    s.sentKnown = 1;
    for (const r of s.trips) if (r.ok) r.sentAt ??= r.ok;
  }
  for (const r of s.trips)
    if (r.pickup && r.pickup.name === 'حُمّلت قبل بدء استخدام البرنامج') r.pickup.before = 1;
  if (s.demo && !s.demoPlates) {
    s.demoPlates = 1;
    s.trucks.forEach((t, i) => (t.plate ??= { l: 'ابح', n: String(1201 + i * 7) }));
  }
  complete(s);
  return s;
}

/** Keys that hold identifiers. */
const ID_KEYS = new Set([
  'id',
  'truck',
  'trailer',
  'driver',
  'trip',
  'run',
  'tk',
  'tm',
  'drv',
  'et',
  'cust',
  'sel',
  'dt',
  'df',
  'pic',
  'by',
  'da',
  'db',
  'cash',
  'paidBack',
  'as',
  'role',
  'gdriver',
  'returnOf',
  'returnedBy',
  'hadTruck',
  'hadDriver',
  'dmore',
  'a',
  'b',
]);

/** Keys that hold numbers. */
const NUMBER_KEYS = new Set([
  'weight',
  'price',
  'rate',
  'km',
  'empty',
  'days',
  'dep',
  'term',
  'free',
  'late',
  'vat',
  'wfee',
  'ded',
  'amount',
  'liters',
  'got',
  'fuel',
  'kmGuess',
  'hold',
  'own',
  'salary',
  'buy',
  'resale',
  'years',
  'ins',
  'permits',
  'odo',
  'norm',
  'cost',
  'life',
  'last',
  'at',
  'exp',
  'eta',
  'created',
  'startAt',
  'endAt',
  'arrivedAt',
  'approvedAt',
  'loadAt',
  'loadDate',
  'assignedAt',
  'closedAt',
  'sentAt',
  'added',
  'direct',
  'kmTrailerOther',
  'kmOther',
  'done',
  'old',
  'odoAt',
  'since',
  'start',
  'end',
  'prog',
  'diesel',
  'l100',
  'l100e',
  'fees',
  'allow',
  'margin',
  'next',
  'next0',
]);

/** A picture is a data URL, or the key of a stored picture. */
const isPicture = (v) => typeof v === 'string' && /^(data:image\/|pic\w+$)/.test(v);

/** Reject markup in ids, text in numbers and non-image pictures. */
export function sanitize(o, d = 0) {
  if (!o || typeof o !== 'object' || d > 12) return;
  for (const k of Object.keys(o)) {
    if (k === '__proto__') {
      delete o[k];
      continue;
    }
    const v = o[k];
    if (v && typeof v === 'object') {
      sanitize(v, d + 1);
      continue;
    }
    if (typeof v === 'string') {
      if (ID_KEYS.has(k) && /[<>"'`&]/.test(v)) o[k] = v.replace(/[<>"'`&]/g, '').slice(0, 80);
      else if (NUMBER_KEYS.has(k) && v !== '' && d < 5 && !/^\d*\.?\d*$/.test(v)) o[k] = parseNumber(v);
      else if (/^(photo|sig)$/.test(k) && v && !isPicture(v)) o[k] = '';
      else if (k === 'status' && !TRIP_STATUS[v]) o[k] = 'draft';
      else if (k === 'lang' && !/^(ar|en|ur|hi)$/.test(v)) o[k] = 'ar';
      else if (/^paint$/.test(k) && !/^#[0-9a-f]{3,8}$/i.test(v)) o[k] = PAINT_COLORS[0];
      else if (k === 'make' && !HEAD_MAKES[v]) o[k] = 'man';
      else if (k === 'unit' && !/^(trip|ton|day|liter)$/.test(v)) o[k] = 'trip';
    }
  }
  if (Array.isArray(o.photos)) o.photos = o.photos.filter(isPicture);
}
