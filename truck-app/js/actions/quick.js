/**
 * Actions: Shortcuts that save taps: the + sheet, one-tap payments, repeating a trip. Each key is the data-act of a button.
 */
import { fromName, toName } from '../domain/trip-places.js';
import { actions } from './index.js';
import { amountOwed, findTrip, isDelivered, tripBalance } from '../domain/trips.js';
import { $ } from '../lib/dom.js';
import { moneyText } from '../lib/format.js';
import { newId } from '../lib/id.js';
import { commit, saveState, state } from '../state/store.js';
import { newExpenseDraft } from '../ui/expense-draft.js';
import { ask } from '../ui/confirm.js';
import { addCity, pickCity } from '../ui/city-picker.js';
import { closeSheet, openPaymentSheet, openQuickSheet } from '../ui/quick-sheet.js';
import { draftOf } from '../ui/drafts.js';
import { navigate, render } from '../ui/render.js';
import { keepTypedPrice } from '../ui/agreed-price.js';
import { toast } from '../ui/toast.js';
import { updateTripForm } from '../views/trip-form.js';
import { openQuoteForm, presetFromTrip, updateTotals } from '../views/quote-form.js';

/** Actions that keep the sheet open. Any other button in the sheet closes it first. */
export const SHEET_ACTIONS = ['quickpay', 'closesheet'];

export const quickActions = {
  quick() {
    openQuickSheet(false);
  },
  search() {
    openQuickSheet(true);
  },
  closesheet() {
    closeSheet();
  },
  pickcity(v) {
    pickCity(v);
  },
  addcity(v) {
    addCity(v.slice(2), v[0] === '1');
  },
  quickpay(v) {
    openPaymentSheet(v);
  },
  payfull(v) {
    const r = findTrip(v),
      amount = amountOwed(r);
    if (!amount) return toast('هذه الرحلة مدفوعة');
    ask(
      {
        title: `وصل المبلغ من ${r.customer}؟`,
        note: `الرحلة ${r.id}، من ${fromName(r)} إلى ${toName(r)}.`,
        yes: 'نعم، وصل',
        amount,
      },
      (paid) => actions.addpay(v, paid),
    );
  },
  /** Record a payment, checked against what is left. */
  addpay(v, amount) {
    const r = findTrip(v);
    if (!amount) return toast('اكتب المبلغ أولًا');
    if (amount > tripBalance(r) + 0.5)
      return toast('المبلغ أكبر من الباقي، الباقي ' + moneyText(tripBalance(r)));
    commit(`وصل ${moneyText(amount)} من ${r.customer}`, () =>
      (r.pays ??= []).push({
        id: newId('p'),
        amount,
        at: Date.now(),
        note: isDelivered(r) ? '' : 'مقدم',
      }),
    );
  },
  newexp(v) {
    state.draft.exp = newExpenseDraft(v);
    saveState();
    navigate('costs');
    $('#x-amount')?.focus();
  },
  likelast(v) {
    openQuoteForm(null, presetFromTrip(findTrip(v)));
  },
  useprice(v) {
    const field = $('#q-rate') || $('#f-price');
    field.value = v;
    keepTypedPrice(field);
    field.id === 'q-rate' ? updateTotals() : updateTripForm();
  },
  bayan(v) {
    actions.trip(v);
    const field = $('#b-bayan');
    field?.scrollIntoView({ block: 'center' });
    field?.focus();
  },
  openpart(v) {
    const [id, part] = v.split(':');
    actions[id[0] === 'm' ? 'openm' : 'open'](id);
    state.part = part;
    saveState();
    render();
  },
  care(v) {
    state.carefor = v;
    saveState();
    navigate('care');
    $('#care-' + v)?.scrollIntoView({ block: 'center' });
  },
  todog(v) {
    state.tg = v;
    saveState();
    render();
  },
  xopen(v) {
    state.xopen = state.xopen === v ? '' : v;
    saveState();
    render();
  },
  xmiss() {
    state.xmiss = state.xmiss ? 0 : 1;
    saveState();
    render();
  },
  xkind(v) {
    draftOf('exp').kind = v;
    saveState();
    render();
  },
  tfilt(v) {
    state.tf = v;
    state.tmore = 0;
    saveState();
    render();
  },
  more(v) {
    state[v] = (state[v] || 0) + 1;
    saveState();
    render();
  },
};
