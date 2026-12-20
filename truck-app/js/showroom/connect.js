/**
 * Connects the 3D showroom and the sounds to the page. Both are optional: the app works without them.
 */
import { actions } from '../actions/index.js';
import { PART_DEFS } from '../config/vehicles.js';
import { findTrailer, findTruck } from '../domain/fleet.js';
import { partsOf } from '../domain/parts.js';
import { $ } from '../lib/dom.js';
import { currentView, saveState, state } from '../state/store.js';
import { updateEngineButton } from '../ui/render.js';

const hornButton = (event) => event.target.closest?.('#horn');

/** The horn sounds while the button is held; a keyboard press gives one short blast. */
function connectHorn() {
  let held = false;
  let soundStarted = false;
  const press = (event) => {
    const button = hornButton(event);
    if (!button || event.button) return;
    held = true;
    window.Snd.hornOn();
    soundStarted = window.Snd.live();
    button.classList.add('on');
    try {
      button.setPointerCapture(event.pointerId);
    } catch {}
  };
  const release = () => {
    if (!held) return;
    held = false;
    $('#horn')?.classList.remove('on');
    window.Snd.hornOff();
  };
  document.addEventListener('pointerdown', press);
  document.addEventListener('pointerup', release);
  document.addEventListener('pointercancel', release);
  addEventListener('blur', release);
  document.addEventListener('contextmenu', (event) => {
    if (hornButton(event)) event.preventDefault();
  });
  document.addEventListener('click', (event) => {
    if (!hornButton(event) || (soundStarted && event.detail)) return;
    soundStarted = true;
    window.Snd.hornOn();
    setTimeout(() => window.Snd.hornOff(), 650);
  });
}

/** Engine sound, headlights and the engine button stay in step. */
function connectEngine() {
  window.Snd.onstop = () => {
    window.Rig?.lights(0);
    updateEngineButton();
  };
  window.Snd.onlate = () => window.Rig?.lights(1);
}

/** Tapping a spot on the truck opens its most urgent part; tapping it again closes it. */
function openPartAt(spot) {
  if (currentView !== 'truck' && currentView !== 'trailer') return;
  const truck = findTruck(state.tk) || state.trucks[0];
  const parts =
    currentView === 'truck'
      ? partsOf(truck, findTrailer(truck.trailer))
      : partsOf(findTrailer(state.tm) || state.trailers[0]);
  const part = parts.find((p) => PART_DEFS[p.k][3] === spot);
  if (part) actions.pick(state.part && PART_DEFS[state.part][3] === spot ? '' : part.k);
}

/** Hide the "drag to turn" tip after the first touch. */
function dismissTipOnTouch() {
  document.addEventListener('pointermove', (event) => {
    if (state.tip || event.pointerType !== 'touch' || !event.target.closest?.('.stage canvas')) return;
    state.tip = 1;
    saveState();
    setTimeout(() => $('.tip')?.remove(), 1500);
  });
}

export function connectShowroom() {
  if (window.Snd) {
    connectEngine();
    connectHorn();
  }
  if (window.Rig) {
    window.Rig.onspin((on) => $('#spin')?.setAttribute('aria-pressed', on));
    window.Rig.onzoom((zoomed) => {
      const reset = $('#zr');
      if (reset) reset.hidden = !zoomed;
    });
    window.Rig.onpick(openPartAt);
  }
  dismissTipOnTouch();
}
