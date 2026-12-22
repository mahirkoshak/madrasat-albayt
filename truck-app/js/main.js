/**
 * Entry point: loads the saved ledger, connects the showroom and draws the first page.
 */
import './events/digits.js';
import './events/cities.js';
import './events/field-helpers.js';
import './events/click.js';
import './events/submit.js';
import './events/input.js';
import './events/change.js';
import './events/plate.js';
import './events/window.js';
import './showroom/showroom.js';
import './showroom/engine-sound.js';
import { initAi } from './ai/client.js';
import { pictureStore } from './lib/pictures.js';
import { connectShowroom } from './showroom/connect.js';
import { migrate } from './state/migrate.js';
import { createDemo, createEmpty } from './state/seed.js';
import { loadLedger } from './state/storage.js';
import { takeTestPhone, withTestPhone } from './state/test-phone.js';
import { currentView, saveState, setCurrentView, setState, state } from './state/store.js';
import { setUpInstall } from './ui/install.js';
import { render } from './ui/render.js';
import { views } from './views/index.js';

/** The driver's and the customer's own links show that page alone: ?as=driver&id=d1, ?as=customer&id=name. */
const ownPage = ['driver', 'customer'].find((x) => x === new URLSearchParams(location.search).get('as'));

/** Whose page this phone opens. The home screen icon has no name in its address, so it is kept here. */
const PERSON_KEY = 'truck-own-page-' + ownPage;

function rememberedPerson() {
  try {
    return localStorage.getItem(PERSON_KEY);
  } catch {
    return null;
  }
}

function rememberPerson(who) {
  try {
    localStorage.setItem(PERSON_KEY, who);
  } catch {
    // the link itself still names him
  }
}

/** The ledger to open: what the page held before an update, else the saved one, else a new one. */
function openLedger(previous) {
  const testing = takeTestPhone(),
    saved = previous?.S || loadLedger();
  if (saved?.trucks && (saved.trucks.length || !testing)) {
    return withTestPhone(migrate(saved));
  }
  return testing || ownPage || location.hash === '#demo' ? withTestPhone(createDemo()) : createEmpty();
}

/** The view to open: the address, else the one before an update, else home. */
function openingView(previous) {
  if (ownPage) return ownPage;
  const fromAddress = location.hash.slice(1);
  const view = [fromAddress, previous?.view].find((name) => views[name]) || 'fleet';
  return view === 'add' && !state.nt ? 'truck' : view;
}

function start(previous) {
  document.body.classList.toggle('solo', !!ownPage);
  setState(openLedger(previous));
  if (state.demo) saveState();
  connectShowroom();
  if (ownPage) {
    const field = ownPage === 'driver' ? 'drv' : 'kc',
      who = new URLSearchParams(location.search).get('id') || rememberedPerson();
    if (who) {
      state[field] = who;
      rememberPerson(who);
    }
  }
  setCurrentView(openingView(previous));
  pictureStore.clean().catch(() => {});
  initAi();
  render();
  setUpInstall(ownPage);
}

// claude.hot keeps the unsaved screen state when a new version of the page loads
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S: state, view: currentView }));
if (hot?.ready) hot.ready(start);
else start(hot?.data);
