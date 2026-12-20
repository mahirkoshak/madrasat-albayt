/**
 * Trying the call and WhatsApp buttons with a real number in the demo.
 * The number comes in the link after #, as in #demo&tel=05xxxxxxxx. That part is never sent to the web host,
 * and the number is kept only in this browser. It must not be written in the source files: they are public.
 */
import { normalizePhone } from '../lib/phone.js';

const TEST_PHONE_KEY = 'truck-test-phone';

/** Take the number out of the address and remember it. Returns true when the link had one. */
export function takeTestPhone() {
  const parts = location.hash.slice(1).split('&'),
    tel = normalizePhone(parts.find((x) => x.startsWith('tel='))?.slice(4));
  if (!tel) return false;
  const rest = parts.filter((x) => !x.startsWith('tel=')).join('&');
  history.replaceState(null, '', location.pathname + location.search + (rest ? '#' + rest : ''));
  try {
    localStorage.setItem(TEST_PHONE_KEY, tel);
  } catch {
    return false;
  }
  return true;
}

function rememberedPhone() {
  try {
    return localStorage.getItem(TEST_PHONE_KEY);
  } catch {
    return null; // storage is blocked
  }
}

/** Put the remembered number on every person of a demo ledger. Real ledgers are left alone. */
export function withTestPhone(ledger) {
  const phone = rememberedPhone();
  if (!ledger.demo || !phone) return ledger;
  for (const x of [...ledger.drivers, ...ledger.clients, ledger.cfg]) {
    x.phone = phone;
    x.fake = 0;
    if (x.sos) x.sos = phone;
  }
  for (const r of ledger.trips) if (r.ext) r.ext.phone = phone;
  return ledger;
}
