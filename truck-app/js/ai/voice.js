/**
 * Speech to text for questions.
 */
import { dictation } from './client.js';
import { $ } from '../lib/dom.js';
import { toast } from '../ui/toast.js';

/** The microphone is on. */
export let isListening = 0;

/** Unsubscribe functions. */
export let stopListeners = [];

/** Start or stop listening. */
export function toggleDictation() {
  const b = $('#mic'),
    t = $('#ask-t');
  if (!dictation || !b) return;
  if (isListening) {
    dictation.stop();
    return;
  }
  let base = t.value ? t.value.trim() + ' ' : '';
  const set = (x) => {
      const e = $('#ask-t');
      if (e) e.value = base + x;
    },
    ui = (o) => {
      isListening = o;
      const e = $('#mic');
      if (e) {
        e.setAttribute('aria-pressed', !!o);
        e.textContent = o ? 'أنصت… اضغط للإيقاف' : 'تحدّث';
      }
    };
  stopListeners.forEach((f) => typeof f === 'function' && f());
  stopListeners = [
    dictation.onPartial(({ text }) => set(text)),
    dictation.onFinal(({ text }) => {
      base += text.trim() + ' ';
      set('');
    }),
    dictation.onState(({ state: stateLocal }) => ui(stateLocal === 'idle' ? 0 : 1)),
  ];
  dictation.start().catch((e) => {
    ui(0);
    toast(e?.code === 'not_granted' ? 'لم تسمح باستخدام الميكروفون' : 'تعذّر تشغيل الميكروفون');
  });
}
