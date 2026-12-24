/**
 * Next parts and document dates of every vehicle, the urgent ones first.
 */
import { DAY_MS, VEHICLE_DOCS } from '../config/constants.js';
import { isTrailer } from '../domain/fleet.js';
import { partsOf, remainingText } from '../domain/parts.js';
import { daysText, escapeHtml, isoDate } from '../lib/format.js';
import { paperPicture } from '../domain/renewals.js';
import { pictureThumbHtml } from '../lib/pictures.js';
import { state } from '../state/store.js';
import { requestButtonHtml } from '../ui/requests.js';
import { truckThumb } from '../ui/vehicle.js';

const SOON_DAYS = 30;
const daysLeft = (t, k) => Math.ceil((t.docs[k] - Date.now()) / DAY_MS);

/** Condition of a vehicle: what to show, and whether it needs the owner. */
function careOf(t) {
  const docs = VEHICLE_DOCS.filter(([k]) => !isTrailer(t) || k === 'insp'),
    parts = partsOf(t),
    dueDocs = docs.filter(([k]) => t.docs[k] && daysLeft(t, k) < SOON_DAYS);
  return {
    t,
    docs,
    parts,
    due: parts.filter((x) => x.c === 'x').length + dueDocs.length,
    expired: dueDocs.some(([k]) => daysLeft(t, k) < 0) || parts.some((x) => x.c === 'x' && x.rem < 0),
    noDates: docs.some(([k]) => !t.docs[k]),
  };
}

const docHtml = (t, [k, label]) => {
  const d = daysLeft(t, k);
  return `<dt>${label}</dt><dd class="${!t.docs[k] ? 'soft' : d < SOON_DAYS ? 'bad' : ''}">${!t.docs[k] ? 'غير مسجّل' : d < 0 ? 'منتهي' : daysText(d)}</dd>`;
};

const vehicleHtml = ({ t, docs, parts, noDates }) => {
  const trailer = isTrailer(t),
    worn = parts.filter((x) => x.c === 'x'),
    edit = state.carefor === t.id || (noDates && !state.demo);
  return /* HTML */ `<div class="u" id="care-${t.id}">
    <div class="row">
      ${trailer ? truckThumb(0, t) : truckThumb(t, 0)}
      <h3 style="margin-inline-end:auto">${escapeHtml(t.name)}</h3>
      <button data-act="${trailer ? 'openm' : 'open'}" data-v="${t.id}">فتح</button>
    </div>
    <dl>
      ${parts
        .slice(0, Math.max(2, worn.length))
        .map(
          (x) =>
            `<dt><button class="lnk" data-act="openpart" data-v="${t.id}:${x.k}">${x.n}</button></dt><dd class="${x.c === 'x' ? 'bad' : ''}">${x.q ? 'غير معروف' : remainingText(x)}</dd>`,
        )
        .join('')}${docs.map((x) => docHtml(t, x)).join('')}
    </dl>
    ${requestButtonHtml(t)}
    <details class="slim" ${edit ? 'open' : ''}>
      <summary>تجديد التواريخ</summary>
      <div class="grid">
        ${docs
          .map(
            ([k, label]) =>
              /* HTML */ `<label
                  >${label}<input
                    type="date"
                    id="dc-${t.id}-${k}"
                    data-doc="${t.id}"
                    data-k="${k}"
                    value="${t.docs[k] ? isoDate(t.docs[k]) : ''}"
                /></label>
                <div class="row">
                  ${pictureThumbHtml(paperPicture(t, k), label)}<label class="file"
                    ><span>${paperPicture(t, k) ? 'تغيير الصورة' : 'صورة ' + label}</span
                    ><input type="file" accept="image/*" data-paper="${t.id}:${k}"
                  /></label>
                </div>`,
          )
          .join('')}
      </div>
    </details>
  </div>`;
};

export function renderMaintenance() {
  const L = [...state.trucks, ...state.trailers].map(careOf),
    needs = L.filter((x) => x.due || (x.noDates && !state.demo)).sort(
      (a, b) => b.expired - a.expired || b.due - a.due,
    ),
    fine = L.filter((x) => !needs.includes(x)),
    openFine = state.more?.care || fine.some((x) => x.t.id === state.carefor);
  return /* HTML */ `<div class="in">
    <section class="sec">
      <h1>
        ${needs.length ? `${needs.length} من ${L.length} تحتاج إلى صيانة أو تجديد` : 'كل الشاحنات والمقطورات بحالة جيدة'}
      </h1>
      <p style="margin-top:8px">
        المسؤول عن الشاحنات:
        ${state.cfg.manager?.name ? `<b>${escapeHtml(state.cfg.manager.name)}</b>` : 'لم يُحدَّد'}
        <button data-act="manager" style="margin-inline-start:8px">
          ${state.cfg.manager ? 'تغيير' : 'تحديد'}
        </button>
      </p>
      <div class="life">${needs.map(vehicleHtml).join('')}</div>
      ${
        fine.length
          ? /* HTML */ `<details class="slim" data-more="care" ${openFine ? 'open' : ''}>
              <summary>بحالة جيدة: ${fine.length}</summary>
              <div class="life">${fine.map(vehicleHtml).join('')}</div>
            </details>`
          : ''
      }
    </section>
  </div>`;
}
