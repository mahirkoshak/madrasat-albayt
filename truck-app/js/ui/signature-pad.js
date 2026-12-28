/**
 * Signing with a finger. The drawing is kept in the draft of its stop.
 */
import { saveState, state } from '../state/store.js';
import { draftOf } from './drafts.js';

/** Drawing area for a signature. */
export function setupSignaturePad(c) {
  const k = c.dataset.d,
    x = c.getContext('2d'),
    w = c.clientWidth,
    h = 150;
  c.width = w * 2;
  c.height = h * 2;
  x.scale(2, 2);
  x.lineWidth = 2.6;
  x.lineCap = x.lineJoin = 'round';
  x.strokeStyle = '#12337a';
  if (state.draft[k]?.sig) {
    const i = new Image();
    i.onload = () => x.drawImage(i, 0, 0, w, h);
    i.src = state.draft[k].sig;
  }
  let on = false;
  const p = (e) => {
    const b = c.getBoundingClientRect();
    return [e.clientX - b.left, e.clientY - b.top];
  };
  c.onpointerdown = (e) => {
    on = true;
    try {
      c.setPointerCapture(e.pointerId);
    } catch {}
    x.beginPath();
    x.moveTo(...p(e));
  };
  c.onpointermove = (e) => {
    if (on) {
      x.lineTo(...p(e));
      x.stroke();
    }
  };
  c.onpointerup = c.onpointercancel = () => {
    if (!on) return;
    on = false;
    draftOf(k).sig = c.toDataURL('image/png');
    saveState();
  };
}
