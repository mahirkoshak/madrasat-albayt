/**
 * Parts of the program that the owner can turn on and off. Trucks, trips and the map are always there.
 * An element with data-f="<key>" is shown only while that feature is on (css/features.css).
 */
export const FEATURES = {
  drivers: ['السواقين', 'ملفاتهم ووثائقهم، ورابط لكل سواق يسجّل منه رحلته'],
  quotes: ['عروض الأسعار', 'حساب السعر وإرساله، وصفحة للعميل يوافق منها'],
  due: ['المستحقات', 'من دفع من العملاء ومن تأخر'],
  profit: ['المصاريف والأرباح', 'الديزل والمصاريف، وربح كل شاحنة ورحلة'],
  proof: ['مراجعة التسليم', 'تراجع كل تسليم ورقم بيان قبل إقفال الرحلة'],
  cash: ['عهد السواقين', 'رصيد كل سواق، وما صرفه منه، وما يُحوَّل له'],
  care: ['الصيانة والوثائق', 'أعمار القطع والكفرات، وتواريخ التأمين والفحص'],
  buy: ['دراسة الشراء', 'هل تربح الشاحنة الجديدة قبل أن تشتريها؟'],
};

/** View → features that need it. Any one of them is enough. Views that are not here are always open. */
export const VIEW_FEATURES = {
  drivers: ['drivers'],
  dfile: ['drivers'],
  dw: ['drivers'],
  driver: ['drivers'],
  price: ['quotes'],
  customer: ['quotes'],
  clients: ['quotes', 'due'],
  client: ['quotes', 'due'],
  due: ['due'],
  costs: ['profit'],
  shops: ['profit'],
  cash: ['cash'],
  money: ['profit'],
  fixed: ['profit'],
  care: ['care'],
  buy: ['buy'],
};
