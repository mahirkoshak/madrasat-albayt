/**
 * The part of the ledger that is not data but the screen of one tab: the open file, filters, tabs, and what is typed.
 * It is saved with the ledger so that a page comes back as it was, but another tab must not change it.
 */
const SCREEN_KEYS = [
  'sel tk tm kf df dt drv kc cust creq', // whose page
  'filt tf q et dp tg ktab kdays dtab side shopdays carefor', // filters and tabs
  'more rest fold part ty sim xopen xmiss xmore tmore umore pmore dmore', // what is opened
  'draft dw nt buy calc lang as gdriver', // what is typed or tried
].flatMap((names) => names.split(' '));

/** The ledger of another tab, with the screen of this one. */
export function keepScreen(ledger, mine) {
  for (const k of SCREEN_KEYS) {
    if (mine[k] === undefined) delete ledger[k];
    else ledger[k] = mine[k];
  }
  return ledger;
}
