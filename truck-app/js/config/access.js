/**
 * Who may see and do what. The browser only hides and refuses; the real check belongs to the server (docs/SECURITY.md).
 */

/** Permission → [label, what it opens]. */
export const PERMISSIONS = {
  trips: ['الرحلات', 'الرحلات ونقلات البنزين والسندات'],
  money: ['الأسعار والمستحقات', 'أسعار العملاء وحساباتهم والدفعات'],
  spend: ['تسجيل المصاريف', 'الفواتير وعهد السواقين والورش'],
  approve: ['الاعتماد والتحويل', 'اعتماد الفواتير والأسعار، وتحويل العهد، والحذف'],
  profit: ['الأرباح', 'الأرباح والتكلفة الثابتة ودراسة الشراء'],
  drivers: ['السواقين', 'ملفاتهم ووثائقهم ورواتبهم'],
  fleet: ['الشاحنات والصيانة', 'القطع والكفرات والتأمين والفحص'],
  admin: ['الإعدادات', 'المستخدمون والمميزات والنسخ الاحتياطي'],
};

/** Ready roles: key → [label, permissions]. A person may have his own list instead. */
export const ROLES = {
  owner: ['المالك', Object.keys(PERMISSIONS)],
  accountant: ['المحاسب', ['trips', 'money', 'spend', 'drivers']],
  care: ['مسؤول الصيانة', ['fleet']],
  driver: ['سواق', []],
};

/** View → permissions that open it. Any one of them is enough. Views that are not here are open to all of the office. */
export const VIEW_PERMISSIONS = {
  fleet: ['trips'],
  trips: ['trips'],
  fuel: ['trips'],
  clients: ['money'],
  client: ['money'],
  price: ['money'],
  due: ['money'],
  costs: ['spend'],
  cash: ['spend'],
  shops: ['spend'],
  money: ['profit'],
  fixed: ['profit'],
  buy: ['profit'],
  drivers: ['drivers'],
  dfile: ['drivers'],
  dw: ['drivers'],
  care: ['fleet'],
  truck: ['fleet'],
  trailers: ['fleet'],
  trailer: ['fleet'],
  add: ['fleet'],
  users: ['admin'],
  features: ['admin'],
  log: ['admin'],
  driver: ['trips'],
  customer: ['money'],
};

/** Button action → permission. Everything else is guarded by the page that it stands on. */
export const ACTION_PERMISSIONS = {
  okexp: 'approve',
  delx: 'approve',
  delpay: 'approve',
  okq: 'approve',
  returnspent: 'approve',
  givecash: 'approve',
  delu: 'approve',
  cancel: 'approve',
  refund: 'approve',
  setquota: 'admin',
  delquota: 'admin',
  newexp: 'spend',
  newq: 'money',
  direct: 'trips',
  fuel: 'trips',
  donetrip: 'trips',
  fueldone: 'trips',
  trip: 'trips',
  quickpay: 'money',
  payfull: 'money',
  addclient: 'money',
  dwedit: 'drivers',
  addt: 'fleet',
  addm: 'fleet',
  adduser: 'admin',
  deluser: 'admin',
  perm: 'admin',
  permreset: 'admin',
  reset: 'admin',
  fresh: 'admin',
  feature: 'admin',
  allfeatures: 'admin',
};
