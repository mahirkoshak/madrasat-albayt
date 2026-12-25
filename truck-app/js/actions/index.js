/**
 * Every button action: data-act → function. Add an action to the file of its subject.
 */
import { navigationActions } from './navigation.js';
import { setupActions } from './setup.js';
import { vehiclesActions } from './vehicles.js';
import { showroomActions } from './showroom.js';
import { driversActions } from './drivers.js';
import { tripsActions } from './trips.js';
import { proofActions } from './proof.js';
import { moneyActions } from './money.js';
import { aiActions } from './ai.js';
import { clientsActions } from './clients.js';
import { roadActions } from './road.js';
import { workflowActions } from './workflow.js';
import { quickActions } from './quick.js';
import { purchaseActions } from './purchase.js';
import { backupActions } from './backup.js';
import { officeActions } from './office.js';
export const actions = {
  ...navigationActions,
  ...setupActions,
  ...vehiclesActions,
  ...showroomActions,
  ...driversActions,
  ...tripsActions,
  ...workflowActions,
  ...clientsActions,
  ...roadActions,
  ...proofActions,
  ...moneyActions,
  ...aiActions,
  ...quickActions,
  ...purchaseActions,
  ...backupActions,
  ...officeActions,
};
