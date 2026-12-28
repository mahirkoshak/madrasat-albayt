/**
 * Draws the current view: its menus, its page, and what the page needs after it is there.
 */
import { COMPANY_NAME, NAV_SECTIONS, PARENT_VIEW } from '../config/constants.js';
import { FEATURES } from '../config/features.js';
import { isOn, isViewOn } from '../domain/features.js';
import { can, currentUser, homeView } from '../domain/access.js';
import { PERMISSIONS, ROLES } from '../config/access.js';
import { ownPage } from '../lib/own-page.js';
import { $ } from '../lib/dom.js';
import { escapeHtml } from '../lib/format.js';
import { iconSvg } from '../lib/phone.js';
import { loadThumbnails } from '../lib/pictures.js';
import { emptyOnboarding } from '../state/seed.js';
import { currentView, setCurrentView, state } from '../state/store.js';
import { notePlace, syncPlace } from './history.js';
import { brokenPageHtml } from './recovery.js';
import { placeMapLabels } from './map.js';
import { setupSignaturePad } from './signature-pad.js';
import { connectStage } from './stage.js';
import { views } from '../views/index.js';

/** Open a view. It is drawn when this returns, so the caller can go on to a field in it. */
export function navigate(v) {
  if (ownPage) v = ownPage;
  else if (!isViewOn(v)) v = homeView();
  setCurrentView(v);
  notePlace();
  render();
  scrollTo(0, 0);
}

/** The page, or an apology in its place when it cannot be drawn. One broken page must not take the others with it. */
function pageHtml() {
  try {
    return views[currentView]();
  } catch (error) {
    console.error(error);
    return brokenPageHtml();
  }
}

/** Main menu and the tabs of its open section. */
function renderMenus() {
  const at =
      currentView === 'add'
        ? state.nt?.mode === 'm'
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

/** An address can name a form that nobody opened, a page that is switched off, or a ledger without trucks. */
function settleView() {
  if (currentView === 'add' && !state.nt) setCurrentView('truck');
  if (currentView === 'dw' && !state.dw) setCurrentView('drivers');
  if (!state.trucks.length && currentView !== 'add') setCurrentView('start');
  if (currentView === 'start' && !state.ob) {
    if (state.trucks.length) setCurrentView('fleet');
    else state.ob = emptyOnboarding();
  }
  if (!ownPage && !isViewOn(currentView)) setCurrentView(homeView());
}

/** Draw the page from the state. */
export function render() {
  settleView();
  for (const k of Object.keys(FEATURES)) document.body.classList.toggle('off-' + k, !isOn(k));
  for (const k of Object.keys(PERMISSIONS)) document.body.classList.toggle('no-' + k, !ownPage && !can(k));
  document.body.classList.toggle('ob', currentView === 'start' || currentView === 'dw');
  const as = !ownPage && currentUser();
  $('#demo').innerHTML = as
    ? `<div class="in"><span>ترى البرنامج مثل ${escapeHtml(as.name)}، ${ROLES[as.role][0]}</span><button data-act="useas" data-v="">رجوع إلى المالك</button></div>`
    : state.demo && currentView !== 'start' && currentView !== 'dw'
      ? '<div class="in"><span>هذه بيانات تجريبية</span><button data-act="fresh">ابدأ ببياناتك</button></div>'
      : '';
  $('#hs').textContent = COMPANY_NAME;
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
  $('#app').innerHTML = pageHtml();
  if (isNewPage) scrollTo(0, 0); // a page starts at its top, a change on the same page keeps the place
  connectStage();
  placeMapLabels();
  loadThumbnails();
  const c = $('#sig');
  if (c) setupSignaturePad(c);
  syncPlace();
}
