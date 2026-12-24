/**
 * Papers that were renewed in reality but not completed here yet. `x.renew[key]` = { old, at }: `old` is the old date.
 * While the stored date is still the old one, the paper counts as renewed with an unknown date.
 */
import { DRIVER_DOCS, VEHICLE_DOCS } from '../config/constants.js';
import { state } from '../state/store.js';

const isDriver = (x) => x.id[0] === 'd';

/** A truck, trailer or driver by id. */
export const paperOwner = (id) =>
  [...state.trucks, ...state.trailers, ...state.drivers].find((x) => x.id === id);

export const paperLabel = (x, key) =>
  isDriver(x) ? DRIVER_DOCS[key][0] : VEHICLE_DOCS.find(([k]) => k === key)[1];

export const paperDate = (x, key) => (isDriver(x) ? x.docs?.[key]?.exp : x.docs?.[key]) || 0;
export const paperPicture = (x, key) => (isDriver(x) ? x.docs?.[key]?.pic : x.files?.[key]?.pic) || '';

/** Renewed, and the new date was not written yet. */
export const awaitsDate = (x, key) => !!x.renew?.[key] && x.renew[key].old === paperDate(x, key);

function setPicture(x, key, pic) {
  if (isDriver(x)) ((x.docs ??= {})[key] ??= {}).pic = pic;
  else (x.files ??= {})[key] = { pic };
}

/** Record a renewal with what is known of it. What is missing stays in the list of things to do. */
export function renewPaper(x, key, { date = 0, pic = '' } = {}) {
  const old = x.renew?.[key]?.old ?? paperDate(x, key);
  if (date) {
    if (isDriver(x)) ((x.docs ??= {})[key] ??= {}).exp = date;
    else (x.docs ??= {})[key] = date;
  }
  if (pic) setPicture(x, key, pic);
  (x.renew ??= {})[key] = { old, at: Date.now(), ...(pic || x.renew?.[key]?.pic ? { pic: 1 } : {}) };
  if (paperDate(x, key) !== old && x.renew[key].pic) forgetRenewal(x, key);
}

/** Nothing more is expected for this paper. */
export function forgetRenewal(x, key) {
  if (x.renew) delete x.renew[key];
}

/** Add a picture to a paper that is recorded already. */
export function attachPaper(x, key, pic) {
  setPicture(x, key, pic);
  if (!x.renew?.[key]) return;
  x.renew[key].pic = 1;
  if (!awaitsDate(x, key)) forgetRenewal(x, key);
}

/** [{ x, key, needsDate }] of everything that still waits for its date or its picture. */
export const openRenewals = () =>
  [...state.trucks, ...state.trailers, ...state.drivers.filter((d) => !d.gone)].flatMap((x) =>
    Object.keys(x.renew || {}).map((key) => ({ x, key, needsDate: awaitsDate(x, key) })),
  );
