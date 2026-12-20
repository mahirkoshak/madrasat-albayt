/**
 * Clicks: every button has data-act, the name of an action in js/actions, and optionally data-v, its argument.
 */
import { actions } from '../actions/index.js';
import { $ } from '../lib/dom.js';
import { saveState, state } from '../state/store.js';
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
      (state.more ??= {})[k] = e.target.open;
      saveState();
    }
  },
  true,
);

document.addEventListener('click', (e) => {
  if (e.target.closest('#nav a,#sub a')) {
    state.part = '';
    saveState();
  }
  const T = e.target.closest('a[data-tel]');
  if (T)
    navigator.clipboard?.writeText(T.dataset.tel).then(
      () => toast('نُسخ الرقم أيضًا إذا لم يفتح الاتصال'),
      () => {},
    );
  const b = e.target.closest('[data-act]');
  if (b?.matches('a')) e.preventDefault();
  if (b) actions[b.dataset.act](b.dataset.v);
});

document.addEventListener('keydown', (e) => {
  if (e.target.id === 'ask-t' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
    e.preventDefault();
    $('#askf').requestSubmit();
  }
});
