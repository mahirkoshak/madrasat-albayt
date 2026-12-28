/**
 * Actions: Trucks, trailers, parts and tyres. Each key is the data-act of a button.
 */
import { actions } from './index.js';
import { DEFAULT_LIVERY, PART_DEFS, TRAILER_PARTS, TYRE_PARTS } from '../config/vehicles.js';
import { findDriver } from '../domain/drivers.js';
import {
  findTrailer,
  findTruck,
  findVehicle,
  headOfTrailer,
  partOwner,
  selectCalcTruck,
} from '../domain/fleet.js';
import { replacePart, setPartWear, tyrePosition } from '../domain/parts.js';
import { confirmReturn, emptyReturnOf } from '../domain/workflow.js';
import { awaitsDate, forgetRenewal, paperLabel, paperOwner, renewPaper } from '../domain/renewals.js';
import { completeRenewal } from '../ui/settle.js';
import { $ } from '../lib/dom.js';
import { commit, currentView, saveState, state } from '../state/store.js';
import { navigate, render } from '../ui/render.js';
import { scrollToShowroom } from '../ui/stage.js';
import { toast } from '../ui/toast.js';
import { ask } from '../ui/confirm.js';

export const vehiclesActions = {
  wear(v) {
    const [k, f] = v.split(':');
    const o = partOwner(k);
    commit('تم الحفظ', () => {
      setPartWear(o, k, +f);
      if (!Object.values(o.parts).some((p) => p.q)) o.unk = 0;
    });
  },
  nowear(v) {
    findVehicle(v).unk = 0;
    saveState();
    render();
  },
  delu(v) {
    const M = v[0] === 'm',
      o = findVehicle(v);
    if (state.trips.some((r) => r[M ? 'trailer' : 'truck'] === v))
      return toast('لا يمكن حذفها لأن لها رحلات مسجلة');
    if (!M && state.trucks.length < 2) return toast('هذه آخر شاحنة. للبدء من جديد انتقل إلى أسفل الصفحة');
    const spent = state.exps.filter((e) => e.truck === v).length;
    ask(
      {
        title: `حذف ${o.name}؟`,
        note: spent ? `وتُحذف معها مصاريفها المسجلة: ${spent}.` : '',
        yes: 'نعم، احذف',
        danger: true,
      },
      () => {
        commit('حُذفت: ' + o.name, () => {
          if (M) {
            const h = headOfTrailer(o);
            if (h) h.trailer = '';
            state.trailers = state.trailers.filter((x) => x !== o);
            if (state.calc.trailer === v) state.calc.trailer = '';
          } else {
            const d = findDriver(o.driver),
              m = findTrailer(o.trailer);
            if (d) d.city = o.city;
            if (m) m.city = o.city;
            state.trucks = state.trucks.filter((x) => x !== o);
            state.tk = state.trucks[0].id;
            selectCalcTruck(state.tk);
          }
          state.exps = state.exps.filter((e) => e.truck !== v);
        });
        navigate(M ? 'trailers' : 'fleet');
      },
    );
  },
  shop(v) {
    const t = findVehicle(v);
    ask(
      t.shop
        ? { title: `خرجت ${t.name} من الورشة؟`, yes: 'نعم، خرجت' }
        : { title: `دخلت ${t.name} الورشة؟`, yes: 'نعم، دخلت' },
      () => commit(t.shop ? t.name + ' خرجت من الورشة' : t.name + ' دخلت الورشة', () => (t.shop = !t.shop)),
    );
  },
  /** Complete a paper that was renewed on the way to a trip: `id:key`. */
  renewal(v) {
    const [id, key] = v.split(':'),
      label = paperLabel(paperOwner(id), key);
    completeRenewal(id, key, label, (x, paper) =>
      commit(`${x.name}: حُفظ ${label}`, () => {
        renewPaper(x, key, paper);
        if (!awaitsDate(x, key)) forgetRenewal(x, key);
      }),
    );
  },
  cameback(v) {
    const t = findTruck(v),
      back = emptyReturnOf(t);
    ask({ title: `عادت ${t.name} إلى ${back.to}؟`, yes: 'نعم، عادت' }, () =>
      commit(`${t.name} الآن في ${back.to}`, () => confirmReturn(t)),
    );
  },
  part(v) {
    if (currentView === 'price') {
      const M = TRAILER_PARTS.includes(v);
      state.part = v;
      M ? (state.tm = state.calc.trailer) : (state.tk = state.calc.truck);
      saveState();
      return navigate(M ? 'trailer' : 'truck');
    }
    state.part = state.part === v ? '' : v;
    saveState();
    render();
    if (state.part) scrollToShowroom();
  },
  pick(v) {
    state.part = v;
    saveState();
    render();
  },
  paint(v) {
    state.nt.paint = v;
    saveState();
    render();
  },
  addt() {
    state.nt = {
      mode: 't',
      trailer: '',
      name: 'شاحنة ' + (state.trucks.length + 1),
      plate: undefined,
      type: 'سطحة',
      make: state.trucks.at(-1)?.make || 'man',
      paint: DEFAULT_LIVERY['سطحة'],
      driver: '',
      city: 'جدة',
      odo: '',
      norm: 40,
      buy: '',
      resale: '',
      years: 8,
      ins: '',
      permits: '',
      card: '',
      insd: '',
      insp: '',
    };
    saveState();
    navigate('add');
  },
  addm() {
    actions.addt();
    Object.assign(state.nt, {
      mode: 'm',
      name: 'سطحة ' + (state.trailers.filter((m) => m.type === 'سطحة').length + 1),
      years: 10,
    });
    saveState();
    render();
  },
  sim() {
    state.sim = !state.sim;
    state.part = '';
    if (state.calc.truck !== state.tk) selectCalcTruck(state.tk);
    state.calc.trailer = findTruck(state.tk)?.trailer || state.calc.trailer;
    saveState();
    render();
    if (state.sim)
      $('#plist')?.scrollIntoView({
        block: 'start',
      });
  },
  tyre(v) {
    state.ty = state.ty === v ? '' : v;
    saveState();
    render();
  },
  tynew(v) {
    const [k, i] = v.split(':'),
      t = partOwner(k),
      p = t.parts[k],
      c = Math.round(p.cost / p.ty.length);
    ask(
      {
        title: 'ركّبت كفرًا جديدًا هنا؟',
        note: `كفر ${tyrePosition(k, +i)}`,
        yes: 'نعم، جديد',
      },
      () => {
        commit('سُجّل الكفر الجديد، اكتب رقمه', () => {
          if (p.q) {
            delete p.q;
            t.parts[k].ty.forEach((y) => (y.last = p.last));
          }
          p.ty[i] = {
            no: '',
            last: t.odo,
          };
          state.draft.exp = {
            truck: t.id,
            trip: '',
            kind: 'كفرات',
            amount: c,
            liters: '',
            note: 'كفر ' + tyrePosition(k, +i),
            photo: '',
          };
        });
        $('#ty-no')?.focus();
      },
    );
  },
  fixed(v) {
    const t = partOwner(v);
    ask(
      {
        title: `تم تغيير ${PART_DEFS[v][0]}؟`,
        note: `${t.name}`,
        yes: 'نعم، تم التغيير',
      },
      () => {
        commit('سُجّل التغيير، وفاتورته جاهزة في المصاريف', () => {
          replacePart(t, v);
          state.draft.exp = {
            truck: t.id,
            trip: '',
            kind: TYRE_PARTS.includes(v) ? 'كفرات' : 'صيانة',
            amount: t.parts[v].cost,
            liters: '',
            note: PART_DEFS[v][0],
            photo: '',
          };
        });
      },
    );
  },
};
