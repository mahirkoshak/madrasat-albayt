/**
 * Actions: Driver files and wizard. Each key is the data-act of a button.
 */
import { askManager } from '../ui/requests.js';
import { custodyOf } from '../domain/custody.js';
import { findDriver, truckOfDriver } from '../domain/drivers.js';
import { isOn } from '../domain/features.js';
import { activeTrip } from '../domain/trips.js';
import { $, fieldHtml } from '../lib/dom.js';
import { moneyText, parseNumber } from '../lib/format.js';
import { normalizePhone, PHONE_HELP, tidyPhone } from '../lib/phone.js';
import { pictureStore } from '../lib/pictures.js';
import { commit, currentView, saveState, setCurrentView, state } from '../state/store.js';
import { rememberTestPhone, withTestPhone } from '../state/test-phone.js';
import { openDriverWizard, rejectInvalidWizard } from '../ui/driver-wizard.js';
import { openPicture } from '../ui/picture-dialog.js';
import { notePlace } from '../ui/history.js';
import { navigate, render } from '../ui/render.js';
import { toast } from '../ui/toast.js';
import { ask } from '../ui/confirm.js';

/** Money that is still between him and the company, before he leaves. */
function custodyNote(id) {
  const { balance } = custodyOf(id);
  if (!isOn('cash') || !balance) return '';
  return balance > 0
    ? ` معه عهدة ${moneyText(balance)} لم يُعدها.`
    : ` له ${moneyText(-balance)} صرفها من جيبه.`;
}

export const driversActions = {
  dmore(v) {
    state.dmore = v;
    saveState();
    render();
  },
  dexp(v) {
    const r = activeTrip(v);
    state.draft.exp = {
      truck: r?.truck || state.trucks[0].id,
      trip: '',
      driver: v,
      kind: r ? 'مصاريف سواق' : 'غرامة',
      amount: '',
      liters: '',
      note: '',
      photo: '',
    };
    saveState();
    navigate('costs');
  },
  /** Tabs of the driver's file, and of his own screen. */
  dtab(v) {
    state.dtab = v;
    saveState();
    render();
    if (currentView === 'driver') scrollTo(0, 0);
  },
  dfile(v) {
    [state.df, state.dtab = 'trips'] = v.split(':');
    saveState();
    navigate('dfile');
  },
  dwedit(v) {
    const [id, n] = v.split(':');
    openDriverWizard(id, n);
  },
  dwgo(v) {
    if (+v > state.dw.step && rejectInvalidWizard()) return;
    state.dw.step = +v;
    saveState();
    notePlace();
    render();
    scrollTo(0, 0);
  },
  dwx() {
    const id = state.dw.id;
    commit('لم تُحفظ التعديلات', () => {
      state.dw = null;
      state.df = id;
      setCurrentView(id ? 'dfile' : 'drivers');
    });
  },
  dwok() {
    if (rejectInvalidWizard()) return;
    const { id, d: x } = state.dw,
      at = (v) => {
        const t = +new Date(v + 'T12:00');
        return v && t ? t : 0;
      };
    commit(id ? 'حُفظ ملف السواق' : 'أُضيف ' + x.name.trim(), () => {
      let d = findDriver(id);
      if (!d) {
        d = {
          id: 'd' + (Math.max(0, ...state.drivers.map((q) => +q.id.slice(1))) + 1),
          since: Date.now(),
          added: Date.now(),
        };
        state.drivers.push(d);
      }
      if (d.phone !== x.phone) d.fake = 0;
      Object.assign(d, {
        name: x.name.trim(),
        phone: tidyPhone(x.phone),
        lang: x.lang,
        sos: tidyPhone(x.sos),
        salary: parseNumber(x.salary),
        start: at(x.start),
        end: at(x.end),
        note: x.note.trim(),
        docs: Object.fromEntries(
          Object.entries(x.docs).map(([k, q]) => [
            k,
            {
              no: q.no.trim(),
              exp: at(q.exp),
              pic: q.pic,
            },
          ]),
        ),
      });
      if (!id || !activeTrip(id)) d.city = x.city;
      state.df = d.id;
      state.dtab = 'doc';
      state.dw = null;
      setCurrentView('dfile');
    });
    scrollTo(0, 0);
  },
  dwnop(v) {
    state.dw.d.docs[v].pic = '';
    saveState();
    render();
  },
  /** The person in charge of the trucks. From a button of a truck the page stays as it is. */
  manager(v) {
    askManager(v ? undefined : render);
  },
  faketel() {
    const d = document.createElement('dialog');
    d.className = 'ask-phone';
    d.innerHTML = /* HTML */ `<h2>رقم تجريبي</h2>
      <p>اكتب رقمك لتجربة أزرار الاتصال والواتساب. يُحفظ في هذا المتصفح فقط.</p>
      ${fieldHtml('tp', 'رقم الجوال', '', 'inputmode="tel" dir="ltr" autocomplete="tel" placeholder="05xxxxxxxx"')}
      <p id="tp-err" class="bad" role="alert"></p>
      <div class="row" style="margin-top:14px">
        <button class="go" data-act="testphone">استخدام الرقم</button
        ><button data-act="closedialog">إغلاق</button>
      </div>`;
    d.addEventListener('close', () => d.remove());
    document.body.append(d);
    d.showModal();
  },
  closedialog() {
    document.querySelector('dialog[open]')?.close();
  },
  testphone() {
    const v = $('#tp').value;
    if (!normalizePhone(v)) {
      $('#tp-err').textContent = PHONE_HELP;
      return $('#tp').focus();
    }
    rememberTestPhone(v);
    document.querySelector('dialog[open]')?.close();
    commit('أزرار الاتصال والواتساب تستخدم رقمك الآن', () => withTestPhone(state));
  },
  zoom(k) {
    pictureStore.get(k).then((v) => v && openPicture(v, 'صورة الوثيقة'));
  },
  leave(v) {
    const d = findDriver(v);
    if (activeTrip(v)) return toast('لديه رحلة الآن');
    ask(
      {
        title: `إزالة ${d.name} من القائمة؟`,
        note: `تبقى رحلاته السابقة محفوظة.${custodyNote(v)}`,
        yes: 'نعم، أزله',
        danger: true,
      },
      () =>
        commit(d.name + ' أُزيل من القائمة، ورحلاته السابقة محفوظة', () => {
          const h = truckOfDriver(d);
          if (h) h.driver = '';
          d.gone = true;
          setCurrentView('drivers');
        }),
    );
  },
};
