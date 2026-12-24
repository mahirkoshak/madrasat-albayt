/**
 * What is missing, ended or ending soon for a truck, trailer or driver, and the message that asks for it:
 * to the driver about his own papers, and to the person in charge of the trucks about the rest.
 */
import { DAY_MS, DRIVER_DOCS, VEHICLE_DOCS } from '../config/constants.js';
import { DRIVER_DOCS_EN } from '../config/driver-docs-en.js';
import { isTrailer } from './fleet.js';
import { partsOf } from './parts.js';
import { plateText } from './plates.js';
import { awaitsDate, paperDate, paperLabel } from './renewals.js';
import { daysText } from '../lib/format.js';
import { state } from '../state/store.js';

/** A paper is asked for this long before it ends. */
export const SOON_DAYS = 30;
/** After this time the odometer must be read again. */
const ODOMETER_DAYS = 30;

const isDriver = (x) => x.id[0] === 'd';
const daysLeft = (t) => Math.ceil((t - Date.now()) / DAY_MS);

/** State of the papers that need something: [{ key, label, state: missing | renewed | ended | soon, days }]. */
export function paperNeeds(x, also = []) {
  const keys = isDriver(x)
    ? [
        ...new Set([
          'iqama',
          'lic',
          'card',
          ...also,
          ...Object.keys(x.docs || {}).filter((k) => paperDate(x, k)),
        ]),
      ]
    : VEHICLE_DOCS.map(([k]) => k).filter((k) => !isTrailer(x) || k === 'insp');
  return keys
    .filter((k) => !isDriver(x) || DRIVER_DOCS[k])
    .flatMap((key) => {
      const date = paperDate(x, key),
        days = date ? daysLeft(date) : 0,
        kind = !date
          ? 'missing'
          : awaitsDate(x, key)
            ? 'renewed'
            : days < 0
              ? 'ended'
              : days < SOON_DAYS
                ? 'soon'
                : '';
      return kind ? [{ key, label: paperLabel(x, key), state: kind, days }] : [];
    });
}

/** Days since the odometer was read, or null when it never was. Trips move it by an estimate only. */
const odometerAge = (t) =>
  t.odo && (t.odoAt || t.added) ? Math.floor((Date.now() - (t.odoAt || t.added)) / DAY_MS) : null;

/** 'missing', 'old' or ''. A trailer has no odometer of its own. */
export function odometerNeed(t) {
  if (isTrailer(t)) return '';
  const age = odometerAge(t);
  return age === null ? 'missing' : age > ODOMETER_DAYS ? 'old' : '';
}

const paperLine = ({ label, state: s, days }) =>
  ({
    missing: `${label}: غير مسجّل لدينا`,
    renewed: `${label}: الوثيقة بعد التجديد`,
    ended: `${label}: انتهت الصلاحية، والمطلوب الوثيقة بعد التجديد`,
    soon: `${label}: ${days ? `بقي ${daysText(days)} على الانتهاء` : 'تنتهي الصلاحية اليوم'}`,
  })[s];

const paperLineEn = ({ key, state: s, days }) =>
  `${DRIVER_DOCS_EN[key]}: ${{ missing: 'not in our records', renewed: 'the renewed one', ended: 'expired, please send the renewed one', soon: days ? `expires in ${days} days` : 'expires today' }[s]}`;

const list = (L) => L.map((x) => '- ' + x);

function driverMessage(d, needs) {
  const lines = [
    `السلام عليكم ${d.name}،`,
    'نحتاج إلى تحديث وثائقك. أرسل صورة واضحة من:',
    ...list(needs.map(paperLine)),
  ];
  if (d.lang && d.lang !== 'ar')
    lines.push('', 'Please send a clear photo of:', ...list(needs.map(paperLineEn)));
  return lines.join('\n');
}

function vehicleMessage(x, needs, manager) {
  const parts = partsOf(x),
    unknown = parts.filter((p) => p.q).map((p) => p.n),
    worn = parts.filter((p) => !p.q && p.c === 'x').map((p) => p.n),
    odometer = odometerNeed(x),
    papers = needs.map(paperLine),
    plate = plateText(x.plate);
  return [
    `السلام عليكم ${manager}،`,
    `${x.name}${plate ? ` (لوحة ${plate})` : ''} تحتاج إلى:`,
    ...(papers.length ? ['صورة من الوثائق التالية:', ...list(papers)] : []),
    ...(odometer ? [odometer === 'old' ? 'صورة العداد الآن، فآخر قراءة قديمة.' : 'صورة العداد الآن.'] : []),
    ...(worn.length ? ['تغيير القطع التالية، أو تأكيد تغييرها:', ...list(worn)] : []),
    ...(unknown.length ? ['حالة القطع التالية ومتى غُيّرت:', ...list(unknown)] : []),
  ].join('\n');
}

/** Everything to ask about one of them: { to: 'driver' | 'manager', person, message }, or null when nothing is needed. */
export function requestFor(x, also) {
  const needs = paperNeeds(x, also);
  if (isDriver(x))
    return needs.length
      ? {
          to: 'driver',
          person: { name: x.name, phone: x.phone, fake: x.fake },
          message: driverMessage(x, needs),
        }
      : null;
  const parts = partsOf(x);
  if (!needs.length && !odometerNeed(x) && !parts.some((p) => p.q || p.c === 'x')) return null;
  const manager = state.cfg.manager || {};
  return { to: 'manager', person: manager, message: vehicleMessage(x, needs, manager.name || '') };
}
