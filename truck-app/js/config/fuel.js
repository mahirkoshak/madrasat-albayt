/**
 * Fuel transport: from a loading plant to the owner's stations or to customers.
 */
export const TANK_TYPE = 'تانك بنزين';

/** Written as the customer when the fuel goes to the owner's own stations. */
export const OWN_STATIONS = 'محطاتنا';

export const FUEL_PRODUCTS = ['بنزين 91', 'بنزين 95', 'بنزين 98', 'ديزل', 'كيروسين'];

/** Loading plants at the start: [name, city]. The user adds the others. */
export const LOADING_PLANTS = [
  ['أرامكو جدة', 'جدة'],
  ['أرامكو رابغ', 'رابغ'],
  ['أرامكو ينبع', 'ينبع'],
];

/** Kinds of sites → title of their group. */
export const SITE_KINDS = { load: 'مواقع التعبئة', own: OWN_STATIONS, customer: 'مواقع العملاء' };

/** Part of a day that loading and unloading one tank takes. Several runs fit in one day. */
export const RUN_HANDLING_DAYS = 0.25;

/** Usual kilometres of one run inside a city, until the real distance is typed once. Our estimate. */
export const INSIDE_CITY_KM = {
  الرياض: 45,
  جدة: 35,
  الدمام: 30,
  مكة: 25,
  المدينة: 25,
  other: 15,
};
