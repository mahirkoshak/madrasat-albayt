/**
 * Short messages at the bottom of the screen.
 */
import { $ } from '../lib/dom.js';
import { escapeHtml } from '../lib/format.js';
import { state } from '../state/store.js';

/** Show a message, optionally with undo. */
export function toast(m, u) {
  const t = $('#toast');
  t.innerHTML = `<div><span>${escapeHtml(m)}</span>${u ? '<button data-act="undo">تراجع</button>' : ''}</div>`;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.innerHTML = ''), 6000);
}

/** Ask before erasing everything. */
export const confirmToast = (m, a) => {
  const t = $('#toast');
  t.innerHTML = /* HTML */ `<div>
    <span>${escapeHtml(m)}</span><button data-act="${a}" data-v="sure">نعم، امسح</button>
  </div>`;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => (t.innerHTML = ''), 9000);
};

/** The ledger holds real data, not the demo. */
export const hasOwnData = () => !state.demo && (state.trucks.length || state.ob?.step > 1);
