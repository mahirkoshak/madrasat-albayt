/**
 * Actions: arrival, loading and delivery, by the driver with proof or by the office. Each key is the data-act of a button.
 */
import { finishFromReceipt, finishTrip } from '../domain/finished.js';
import { toName } from '../domain/trip-places.js';
import { readDoneFields } from '../ui/done-fields.js';
import { tripBalance, currentStop, findTrip, lastReport } from '../domain/trips.js';
import { recordArrival, recordDelivered, recordLoaded, undoArrival } from '../domain/workflow.js';
import { DRIVER_TEXT } from '../i18n/driver-text.js';
import { $ } from '../lib/dom.js';
import { formatDateTime } from '../lib/format.js';
import { ownPage } from '../lib/own-page.js';
import { SAMPLE_PHOTO } from '../state/seed.js';
import { commit, saveState, state } from '../state/store.js';
import { ask } from '../ui/confirm.js';
import { draftOf, missingProof } from '../ui/drafts.js';
import { render } from '../ui/render.js';
import { toast } from '../ui/toast.js';

/** Who presses on the driver screen: the driver on his own link, or the office that opened it. */
const recorder = () => (ownPage === 'driver' ? 'driver' : 'office');

const proofOf = (r, D) => ({
  photos: D.photos,
  name: D.name,
  sig: D.sig,
  note: D.note,
  bad: !!D.bad,
  otp: true,
  by: r.driver,
  via: recorder(),
  at: Date.now(),
});

/** Time typed by the office, or 0 after saying what is wrong with it. */
function officeTime(r) {
  const at = +new Date($('#o-at').value),
    now = Date.now(),
    before = lastReport(r);
  if (!at) return (toast('اكتب التاريخ والوقت'), 0);
  if (at > now + 6e4) return (toast('هذا الوقت لم يأتِ بعد'), 0);
  if (before && at < before.at - 6e4)
    return (toast(`الوقت قبل آخر تسجيل: ${before.text}، ${formatDateTime(before.at)}`), 0);
  return Math.min(at, now);
}

export const proofActions = {
  arrive(v) {
    const r = findTrip(v),
      c = currentStop(r),
      A = DRIVER_TEXT[state.lang];
    ask(
      {
        title: `${c.k === 'p' && r.status === 'assigned' ? A.arrL : A.arrived}؟`,
        note: c.place,
        yes: A.sureYes,
        no: A.sureNo,
      },
      () => commit(null, () => recordArrival(r, recorder())),
    );
  },
  sph(v) {
    draftOf(v).photos.push(SAMPLE_PHOTO);
    saveState();
    render();
  },
  clr(v) {
    draftOf(v).sig = '';
    saveState();
    render();
  },
  picked(v) {
    const r = findTrip(v);
    if (missingProof(r)) return;
    const c = currentStop(r),
      D = draftOf(c.key);
    commit('تم الاستلام', () => {
      recordLoaded(r, proofOf(r, D));
      delete state.draft[c.key];
    });
  },
  dropped(v) {
    const r = findTrip(v);
    if (missingProof(r)) return;
    const c = currentStop(r),
      D = draftOf(c.key);
    commit(
      D.bad
        ? 'سُجّل النقص، وظهر تنبيه للمالك'
        : c.o
          ? 'تم التسليم هنا، تابع إلى الموقع التالي'
          : 'تم التسليم، وسيراجع المكتب الإثبات',
      () => {
        recordDelivered(r, proofOf(r, D));
        delete state.draft[c.key];
      },
    );
  },

  // The office records the same steps when the driver told it by phone, or drives for another company

  oarrive(v) {
    const r = findTrip(v),
      c = currentStop(r),
      at = officeTime(r);
    if (!at) return;
    ask({ title: `وصلت الشاحنة إلى ${c.place}؟`, note: formatDateTime(at), yes: 'نعم، وصلت' }, () =>
      commit(`سجّل المكتب الوصول إلى ${c.place}`, () => recordArrival(r, 'office', at)),
    );
  },
  oproof(v) {
    const r = findTrip(v),
      c = currentStop(r),
      loading = c.k === 'p',
      at = officeTime(r),
      name = $('#o-name').value.trim(),
      note = $('#o-note').value.trim(),
      bad = $('#o-bad').checked;
    if (!at) return;
    if (!name) return toast(loading ? 'اكتب اسم من سلّم البضاعة' : 'اكتب اسم المستلم');
    if (bad && !note) return toast('اكتب ما النقص أو التلف');
    ask(
      {
        title: loading ? `حُمّلت البضاعة في ${c.place}؟` : `سُلّمت البضاعة في ${c.place}؟`,
        note: `${name}، ${formatDateTime(at)}. بلا صور ولا توقيع.`,
        yes: loading ? 'نعم، حُمّلت' : 'نعم، سُلّمت',
      },
      () =>
        commit(`سجّل المكتب ${loading ? 'التحميل' : 'التسليم'} في ${c.place}`, () => {
          (loading ? recordLoaded : recordDelivered)(r, {
            photos: [],
            name,
            sig: '',
            note,
            bad,
            by: r.driver,
            via: 'office',
            at,
          });
          delete state.draft[c.key];
        }),
    );
  },
  /** All that is left of the trip, in one form. */
  finish(v) {
    const r = findTrip(v),
      x = readDoneFields();
    if (x.problem) return toast(x.problem);
    if (x.paid > tripBalance(r) + 0.5) return toast('المبلغ المدفوع أكبر من الباقي');
    ask(
      {
        title: `تسليم الرحلة ${r.id}؟`,
        note: `${toName(r)}، ${formatDateTime(x.end)}.`,
        yes: 'نعم، سجّلها',
      },
      () => commit('سُجّلت الرحلة كاملة', () => (x.who ? finishFromReceipt(r, x) : finishTrip(r, x))),
    );
  },
  undoarr(v) {
    const r = findTrip(v);
    ask({ title: 'إلغاء تسجيل الوصول؟', note: currentStop(r).city, yes: 'نعم، لم تصل', danger: true }, () =>
      commit('أُلغي تسجيل الوصول', () => undoArrival(r)),
    );
  },
};
