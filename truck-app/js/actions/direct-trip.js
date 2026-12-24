/**
 * Saving a trip that was agreed without a quote: goods (#tf) or fuel (#ff).
 */
import { KM_PER_DAY, UNKNOWN_CARGO, UNKNOWN_CUSTOMER } from '../config/constants.js';
import { OWN_STATIONS, TANK_TYPE } from '../config/fuel.js';
import { clientRecord, findClient } from '../domain/clients.js';
import { findTrailer, suggestTrailer } from '../domain/fleet.js';
import { addSite, runDays } from '../domain/fuel.js';
import { distanceKm, vatRateFor } from '../domain/routes.js';
import { activeTrip, addQuote, driveTime, findTrip } from '../domain/trips.js';
import {
  bookTrip,
  recordArrival,
  recordDelivered,
  recordLoaded,
  returnLoadOf,
  startTrip,
} from '../domain/workflow.js';
import { $ } from '../lib/dom.js';
import { parseNumber } from '../lib/format.js';
import { normalizePhone, PHONE_HELP, tidyPhone } from '../lib/phone.js';
import { commit, state } from '../state/store.js';
import { navigate } from '../ui/render.js';
import { readSendFields } from '../ui/send-fields.js';
import { toast } from '../ui/toast.js';
import { followsPrices, readFuelForm } from '../views/fuel-form.js';

const value = (k) => $('#f-' + k)?.value.trim() || '';

const officeProof = () => ({
  photos: [],
  name: '',
  sig: '',
  note: '',
  bad: false,
  via: 'office',
  at: Date.now(),
});

/** The trailer that goes with the truck: its own, or another free one of the needed type. */
function trailerFor(truck, need) {
  const own = findTrailer(truck.trailer);
  if (!need || own?.type === need) return own;
  const other = suggestTrailer(truck, need);
  return other?.type === need ? other : undefined;
}

/** Why the chosen truck cannot go now, or ''. */
function sendProblem({ truck, driver, now }, need) {
  if (!truck || now === 'booked') return '';
  if (activeTrip(truck.id)) return 'الشاحنة في رحلة، اختر «محجوزة لموعد لاحق»';
  if (need && !trailerFor(truck, need)) return `لا يوجد ${need} متاح الآن`;
  if (driver && activeTrip(driver)) return 'السواق لديه رحلة أخرى';
  return '';
}

/** Make the trip and bring it to where it stands now. Call inside commit(). */
function createTrip(fields, { truck, driver, now, day }) {
  const r = findTrip(
    addQuote({
      direct: 1,
      status: 'approved',
      approvedAt: Date.now(),
      loadDate: day,
      eta: day ? day + driveTime(fields.km) : 0,
      term: findClient(fields.customer).term ?? 30,
      ...fields,
    }),
  );
  state.sel = r.id;
  if (!truck) return;
  const choice = { truck: truck.id, trailer: trailerFor(truck, r.need)?.id || '', driver, bayan: '' };
  if (now === 'booked') return bookTrip(r, choice);
  startTrip(r, choice, !!returnLoadOf(r, truck));
  if (now === 'assigned') return;
  truck.city = r.from;
  recordLoaded(r, officeProof());
  if (now === 'done') {
    recordArrival(r, 'office');
    recordDelivered(r, officeProof());
  }
}

const savedText = ({ truck, now }, to) =>
  !truck
    ? 'حُفظت الرحلة، وتحتاج إلى شاحنة'
    : now === 'booked'
      ? `حُجزت ${truck.name} إلى ${to}`
      : now === 'done'
        ? `سُجّلت رحلة ${truck.name} إلى ${to}`
        : `بدأت رحلة ${truck.name} إلى ${to}`;

export function saveDirectTrip() {
  const choice = readSendFields(),
    from = value('from'),
    to = value('to'),
    customer = value('customer'),
    phone = $('#f-phonel').hidden ? '' : tidyPhone(value('phone')),
    km = distanceKm(from, to) || parseNumber(value('km')),
    price = parseNumber(value('price')),
    problem = sendProblem(choice);
  if (!from || !to || from === to) return toast('اختر من أين وإلى أين');
  if ($('#f-price') && !price) return toast('اكتب السعر أولًا');
  if (phone && !normalizePhone(phone)) return toast(PHONE_HELP);
  if (problem) return toast(problem);
  commit(savedText(choice, to), () => {
    if (phone) Object.assign(clientRecord(customer), { phone, fake: 0 });
    createTrip(
      {
        customer: customer || UNKNOWN_CUSTOMER,
        cargo: value('cargo') || UNKNOWN_CARGO,
        from,
        to,
        km,
        empty: km,
        days: Math.max(1, Math.ceil((2 * km) / KM_PER_DAY) + 1),
        price,
        rate: price,
        vat: vatRateFor({ from, to }),
      },
      choice,
    );
  });
  navigate('trips');
}

export function saveFuelRun() {
  const x = readFuelForm(),
    choice = readSendFields(),
    problem = sendProblem(choice, TANK_TYPE),
    missing = [x.load, x.drop].some((s) => !s?.name || !s.city);
  if (missing) return toast('اكتب اسم الموقع ومدينته');
  if (!x.liters) return toast('اكتب الكمية باللتر');
  if (!x.km) return toast('اكتب المسافة بالكيلومترات');
  if (!x.own && !x.price && followsPrices()) return toast('اكتب السعر أولًا');
  if (problem) return toast(problem);
  commit(savedText(choice, x.drop.name), () => {
    const [load, drop] = [x.load, x.drop].map((s) => (s.isNew ? addSite(s) : s));
    createTrip(
      {
        customer: x.own ? OWN_STATIONS : drop.customer,
        cargo: x.product,
        liters: x.liters,
        need: TANK_TYPE,
        from: load.city,
        to: drop.city,
        fromSite: load.name,
        toSite: drop.name,
        km: x.km,
        empty: x.km,
        days: runDays(x.km),
        unit: x.unit,
        rate: x.rate,
        price: x.price,
        vat: vatRateFor({ from: load.city, to: drop.city }),
        ...(x.own ? { own: 1, term: 0, late: 0 } : {}),
      },
      choice,
    );
  });
  navigate('trips');
}
