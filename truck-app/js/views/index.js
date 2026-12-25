/**
 * Every page: address after # → function that returns its HTML.
 * To add a page, write views/<name>.js, list it here and, if it belongs in the menu, in NAV_SECTIONS.
 */
import { renderHome } from './home.js';
import { renderTruck } from './truck.js';
import { renderAddVehicle } from './add-vehicle.js';
import { renderTrailers } from './trailers.js';
import { renderTrailer } from './trailer.js';
import { renderDrivers } from './drivers.js';
import { renderDriverFile } from './driver-file.js';
import { AI_ENABLED } from '../config/constants.js';
import { renderDriverWizard } from './driver-wizard-view.js';
import { renderMaintenance } from './maintenance.js';
import { renderClient, renderClients } from './clients.js';
import { renderTrips } from './trips.js';
import { renderReceivables } from './receivables.js';
import { renderProfit } from './profit.js';
import { renderExpenses } from './expenses.js';
import { renderFixedCosts } from './fixed-costs.js';
import { renderPriceCalculator } from './price-calculator.js';
import { renderPurchase } from './purchase.js';
import { renderDriverScreen } from './driver-screen.js';
import { renderCustomerScreen } from './customer-screen.js';
import { renderOnboarding } from './onboarding-view.js';
import { renderAsk } from './ask-view.js';
import { renderFeatures } from './features-view.js';
import { renderChangeLog } from './change-log.js';
import { renderFuel } from './fuel.js';
import { renderCustody } from './custody.js';
import { renderWorkshops } from './workshops.js';
import { renderNothing, renderUsers } from './users.js';
export const views = {
  fleet: renderHome,
  truck: renderTruck,
  add: renderAddVehicle,
  trailers: renderTrailers,
  trailer: renderTrailer,
  drivers: renderDrivers,
  dfile: renderDriverFile,
  dw: renderDriverWizard,
  care: renderMaintenance,
  trips: renderTrips,
  clients: renderClients,
  client: renderClient,
  due: renderReceivables,
  money: renderProfit,
  costs: renderExpenses,
  fixed: renderFixedCosts,
  price: renderPriceCalculator,
  buy: renderPurchase,
  driver: renderDriverScreen,
  customer: renderCustomerScreen,
  start: renderOnboarding,
  log: renderChangeLog,
  features: renderFeatures,
  fuel: renderFuel,
  cash: renderCustody,
  shops: renderWorkshops,
  users: renderUsers,
  nothing: renderNothing,
};
if (AI_ENABLED) views.ask = renderAsk;
