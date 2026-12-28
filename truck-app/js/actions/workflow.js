/**
 * Actions: Booking, sending, canceling and changing the truck of a trip. Each key is the data-act of a button.
 */
import { fromName, toName } from '../domain/trip-places.js';
import { findDriver } from '../domain/drivers.js';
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
  startTrip,
} from '../domain/workflow.js';
import { $ } from '../lib/dom.js';
import { acceptedOf, settle } from '../ui/settle.js';
import { checkChoice, jobOf, startProblem } from '../domain/readiness.js';
import { moneyText, parseNumber } from '../lib/format.js';
import { newId } from '../lib/id.js';
import { commit, state } from '../state/store.js';
import { ask } from '../ui/confirm.js';
import { assignChoice } from '../ui/trip-assign.js';
import { toast } from '../ui/toast.js';
import { isOn } from '../domain/features.js';

/** Ask about the problems of a choice, then run. What the owner took upon himself is kept on the trip. */
function settleChoice(r, choice, run, checks = checkChoice(choice, jobOf(r))) {
  settle(r.id, checks, () => {
    const waived = [...(r.waived || []), ...acceptedOf(r.id, checks)];
    run(() => {
      if (waived.length) r.waived = [...new Map(waived.map((x) => [x.text, x])).values()];
    });
  });
}

export const workflowActions = {
  assign(v) {
    const choice = assignChoice(),
      problem = startProblem(choice, v),
      asReturn = !!$('#a-ret')?.checked && returnLoadOf(findTrip(v), findTruck(choice.truck));
    if (problem) return toast(problem);
    const r = findTrip(v);
    settleChoice(r, choice, (keep) =>
      ask(
        {
          title: isOn('drivers') ? `إرسال الرحلة إلى ${findDriver(choice.driver).name}؟` : 'بدء الرحلة؟',
          note: `${findTruck(choice.truck).name}، من ${fromName(r)} إلى ${toName(r)}.${choice.bayan || !isOn('proof') ? '' : ' رقم وثيقة بيان ناقص.'}`,
          yes: 'نعم، أرسلها',
        },
        () =>
          commit(
            !isOn('drivers')
              ? 'بدأت الرحلة'
              : choice.bayan || !isOn('proof')
                ? `أُرسلت الرحلة إلى السواق${asReturn ? '، وحُسبت حمولة عودة' : ''}`
                : 'أُرسلت إلى السواق، لكن رقم بيان ناقص',
            () => {
              keep();
              startTrip(r, choice, !!asReturn);
            },
          ),
      ),
    );
  },
  book(v) {
    const choice = assignChoice(),
      r = findTrip(v);
    settleChoice(r, choice, (keep) =>
      commit(`حُجزت ${findTruck(choice.truck).name} للرحلة ${v}`, () => {
        keep();
        bookTrip(r, choice);
      }),
    );
  },
  unbook(v) {
    ask(
      {
        title: 'إلغاء حجز الشاحنة؟',

        yes: 'نعم، ألغِ الحجز',
        danger: true,
      },
      () => commit('أُلغي الحجز، وتحتاج الرحلة إلى شاحنة', () => releaseTruck(findTrip(v))),
    );
  },
  phoneok(v) {
    const name = $('#v-name').value.trim();
    if (!name) return toast('اكتب اسم من وافق أولًا');
    const via = $('#v-via').value;
    const r = findTrip(v);
    ask(
      {
        title: 'تسجيل موافقة العميل؟',
        note: `${name}، ${via}، على ${moneyText(r.price)} دون ضريبة.`,
        yes: 'نعم، وافق العميل',
      },
      () =>
        commit('سُجّلت موافقة العميل', () =>
          Object.assign(r, {
            status: 'approved',
            approvedBy: name,
            approvedVia: via,
            approvedAt: Date.now(),
          }),
        ),
    );
  },
  dropq(v) {
    const r = findTrip(v),
      why = r.request ? 'اعتذرنا عن الطلب' : 'لم نوافق على السعر';
    ask(
      {
        title: 'إلغاء هذا العرض؟',
        note: `${r.customer}، من ${fromName(r)} إلى ${toName(r)}.`,
        yes: 'نعم، ألغِ العرض',
        danger: true,
      },
      () => commit('أُلغي العرض، ولم يُرسل إلى العميل', () => cancelTrip(r, 'office', why)),
    );
  },
  cancel(v) {
    const r = findTrip(v),
      problem = cancelProblem(r),
      why = [$('#k-why').value, $('#k-note').value.trim()].filter(Boolean).join('، ');
    if (problem) return toast(problem);
    ask(
      {
        title: `إلغاء الرحلة ${v}؟`,
        note: `${r.customer}، من ${fromName(r)} إلى ${toName(r)}.`,
        yes: 'نعم، ألغِ الرحلة',
        danger: true,
      },
      () => commit('أُلغيت الرحلة ' + v, () => cancelTrip(r, 'office', why)),
    );
  },
  reopen(v) {
    commit('أُعيد فتح العرض، راجعه ثم أرسله', () => reopenTrip(findTrip(v)));
  },
  refund(v) {
    const r = findTrip(v);
    ask({ title: `أعدت ${moneyText(paidAmount(r))} إلى ${r.customer}؟`, yes: 'نعم، أُعيد المبلغ' }, () =>
      commit('سُجّلت إعادة المبلغ إلى العميل', () =>
        r.pays.push({
          id: newId('p'),
          amount: -paidAmount(r),
          at: Date.now(),
          note: 'أُعيد إلى العميل',
        }),
      ),
    );
  },
  swap(v) {
    const r = findTrip(v),
      truck = $('#s-truck').value,
      old = findTruck(r.truck),
      km = parseNumber($('#s-km')?.value || 0);
    if (km > r.km + r.empty) return toast('المسافة أكبر من مسافة الرحلة');
    const trailer = $('#s-trailer').value,
      driver = isOn('drivers') ? $('#s-driver').value : r.driver,
      city = $('#s-city').value || old.city,
      shop = $('#s-shop').checked,
      why = $('#s-why').value.trim(),
      choice = { truck, trailer, driver },
      checks = checkChoice(choice, jobOf(r)).filter((c) => ![r.trailer, r.driver].includes(c.x.id)), // those of the trip go on with it
      busy = checks.find((c) => c.busy);
    if (!findTruck(truck)) return toast('اختر الرأس أولًا');
    if (busy) return toast(`${busy.x.name}: في رحلة أخرى`);
    settleChoice(
      r,
      choice,
      (keep) =>
        ask(
          {
            title: `نقل الرحلة إلى ${findTruck(truck).name}؟`,
            note: `بدلًا من ${old.name}، في ${city}.${shop ? ` وتدخل ${old.name} الورشة.` : ''}`,
            yes: 'نعم، بدّل الشاحنة',
          },
          () =>
            commit(`انتقلت الرحلة من ${old.name} إلى ${findTruck(truck).name}`, () => {
              keep();
              changeTruck(r, {
                truck,
                trailer,
                driver,
                city,
                km,
                shop,
                why,
              });
            }),
        ),
      checks,
    );
  },
  issuedone(v) {
    const [id, x] = v.split(':');
    commit('أُغلقت المشكلة', () => (findTrip(id).issues.find((i) => i.id === x).done = Date.now()));
  },
  okexp(v) {
    const x = state.exps.find((e) => e.id === v);
    ask({ title: `اعتماد ${x.kind} بـ ${moneyText(x.amount)}؟`, note: x.note, yes: 'نعم، اعتمده' }, () =>
      commit('اعتُمدت المصاريف', () => delete x.wait),
    );
  },
};
