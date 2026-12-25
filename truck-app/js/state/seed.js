/**
 * Empty ledger and demo data.
 */
import { DAY_MS, DEFAULT_WORK_DAYS } from '../config/constants.js';
import { OWN_STATIONS, TANK_TYPE } from '../config/fuel.js';
import { PAINT_COLORS } from '../config/vehicles.js';
import { svgDataUrl } from '../lib/format.js';
import { migrate } from './migrate.js';
import { truckSvg } from '../ui/vehicle.js';

/** Placeholder proof picture. */
export const SAMPLE_PHOTO = svgDataUrl(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="#bfe0f5"/><rect y="78" width="160" height="42" fill="#d8c19a"/><g transform="translate(20 42)">${truckSvg(1).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="118" height="46"')}</g><text x="80" y="110" font-size="11" text-anchor="middle" fill="#333" font-family="Tahoma">صورة تجريبية</text></svg>`,
);

/** Placeholder signature. */
export const SAMPLE_SIGNATURE = svgDataUrl(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 60"><path d="M12 40c14-34 22-30 20-6s14 8 20-8 10 22 22 8 12-22 22-4 16 4 24-6 16 8 28 2" fill="none" stroke="#12337a" stroke-width="2.5"/></svg>',
);

/** First values of the price calculator. */
export const DEFAULT_CALC = {
  calc: {
    truck: 't2',
    from: 'جدة',
    to: 'الدمام',
    ret: 'empty',
    km: 1355,
    empty: 1355,
    days: 5,
    diesel: 1.79,
    l100: 40,
    l100e: 28,
    fees: 150,
    allow: 200,
    margin: 15,
    price: 5100,
  },
};

/** Ledger with made-up data. */
export const createDemo = () => {
  const s = migrate(demoData());
  s.demo = 1;
  return s;
};

/** Made-up contact details. `fake` numbers are never dialled. */
/** Demo stations, a factory that buys fuel, and one finished run to each. */
export function addDemoFuel(s) {
  s.sites.push(
    { id: 's1', kind: 'own', name: 'محطة طريق الحرمين', city: 'جدة', customer: '' },
    { id: 's2', kind: 'own', name: 'محطة عسفان', city: 'جدة', customer: '' },
    { id: 's3', kind: 'customer', name: 'مصنع رابغ', city: 'رابغ', customer: 'مصنع الواحة للبلوك' },
  );
  const run = (daysAgo, fields) => {
    const at = Date.now() - daysAgo * DAY_MS,
      proof = { photos: [], name: '', sig: '', note: '', bad: false, via: 'office', at };
    s.trips.push({
      id: 'R-' + s.next++,
      truck: 't2',
      trailer: s.trucks.find((t) => t.id === 't2')?.trailer || '',
      driver: '',
      direct: 1,
      need: TANK_TYPE,
      fuel: 1,
      weight: 0,
      dep: 0,
      free: 24,
      late: 0,
      loads: [],
      more: [],
      pays: [],
      vat: 15,
      status: 'closed',
      bayan: '',
      eta: 0,
      prog: 0,
      created: at,
      approvedAt: at,
      assignedAt: at,
      startAt: at,
      loadAt: at,
      arrivedAt: at,
      endAt: at,
      closedAt: at,
      pickup: proof,
      drop: { ...proof },
      ...fields,
    });
  };
  run(26, {
    customer: OWN_STATIONS,
    own: 1,
    cargo: 'بنزين 91',
    liters: 0,
    price: 0,
    rate: 0,
    unit: 'trip',
    from: 'جدة',
    to: 'جدة',
    fromSite: 'أرامكو جدة',
    toSite: 'محطة طريق الحرمين',
    km: 38,
    empty: 38,
    days: 0.36,
    term: 0,
  });
  run(25, {
    customer: 'مصنع الواحة للبلوك',
    cargo: 'ديزل',
    liters: 32000,
    got: 32000,
    price: 1280,
    rate: 0.04,
    unit: 'liter',
    from: 'رابغ',
    to: 'رابغ',
    fromSite: 'أرامكو رابغ',
    toSite: 'مصنع رابغ',
    km: 24,
    empty: 24,
    days: 0.32,
    term: 0,
    pays: [{ id: 'pf1', amount: 1472, at: Date.now() - 24 * DAY_MS, note: '' }],
  });
}

/** Demo people and agreed prices of customers. */
export const DEMO_DEALS = {
  'مؤسسة الركن للمقاولات': {
    contacts: [
      { id: 'cc1', name: 'ماجد', role: 'accounts', phone: '0500000031' },
      { id: 'cc2', name: 'أبو سالم', role: 'loading', phone: '0500000032' },
    ],
    prices: [
      { id: 'pr1', from: 'جدة', to: 'الرياض', need: 'سطحة', price: 5200 },
      { id: 'pr2', from: 'جدة', to: 'الدمام', need: '', price: 7000 },
    ],
  },
};

export const demoClients = () =>
  [
    ['مؤسسة الركن للمقاولات', 'أبو فهد', 30],
    ['شركة نماء للتوريد', 'سعد، مدير المشتريات', 0],
    ['مصنع الواحة للبلوك', 'أمين المصنع', 0],
    ['شركة المدار للمعدات', 'خالد، مسؤول النقل', 15],
    ['مؤسسة البنيان', 'فيصل', 30],
    ['مصنع الساحل للأنابيب', 'مدير المبيعات', 0],
  ].map(([name, person, term], i) => ({
    name,
    person,
    term,
    phone: '050000002' + (i + 1),
    tax: '',
    note: '',
    fake: 1,
    ...DEMO_DEALS[name],
  }));

/** State of the first-run wizard. */
export const emptyOnboarding = () => ({
  step: 0,
  T: [
    {
      name: 'شاحنة 1',
      odo: '',
      make: 'man',
      paint: PAINT_COLORS[0],
    },
  ],
  M: {},
  D: '',
  R: [],
});

/** Ledger of a new company. */
export const createEmpty = () =>
  migrate({
    trucks: [],
    trailers: [],
    drivers: [],
    trips: [],
    exps: [],
    quotas: [],
    advances: [],
    users: [],
    next: 1001,
    cfg: {
      days: DEFAULT_WORK_DAYS,
      free: 24,
      late: 50,
    },
    filt: 'all',
    tf: 'open',
    q: '',
    sel: '',
    lang: 'ar',
    drv: '',
    cust: '',
    et: '',
    draft: {},
    calc: {
      truck: '',
      trailer: '',
    },
    tk: '',
    livery: 1,
    v3: 1,
    ob: emptyOnboarding(),
  });

/** Raw demo records, in the oldest format, then migrated. */
export function demoData() {
  const now = Date.now(),
    a = (d) => now - d * DAY_MS,
    T = [
      [
        't1',
        'شاحنة 1',
        'سطحة',
        'محمد إقبال',
        38,
        420000,
        150000,
        8,
        4200,
        12000,
        3600,
        412300,
        416000,
        431000,
        140,
        96,
        210,
      ],
      [
        't2',
        'شاحنة 2',
        'سطحة',
        'عبدالله حسن',
        40,
        390000,
        140000,
        8,
        4200,
        12000,
        3600,
        388900,
        389600,
        402000,
        75,
        18,
        160,
      ],
      [
        't3',
        'شاحنة 3',
        'لوبد',
        'راجش كومار',
        44,
        560000,
        210000,
        8,
        4600,
        15000,
        4200,
        276500,
        284000,
        291000,
        190,
        230,
        120,
      ],
      [
        't4',
        'شاحنة 4',
        'سطحة',
        'سعيد أحمد',
        39,
        310000,
        120000,
        7,
        4000,
        11000,
        3600,
        521700,
        546500,
        563000,
        60,
        44,
        88,
      ],
      [
        't5',
        'شاحنة 5',
        'لوبد',
        'عمران علي',
        46,
        520000,
        200000,
        8,
        4600,
        15000,
        4200,
        338200,
        338000,
        351000,
        150,
        120,
        25,
      ],
      [
        't6',
        'شاحنة 6',
        'سطحة',
        'يوسف إبراهيم',
        38,
        450000,
        160000,
        8,
        4200,
        12000,
        3600,
        198400,
        205000,
        217000,
        260,
        300,
        310,
      ],
    ].map(
      ([
        id,
        name,
        type,
        driver,
        norm,
        buy,
        resale,
        years,
        salary,
        ins,
        permits,
        odo,
        oil,
        tyres,
        card,
        insd,
        insp,
      ]) => ({
        id,
        name,
        type,
        driver,
        norm,
        buy,
        resale,
        years,
        salary,
        ins,
        permits,
        odo,
        oil,
        tyres,
        docs: {
          card: now + card * DAY_MS,
          ins: now + insd * DAY_MS,
          insp: now + insp * DAY_MS,
        },
        shop: id === 't5',
        city: {
          t1: 'جدة',
          t2: 'جدة',
          t3: 'الرياض',
          t4: 'الرياض',
          t5: 'جدة',
          t6: 'الدمام',
        }[id],
      }),
    );
  const trips = [],
    exps = [];
  let k = 1001,
    e = 1;
  const ex = (truck, trip, kind, amount, at, liters = 0, note = '', photo = true) =>
    exps.push({
      id: 'e' + e++,
      truck,
      trip,
      kind,
      amount: Math.round(amount),
      liters: Math.round(liters),
      at,
      note,
      photo: photo ? SAMPLE_PHOTO : '',
    });
  const proof = (name, at, note = '') => ({
    via: 'driver',
    photos: [SAMPLE_PHOTO],
    name,
    sig: SAMPLE_SIGNATURE,
    note,
    at,
  });
  const H = [
    ['t1', 'مؤسسة الركن للمقاولات', 'جدة', 'الرياض', 'حديد تسليح', 24, 5600, 950, 60, 3, 26, 180, 38.5],
    ['t1', 'مصنع الواحة للبلوك', 'الرياض', 'جدة', 'بلوك خرساني', 25, 4300, 950, 40, 3, 21, 150, 38],
    ['t1', 'شركة المدار للمعدات', 'جدة', 'الدمام', 'مولد كهربائي', 18, 7900, 1340, 80, 4, 14, 320, 39],
    ['t1', 'مصنع الساحل للأنابيب', 'الدمام', 'جدة', 'أنابيب', 22, 6200, 1340, 50, 4, 8, 250, 38.2],
    ['t1', 'مؤسسة الركن للمقاولات', 'جدة', 'الرياض', 'حديد تسليح', 24, 5600, 950, 30, 3, 3, 180, 38.4],
    ['t2', 'شركة نماء للتوريد', 'جدة', 'الدمام', 'كيابل', 20, 5100, 1340, 1340, 6, 20, 300, 49],
    ['t2', 'شركة نماء للتوريد', 'جدة', 'تبوك', 'محولات صغيرة', 16, 4400, 1010, 1010, 5, 11, 240, 48],
    ['t3', 'شركة المدار للمعدات', 'الرياض', 'دبي', 'حفار', 32, 14500, 990, 60, 5, 22, 1450, 44.5],
    ['t3', 'مؤسسة البنيان', 'دبي', 'الرياض', 'رافعة شوكية', 20, 9200, 990, 40, 5, 15, 1300, 44],
    ['t3', 'شركة المدار للمعدات', 'الرياض', 'الكويت', 'شيول', 28, 10800, 610, 610, 4, 9, 1200, 45],
    ['t4', 'مصنع الواحة للبلوك', 'الرياض', 'الدمام', 'بلوك خرساني', 25, 2300, 400, 400, 2, 24, 90, 40],
    ['t4', 'مصنع الواحة للبلوك', 'الرياض', 'الدمام', 'بلوك خرساني', 25, 2300, 400, 400, 2, 17, 90, 40.5],
    ['t4', 'مؤسسة الركن للمقاولات', 'الرياض', 'بريدة', 'حديد تسليح', 22, 2500, 350, 350, 2, 10, 80, 39],
    ['t5', 'مؤسسة البنيان', 'جدة', 'أبها', 'حفار', 30, 7200, 640, 640, 4, 19, 200, 47],
    ['t5', 'شركة المدار للمعدات', 'جدة', 'ينبع', 'مولد كهربائي', 24, 3900, 330, 330, 2, 13, 120, 46.5],
    ['t6', 'شركة نماء للتوريد', 'الدمام', 'الرياض', 'كيابل', 18, 3400, 400, 50, 2, 23, 100, 38],
    ['t6', 'مصنع الساحل للأنابيب', 'الدمام', 'جدة', 'أنابيب', 22, 6800, 1340, 90, 4, 16, 250, 38.5],
    ['t6', 'مؤسسة الركن للمقاولات', 'جدة', 'الدمام', 'خشب', 17, 5900, 1340, 60, 4, 7, 250, 38],
  ];
  for (const [truck, customer, from, to, cargo, weight, price, km, empty, days, ago, other, l] of H) {
    const id = 'R-' + k++,
      lit = ((km + empty) * l) / 100;
    trips.push({
      id,
      truck,
      customer,
      from,
      to,
      cargo,
      weight,
      price,
      km,
      empty,
      days,
      status: 'closed',
      bayan: 'B' + (700000 + k * 37),
      created: a(ago + days + 1),
      approvedAt: a(ago + days + 0.8),
      approvedBy: 'مسؤول المشتريات',
      startAt: a(ago + days),
      eta: a(ago),
      arrivedAt: a(ago + 0.1),
      endAt: a(ago),
      pickup: proof('أمين المستودع', a(ago + days)),
      drop: {
        ...proof('مستلم الموقع', a(ago)),
        otp: true,
      },
    });
    ex(truck, id, 'ديزل', lit * 1.79, a(ago + days / 2), lit);
    ex(truck, id, 'رسوم وجمارك', other, a(ago + 0.5), 0, '', other > 100);
  }
  ex('t2', '', 'كفرات', 2600, a(12), 0, 'كفرين خلفية');
  ex('t5', '', 'صيانة', 5400, a(2), 0, 'ناقل الحركة، في الورشة');
  ex('t4', '', 'صيانة', 850, a(6), 0, 'تغيير زيت');
  ex('t1', '', 'صيانة', 780, a(16), 0, 'تغيير زيت');
  ex('t4', '', 'غرامة', 500, a(13), 0, '', false);
  const cur = (truck, customer, from, to, cargo, weight, price, km, empty, days, status, x) => {
    const id = 'R-' + k++;
    trips.push({
      id,
      truck,
      customer,
      from,
      to,
      cargo,
      weight,
      price,
      km,
      empty,
      days,
      status,
      bayan: '',
      created: a(4),
      eta: 0,
      ...x,
    });
    return id;
  };
  const ap = {
    approvedAt: a(3),
    approvedBy: 'مدير المشروع',
    assignedAt: a(2.9),
    arriveVia: 'driver',
  };
  const A = cur(
    't1',
    'مؤسسة الركن للمقاولات',
    'جدة',
    'الرياض',
    'حديد تسليح',
    24,
    5600,
    950,
    40,
    3,
    'transit',
    {
      ...ap,
      bayan: 'B741118',
      startAt: a(0.6),
      eta: now + 0.5 * DAY_MS,
      pickup: proof('أمين المستودع', a(0.6), '24 ربطة، سليمة'),
    },
  );
  ex('t1', A, 'ديزل', 340, a(0.5), 190);
  const B = cur('t2', 'شركة نماء للتوريد', 'جدة', 'الدمام', 'كيابل', 20, 5100, 1340, 1340, 6, 'arrived', {
    ...ap,
    bayan: 'B741122',
    startAt: a(2.2),
    eta: a(0.4),
    arrivedAt: a(0.3),
    pickup: proof('مشرف الشحن', a(2.2), '14 بكرة'),
  });
  ex('t2', B, 'ديزل', 1060, a(1.5), 592);
  const C = cur(
    't3',
    'مؤسسة البنيان',
    'الرياض',
    'دبي',
    'مولد كهربائي كبير',
    30,
    13800,
    990,
    990,
    6,
    'transit',
    {
      ...ap,
      bayan: '',
      startAt: a(2.4),
      eta: a(1.5),
      pickup: proof('حارس الموقع', a(2.4), 'خدش بسيط قبل التحميل'),
    },
  );
  ex('t3', C, 'ديزل', 610, a(2), 341);
  ex('t3', C, 'رسوم وجمارك', 900, a(1), 0, 'المنفذ', false);
  const D = cur(
    't4',
    'مصنع الواحة للبلوك',
    'الرياض',
    'الدمام',
    'بلوك خرساني',
    25,
    2300,
    400,
    400,
    2,
    'delivered',
    {
      ...ap,
      created: a(7),
      approvedAt: a(6),
      assignedAt: a(5.8),
      bayan: 'B741090',
      startAt: a(5),
      eta: a(3.2),
      arrivedAt: a(3.1),
      endAt: a(3),
      pickup: proof('أمين المصنع', a(5), '18 طبلية'),
      drop: {
        ...proof('مشرف الموقع', a(3), 'طبلية واحدة فيها كسر'),
        otp: true,
      },
    },
  );
  ex('t4', D, 'ديزل', 575, a(4), 321);
  cur('t6', 'مصنع الساحل للأنابيب', 'الدمام', 'الرياض', 'أنابيب', 21, 3500, 400, 60, 2, 'assigned', {
    ...ap,
    bayan: 'B741130',
    startAt: 0,
    eta: now + 1.5 * DAY_MS,
  });
  cur('', 'شركة المدار للمعدات', 'جدة', 'الرياض', 'شيول', 28, 6400, 950, 950, 4, 'approved', {
    approvedAt: a(0.2),
    approvedBy: 'مسؤول النقل',
    eta: now + 3 * DAY_MS,
  });
  cur('', 'مؤسسة البنيان', 'جدة', 'أبها', 'مواد بناء', 22, 5200, 640, 640, 4, 'quote', {
    created: a(0.1),
    sentAt: a(0.1),
    eta: now + 5 * DAY_MS,
  });
  return {
    trucks: T,
    trips,
    exps,
    next: k,
    cfg: {
      days: DEFAULT_WORK_DAYS,
    },
    filt: 'all',
    tf: 'open',
    q: '',
    sel: '',
    lang: 'ar',
    drv: 't1',
    cust: '',
    et: '',
    draft: {},
    calc: {},
  };
}

/** Quota, papers of the fuel runs, custody, workshops and users of the demo. */
export function addDemoOffice(s) {
  const at = (d) => Date.now() - d * DAY_MS;
  s.quotas.push({ id: 'k1', n: 6, customer: '' });
  s.trips
    .filter((r) => r.fuel)
    .forEach((r, i) =>
      Object.assign(r, {
        order: String(4500210 + i * 37),
        slip: String(88120 + i * 9),
        driver: s.trucks.find((t) => t.id === 't2')?.driver || '',
      }),
    );
  const done = s.trips.find((r) => r.fuel && !r.own),
    morning = new Date(Date.now() + DAY_MS).setHours(7, 0, 0, 0);
  // the next order of the same factory, planned for tomorrow
  if (done)
    s.trips.push({
      ...Object.fromEntries(
        [
          'truck',
          'trailer',
          'driver',
          'direct',
          'need',
          'fuel',
          'weight',
          'dep',
          'free',
          'late',
          'vat',
          'customer',
          'cargo',
          'liters',
          'price',
          'rate',
          'unit',
          'from',
          'to',
          'fromSite',
          'toSite',
          'km',
          'empty',
          'days',
          'term',
        ].map((k) => [k, done[k]]),
      ),
      id: 'R-' + s.next++,
      loads: [],
      more: [],
      pays: [],
      status: 'booked',
      bayan: '',
      eta: 0,
      prog: 0,
      created: Date.now(),
      approvedAt: Date.now(),
      order: '4500391',
      loadDate: morning,
      loadHour: '07:00',
    });
  s.users.push(
    { id: 'w2', name: 'المحاسب', role: 'accountant' },
    { id: 'w3', name: 'أبو خالد', role: 'care' },
  );
  const driverOf = (truck) => s.trucks.find((t) => t.id === truck)?.driver || s.drivers[3]?.id || '';
  for (const d of ['t1', 't4']) {
    const driver = driverOf(d);
    if (driver && !s.advances.some((a) => a.driver === driver))
      s.advances.push({ id: 'v' + d, driver, amount: 2000, at: at(20), note: 'عهدة' });
  }
  const job = (note, shop, name, truck) => {
    const e = s.exps.find((x) => x.note === note && x.truck === truck);
    if (e) Object.assign(e, { shop, job: name, pay: 'cash', cash: driverOf(truck) });
  };
  job('تغيير زيت', 'ورشة النخبة', 'تغيير زيت', 't4');
  job('تغيير زيت', 'ورشة الشرق', 'تغيير زيت', 't1');
  const add = (id, truck, amount, days, shop, wait) =>
    s.exps.push({
      id,
      truck,
      trip: '',
      driver: '',
      kind: 'صيانة',
      amount,
      liters: 0,
      note: '',
      photo: SAMPLE_PHOTO,
      no: '',
      shop,
      job: 'هواء كفرات',
      pay: 'cash',
      cash: driverOf(truck),
      at: at(days),
      ...(wait ? { wait: 1 } : {}),
    });
  add('eo1', 't1', 200, 18, 'ورشة النخبة');
  add('eo2', 't4', 250, 11, 'ورشة النخبة');
  add('eo3', 't4', 600, 1, 'ورشة الشرق', 1);
}
