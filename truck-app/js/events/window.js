/**
 * What comes from outside the page: size, address, Back and Forward, export, and the same ledger in another tab.
 */
import { STORAGE_KEY } from '../config/constants.js';
import { findVehicle } from '../domain/fleet.js';
import { $ } from '../lib/dom.js';
import { formatDate } from '../lib/format.js';
import { ownPage } from '../lib/own-page.js';
import { migrate } from '../state/migrate.js';
import { createDemo } from '../state/seed.js';
import { keepScreen } from '../state/screen.js';
import { takeTestPhone, withTestPhone } from '../state/test-phone.js';
import { currentView, saveState, setCurrentView, setState, state } from '../state/store.js';
import { openPlace, syncPlace } from '../ui/history.js';
import { placeMapLabels } from '../ui/map.js';
import { render } from '../ui/render.js';
import { views } from '../views/index.js';

history.scrollRestoration = 'manual'; // a new page starts at its top; ui/history.js brings back the height of an old one

addEventListener('resize', () => placeMapLabels());

document.fonts?.ready.then(() => state && placeMapLabels());

addEventListener('popstate', (e) => {
  if (e.state?.view && state) openPlace(e.state, render);
});

// An address that was typed, or a bookmark. The app's own steps carry a place, see ui/history.js
addEventListener('hashchange', () => {
  if (history.state?.view || !state) return;
  // A link with a test number, opened while the page is already open
  if (takeTestPhone()) {
    setState(withTestPhone(state.demo || state.trucks.length ? state : createDemo()));
    saveState();
    if (currentView === 'start') setCurrentView('fleet');
  }
  const view = location.hash.slice(1);
  if (!ownPage && views[view]) setCurrentView(view);
  render();
  syncPlace();
});

addEventListener('claude:export', (e) => {
  if ($('#elist'))
    e.detail.setRows(
      '#elist',
      state.exps.map((x) => ({
        التاريخ: formatDate(x.at),
        'الشاحنة أو المقطورة': findVehicle(x.truck)?.name,
        الرحلة: x.trip,
        النوع: x.kind,
        المبلغ: x.amount,
        الفاتورة: x.photo ? 'موجودة' : 'ناقصة',
      })),
    );
});

/** Forms that are read only when they are saved. Drawing the page again would empty them. */
const OPEN_FORM = '#qf, #tf, #ff';

// The same ledger open in another tab, for example the driver's page beside the office
addEventListener('storage', (e) => {
  if (e.key !== STORAGE_KEY || !e.newValue || !state) return;
  let ledger;
  try {
    ledger = withTestPhone(migrate(JSON.parse(e.newValue)));
  } catch (error) {
    return console.error(error); // this tab goes on with what it has
  }
  setState(keepScreen(ledger, state));
  document.querySelector('#sure')?.close(); // its question was about the older data
  if (!$(OPEN_FORM)) render();
});
