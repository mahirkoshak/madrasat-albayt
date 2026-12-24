/**
 * Form submissions, by form id.
 */
import { actions } from '../actions/index.js';
import { askController, askLedger, conversation, setAskController } from '../ai/ask.js';
import { dictation } from '../ai/client.js';
import { isListening } from '../ai/voice.js';

import { findClient } from '../domain/clients.js';
import { distanceKm, vatRateFor } from '../domain/routes.js';
import { recordLoaded, startTrip } from '../domain/workflow.js';
import { KM_PER_DAY, UNKNOWN_CARGO, UNKNOWN_CUSTOMER } from '../config/constants.js';
import { coupleTrailer, findTrailer, findTruck, findVehicle, selectCalcTruck } from '../domain/fleet.js';
import { createParts, setPartWear } from '../domain/parts.js';
import { cleanPlate, plateProblem } from '../domain/plates.js';
import { addQuote, driveTime, findTrip, priceQuantity } from '../domain/trips.js';
import { $ } from '../lib/dom.js';
import { formatDecimal, isoDate, moneyText, parseDay, parseNumber } from '../lib/format.js';
import { commit, state } from '../state/store.js';
import { ask } from '../ui/confirm.js';
import { newExpenseDraft } from '../ui/expense-draft.js';
import { draftOf, navigate } from '../ui/render.js';
import { toast } from '../ui/toast.js';

