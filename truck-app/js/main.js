/**
 * Entry point: loads the saved ledger, connects the showroom and draws the first page.
 */
import './events/errors.js';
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
import { ownPage } from './lib/own-page.js';
import { pictureStore } from './lib/pictures.js';
import { connectShowroom } from './showroom/connect.js';
import { migrate } from './state/migrate.js';
import { createDemo, createEmpty } from './state/seed.js';
import { loadLedger, setAside } from './state/storage.js';
import { takeTestPhone, withTestPhone } from './state/test-phone.js';
import { currentView, saveState, setCurrentView, setState, state } from './state/store.js';
import { setUpInstall } from './ui/install.js';
import { showRecovery } from './ui/recovery.js';
import { render } from './ui/render.js';
import { views } from './views/index.js';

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
    return withTestPhone(migrate(saved, setAside));
  }
  return testing || ownPage || location.hash === '#demo' ? withTestPhone(createDemo()) : createEmpty();
}

/** The view to open: the address, else the one before an update, else home. */
function openingView(previous) {
  if (ownPage) return ownPage;
  const fromAddress = location.hash.slice(1);
  return [fromAddress, previous?.view].find((name) => views[name]) || 'fleet';
}

function start(previous) {
  document.body.classList.toggle('solo', !!ownPage);
  try {
    setState(openLedger(previous));
  } catch (error) {
    console.error(error);
    return showRecovery();
  }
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
