/**
 * Ids of what is added to the ledger.
 */
let last = 0;

/** A letter for the kind, then a number that is never given twice on this device, also within one millisecond. */
export const newId = (letter) => letter + (last = Math.max(last + 1, Date.now()));
