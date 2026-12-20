/**
 * Home: map, alerts and all trucks.
 */
import { DAY_MS, ISSUE_KINDS, TRUCK_STATE_LABEL, VEHICLE_DOCS } from '../config/constants.js';
import {
  activeDrivers,
  driverAlerts,
  driverContactHtml,
  driverNameOf,
  findDriver,
} from '../domain/drivers.js';
import { findTrailer, fixedMonthlyCost, trailerCity, vehicleState } from '../domain/fleet.js';
import { partsOf, remainingText } from '../domain/parts.js';
import {
  amountOwed,
  arrivalTime,
  currentStop,
  damagedStops,
  depositDue,
  findTrip,
  isDelivered,
  isLate,
  isOverdue,
  paidAmount,
  paymentDueAt,
  tripBalance,
  tripTruckName,
  tripsWithDebt,
} from '../domain/trips.js';
import { bookingsOf, openIssues } from '../domain/workflow.js';
import {
  daysText,
  escapeHtml,
  formatDate,
  formatDateTime,
  hoursText,
  money,
  moneyText,
} from '../lib/format.js';
import { state } from '../state/store.js';
import { fleetHeroHtml } from '../ui/fleet-hero.js';
import { fleetMapHtml, mapStateOf } from '../ui/map.js';
import { setupChecklistHtml } from '../ui/setup.js';
import { truckPicture } from '../ui/vehicle.js';

