/**
 * The shape of the ledger: what every record must hold, and of which kind. Stored data may come from an older version,
 * from a file somebody edited, or half written; a page must open all the same.
 * dropBroken() runs before the steps of migrate.js and takes out what cannot be used, complete() runs after them.
 */
import { PAINT_COLORS, TRAILER_KINDS } from '../config/vehicles.js';
import { RUNNING_STATUSES, TRIP_STATUS, UNKNOWN_CARGO, UNKNOWN_CUSTOMER } from '../config/constants.js';
import { createParts } from '../domain/parts.js';
import { parseNumber } from '../lib/format.js';

const YEAR_2100 = 41e11,
  isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// ---- Kinds of values. Each returns the value, or undefined when it cannot be used.

const text = (v) =>
    typeof v === 'string' ? v : typeof v === 'number' && isFinite(v) ? String(v) : undefined,
  // Also a time: `last` of the battery is the day it was fitted
  number = (v) =>
    typeof v === 'number' && Math.abs(v) < 1e13 ? v : typeof v === 'string' && v ? parseNumber(v) : undefined,
  time = (v) => (typeof v === 'number' && v >= 0 && v < YEAR_2100 ? v : undefined);

/** Several fields with the same kind or value, named in one line. */
const all = (value, names) => Object.fromEntries(names.split(' ').map((name) => [name, value])),
  /** A map with any keys and one kind of values. */
  each = (kind) => ({ '*': kind });

const PROOF = { ...all(text, 'name sig note by via'), photos: [text], at: time },
  STOP = { ...all(text, 'city via'), at: time, pickup: PROOF, drop: PROOF },
  RENEWED = each(all(time, 'old at')),
  VEHICLE = {
    ...all(text, 'id name city paint'),
    ...all(number, 'odo buy resale years ins permits'),
    ...all(time, 'odoAt since added'),
    docs: each(time),
    files: each({ pic: text }),
    renew: RENEWED,
    parts: each({ ...all(number, 'life cost last'), ty: [{ no: text, last: number }] }),
  };

/** Records of every list. What is not named here is kept as it is. */
const SHAPE = {
  trucks: [{ ...VEHICLE, ...all(text, 'make driver trailer'), norm: number, plate: all(text, 'l n') }],
  trailers: [{ ...VEHICLE, type: text }],
  drivers: [
    {
      ...all(text, 'id name phone lang city sos note'),
      ...all(time, 'start end since added'),
      salary: number,
      docs: each({ ...all(text, 'no pic'), exp: time }),
      renew: RENEWED,
    },
  ],
  trips: [
    {
      ...all(
        text,
        'id customer cargo need from to status bayan truck trailer driver run returnOf returnedBy',
      ),
      ...all(text, 'fromSite toSite order slip loadHour memo dec approvedBy approvedVia why unit'),
      ...all(number, 'weight km empty days kmOther kmTrailerOther prog liters got'),
      ...all(number, 'rate price vat dep term free late wfee ded'),
      ...all(time, 'created sentAt approvedAt assignedAt loadDate startAt loadAt eta arrivedAt endAt'),
      ...all(time, 'closedAt ok hold'),
      loads: [STOP],
      more: [STOP],
      pickup: PROOF,
      drop: PROOF,
      pays: [{ ...all(text, 'id note'), amount: number, at: time }],
      ext: { ...all(text, 'name driver phone'), cost: number },
      cancel: { ...all(text, 'by why was'), at: time },
      before: all(number, 'empty days'),
      q: all(number, 'km empty days'),
      issues: [{ ...all(text, 'id kind note photo by'), ...all(time, 'at done') }],
      moves: [{ ...all(text, 'a b city why'), at: time }],
      swaps: [{ ...all(text, 'a b'), at: time }],
      waived: [{ text, at: time }],
      papers: each(all(text, 'pic pdf')),
    },
  ],
  exps: [
    {
      ...all(text, 'id truck trip driver kind note photo no by shop job pay cash paidBack'),
      ...all(number, 'amount liters'),
      at: time,
    },
  ],
  clients: [
    {
      ...all(text, 'name person phone tax note'),
      term: number,
      contacts: [all(text, 'id name role phone')],
      prices: [{ ...all(text, 'id from to need'), price: number }],
    },
  ],
  sites: [all(text, 'id kind name city customer')],
  places: [{ name: text }],
  quotas: [{ ...all(text, 'id customer'), n: number }],
  advances: [{ ...all(text, 'id driver note'), amount: number, at: time }],
  users: [{ ...all(text, 'id name role'), perms: [text] }],
  buys: [all(text, 'id name')],
  log: [{ at: time, m: text }],
  off: [text],
  cfg: { ...all(number, 'days free late'), phone: text, manager: all(text, 'name phone') },
  calc: {
    ...all(text, 'truck trailer from to ret'),
    ...all(number, 'km empty days diesel l100 l100e fees allow margin price'),
  },
  draft: each({ ...all(text, 'name note sig otp truck trip'), photos: [text] }),
  more: each((v) => (typeof v === 'boolean' ? v : undefined)),
  buy: all(text, 'kind type pay'),
  ...all(number, 'next next0'),
  q: text,
};

/** List → how the ids of its records start. The first letter tells a head, a trailer and a driver apart. */
const ID_START = { trucks: 't', trailers: 'm', drivers: 'd', trips: 'R-', exps: 'e', sites: '' };

let dropped = 0;

