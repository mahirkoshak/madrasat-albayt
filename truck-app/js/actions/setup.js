/**
 * Actions: Demo data, onboarding and erasing. Each key is the data-act of a button.
 */
import { actions } from './index.js';
import { FEATURES } from '../config/features.js';
import { isOn, switchFeature } from '../domain/features.js';
import { $ } from '../lib/dom.js';
import { createDemo, createEmpty } from '../state/seed.js';
import { withTestPhone } from '../state/test-phone.js';
import { commit, saveState, setState, state } from '../state/store.js';
import { hideInstallOffer, install } from '../ui/install.js';
import { FEATURES_STEP, finishOnboarding, syncOnboardingRows } from '../ui/onboarding.js';
import { notePlace } from '../ui/history.js';
import { navigate, render } from '../ui/render.js';
import { ask } from '../ui/confirm.js';
import { hasOwnData, toast } from '../ui/toast.js';

export const setupActions = {
  install() {
    install(new URLSearchParams(location.search).get('as') || '');
  },
  noinstall() {
    hideInstallOffer();
  },
  reset(v) {
    if (hasOwnData() && v !== 'sure')
      return ask(
        {
          title: 'عرض البيانات التجريبية؟',
          note: 'ستُمسح كل شاحناتك ورحلاتك.',
          yes: 'نعم، امسح',
          danger: true,
        },
        () => actions.reset('sure'),
      );
    commit(null, () => {
      setState(withTestPhone(createDemo()));
    });
    navigate('fleet');
  },
  demo() {
    actions.reset();
  },
  fresh(v) {
    if (hasOwnData() && v !== 'sure')
      return ask(
        { title: 'البدء من جديد؟', note: 'ستُمسح كل شاحناتك ورحلاتك.', yes: 'نعم، امسح', danger: true },
        () => actions.fresh('sure'),
      );
    commit('بدأنا من الصفر', () => {
      setState(createEmpty());
    });
    navigate('start');
  },
  feature(v) {
    const on = !isOn(v);
    if (state.ob) {
      switchFeature(v, on);
      saveState();
      return render();
    }
    commit(`${FEATURES[v][0]}: ${on ? 'شُغّلت' : 'أُوقفت'}`, () => switchFeature(v, on));
  },
  allfeatures() {
    const on = !!state.off?.length;
    commit(state.ob ? null : on ? 'شُغّلت كل المميزات' : 'أُوقفت المميزات الإضافية', () => {
      for (const k of Object.keys(FEATURES)) switchFeature(k, on);
    });
  },
  obgo(v) {
    // A new owner starts with trucks and trips only, and turns on what he needs
    if (+v === FEATURES_STEP) state.off ??= Object.keys(FEATURES);
    state.ob.step = +v;
    if (state.ob.step === 4) syncOnboardingRows();
    saveState();
    notePlace();
    render();
    scrollTo(0, 0);
  },
  obt(v) {
    const T = state.ob.T;
    if (+v > 0) {
      if (T.length < 60)
        T.push({
          name: 'شاحنة ' + (T.length + 1),
          odo: '',
          make: T[T.length - 1].make,
          paint: T[T.length - 1].paint,
        });
    } else if (T.length > 1) T.pop();
    saveState();
    render();
  },
  obc(v) {
    const [i, c] = v.split(':');
    state.ob.T[i].paint = c;
    saveState();
    render();
  },
  obk(v) {
    const [k, d] = v.split(':');
    state.ob.M[k] = Math.max(0, Math.min(60, (state.ob.M[k] || 0) + +d));
    saveState();
    render();
  },
  obs(v) {
    const [i, k] = v.split(':');
    state.ob.R[i].s = k;
    if (k !== 'trip') state.ob.R[i].d = '';
    saveState();
    render();
  },
  obnext(v) {
    actions.obgo(v);
  },
  obdone() {
    const b = state.ob.R.findIndex((q) => q.s === 'trip' && (!q.from || !q.to || q.from === q.to));
    if (b >= 0) {
      toast(`أكمل مدينتي الانطلاق والوصول: ${state.ob.T[b].name}`);
      $(`[data-ob="R:${b}:${state.ob.R[b].from ? 'to' : 'from'}"]`)?.focus();
      return;
    }
    commit(null, finishOnboarding);
    navigate('fleet');
    toast('دفترك جاهز');
  },
  hideset() {
    commit('تم الإخفاء', () => (state.hideSet = 1));
  },
};
