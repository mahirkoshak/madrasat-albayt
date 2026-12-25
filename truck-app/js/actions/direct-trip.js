/**
 * Saving a trip that was agreed without a quote: goods (#tf) or fuel (#ff).
 */
import { KM_PER_DAY, UNKNOWN_CARGO, UNKNOWN_CUSTOMER } from '../config/constants.js';
import { OWN_STATIONS, TANK_TYPE } from '../config/fuel.js';
import { clientRecord, findClient } from '../domain/clients.js';
import { addSite, knownDistance, runDays, siteDistance } from '../domain/fuel.js';
import { distanceKm, vatRateFor } from '../domain/routes.js';
import { addQuote, driveTime, findTrip } from '../domain/trips.js';
import { bookTrip, recordLoaded, returnLoadOf, startTrip } from '../domain/workflow.js';
import { recordPastTrip } from '../domain/finished.js';
import { $ } from '../lib/dom.js';
import { parseNumber } from '../lib/format.js';
import { readPhone } from '../ui/fields.js';
import { commit, state } from '../state/store.js';
import { navigate } from '../ui/render.js';
import { acceptedOf, settle } from '../ui/settle.js';
import { FORM, readSendFields } from '../ui/send-fields.js';
import { toast } from '../ui/toast.js';
import { readMore, readTripRoute } from '../views/trip-form.js';
import { chosenOrderPaper, followsPrices, fuelRoute, readFuelForm } from '../views/fuel-form.js';

const value = (k) => $('#f-' + k)?.value.trim() || '';

/** Make the trip and bring it to where it stands now. Call inside commit(). */
function createTrip(fields, { truck, trailer, driver, now, day, checks, done }) {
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
  const waived = acceptedOf(FORM, checks);
  if (waived.length) r.waived = waived;
  const choice = { truck: truck.id, trailer: trailer?.id || '', driver, bayan: '' };
  if (now === 'booked') return bookTrip(r, choice);
  if (done) return recordPastTrip(r, choice, done);
  startTrip(r, choice, !!returnLoadOf(r, truck));
  if (now === 'assigned') return;
  truck.city = r.from;
  recordLoaded(r, { photos: [], name: '', sig: '', note: '', bad: false, via: 'office', at: Date.now() });
}

/** Why the details of a finished trip cannot be saved, or ''. */
const doneProblem = ({ done }, price, vat) =>
  done?.problem || (done?.paid > price * (1 + vat / 100) + 0.5 ? 'المبلغ المدفوع أكبر من السعر' : '');

const savedText = ({ truck, now }, to) =>
  !truck
    ? 'حُفظت الرحلة، وتحتاج إلى شاحنة'
    : now === 'booked'
      ? `حُجزت ${truck.name} إلى ${to}`
      : now === 'done'
        ? `سُجّلت رحلة ${truck.name} إلى ${to}`
        : `بدأت رحلة ${truck.name} إلى ${to}`;

export function saveDirectTrip() {
  const choice = readSendFields(readTripRoute()),
    from = value('from'),
    to = value('to'),
    customer = value('customer'),
    { phone, problem: phoneProblem } = readPhone('f'),
    km = distanceKm(from, to) || parseNumber(value('km')),
    price = parseNumber(value('price')),
    problem = choice.problem || doneProblem(choice, price, vatRateFor({ from, to }));
  if (!from || !to || from === to) return toast('اختر من أين وإلى أين');
  if ($('#f-price') && !price) return toast('اكتب السعر أولًا');
  if (phoneProblem) return toast(phoneProblem);
  if (readMore().dep > price * 1.15 + 0.01) return toast('المقدم أكبر من الإجمالي');
  if (problem) return toast(problem);
  const save = () => {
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
          ...readMore(),
        },
        choice,
      );
    });
    navigate('trips');
  };
  settle(FORM, choice.checks, save);
}

export function saveFuelRun() {
  const x = readFuelForm(),
    choice = readSendFields(fuelRoute(x)),
    problem = choice.problem || doneProblem(choice, x.price, 15),
    { phone, problem: phoneProblem } = readPhone('f'),
    km = x.km || siteDistance(x.load, x.drop),
    isGuess = x.load?.city === x.drop?.city && !x.kmTyped && !knownDistance(x.load || {}, x.drop || {}),
    missing = [x.load, x.drop].some((s) => !s?.name || !s.city);
  if (missing) return toast('اكتب اسم الموقع ومدينته');
  if (phoneProblem) return toast(phoneProblem);
  if (!x.liters && !x.full) return toast('اكتب الكمية باللتر');
  if (!x.own && !x.price && followsPrices()) return toast('اكتب السعر أولًا');
  if (problem) return toast(problem);
  const save = () => {
    commit(savedText(choice, x.drop.name), () => {
      if (phone) Object.assign(clientRecord(x.drop.customer), { phone, fake: 0 });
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
          km,
          empty: km,
          days: runDays(km),
          fuel: 1,
          order: value('order'),
          loadHour: value('hour'),
          ...(chosenOrderPaper() ? { papers: { order: chosenOrderPaper() } } : {}),
          ...(isGuess ? { kmGuess: 1 } : {}),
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
  };
  settle(FORM, choice.checks, save);
}
