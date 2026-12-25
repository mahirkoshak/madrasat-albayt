/**
 * Draws the current view and connects it to the 3D showroom.
 */
import { COMPANY_NAME } from '../config/constants.js';
import { NAV_SECTIONS, PARENT_VIEW } from '../config/constants.js';
import { FEATURES } from '../config/features.js';
import { PART_DEFS, TRAILER_KINDS } from '../config/vehicles.js';
import { findTrailer, findTruck, plateOf } from '../domain/fleet.js';
import { currentStop, proofCode } from '../domain/trips.js';
import { DRIVER_TEXT } from '../i18n/driver-text.js';
import { isOn, isViewOn } from '../domain/features.js';
import { can, currentUser, homeView } from '../domain/access.js';
import { PERMISSIONS, ROLES } from '../config/access.js';
import { ownPage } from '../lib/own-page.js';
import { $ } from '../lib/dom.js';
import { escapeHtml, latinDigits } from '../lib/format.js';
import { iconSvg } from '../lib/phone.js';
import { loadThumbnails } from '../lib/pictures.js';
import { emptyOnboarding } from '../state/seed.js';
import { currentView, saveState, setCurrentView, state } from '../state/store.js';
import { newExpenseDraft } from './expense-draft.js';
import { placeMapLabels } from './map.js';
import { toast } from './toast.js';
import { views } from '../views/index.js';

/** Open a view. It is drawn when this returns, so the caller can go on to a field in it. */
export function navigate(v) {
  if (!isViewOn(v)) v = homeView();
  if (location.hash.slice(1) !== v) history.pushState(null, '', '#' + v);
  setCurrentView(v);
  render();
  scrollTo(0, 0);
}

/** Main menu and the tabs of its open section. */
function renderMenus() {
  const at =
      currentView === 'add'
        ? state.nt.mode === 'm'
          ? 'trailers'
          : 'truck'
        : PARENT_VIEW[currentView] || currentView,
    sections = NAV_SECTIONS.map(([l, v, d]) => [l, v.filter(([k]) => isViewOn(k)), d]),
    open = sections.findIndex((x) => x[1].some((v) => v[0] === at)),
    links = sections
      .filter((x) => x[2] && x[1].length)
      .map(
        ([l, v, d]) =>
          /* HTML */ `<a href="#${v[0][0]}" ${v.some(([k]) => k === at) ? ' aria-current="page"' : ''}
            ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" /></svg>${l}</a
          >`,
      );
  links.splice(
    2,
    0,
    `<button type="button" class="plus" data-act="quick" aria-label="إضافة وبحث">${iconSvg('plus')}<span>جديد</span></button>`,
  );
  $('#nav').innerHTML = links.join('');
  $('#pask').toggleAttribute('aria-current', currentView === 'ask');
  const screens = $('.pv:not(#pask)');
  screens.hidden = !sections[4][1].length;
  screens.href = '#' + (sections[4][1][0]?.[0] || 'fleet');
  screens.toggleAttribute('aria-current', open === 4);
  const tabs = sections[open]?.[1] || [];
  $('#sub').innerHTML =
    tabs.length > 1
      ? `<div class="in">${tabs.map(([k, l]) => `<a href="#${k}"${k === at ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</div>`
      : '';
}

/** Draw the page from the state. */
export function render() {
  if (!state.trucks.length && currentView !== 'add') setCurrentView('start');
  if (currentView === 'start' && !state.ob) {
    if (state.trucks.length) setCurrentView('fleet');
    else state.ob = emptyOnboarding();
  }
  if (!ownPage && !isViewOn(currentView)) {
    setCurrentView(homeView());
    history.replaceState(null, '', '#' + currentView);
  }
  for (const k of Object.keys(FEATURES)) document.body.classList.toggle('off-' + k, !isOn(k));
  for (const k of Object.keys(PERMISSIONS)) document.body.classList.toggle('no-' + k, !ownPage && !can(k));
  if (currentView === 'dw' && !state.dw) setCurrentView('drivers');
  document.body.classList.toggle('ob', currentView === 'start' || currentView === 'dw');
  const as = !ownPage && currentUser();
  $('#demo').innerHTML = as
    ? `<div class="in"><span>ترى البرنامج مثل ${escapeHtml(as.name)}، ${ROLES[as.role][0]}</span><button data-act="useas" data-v="">رجوع إلى المالك</button></div>`
    : state.demo && currentView !== 'start' && currentView !== 'dw'
      ? '<div class="in"><span>هذه بيانات تجريبية</span><button data-act="fresh">ابدأ ببياناتك</button></div>'
      : '';
  $('#hs').innerHTML = state.demo ? 'نموذج تجريبي<span>، الأرقام وهمية</span>' : COMPANY_NAME;
  $('#ftb').innerHTML = !can('admin')
    ? ''
    : '<button data-act="view" data-v="users">الصلاحيات</button><button data-act="view" data-v="features">المميزات</button><button data-act="view" data-v="log">النسخ الاحتياطي والسجل</button>' +
      (state.demo
        ? '<button data-act="reset">إعادة البيانات التجريبية</button>'
        : '<button data-act="reset">عرض البيانات التجريبية</button><button class="no" data-act="fresh">مسح الكل والبدء من جديد</button>');
  renderMenus();
  const page = [currentView, currentView === 'trips' ? state.sel : ''].join(),
    isNewPage = page !== render.page;
  $('#app').classList.toggle('enter', isNewPage); // animate a new page, not every change on it
  render.page = page;
  $('#app').innerHTML = views[currentView]();
  if (isNewPage) scrollTo(0, 0); // a page starts at its top, a change on the same page keeps the place
  {
    const on = !!$('#stage'),
      id = currentView === 'truck' ? state.tk : currentView;
    if (id !== render.id) {
      stopEngine();
      updateEngineButton();
      render.id = id;
    }
    window.Rig?.[on ? 'mount' : 'stop'](on ? showroomInfo() : 0);
    if (on && currentView !== 'trailer') window.Snd?.load();
  }
  placeMapLabels();
  loadThumbnails();
  const c = $('#sig');
  if (c) setupSignaturePad(c);
}

/** What the 3D showroom must show. */
export function showroomInfo() {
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

/** Unsaved form values, kept across renders. */
export const draftOf = (k) =>
  (state.draft[k] ??= k === 'exp' ? newExpenseDraft() : { photos: [], name: '', note: '', sig: '', otp: '' });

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

/** Tell the driver what the proof still needs. */
export function missingProof(r) {
  const k = currentStop(r).key,
    D = draftOf(k),
    A = DRIVER_TEXT[state.lang],
    m = [];
  if (!D.photos.length) m.push(A.m[0]);
  if (D.bad && !D.note.trim()) m.push(A.badn);
  if (!D.name.trim()) m.push(A.m[1]);
  if (!D.sig) m.push(A.m[2]);
  if (latinDigits(D.otp).trim() !== proofCode(k)) m.push(A.m[3]);
  if (m.length) toast(A.miss + m.join(['hi', 'en'].includes(state.lang) ? ', ' : '، '));
  return m.length > 0;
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