document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  if (f.id === 'hask') {
    const q = $('#hask-t').value;
    if (!q.trim()) return;
    conversation.length = 0;
    askController?.abort();
    setAskController(null);
    navigate('ask');
    setTimeout(() => askLedger(q), 60);
    return;
  }
  if (f.id === 'askf') {
    const t = $('#ask-t'),
      q = t.value;
    if (askController || !q.trim()) return;
    if (isListening) dictation?.stop();
    t.value = '';
    askLedger(q);
    return;
  }
  if (f.id === 'ef') {
    const D = draftOf('exp');
    if (!parseNumber(D.amount)) return toast('اكتب المبلغ أولًا');
    if (D.date && !parseDay(D.date)) return toast('راجع تاريخ المصاريف');
    commit(`حُفظت المصاريف: ${D.kind} ${formatDecimal(parseNumber(D.amount))} ريال`, () => {
      state.exps.push({
        id: 'e' + Date.now(),
        truck: D.truck,
        trip: D.trip,
        driver: D.trip ? '' : D.driver || '',
        kind: D.kind,
        amount: parseNumber(D.amount),
        liters: D.kind === 'ديزل' ? parseNumber(D.liters) : 0,
        note: D.note,
        photo: D.photo,
        no: D.no || '',
        at: !D.date || D.date === isoDate(Date.now()) ? Date.now() : Math.min(Date.now(), parseDay(D.date)),
      });
      state.draft.exp = { ...newExpenseDraft(D.truck), trip: D.trip, kind: D.kind };
    });
  }
  if (f.matches('.payf')) {
    const r = findTrip(f.dataset.v),
      amount = parseNumber(f.elements.a.value);
    if (!amount) return toast('اكتب المبلغ أولًا');
    ask(
      { title: `وصل ${moneyText(amount)} من ${r.customer}؟`, note: `الرحلة ${r.id}.`, yes: 'نعم، وصل' },
      () => actions.addpay(r.id, amount),
    );
    return;
  }
  if (f.id === 'nf') {
    const n = state.nt,
      M = n.mode === 'm',
      L = M ? state.trailers : state.trucks;
    if (!n.name.trim()) return toast('اكتب الاسم');
    const problem = M ? '' : plateProblem(n.plate);
    if (problem) return toast(problem);
    const id = (M ? 'm' : 't') + (Math.max(0, ...L.map((t) => +t.id.slice(1))) + 1),
      at = (v) => {
        const d = new Date(v + 'T12:00');
        return isNaN(d) ? null : +d;
      },
      odo = parseNumber(n.odo),
      P = createParts(M, odo);
    const o = {
      id,
      name: n.name.trim(),
      plate: M ? undefined : cleanPlate(n.plate),
      make: M ? undefined : n.make,
      paint: n.paint,
      city: n.city.trim() || 'جدة',
      odo,
      buy: parseNumber(n.buy),
      resale: parseNumber(n.resale),
      years: parseNumber(n.years) || 8,
      ins: M ? 0 : parseNumber(n.ins),
      permits: parseNumber(n.permits),
      docs: {
        insp: at(n.insp),
      },
      parts: P,
      unk: 1,
      shop: false,
      added: Date.now(),
    };
    commit('أُضيف: ' + o.name, () => {
      state.part = '';
      if (M) {
        state.trailers.push({
          ...o,
          type: n.type,
          since: Date.now(),
        });
        state.tm = id;
      } else {
        const t = {
          ...o,
          driver: '',
          norm: parseNumber(n.norm) || 40,
          trailer: '',
        };
        t.docs.card = at(n.card);
        t.docs.ins = at(n.insd);
        state.trucks.push(t);
        if (n.trailer) coupleTrailer(findTrailer(n.trailer), t);
        state.tk = id;
        selectCalcTruck(id);
      }
    });
    return navigate(M ? 'trailer' : 'truck');
  }
  if (f.id === 'tf') {
    const value = (k) => $('#f-' + k)?.value.trim() || '',
      t = findTruck(value('truck')),
      choice = { truck: t.id, trailer: t.trailer, driver: value('driver'), bayan: '' },
      from = value('from'),
      to = value('to'),
      km = distanceKm(from, to) || 0,
      price = parseNumber(value('price')),
      eta = parseDay(value('eta')) || 0;
    if (!from || !to || from === to) return toast('اختر من أين وإلى أين');
    commit(`بدأت رحلة ${t.name} إلى ${to}`, () => {
      const r = findTrip(
        addQuote({
          direct: 1,
          status: 'approved',
          approvedAt: Date.now(),
          customer: value('customer') || UNKNOWN_CUSTOMER,
          cargo: value('cargo') || UNKNOWN_CARGO,
          from,
          to,
          km,
          empty: km,
          days: Math.max(1, Math.ceil((2 * km) / KM_PER_DAY) + 1),
          price,
          rate: price,
          vat: vatRateFor({ from, to }),
          term: findClient(value('customer')).term ?? 30,
          eta,
        }),
      );
      t.city = from;
      startTrip(r, choice);
      if (value('now') === 'transit')
        recordLoaded(r, {
          photos: [],
          name: '',
          sig: '',
          note: '',
          bad: false,
          via: 'office',
          at: Date.now(),
        });
      state.sel = r.id;
    });
    return navigate('trips');
  }
  if (f.id === 'wf') {
    const o = findVehicle(f.dataset.v);
    commit('تم الحفظ وحساب المواعيد', () => {
      for (const e of f.elements) {
        if (!e.name || !e.value) continue;
        if (e.name === 'oil') {
          const p = o.parts.oil,
            v = parseNumber(e.value);
          delete p.q;
          p.last = Math.min(v, o.odo || v);
          if (!o.odo) o.odo = v;
        } else setPartWear(o, e.name, +e.value);
      }
      o.unk = 0;
    });
    return;
  }
  if (f.id === 'qf') {
    const o = {},
      V = (k) => $('#q-' + k).value;
    for (const k of ['customer', 'from', 'to', 'cargo']) o[k] = V(k).trim();
    for (const k of ['weight', 'km', 'empty', 'days', 'rate', 'dep', 'term', 'free', 'late', 'vat'])
      o[k] = parseNumber(V(k));
    o.need = V('need');
    o.memo = V('note').trim().slice(0, 200);
    {
      const t = +new Date(V('date') + 'T08:00');
      o.loadDate = V('date') && t ? t : 0;
      o.eta = o.loadDate ? o.loadDate + driveTime(o.km) : 0;
    }
    o.unit = V('unit');
    o.days = Math.max(1, o.days);
    o.price = Math.round(priceQuantity(o) * o.rate);
    const r = findTrip(f.dataset.v),
      pt = (k) =>
        [...f.querySelectorAll('#pts-' + k + ' select')]
          .map((x) => x.value)
          .filter(Boolean)
          .map((city) => ({
            city,
          }));
    o.loads = pt('loads');
    o.more = pt('more');
    if (!o.price) return toast('يجب أن يكون السعر أكبر من صفر');
    if (!o.km) return (toast('اكتب مسافة الرحلة بالكيلومترات'), $('#q-km').focus());
    if (o.dep > o.price * (1 + o.vat / 100) + 0.01)
      return (toast('المقدم أكبر من الإجمالي'), $('#q-dep').focus());
    // The owner approves and sends in one step; "draft" keeps the quote for a later look
    const status = e.submitter?.value === 'draft' ? 'draft' : 'quote';
    if (status === 'quote') o.ok = Date.now();
    commit(status === 'draft' ? 'حُفظ العرض، وينتظر موافقتك' : 'العرض جاهز، أرسله إلى العميل', () => {
      if (r) {
        delete r.request;
        delete r.sentAt;
        Object.assign(r, o, { status });
        state.sel = r.id;
      } else state.sel = addQuote({ ...o, status });
    });
    navigate('trips');
  }
});
