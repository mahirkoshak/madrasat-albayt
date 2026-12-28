/**
 * The browser's history, so that the Back button of a phone returns to what was open before, at the same height.
 * One entry is a place: { view, file, step, form, y, deep, from }. `file` is the part of the state that says whose
 * page it is, `form` marks a form that lies over a page, `y` is how far down the page was, `deep` counts the entries
 * of the app before this one, and `from` is the place before it.
 */
import { ownPage } from '../lib/own-page.js';
import { currentView, saveState, setCurrentView, state } from '../state/store.js';

/** View → what of the state decides whose page it is. */
const FILE = {
  trips: ['sel'],
  truck: ['tk'],
  trailer: ['tm'],
  client: ['kf'],
  dfile: ['df'],
  customer: ['cust', 'creq'],
};
/** View → the wizard whose step is a place of its own. */
const WIZARD = { start: 'ob', dw: 'dw' };

/** The place that is open now, also after the browser has moved to another one. */
let here = null;

const address = () => (ownPage ? location.pathname + location.search : '#' + currentView);
const keyOf = (place) => JSON.stringify([place.view, place.file || {}, place.step || 0, place.form || '']);

const placeNow = (form = '') => ({
  view: currentView,
  file: Object.fromEntries((FILE[currentView] || []).map((k) => [k, state[k] || ''])),
  step: state[WIZARD[currentView]]?.step || 0,
  form,
});

function replace(place) {
  here = place;
  history.replaceState(place, '', address());
}

/** Call when a page, a file, a step or a form was opened, before it is drawn. What is saved from a form takes its place. */
export function notePlace(form) {
  const now = placeNow(form),
    last = history.state;
  if (!last?.view) return replace({ ...now, deep: here ? here.deep + 1 : 0 });
  if (keyOf(last) === keyOf(now)) return;
  if (last.form) return replace({ ...now, deep: last.deep, from: last.from });
  history.replaceState({ ...last, y: scrollY }, '');
  here = { ...now, deep: last.deep + 1, from: keyOf(last) };
  history.pushState(here, '', address());
}

/** Call after drawing: the page may have changed by itself, for example when its feature was turned off. */
export function syncPlace() {
  const last = history.state;
  if (last?.view !== currentView)
    replace({ ...placeNow(), deep: last?.deep ?? (here ? here.deep + 1 : 0), from: last?.from });
}

/** Go back to the page a form lies over. Returns false when there is none. */
export function leaveForm() {
  const { form, deep } = history.state || {};
  if (!form || !deep) return false;
  history.back();
  return true;
}

/** Go up to a page: with Back when it is the one before, which also keeps its height. Returns false when it is not. */
export function goUp(view, file) {
  if (!history.state?.from || history.state.from !== keyOf({ view, file })) return false;
  history.back();
  return true;
}

/** Back or Forward: open that place. draw() draws the page. */
export function openPlace(place, draw) {
  const goingBack = here && place.deep < here.deep;
  // After saving, the page and the form it came from are the same place; one press of Back is enough for both
  if (goingBack && place.deep > 0 && keyOf(place) === keyOf(here)) {
    here = place;
    return history.back();
  }
  here = place;
  for (const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  setCurrentView(place.view);
  Object.assign(state, place.file);
  // A wizard goes back this way, never on: its own button checks what was typed
  const wizard = state[WIZARD[place.view]];
  if (wizard && place.step < wizard.step) wizard.step = place.step;
  saveState();
  draw();
  scrollTo(0, place.y || 0);
}
