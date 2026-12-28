/**
 * Fixed lists and labels shared by the whole app. Arabic values are shown to users and some are also stored, so change them only together with a migration.
 */

/** localStorage key that holds the whole ledger. */
export const STORAGE_KEY = 'truck-ledger-v1';

/** AI features: assistant page, invoice reading, quote from a message, dictation. Off until the owner decides. */
export const AI_ENABLED = false;

/** Milliseconds in a day. */
export const DAY_MS = 864e5;

export const COMPANY_NAME = 'بن يعقوب للنقليات';

/** Written on a trip whose customer or goods nobody typed. */
export const UNKNOWN_CUSTOMER = 'عميل غير مسجّل';
export const UNKNOWN_CARGO = 'غير مسجّلة';

/** What a truck drives in a day, on average. Used for the days of a trip and for every estimated place or date. */
export const KM_PER_DAY = 700;

/** Navigation, in the order of the menu: [label, [[view, tab label]], svg path]. The + button stands after the second. */
export const NAV_SECTIONS = [
  ['الرئيسية', [['fleet']], 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'],
  [
    'الرحلات',
    [
      ['trips', 'الرحلات'],
      ['fuel', 'البنزين'],
      ['clients', 'العملاء'],
      ['price', 'حساب السعر'],
    ],
    'M6 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M18 15.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M8.5 6H15a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h6.500',
  ],
  [
    'الأسطول',
    [
      ['truck', 'الشاحنات'],
      ['trailers', 'المقطورات'],
      ['drivers', 'السواقين'],
      ['care', 'الصيانة'],
      ['buy', 'الشراء'],
    ],
    'M2 16V6h12v10M14 9h4l4 4v3h-2M8.5 16h7M2 16h1.5M6 14a2.2 2.2 0 1 0 0 4.4A2.2 2.2 0 0 0 6 14M18 14a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4',
  ],
  [
    'الحسابات',
    [
      ['due', 'المستحقات'],
      ['costs', 'المصاريف'],
      ['cash', 'العهد'],
      ['shops', 'الورش'],
      ['money', 'الأرباح'],
      ['fixed', 'الثابتة'],
    ],
    'M4 20V10M10 20V4M16 20v-7M21 20H3',
  ],
  [
    'شاشتا السواق والعميل',
    [
      ['driver', 'شاشة السواق'],
      ['customer', 'شاشة العميل'],
    ],
  ],
];

/** Pages without a tab of their own → the tab they belong to. */
export const PARENT_VIEW = {
  start: 'fleet',
  trailer: 'trailers',
  dw: 'drivers',
  dfile: 'drivers',
  client: 'clients',
};

/** Trip status → label. */
export const TRIP_STATUS = {
  draft: 'ينتظر موافقتك على السعر',
  quote: 'بانتظار موافقة العميل',
  approved: 'وافق العميل، وتحتاج إلى شاحنة',
  booked: 'محجوزة لها شاحنة',
  assigned: 'بانتظار التحميل',
  transit: 'محمّلة في الطريق',
  arrived: 'وصلت ولم تُسلَّم',
  delivered: 'سُلِّمت، وتحتاج إلى مراجعة',
  closed: 'مقفلة',
  rejected: 'رفضها العميل',
  canceled: 'ملغاة',
};

/** Life cycle of a trip, in order. */
export const TRIP_STATUS_ORDER = [
  'draft',
  'quote',
  'approved',
  'booked',
  'assigned',
  'transit',
  'arrived',
  'delivered',
  'closed',
];

/** A truck is busy with trips in these states. */
export const RUNNING_STATUSES = ['assigned', 'transit', 'arrived'];

/** Days after the delivery in which a customer pays; 0 is on delivery. */
export const PAYMENT_TERMS = [0, 15, 30, 45, 60, 90];

/** How the customer accepted when the office records it. */
export const APPROVAL_CHANNELS = ['واتساب', 'اتصال هاتفي', 'بريد إلكتروني', 'حضوريًا'];

/** Problems a driver can report: key → label for the office. Labels for drivers are in i18n/driver-text.js. */
export const ISSUE_KINDS = {
  truck: 'عطل في الشاحنة',
  tyre: 'مشكلة في الكفرات',
  accident: 'حادث',
  border: 'تأخير في المنفذ',
  site: 'مشكلة في موقع العميل',
  other: 'مشكلة أخرى',
};

/** Expense types (stored values). */
export const EXPENSE_KINDS = ['ديزل', 'صيانة', 'كفرات', 'رسوم وجمارك', 'مصاريف سواق', 'غرامة', 'أخرى'];

/** State of a truck on the home page → label. */
export const TRUCK_STATE_LABEL = {
  transit: 'محمّلة في الطريق',
  late: 'متأخرة',
  arrived: 'وصلت ولم تُسلَّم',
  assigned: 'بانتظار التحميل',
  empty: 'فاضية',
  shop: 'في الورشة',
  hold: 'معبّأة وواقفة',
};

/** Documents of a truck or trailer. */
export const VEHICLE_DOCS = [
  ['card', 'بطاقة التشغيل'],
  ['ins', 'التأمين'],
  ['insp', 'الفحص'],
];

/** Rough condition answers → share of life left. */
export const WEAR_LEVELS = [
  ['', 'لا أعرف'],
  ['.95', 'جديدة'],
  ['.5', 'في منتصف عمرها'],
  ['.15', 'اقتربت من نهايتها'],
];

/** Documents of a driver: key → [label, number label]. */
export const DRIVER_DOCS = {
  iqama: ['الإقامة أو الهوية', 'رقم الإقامة أو الهوية'],
  lic: ['رخصة القيادة', 'رقم الرخصة'],
  card: ['بطاقة السواق المهني', 'رقم البطاقة'],
  pass: ['جواز السفر', 'رقم الجواز'],
  haz: ['بطاقة نقل المواد الخطرة', 'رقم البطاقة'],
  med: ['التأمين الطبي', 'رقم الوثيقة أو الشركة'],
};

/** Languages of the driver screen. */
export const DRIVER_LANGUAGES = [
  ['ar', 'العربية'],
  ['ur', 'الأردية'],
  ['hi', 'الهندية'],
  ['en', 'الإنجليزية'],
];

/** SVG paths of the icons. */
export const ICON_PATHS = {
  plus: 'M12 5v14M5 12h14',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l4.500 4.500',
  close: 'M6 6l12 12M18 6L6 18',
  go: 'M15 5l-7 7 7 7',
  back: 'M9 5l7 7-7 7',
  again:
    'M4 12a8 8 0 0 1 13.700-5.600L20 8.700M20 4v4.700h-4.700M20 12a8 8 0 0 1-13.700 5.600L4 15.300M4 20v-4.700h4.700',
  share: 'M12 15V3M8 7l4-4 4 4M6 11H5v9h14v-9h-1',
  direct: 'M20 12H5M11 6l-6 6 6 6',
  fuel: 'M12 3c3.500 4.500 6 7.500 6 11a6 6 0 1 1-12 0c0-3.500 2.500-6.500 6-11',
  trip: 'M6 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M18 15.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M8.5 6H15a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h6.500',
  truck:
    'M2 16V6h12v10M14 9h4l4 4v3h-2M8.5 16h7M2 16h1.5M6 14a2.2 2.2 0 1 0 0 4.4A2.2 2.2 0 0 0 6 14M18 14a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4',
  trailer:
    'M2 6h20v9H2zM5 15v1M13 18.500a2 2 0 1 0 4 0 2 2 0 1 0-4 0M18 18.500a2 2 0 1 0 4 0 2 2 0 1 0-4 0M5 15v5',
  bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  cash: 'M3 7h18v10H3zM12 9.500a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5M6 10v4M18 10v4',
  calc: 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',
  client: 'M4 21V6l8-3 8 3v15M2 21h20M9 21v-5h6v5M8 9h.01M12 9h.01M16 9h.01M8 13h.01M12 13h.01M16 13h.01',
  driver: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8M4.500 21a7.500 7.500 0 0 1 15 0',
  done: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M8 12.500l2.700 2.700L16 9.500',
  doc: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  tool: 'M14.500 6a4 4 0 0 0-5.300 5L3.500 16.700l3.800 3.800L13 14.800a4 4 0 0 0 5-5.300l-2.500 2.500-3-.5-.5-3z',
  pause: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7.500V12l3 2',
  tel: 'M6.500 3.500h3l1.500 4-2 1.500a12 12 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2 2A16 16 0 0 1 4.500 5.500a2 2 0 0 1 2-2z',
  wa: 'M4 20l1.200-4A8 8 0 1 1 8.200 19zM9 8.500c0 3.500 3 6.500 6.500 6.500l.5-1.800-2-1-1 1a5 5 0 0 1-2.200-2.200l1-1-1-2z',
};

/** Currencies an invoice may be in. */
export const CURRENCY_NAMES = {
  SAR: 'ريال',
  AED: 'درهم إماراتي',
  KWD: 'دينار كويتي',
  QAR: 'ريال قطري',
  BHD: 'دينار بحريني',
  OMR: 'ريال عُماني',
  JOD: 'دينار أردني',
};

/** People of a customer besides the main one: role → label. */
export const CONTACT_ROLES = {
  accounts: 'الحسابات',
  loading: 'التحميل والتنزيل',
  manager: 'الإدارة',
  other: 'أخرى',
};

/** Days a month a truck is on trips, until the owner writes his own. Fixed costs and salaries are divided by it. */
export const DEFAULT_WORK_DAYS = 26;
