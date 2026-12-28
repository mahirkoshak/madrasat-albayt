/**
 * Typing, by input id or data attribute.
 */
import { expenseWarningsHtml } from '../ai/invoice.js';
import { findVehicle, fixedMonthlyCost } from '../domain/fleet.js';
import { newPurchase } from '../domain/purchase.js';
import { findTrip } from '../domain/trips.js';
import { $, clearFieldError, customOption } from '../lib/dom.js';
import { searchKey } from '../lib/arabic.js';
import { money, parseNumber } from '../lib/format.js';
import { saveState, state } from '../state/store.js';
import { calculatorResultHtml } from '../ui/calculator.js';
import { keepTypedPrice } from '../ui/agreed-price.js';
import { setWizardValue } from '../ui/driver-wizard.js';
import { setOnboardingValue } from '../ui/onboarding.js';
import { tripImpactHtml } from '../ui/parts.js';
import { updateSearch } from '../ui/quick-sheet.js';
import { draftOf } from '../ui/drafts.js';
import { tripListHtml } from '../ui/trip-list.js';
import { updateFuelForm } from '../views/fuel-form.js';
import { updateTripForm } from '../views/trip-form.js';
import { updatePurchase } from '../views/purchase.js';
import { updateRouteFields, updateTotals } from '../views/quote-form.js';

document.addEventListener('input', (e) => {
  const t = e.target,
    i = t.id;
  if (t.dataset.ob) {
    if (t.tagName !== 'SELECT') setOnboardingValue(t);
    return;
  }
  if (t.dataset.dw) {
    if (t.value !== '+') setWizardValue(t);
    return;
  }
  if (t.matches('.oth')) {
    const o = customOption(t);
    o.value = o.text = t.value.trim();
    clearFieldError(t);
    if (t.closest('#tf')) updateTripForm(t);
    if (t.closest('#ff')) updateFuelForm(t);
    return;
  }
  if (t.required) clearFieldError(t);
  if (t.closest('#qf')) {
    if (['q-km', 'q-empty', 'q-days'].includes(i)) {
      if (t.value.trim()) t.dataset.hand = 1;
      else delete t.dataset.hand;
      updateRouteFields(i);
    }
    if (i === 'q-rate') keepTypedPrice(t);
    updateTotals();
    return;
  }
  if (i.startsWith('dn-')) {
    t.dataset.hand = 1;
    return;
  }
  if (t.closest('#ff')) return updateFuelForm(t);
  if (t.closest('#tf')) return updateTripForm(t);
  if (t.dataset.tr) {
    findTrip(t.dataset.tr)[t.dataset.k] = ['ded', 'got'].includes(t.dataset.k)
      ? parseNumber(t.value)
      : t.value;
    saveState();
    return;
  }
  if (i.startsWith('by-') && t.tagName === 'INPUT') {
    state.buy = { ...(state.buy || newPurchase()), [i.slice(3)]: t.value.trim() };
    saveState();
    return updatePurchase();
  }
  if (i === 'find') return updateSearch();
  if (i === 'q') {
    state.q = t.value;
    saveState();
    $('#tl').innerHTML = tripListHtml();
  } else if (i === 'tq') {
    const words = searchKey(t.value);
    for (const card of document.querySelectorAll('.cards .card'))
      card.hidden = !searchKey(card.innerText).includes(words);
  } else if (i.startsWith('c-') && t.tagName === 'INPUT') {
    const c = state.calc,
      k = i.slice(2);
    c[k] = parseNumber(t.value);
    if (k === 'km' && c.ret === 'empty') {
      c.empty = c.km;
      $('#c-empty').value = c.km;
    }
    saveState();
    $('#co').innerHTML = calculatorResultHtml();
    $('#ci').innerHTML = tripImpactHtml();
  } else if (i.startsWith('n-') && t.tagName === 'INPUT') {
    state.nt[i.slice(2)] = t.value;
    saveState();
  } else if (t.dataset.d && t.dataset.k) {
    draftOf(t.dataset.d)[t.dataset.k] = t.value;
    saveState();
  } else if (i.startsWith('x-') && t.type !== 'file' && t.tagName === 'INPUT') {
    const D = draftOf('exp');
    D[i.slice(2)] = t.value;
    saveState();
    $('#x-warn').innerHTML = expenseWarningsHtml(D);
  } else if (t.dataset.fix) {
    const k = findVehicle(t.dataset.fix);
    k[t.dataset.k] = parseNumber(t.value);
    saveState();
    $('#fx-' + k.id).innerHTML = money(fixedMonthlyCost(k));
  } else if (t.dataset.b) {
    findTrip(t.dataset.b).bayan = t.value.trim();
    saveState();
  }
});
