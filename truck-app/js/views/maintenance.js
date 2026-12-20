/**
 * Next parts and document dates of every vehicle.
 */
import { DAY_MS, VEHICLE_DOCS } from '../config/constants.js';
import { isTrailer } from '../domain/fleet.js';
import { partsOf, remainingText } from '../domain/parts.js';
import { daysText, escapeHtml, isoDate } from '../lib/format.js';
import { state } from '../state/store.js';
import { truckThumb } from '../ui/vehicle.js';

export function renderMaintenance() {
  return /* HTML */ `<div class="in">
    <section class="sec">
      <h1>الصيانة والوثائق</h1>
      <p class="soft">أقرب قطعتين إلى التغيير لكل رأس ومقطورة، والمدة المتبقية لوثائقها.</p>
      <div class="life">
        ${[...state.trucks, ...state.trailers]
          .map((t) => {
            const dl = (k) => Math.ceil((t.docs[k] - Date.now()) / DAY_MS);
            return /* HTML */ `<div class="u"><div class="row">${isTrailer(t) ? truckThumb(0, t) : truckThumb(t, 0)}<h3 style="margin-inline-end:auto">${escapeHtml(t.name)}</h3><button data-act="${isTrailer(t) ? 'openm' : 'open'}" data-v="${t.id}">فتح</button></div><dl>${partsOf(
              t,
            )
              .slice(0, 2)
              .map(
                (x) =>
                  `<dt>${x.n}</dt><dd class="${x.c === 'x' ? 'bad' : ''}">${x.q ? 'غير معروف' : remainingText(x)}</dd>`,
              )
              .join('')}${VEHICLE_DOCS.filter(([k]) => !isTrailer(t) || k === 'insp')
              .map(
                ([k, l]) =>
                  `<dt>${l}</dt><dd class="${t.docs[k] && dl(k) < 30 ? 'bad' : t.docs[k] ? '' : 'soft'}">${!t.docs[k] ? 'غير مسجّل' : dl(k) < 0 ? 'منتهي' : daysText(dl(k))}</dd>`,
              )
              .join(
                '',
              )}</dl><details${VEHICLE_DOCS.some(([k]) => (!isTrailer(t) || k === 'insp') && !t.docs[k]) && !state.demo ? ' open' : ''}><summary>تواريخ الانتهاء</summary><div class="grid">${VEHICLE_DOCS.filter(
              ([k]) => !isTrailer(t) || k === 'insp',
            )
              .map(
                ([k, l]) =>
                  /* HTML */ `<label
                    >${l}<input
                      type="date"
                      id="dc-${t.id}-${k}"
                      data-doc="${t.id}"
                      data-k="${k}"
                      value="${t.docs[k] ? isoDate(t.docs[k]) : ''}"
                  /></label>`,
              )
              .join('')}</div></details></div>`;
          })
          .join('')}
      </div>
    </section>
  </div>`;
}
