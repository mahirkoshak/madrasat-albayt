/**
 * Actions: Study of a purchase. Each key is the data-act of a button.
 */
import { actions } from './index.js';
import { DEFAULT_LIVERY } from '../config/vehicles.js';
import { newPurchase, PURCHASE_KINDS, purchaseValues, studyPurchase } from '../domain/purchase.js';
import { formatInt } from '../lib/format.js';
import { newId } from '../lib/id.js';
import { commit, saveState, state } from '../state/store.js';
import { navigate, render } from '../ui/render.js';
import { toast } from '../ui/toast.js';
import { ask } from '../ui/confirm.js';

export const purchaseActions = {
  buyset(v) {
    const [key, value] = v.split(':');
    state.buy = { ...(state.buy || newPurchase()), [key]: value };
    saveState();
    render();
  },
  buynew() {
    delete state.buy;
    saveState();
    render();
  },
  buysave() {
    const p = { ...(state.buy || newPurchase()) },
      isNew = !p.id;
    if (!studyPurchase(p)) return toast('اكتب السعر وعدد الرحلات وسعر الرحلة أولًا');
    const { cost } = studyPurchase(p),
      what = p.kind === 'head' ? PURCHASE_KINDS.head : p.kind === 'both' ? `رأس مع ${p.type}` : p.type;
    p.name = `${what} بـ ${formatInt(cost)} ريال${p.pay === 'inst' ? '، أقساط' : ''}`;
    // The averages of today are kept with it, so that a saved study does not change with later trips
    p.id ||= newId('b');
    const values = purchaseValues(p);
    for (const k of Object.keys(values)) p[k] = p[k] ?? values[k];
    commit('حُفظ العرض للمقارنة', () => {
      state.buys = [...(state.buys || []).filter((x) => x.id !== p.id), p];
      state.buy = isNew ? undefined : { ...p };
    });
  },
  buyopen(v) {
    state.buy = { ...state.buys.find((x) => x.id === v) };
    saveState();
    render();
    scrollTo(0, 0);
  },
  buydel(v) {
    ask(
      {
        title: 'حذف هذا العرض؟',
        note: state.buys.find((x) => x.id === v)?.name,
        yes: 'نعم، احذف',
        danger: true,
      },
      () =>
        commit('حُذف العرض', () => {
          state.buys = state.buys.filter((x) => x.id !== v);
          if (state.buy?.id === v) delete state.buy;
        }),
    );
  },
  /** Bought: open the form of a new vehicle with what is known already. */
  bought(v) {
    const p = state.buy,
      values = purchaseValues(p),
      cost = values.price + values.price2,
      trailer = v === 'm',
      own = trailer && p.kind === 'both' ? values.price2 : values.price,
      share = cost ? own / cost : 1;
    actions[trailer ? 'addm' : 'addt']();
    Object.assign(state.nt, {
      buy: Math.round(own + values.setup * share),
      resale: Math.round(values.resale * share),
      years: values.years,
      ins: trailer ? '' : values.ins,
      permits: trailer && p.kind === 'both' ? '' : values.permits,
      ...(trailer
        ? {
            type: p.type,
            paint: DEFAULT_LIVERY[p.type],
            name: `${p.type} ${state.trailers.filter((m) => m.type === p.type).length + 1}`,
          }
        : { norm: values.l100 }),
    });
    saveState();
    navigate('add');
  },
};
