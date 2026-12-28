/**
 * Clicks: every button has data-act, the name of an action in js/actions, and optionally data-v, its argument.
 */
import { actions } from '../actions/index.js';
import { canDo } from '../domain/access.js';
import { ownPage } from '../lib/own-page.js';
import { SHEET_ACTIONS } from '../actions/quick.js';
import { markSent } from '../actions/trips.js';
import { $ } from '../lib/dom.js';
import { saveState, state } from '../state/store.js';
import { openPicture } from '../ui/picture-dialog.js';
import { closeSheet } from '../ui/quick-sheet.js';
import { render } from '../ui/render.js';
import { toast } from '../ui/toast.js';

document.addEventListener(
  'toggle',
  (e) => {
    if (e.target.matches?.('.rest') && state) {
      state.rest = e.target.open;
      saveState();
    }
    const k = e.target.dataset?.more;
    if (k && state) {
      const before = !!state.more?.[k];
      (state.more ??= {})[k] = e.target.open;
      saveState();
      if (k === 'dcmp' && e.target.open && !before) render(); // the comparison is slow, so it is made on demand
    }
  },
  true,
);

document.addEventListener('click', (e) => {
  const page = e.target.closest('a[href^="#"]:not([data-act])');
  if (page && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    // Opens the section from its start, also when one of its trips is open now
    e.preventDefault();
    state.part = '';
    return actions.view(page.hash.slice(1));
  }
  const T = e.target.closest('a[data-tel]');
  if (T)
    navigator.clipboard?.writeText(T.dataset.tel).then(
      () => toast('نُسخ الرقم أيضًا إذا لم يفتح الاتصال'),
      () => {},
    );
  const quote = e.target.closest('a[data-sent]');
  if (quote) setTimeout(() => markSent(quote.dataset.sent)); // after the link itself has opened
  const plainLink = e.target.closest('a[href]:not([data-act])'),
    act = e.target.closest('[data-act]'),
    b = plainLink && act?.contains(plainLink) ? null : act; // a phone link inside a pressable card is only a phone link
  if (b?.matches('a')) e.preventDefault();
  if (b) {
    if (b.closest('#sheet') && !SHEET_ACTIONS.includes(b.dataset.act)) closeSheet();
    if (!ownPage && !canDo(b.dataset.act)) return toast('ليست من صلاحياتك');
    actions[b.dataset.act]?.(b.dataset.v);
  } else if (e.target.matches('.ph img')) openPicture(e.target.src, e.target.alt);
  else if (e.target.id === 'sheet') closeSheet(); // outside the sheet
});

document.addEventListener('keydown', (e) => {
  if (e.target.id === 'ask-t' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $('#askf').requestSubmit();
  }
});
