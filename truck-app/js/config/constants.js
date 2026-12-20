/**
 * Fixed lists and labels shared by the whole app. Arabic values are shown to users and some are also stored, so change them only together with a migration.
 */

/** localStorage key that holds the whole ledger. */
export const STORAGE_KEY = 'truck-ledger-v1';

/** AI features: assistant page, invoice reading, quote from a message, dictation. Off until the owner decides. */
export const AI_ENABLED = false;

/** Milliseconds in a day. */
export const DAY_MS = 864e5;

/** Navigation: [label, [[view, tab label]], svg path]. */
export const NAV_SECTIONS = [
  ['الرئيسية', [['fleet']], 'M4 11l8-7 8 7v9h-5v-6H9v6H4z'],
  [
    'الأسطول',
    [
      ['truck', 'الشاحنات'],
      ['trailers', 'المقطورات'],
      ['drivers', 'السواقين'],
      ['care', 'الصيانة والوثائق'],
    ],
    'M2 16V6h12v10M14 9h4l4 4v3h-2M8.5 16h7M2 16h1.5M6 14a2.2 2.2 0 1 0 0 4.4A2.2 2.2 0 0 0 6 14M18 14a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4',
  ],
  [
    'الرحلات',
    [
      ['trips', 'الرحلات'],
      ['clients', 'العملاء'],
    ],
    'M6 3.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M18 15.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M8.5 6H15a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h6.500',
  ],
  [
    'الحسابات',
    [
      ['due', 'المستحقات'],
      ['money', 'الأرباح'],
      ['costs', 'المصاريف'],
      ['fixed', 'التكلفة الثابتة'],
    ],
    'M4 20V10M10 20V4M16 20v-7M21 20H3',
  ],
  [
    'حساب السعر',
    [['price']],
    'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',
  ],
  [
    'شاشتا السواق والعميل',
    [
      ['driver', 'شاشة السواق'],
      ['customer', 'شاشة العميل'],
    ],
  ],
];

/** Trip status → label. */
export const TRIP_STATUS = {
  draft: 'ينتظر موافقتك على السعر',
  quote: 'بانتظار موافقة العميل',
  approved: 'وافق العميل، وتحتاج إلى شاحنة',
  booked: 'محجوزة لها شاحنة',
  assigned: 'متجهة إلى التحميل',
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
export const EXPENSE_KINDS = ['ديزل', 'صيانة', 'كفرات', 'رسوم وجمارك', 'مصروف سواق', 'غرامة', 'أخرى'];

/** State of a truck on the home page → label. */
export const TRUCK_STATE_LABEL = {
  transit: 'محمّلة في الطريق',
  late: 'متأخرة',
  arrived: 'وصلت ولم تُسلَّم',
  assigned: 'متجهة إلى التحميل',
  empty: 'فاضية',
  shop: 'في الورشة',
};

/** Price basis → label. */
export const PRICE_UNIT_LABEL = {
  trip: 'للرحلة كاملة',
  ton: 'للطن',
  day: 'لليوم',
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

/** SVG paths of the contact icons. */
export const ICON_PATHS = {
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