/** The value in its shape, or undefined. */
function fit(v, kind) {
  if (typeof kind === 'function') return kind(v);
  if (Array.isArray(kind)) {
    if (!Array.isArray(v)) return undefined;
    const good = v.map((x) => fit(x, kind[0])).filter((x) => x !== undefined);
    dropped += v.length - good.length;
    return good;
  }
  if (!isObject(v)) return undefined;
  for (const key of kind['*'] ? Object.keys(v) : Object.keys(kind)) {
    if (v[key] === undefined || v[key] === null) {
      delete v[key]; // empty is not broken
      continue;
    }
    const good = fit(v[key], kind['*'] || kind[key]);
    if (good === undefined) {
      if (v[key] !== '') dropped++;
      delete v[key];
    } else v[key] = good;
  }
  return v;
}

/** Take out every value and record that is not what it should be. Returns how many there were. */
export function dropBroken(s) {
  dropped = 0;
  fit(s, SHAPE);
  for (const [list, start] of Object.entries(ID_START)) {
    if (!s[list]) continue;
    const seen = new Set(),
      good = s[list].filter((x) => x.id?.startsWith(start) && !seen.has(x.id) && seen.add(x.id));
    dropped += s[list].length - good.length;
    s[list] = good;
  }
  if (s.clients) s.clients = s.clients.filter((c) => c.name);
  s.trucks ??= [];
  s.trips ??= [];
  s.exps ??= [];
  return dropped;
}

/** Fill in what is missing in a record. */
const fill = (x, defaults) => {
  for (const [k, v] of Object.entries(defaults)) x[k] ??= typeof v === 'object' ? structuredClone(v) : v;
};

function completeVehicle(x, trailer) {
  fill(x, {
    name: trailer ? 'مقطورة بلا اسم' : 'شاحنة بلا اسم',
    city: 'جدة',
    paint: PAINT_COLORS[0],
    odo: 0,
    buy: 0,
    resale: 0,
    years: trailer ? 10 : 8,
    ins: 0,
    permits: 0,
    docs: {},
    parts: {},
    ...(trailer ? { type: 'سطحة' } : { make: 'man', norm: 40, driver: '', trailer: '' }),
  });
  if (trailer && !TRAILER_KINDS[x.type]) x.type = 'سطحة';
  for (const [k, part] of Object.entries(createParts(trailer, x.odo))) {
    const own = (x.parts[k] ??= part);
    if (own === part) continue;
    fill(own, { life: part.life, cost: part.cost, last: part.last });
    if (!part.ty) continue;
    if (own.ty?.length !== part.ty.length) own.ty = part.ty.map((y) => ({ ...y, last: own.last }));
    for (const y of own.ty) fill(y, { no: '', last: own.last });
  }
}

const TRIP = {
  customer: UNKNOWN_CUSTOMER,
  cargo: UNKNOWN_CARGO,
  ...all('', 'from to need bayan truck trailer driver'),
  ...all(0, 'weight price km empty dep term created'),
  status: 'draft',
  unit: 'trip',
  days: 1,
  loads: [],
  more: [],
  pays: [],
};

const completeProof = (p) => p && fill(p, { photos: [], name: '', sig: '', note: '', at: 0 });

function completeTrip(r, has) {
  fill(r, TRIP);
  r.rate ??= r.price;
  if (!TRIP_STATUS[r.status]) r.status = 'draft';
  for (const k of ['truck', 'trailer', 'driver']) if (r[k] && !has.has(r[k])) r[k] = '';
  for (const p of [r.pickup, r.drop, ...r.loads.map((x) => x.pickup), ...r.more.map((x) => x.drop)])
    completeProof(p);
  for (const p of r.pays) fill(p, { id: 'p0', amount: 0, at: r.created });
  for (const x of r.issues || []) fill(x, { id: 'i0', kind: 'other', at: r.created });
  for (const x of [...(r.moves || []), ...(r.swaps || [])]) fill(x, { at: r.created, city: '' });
  if (r.cancel) fill(r.cancel, { at: r.created });
  if (r.ext) fill(r.ext, { name: 'ناقل غير مسجّل', cost: 0 });
  // Nobody is on the road without a truck
  if (['booked', ...RUNNING_STATUSES].includes(r.status) && !r.truck && !r.ext) r.status = 'approved';
  if (r.status === 'arrived') r.arrivedAt ??= r.startAt || r.created;
  if (r.status === 'delivered' || r.status === 'closed') r.endAt ??= r.drop?.at || r.arrivedAt || r.created;
}

/** Give every record all that the pages read, and take out references to what is no longer there. */
export function complete(s) {
  const [trucks, trailers, drivers] = [s.trucks, s.trailers, s.drivers],
    has = new Set([...trucks, ...trailers, ...drivers].map((x) => x.id)),
    trips = new Set(s.trips.map((r) => r.id));
  for (const t of trucks) completeVehicle(t, false);
  for (const m of trailers) completeVehicle(m, true);
  for (const d of drivers) fill(d, { name: 'سواق بلا اسم', salary: 0, city: 'جدة', docs: {} });
  for (const t of trucks) for (const k of ['driver', 'trailer']) if (t[k] && !has.has(t[k])) t[k] = '';
  for (const r of s.trips) completeTrip(r, has);
  for (const r of s.trips)
    for (const k of ['run', 'returnOf', 'returnedBy']) if (r[k] && !trips.has(r[k])) delete r[k];
  for (const e of s.exps) {
    fill(e, { ...all('', 'truck trip driver note photo'), ...all(0, 'amount liters at'), kind: 'أخرى' });
    if (e.trip && !trips.has(e.trip)) e.trip = '';
  }
  for (const a of s.advances) fill(a, { at: 0 });
  // A number is never given twice
  const last = Math.max(1000, ...s.trips.map((r) => +r.id.slice(2) || 0));
  s.next = Math.max(s.next || 0, last + 1);
}
