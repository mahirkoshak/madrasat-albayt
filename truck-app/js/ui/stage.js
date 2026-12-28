/**
 * The place of the 3D showroom on a page: what it must show, and its engine button.
 */
import { PART_DEFS, TRAILER_KINDS } from '../config/vehicles.js';
import { findTrailer, findTruck, plateOf } from '../domain/fleet.js';
import { $ } from '../lib/dom.js';
import { currentView, state } from '../state/store.js';

/** The truck, or the page, that the 3D view showed last. */
let shown = '';

/** Give the 3D view its place on this page, or stop it when the page has none. */
export function connectStage() {
  const on = !!$('#stage'),
    id = currentView === 'truck' ? state.tk : currentView;
  if (id !== shown) {
    stopEngine();
    updateEngineButton();
    shown = id;
  }
  window.Rig?.[on ? 'mount' : 'stop'](on ? showroomInfo() : 0);
  if (on && currentView !== 'trailer') window.Snd?.load();
}

/** What the 3D showroom must show. */
function showroomInfo() {
  const b = {
      host: $('#stage'),
      loaded: false,
      paint: '#f2f3f5',
      head: true,
      sel: state.part ? PART_DEFS[state.part][3] : '',
    },
    T = (m) => ({
      kind: m ? TRAILER_KINDS[m.type] || 'flat' : 'none',
      tpaint: m?.paint || '#f2f3f5',
      tplate: m?.id && plateOf(m),
    });
  if (currentView === 'add') {
    const n = state.nt;
    return n.mode === 'm'
      ? {
          ...b,
          ...T(n),
          tplate: undefined,
          head: false,
          sel: '',
        }
      : {
          ...b,
          ...T(findTrailer(n.trailer)),
          make: n.make,
          paint: n.paint,
          plate: n.plate,
          tplate: n.plate,
          sel: '',
        };
  }
  if (currentView === 'trailer')
    return {
      ...b,
      ...T(findTrailer(state.tm) || state.trailers[0]),
      head: false,
    };
  const t = findTruck(state.tk) || state.trucks[0];
  return {
    ...b,
    ...T(findTrailer(t.trailer)),
    make: t.make,
    paint: t.paint,
    plate: t.plate,
  };
}

/** Sync the engine button with the sound. */
export const updateEngineButton = () => {
  const b = $('#eng'),
    o = !!window.Snd?.on();
  if (b) {
    b.setAttribute('aria-pressed', o);
    b.querySelector('.tx').textContent = o ? 'إطفاء' : 'تشغيل';
  }
};

/** Stop sound and lights. */
export function stopEngine() {
  if (window.Snd?.on()) {
    window.Snd.stop(1);
    window.Rig?.lights(0);
  }
  window.Snd?.hornOff();
}

/** Bring the 3D view on screen. */
export const scrollToShowroom = () => {
  if (state.fold && !$('#stage'))
    return $('.pnl')?.scrollIntoView({
      block: 'center',
    });
  const b = $('#stage')?.getBoundingClientRect();
  if (b && (b.top < 60 || b.bottom > innerHeight + 60))
    $('#stage').scrollIntoView({
      block: 'start',
      behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth',
    });
};
