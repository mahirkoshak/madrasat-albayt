/**
 * Actions: Booking, sending, canceling and changing the truck of a trip. Each key is the data-act of a button.
 */
import { findTruck } from '../domain/fleet.js';
import { findTrip, paidAmount } from '../domain/trips.js';
import {
  bookTrip,
  cancelProblem,
  cancelTrip,
  changeTruck,
  releaseTruck,
  reopenTrip,
  returnLoadOf,
  startProblem,
  startTrip,
} from '../domain/workflow.js';
import { $ } from '../lib/dom.js';
import { parseNumber } from '../lib/format.js';
import { commit, state } from '../state/store.js';
import { assignChoice } from '../ui/trip-assign.js';
import { toast } from '../ui/toast.js';

export const workflowActions = {
  assign(v) {
    const choice = assignChoice(),
      problem = startProblem(choice, v),
      asReturn = !!$('#a-ret')?.checked && returnLoadOf(findTrip(v), findTruck(choice.truck));
    if (problem) return toast(problem);
    commit(
      choice.bayan
        ? `أُرسلت الرحلة إلى السواق${asReturn ? '، وحُسبت حمولة عودة' : ''}`
        : 'أُرسلت إلى السواق، لكن رقم بيان ناقص',
      () => startTrip(findTrip(v), choice, !!asReturn),
    );
  },
  book(v) {
    const choice = assignChoice();
    commit(`حُجزت ${findTruck(choice.truck).name} للرحلة ${v}`, () => bookTrip(findTrip(v), choice));
  },
  unbook(v) {
    commit('أُلغي الحجز، وتحتاج الرحلة إلى شاحنة', () => releaseTruck(findTrip(v)));
  },
  phoneok(v) {
    const name = $('#v-name').value.trim();
    if (!name) return toast('اكتب اسم من وافق أولًا');
    const via = $('#v-via').value;
    commit('سُجّلت موافقة العميل', () =>
      Object.assign(findTrip(v), {
        status: 'approved',
        approvedBy: name,
        approvedVia: via,
        approvedAt: Date.now(),
      }),
    );
  },
  dropq(v) {
    const r = findTrip(v),
      why = r.request ? 'اعتذرنا عن الطلب' : 'لم نوافق على السعر';
    commit('أُلغي العرض، ولم يُرسل إلى العميل', () => cancelTrip(r, 'office', why));
  },
  cancel(v) {
    const r = findTrip(v),
      problem = cancelProblem(r),
      why = [$('#k-why').value, $('#k-note').value.trim()].filter(Boolean).join('، ');
    if (problem) return toast(problem);
    commit('أُلغيت الرحلة ' + v, () => cancelTrip(r, 'office', why));
  },
  reopen(v) {
    commit('أُعيد فتح العرض، راجعه ثم أرسله', () => reopenTrip(findTrip(v)));
  },
  refund(v) {
    const r = findTrip(v);
    commit('سُجّلت إعادة المبلغ إلى العميل', () =>
      r.pays.push({ id: 'p' + Date.now(), amount: -paidAmount(r), at: Date.now(), note: 'أُعيد إلى العميل' }),
    );
  },
  swap(v) {
    const r = findTrip(v),
      truck = $('#s-truck').value,
      old = findTruck(r.truck),
      km = parseNumber($('#s-km')?.value || 0);
    if (km > r.km + r.empty) return toast('المسافة أكبر من مسافة الرحلة');
    commit(`انتقلت الرحلة من ${old.name} إلى ${findTruck(truck).name}`, () =>
      changeTruck(r, {
        truck,
        trailer: $('#s-trailer').value,
        driver: $('#s-driver').value,
        city: $('#s-city').value || old.city,
        km,
        shop: $('#s-shop').checked,
        why: $('#s-why').value.trim(),
      }),
    );
  },
  issuedone(v) {
    const [id, x] = v.split(':');
    commit('أُغلقت المشكلة', () => (findTrip(id).issues.find((i) => i.id === x).done = Date.now()));
  },
  okexp(v) {
    commit('اعتُمد المصروف', () => delete state.exps.find((e) => e.id === v).wait);
  },
};
