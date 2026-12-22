/**
 * Resize, address changes and export.
 */
import { STORAGE_KEY } from '../config/constants.js';
import { findVehicle } from '../domain/fleet.js';
import { $ } from '../lib/dom.js';
import { formatDate } from '../lib/format.js';
import { migrate } from '../state/migrate.js';
import { createDemo } from '../state/seed.js';
import { takeTestPhone, withTestPhone } from '../state/test-phone.js';
import { currentView, saveState, setCurrentView, setState, state } from '../state/store.js';
import { placeMapLabels } from '../ui/map.js';
import { render } from '../ui/render.js';
import { views } from '../views/index.js';

history.scrollRestoration = 'manual'; // every page starts at its top, also with the browser's back button

addEventListener('resize', () => placeMapLabels());

document.fonts?.ready.then(() => state && placeMapLabels());

addEventListener('hashchange', () => {
  // A link with a test number, opened while the page is already open
  if (takeTestPhone()) {
    setState(withTestPhone(state.demo || state.trucks.length ? state : createDemo()));
    saveState();
    if (currentView === 'start') setCurrentView('fleet');
    render();
  }
  const v = location.hash.slice(1);
  if ((views[v] && v !== currentView) || (views[v] && !$('#qf'))) {
    setCurrentView(v);
    render();
  }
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

// The same ledger open in another tab, for example the driver's page beside the office
addEventListener('storage', (e) => {
  if (e.key !== STORAGE_KEY || !e.newValue) return;
  setState(withTestPhone(migrate(JSON.parse(e.newValue))));
  if (!$('#qf')) render(); // an open quote form would lose what was typed
});
