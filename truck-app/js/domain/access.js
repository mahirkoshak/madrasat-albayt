/**
 * The person who uses the program, and what he may do.
 * `users[]` {id, name, role, perms} — `perms` is a list of his own, or missing when his role decides.
 * Until there is a server and a sign-in, `state.as` is the person whose view the owner tries.
 */
import { ACTION_PERMISSIONS, PERMISSIONS, ROLES, VIEW_PERMISSIONS } from '../config/access.js';
import { state } from '../state/store.js';

export const findUser = (id) => state?.users?.find((u) => u.id === id);

/** The person whose view is tried now, or undefined for the owner himself. */
export const currentUser = () => findUser(state?.as);

export const permissionsOf = (u) => (u.role === 'owner' ? ROLES.owner[1] : u.perms || ROLES[u.role][1]);

export const can = (permission) => {
  const u = currentUser();
  return !u || permissionsOf(u).includes(permission);
};

export const canView = (view) => !VIEW_PERMISSIONS[view] || VIEW_PERMISSIONS[view].some(can);
export const canDo = (action) => !ACTION_PERMISSIONS[action] || can(ACTION_PERMISSIONS[action]);

/** The first page that a person may open. */
export const homeView = () =>
  ['fleet', 'care', 'costs', 'due', 'drivers', 'money', 'users'].find(canView) || 'nothing';

/** Change one permission of a person. A list that equals his role is not kept, so he follows the role again. */
export function togglePermission(u, permission) {
  const has = new Set(permissionsOf(u));
  has.has(permission) ? has.delete(permission) : has.add(permission);
  const list = Object.keys(PERMISSIONS).filter((k) => has.has(k)),
    role = ROLES[u.role][1];
  if (list.length === role.length && list.every((k) => role.includes(k))) delete u.perms;
  else u.perms = list;
}
