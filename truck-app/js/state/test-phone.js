/**
 * Trying the call and WhatsApp buttons with a real number in the demo.
 * The number comes in the link after #, as in #demo&tel=05xxxxxxxx. That part is never sent to the web host,
 * and the number is kept only in this browser. It must not be written in the source files: they are public.
 */
import { normalizePhone } from '../lib/phone.js';

const TEST_PHONE_KEY = 'truck-test-phone';

let testPhone = '';

/** Take the number out of the address and remember it. Returns true when the link had one. */
export function takeTestPhone() {
  const parts = location.hash.slice(1).split('&'),
    tel = normalizePhone(parts.find((x) => x.startsWith('tel='))?.slice(4));
  if (!tel) return false;
  const rest = parts.filter((x) => !x.startsWith('tel=')).join('&');
  history.replaceState(null, '', location.pathname + location.search + (rest ? '#' + rest : ''));
  rememberTestPhone(tel);
  return true;
}

/** Keep the number in this browser. Also kept in memory, for browsers that block storage. */
export function rememberTestPhone(v) {
  testPhone = normalizePhone(v);
  try {
    localStorage.setItem(TEST_PHONE_KEY, testPhone);
  } catch {
    // the number still works until the page closes
  }
}

function rememberedPhone() {
  try {
    return localStorage.getItem(TEST_PHONE_KEY) || testPhone;
  } catch {
    return testPhone; // storage is blocked
  }
}

/** Put the remembered number on the made-up people of a ledger. Real numbers are left alone. */
export function withTestPhone(ledger) {
  const phone = rememberedPhone();
  if (!phone) return ledger;
  const madeUp = (x) => ledger.demo || x.fake;
  for (const x of [...ledger.drivers, ...ledger.clients, ledger.cfg, ledger.cfg.manager]
    .filter(Boolean)
    .filter(madeUp)) {
    x.phone = phone;
    x.fake = 0;
    if (x.sos) x.sos = phone;
    for (const person of x.contacts || []) Object.assign(person, { phone, fake: 0 });
  }
  for (const r of ledger.trips) if (ledger.demo && r.ext) r.ext.phone = phone;
  return ledger;
}