export function renderHome() {
  const L = state.trucks.map((t) => ({
    t,
    s: vehicleState(t),
  }));
  const inF = (x, k) =>
      k === 'all' ||
      (k === 'late'
        ? !!x.s.r && isLate(x.s.r)
        : k === 'transit'
          ? ['transit', 'assigned'].includes(x.s.k)
          : x.s.k === k),
    F = [
      ['all', 'الكل'],
      ['late', 'متأخرة'],
      ['empty', 'فاضية'],
      ['transit', 'في رحلة'],
      ['arrived', 'وصلت ولم تُسلَّم'],
      ['shop', 'في الورشة'],
    ].map(([k, l]) => [k, l, L.filter((x) => inF(x, k)).length]);
  const T3 = [[], [], [], []],
    put = (i, x) => T3[i].push(x);
  for (const r of state.trips) {
    if (isLate(r))
      put(0, [
        `${tripTruckName(r) || r.id} متأخرة عن ${r.to}، كان موعدها ${formatDate(r.eta)}`,
        'trip',
        r.id,
      ]);
    for (const x of openIssues(r))
      put(0, [
        `${tripTruckName(r)}: ${ISSUE_KINDS[x.kind] || ISSUE_KINDS.other}${x.stop ? '، وهي متوقفة' : ''}${x.note ? '. ' + x.note : ''}`,
        'trip',
        r.id,
        -1,
      ]);
    if (r.status === 'booked' && r.loadDate && r.loadDate < Date.now() + DAY_MS)
      put(0, [`موعد تحميل ${r.id} من ${r.from} ${formatDate(r.loadDate)}، أرسلها إلى السواق`, 'trip', r.id]);
    if (r.status === 'canceled' && paidAmount(r) > 0)
      put(3, [`${r.customer}: دفع ${moneyText(paidAmount(r))} للرحلة الملغاة ${r.id}`, 'trip', r.id]);
    if (r.status === 'arrived')
      put(0, [
        `${tripTruckName(r)} وصلت إلى ${currentStop(r).city} منذ ${hoursText((Date.now() - arrivalTime(r)) / 36e5)} ولم تُسلَّم`,
        'trip',
        r.id,
      ]);
    if (r.status === 'delivered')
      put(0, [
        damagedStops(r).length
          ? `نقص أو تلف في رحلة ${r.id}، ولا تُقفل إلا بقرارك: ${damagedStops(r)[0].p.note}`
          : `رحلة ${r.id} سُلِّمت، راجع الإثبات ثم أقفلها`,
        'trip',
        r.id,
      ]);
    else if (damagedStops(r).length && !isDelivered(r))
      put(0, [
        `نقص أو تلف في رحلة ${r.id} عند ${damagedStops(r)[0].city}: ${damagedStops(r)[0].p.note}`,
        'trip',
        r.id,
      ]);
    if (r.status === 'draft')
      put(0, [
        r.request
          ? `طلب جديد من ${r.customer}: ${r.from} ← ${r.to}، وينتظر سعرك`
          : `عرض إلى ${r.customer} بـ ${moneyText(r.price)} ينتظر موافقتك`,
        'trip',
        r.id,
      ]);
    if (isOverdue(r))
      put(3, [
        `${r.customer}: ${moneyText(tripBalance(r))} تأخر سدادها ${daysText(Math.floor((Date.now() - paymentDueAt(r)) / DAY_MS))}`,
        'trip',
        r.id,
      ]);
    else if (depositDue(r) > 0)
      put(3, [`${r.customer}: المقدم ${moneyText(depositDue(r))} لم يصل، رحلة ${r.id}`, 'trip', r.id]);
    if (r.status === 'approved')
      put(0, [`موافقة من ${r.customer} على ${r.from} ← ${r.to}، ولم تُحدَّد شاحنة`, 'trip', r.id]);
    if (['assigned', 'transit', 'arrived'].includes(r.status) && !r.bayan)
      put(0, [`رحلة ${r.id} بلا رقم وثيقة بيان`, 'trip', r.id]);
  }
  const waiting = state.exps.filter((e) => e.wait);
  if (waiting.length)
    put(0, [
      `مصاريف من السواقين تنتظر مراجعتك: ${waiting.length}، بمجموع ${moneyText(waiting.reduce((s, e) => s + e.amount, 0))}`,
      'view',
      'costs',
      3,
    ]);
  for (const t of state.trucks) {
    const s = vehicleState(t);
    if (s.k === 'empty' && s.idle >= 2)
      put(2, [
        `${t.name} فاضية في ${t.city} منذ ${daysText(s.idle)}، وتكلفك ${moneyText(Math.round(fixedMonthlyCost(t) / 30))} كل يوم`,
        'view',
        'trips',
      ]);
    const P = partsOf(t).filter((x) => x.c === 'x');
    if (P.length)
      put(1, [
        `${t.name}: ${P.map((x) => `${x.n} (${x.rem < 0 ? 'انتهى العمر' : 'بقي ' + remainingText(x)})`).join('، ')}`,
        'open',
        t.id,
      ]);
    for (const [k, l] of [
      ['card', 'بطاقة التشغيل'],
      ['ins', 'التأمين'],
      ['insp', 'الفحص'],
    ]) {
      if (!t.docs[k]) continue;
      const d = Math.ceil((t.docs[k] - Date.now()) / DAY_MS);
      if (d < 30) put(2, [`${t.name}: ${l} ${d < 0 ? 'منتهي' : 'ينتهي بعد ' + daysText(d)}`, 'view', 'care']);
    }
  }
  for (const m of state.trailers) {
    const s = vehicleState(m),
      P = partsOf(m).filter((x) => x.c === 'x');
    if (s.k === 'empty' && s.idle >= 7)
      put(2, [
        `${m.name} بلا عمل في ${trailerCity(m)} منذ ${daysText(s.idle)}، وتكلفك ${moneyText(Math.round(fixedMonthlyCost(m) / 30))} كل يوم`,
        'openm',
        m.id,
      ]);
    if (P.length)
      put(1, [
        `${m.name}: ${P.map((x) => `${x.n} (${x.rem < 0 ? 'انتهى العمر' : 'بقي ' + remainingText(x)})`).join('، ')}`,
        'openm',
        m.id,
      ]);
    for (const [k, l] of VEHICLE_DOCS) {
      if (!m.docs[k]) continue;
      const d = Math.ceil((m.docs[k] - Date.now()) / DAY_MS);
      if (d < 30) put(2, [`${m.name}: ${l} ${d < 0 ? 'منتهي' : 'ينتهي بعد ' + daysText(d)}`, 'view', 'care']);
    }
  }
  {
    const w = (x) => {
      if (x[3] !== undefined) return x[3];
      const t = findTrip(x[2]);
      return /بيان$/.test(x[0])
        ? 6
        : damagedStops(t).length && t.status !== 'closed'
          ? 0
          : ({
              arrived: 1,
              transit: 2,
              assigned: 2,
              draft: 3,
              approved: 4,
              delivered: 5,
            }[t.status] ?? 6);
    };
    T3[0].sort((a, b) => w(a) - w(b));
  }
  for (const d of activeDrivers())
    for (const x of driverAlerts(d)) put(2, [`${d.name}: ${x}`, 'dfile', d.id + ':doc']);
  const li = ([m, a, v]) =>
      /* HTML */ `<li>
        <button data-act="${a}" data-v="${v}">
          <span>${escapeHtml(m)}</span
          ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
      </li>`,
    nt = T3.flat().length,
    rev = L.filter((x) => inF(x, state.filt)),
    OW = tripsWithDebt(),
    ow = OW.reduce((s, r) => s + amountOwed(r), 0),
    ol = OW.filter(isOverdue).reduce((s, r) => s + tripBalance(r), 0);
  return /* HTML */ `<div class="hero">
      ${fleetHeroHtml(state.trucks)}
      <div class="in cap">
        <div class="row">
          <div>
            <h1>أين شاحناتي الآن؟</h1>
            <p>
              لك عند العملاء <a href="#due">${money(ow)}</a>${ol ? `، منها ${money(ol)} تأخر سدادها` : ''}
            </p>
          </div>
          <div class="row acts">
            <button class="go" data-act="newq">عرض سعر جديد</button
            ><button data-act="view" data-v="price">حساب سعر رحلة</button
            ><button data-act="view" data-v="costs">تسجيل مصروف</button>
          </div>
        </div>
        <form class="hask aix" id="hask">
          <input
            id="hask-t"
            maxlength="600"
            autocomplete="off"
            aria-label="اسأل دفترك"
            placeholder="اسأل دفترك: من العميل الأكثر ربحًا؟"
          /><button class="go">اسأل</button>
        </form>
        <div class="filt" role="group" aria-label="حالة الشاحنات">
          ${F.map(([k, l, n]) => /* HTML */ `<button data-act="filt" data-v="${k}" aria-pressed="${state.filt === k}"><strong>${n}</strong>${k === 'all' ? 'كل الشاحنات' : l}</button>`).join('')}
        </div>
      </div>
    </div>
    <div class="in">
      ${setupChecklistHtml()}
      <section class="sec duo">
        <div>
          <h2>على الخريطة</h2>
          ${fleetMapHtml(rev)}
        </div>
        <div>
          <h2>يحتاج منك إجراء</h2>
          ${
            nt
              ? [
                  ['الرحلات', T3[0]],
                  ['المستحقات', T3[3]],
                  ['الصيانة', T3[1]],
                  ['الوثائق والتوقف', T3[2]],
                ]
                  .map(([l, a]) =>
                    a.length
                      ? /* HTML */ `<div class="tg">
                          <h3>${l} <span>${a.length}</span></h3>
                          <ul class="todo" style="margin-top:2px">
                            ${a.slice(0, 3).map(li).join('')}
                          </ul>
                          ${a.length > 3 ? /* HTML */ `<details${state.more?.[l] ? ' open' : ''} data-more="${l}"><summary>عرض ${a.length - 3} أخرى</summary><ul class="todo" style="margin:0">${a.slice(3).map(li).join('')}</ul></details>` : ''}
                        </div>`
                      : '',
                  )
                  .join('')
              : '<p style="margin-top:12px">كل شيء على ما يرام، ولا شيء ينتظرك.</p>'
          }
        </div>
      </section>
      <section class="sec">
        <div class="row" style="justify-content:space-between">
          <h2>${state.filt === 'all' ? 'كل الشاحنات' : F.find((f) => f[0] === state.filt)[1]}</h2>
          ${state.filt === 'all' ? '<button data-act="addt">إضافة رأس</button>' : '<button data-act="filt" data-v="all">عرض الكل</button>'}
        </div>
        <div class="cards">
          ${
            rev
              .map(({ t, s }) => {
                const r = s.r,
                  k = mapStateOf(s),
                  m = findTrailer(t.trailer),
                  pg = r && s.k !== 'assigned' ? Math.round(r.prog * 100) : 0;
                return /* HTML */ `<article class="card s-${k}">
                  <a class="shot" href="#truck" data-act="open" data-v="${t.id}"
                    >${truckPicture(t, m)}<span class="tag"
                      ><i class="st"></i
                      >${k === 'late' ? TRUCK_STATE_LABEL[s.k] + '، متأخرة' : TRUCK_STATE_LABEL[k]}</span
                    ></a
                  >
                  <div class="cb">
                    <div class="hd">
                      <h3>${escapeHtml(t.name)}</h3>
                      <span class="soft">${r ? escapeHtml(driverNameOf(t)) : ''}</span
                      >${r ? driverContactHtml(findDriver(t.driver), r) : ''}
                    </div>
                    ${
                      r
                        ? /* HTML */ `<div class="way">
                            <span>${escapeHtml(r.from)}</span>
                            <div>
                              <i style="width:${pg}%"></i
                              ><u style="inset-inline-start:calc(${pg}% - ${pg * 0.14}px)"></u>
                            </div>
                            <span>${escapeHtml(r.to)}</span>
                          </div>`
                        : `<div style="font-weight:600;font-size:15px">في ${escapeHtml(t.city)}</div>`
                    }
                    <p class="soft">
                      ${m ? escapeHtml(m.name) : 'بلا مقطورة'}،
                      ${r ? (r.status === 'arrived' ? 'وصلت ' + formatDateTime(arrivalTime(r)) : 'الموعد ' + formatDate(r.eta)) : s.k === 'empty' ? (s.idle ? 'بلا عمل منذ ' + daysText(s.idle) : 'جاهزة للتحميل') : 'لا يمكنها التحميل'}
                    </p>
                    ${bookingsOf(t.id)
                      .slice(0, 1)
                      .map(
                        (b) =>
                          `<p class="soft">محجوزة بعدها: <a class="t" href="#trips" data-act="trip" data-v="${b.id}">${escapeHtml(b.from)} ← ${escapeHtml(b.to)}</a>${b.loadDate ? '، ' + formatDate(b.loadDate) : ''}</p>`,
                      )
                      .join('')}
                    ${r ? `<button data-act="trip" data-v="${r.id}">فتح الرحلة</button>` : `<button data-act="shop" data-v="${t.id}">${t.shop ? 'خرجت من الورشة' : 'دخلت الورشة'}</button>`}
                  </div>
                </article>`;
              })
              .join('') || '<p class="soft">لا توجد شاحنات في هذه الحالة.</p>'
          }
        </div>
      </section>
    </div>`;
}
