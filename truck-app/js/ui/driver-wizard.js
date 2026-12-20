/**
 * Logic of the driver wizard.
 */
import { DRIVER_DOCS } from '../config/constants.js';
import { findDriver } from '../domain/drivers.js';
import { $ } from '../lib/dom.js';
import { isoDateOrEmpty } from '../lib/format.js';
import { normalizePhone } from '../lib/phone.js';
import { saveState, state } from '../state/store.js';
import { wizardHint } from './driver.js';
import { navigate, render } from './render.js';
import { toast } from './toast.js';

/** Start for a new or existing driver. */
export function openDriverWizard(id, step = 1) {
  const d = findDriver(id) || {};
  state.dw = {
    id: id || '',
    step: +step,
    d: {
      name: d.name || '',
      phone: d.phone || '',
      lang: d.lang || 'ar',
      city: d.city || 'جدة',
      sos: d.sos || '',
      salary: d.salary || '',
      start: isoDateOrEmpty(d.start),
      end: isoDateOrEmpty(d.end),
      note: d.note || '',
      docs: Object.fromEntries(
        Object.keys(DRIVER_DOCS).map((k) => [
          k,
          {
            no: d.docs?.[k]?.no || '',
            exp: isoDateOrEmpty(d.docs?.[k]?.exp),
            pic: d.docs?.[k]?.pic || '',
          },
        ]),
      ),
    },
  };
  saveState();
  navigate('dw');
}

/** Store a wizard input. */
export const setWizardValue = (t) => {
  const a = t.dataset.dw.split('.'),
    o = a.length > 1 ? state.dw.d.docs[a[1]] : state.dw.d;
  o[a[a.length - 1]] = t.value;
  const h = document.getElementById('h-' + t.id);
  if (h) h.textContent = wizardHint(t.dataset.dw, t.value);
  saveState();
};

/** Show the first invalid field; true if there is one. */
export function rejectInvalidWizard() {
  const d = state.dw.d,
    x = !d.name.trim()
      ? ['name', 'اكتب اسم السواق']
      : d.phone.trim() && !normalizePhone(d.phone)
        ? ['phone', 'رقم الجوال غير مكتمل']
        : d.sos.trim() && !normalizePhone(d.sos)
          ? ['sos', 'رقم الطوارئ غير مكتمل']
          : 0;
  if (!x) return 0;
  if (state.dw.step !== 1) {
    state.dw.step = 1;
    saveState();
    render();
  }
  toast(x[1]);
  $('#dw-' + x[0]).focus();
  return 1;
}
