/**
 * Checklist that completes a new ledger.
 */
import { activeDrivers, missingDriverInfo } from '../domain/drivers.js';
import { state } from '../state/store.js';
import { isOn } from '../domain/features.js';

/** Each line says what the owner gains. */
export function setupChecklistHtml() {
  if (state.demo || state.hideSet) return '';
  const u = state.trucks.find((t) => t.unk),
    L = [
      [
        state.trips.some((r) => +r.id.slice(2) >= (state.next0 || 1001)),
        isOn('quotes') ? 'أنشئ أول عرض سعر' : 'سجّل أول رحلة',
        '',
        'newq',
        '',
      ],
      isOn('care') && [!u, 'حالة قطع الشاحنات', '', 'open', u?.id],
      isOn('care') && [
        !state.trucks.some((t) => !t.docs.ins || !t.docs.card || !t.docs.insp),
        'تواريخ التأمين والفحص وبطاقة التشغيل',
        '',
        'view',
        'care',
      ],
      isOn('drivers') && [
        activeDrivers().length > 0 && !activeDrivers().some((d) => missingDriverInfo(d).length),
        'جوالات السواقين ووثائقهم',
        '',
        ...((d) => (d ? ['dfile', d.id + ':doc'] : ['dwedit', ':1']))(
          activeDrivers().find((d) => missingDriverInfo(d).length),
        ),
      ],
      isOn('drivers') &&
        isOn('profit') && [
          !activeDrivers().some((d) => !d.salary) && activeDrivers().length > 0,
          'رواتب السواقين',
          '',
          'view',
          'drivers',
        ],
      isOn('profit') && [
        !state.trucks.some((t) => !t.buy),
        'سعر شراء الشاحنات والتأمين',
        '',
        'view',
        'fixed',
      ],
    ].filter(Boolean),
    n = L.filter((x) => x[0]).length;
  if (n === L.length) return '';
  return /* HTML */ `<section class="sec" id="setup">
    <div class="row" style="justify-content:space-between">
      <h2>أكمل دفترك <span class="soft" style="font-size:16px;font-weight:500">${n} من ${L.length}</span></h2>
      <button data-act="hideset">إخفاء</button>
    </div>
    <ul class="setl">
      ${L.map(
        ([d, t, w, a, v]) =>
          `<li class="${d ? 'd' : ''}">${
            d
              ? `<div><i></i><span><b>${t}</b></span></div>`
              : /* HTML */ `<button data-act="${a}" data-v="${v}">
                  <i></i><span><b>${t}</b><span class="soft">${w}</span></span
                  ><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
                </button>`
          }</li>`,
      ).join('')}
    </ul>
  </section>`;
}
