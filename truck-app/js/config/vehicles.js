/**
 * Vehicle catalogue: trailer types, colours, and consumable parts with default life and cost.
 */

/** Part → [label, life (km, or months for the battery), cost, spot on the 3D model]. */
export const PART_DEFS = {
  oil: ['زيت المحرك والفلتر', 7500, 850, 'engine'],
  air: ['فلتر الهواء', 15000, 250, 'engine'],
  fuel: ['فلتر الديزل', 20000, 300, 'engine'],
  cool: ['سائل التبريد', 75000, 400, 'engine'],
  belt: ['السيور', 90000, 500, 'engine'],
  gear: ['زيت ناقل الحركة', 50000, 900, 'engine'],
  clutch: ['القابض', 200000, 5500, 'engine'],
  axle: ['زيت المحور الخلفي', 60000, 800, 'drive'],
  steer: ['الكفرات الأمامية (2)', 65000, 2600, 'steer'],
  drive: ['كفرات الدفع (4)', 80000, 4800, 'drive'],
  trail: ['كفرات المقطورة (12)', 100000, 13200, 'trail'],
  brake: ['بطانات فرامل الرأس', 70000, 960, 'brake'],
  batt: ['البطاريات', 36, 1400, 'batt'],
  tbrake: ['بطانات فرامل المقطورة', 70000, 1440, 'tbrake'],
};

/** Parts that belong to a trailer. */
export const TRAILER_PARTS = ['trail', 'tbrake'];

/** Parts that belong to a truck head. */
export const HEAD_PARTS = Object.keys(PART_DEFS).filter((k) => !TRAILER_PARTS.includes(k));

/** Parts made of numbered tyres. */
export const TYRE_PARTS = ['steer', 'drive', 'trail'];

/** Spot on the 3D model → label. */
export const PART_SPOTS = {
  engine: 'المحرك',
  steer: 'الكفرات الأمامية',
  drive: 'كفرات الدفع',
  brake: 'فرامل الرأس',
  batt: 'البطاريات',
  trail: 'كفرات المقطورة',
  tbrake: 'فرامل المقطورة',
};

/** Makes of truck heads that have a 3D model (`showroom/heads.js`) and ready-made pictures. */
export const HEAD_MAKES = { man: 'مان', mercedes: 'مرسيدس', volvo: 'فولفو' };

/** Makes of the demo trucks. */
export const DEMO_MAKES = {
  t1: 'man',
  t2: 'mercedes',
  t3: 'volvo',
  t4: 'mercedes',
  t5: 'volvo',
  t6: 'man',
};

/** Colours that have a ready-made picture. */
export const PAINT_COLORS = ['#f2f3f5', '#b71f2b', '#1d4fa3', '#e0621f', '#2b2f36', '#e3b02b'];
/** Their names, in the same order. */
export const PAINT_NAMES = ['أبيض', 'أحمر', 'أزرق', 'برتقالي', 'رمادي غامق', 'أصفر'];

/** Trailer type (stored value) → picture key. */
export const TRAILER_KINDS = {
  سطحة: 'flat',
  لوبد: 'low',
  'تانك بنزين': 'tank',
  ثلاجة: 'reefer',
  قلاب: 'tipper',
  'ناقلة سيارات': 'cars',
};

/** Trailer type → company colour. */
export const DEFAULT_LIVERY = {
  سطحة: '#b71f2b',
  لوبد: '#f2f3f5',
  'تانك بنزين': '#f2f3f5',
  ثلاجة: '#b71f2b',
  قلاب: '#1d4fa3',
  'ناقلة سيارات': '#f2f3f5',
};

/** Trailer and cargo of each demo truck. */
export const DEMO_FLEET = {
  t1: ['سطحة', 'حاوية 40 قدمًا'],
  t2: ['تانك بنزين', 'ديزل'],
  t3: ['لوبد', 'مولد كهربائي'],
  t4: ['قلاب', 'رمل وحصى'],
  t5: ['ثلاجة', 'مواد غذائية مبردة'],
  t6: ['ناقلة سيارات', 'سيارات جديدة'],
};

/** Rewording of old demo notes. */
export const DEMO_NOTES = {
  '24 ربطة، سليمة': 'الختم سليم',
  '14 بكرة': 'الأقفال مختومة',
  '18 طبلية': 'حمولة كاملة',
  'طبلية واحدة فيها كسر': 'نقص بسيط في الكمية',
};
