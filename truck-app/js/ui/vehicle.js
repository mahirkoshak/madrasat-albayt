/**
 * Pictures and controls of the showroom.
 */
import { HEAD_MAKES, PAINT_COLORS, PAINT_NAMES, TRAILER_KINDS } from '../config/vehicles.js';
import { optionsHtml } from '../lib/dom.js';
import { escapeHtml } from '../lib/format.js';

/** Simple drawn truck. */
export function truckSvg(loaded, off, none) {
  const c = off ? '#8b9098' : '#e0621f',
    d = off ? '#6d727a' : '#a8430f';
  return `<svg viewBox="0 0 118 46" aria-hidden="true"><path d="M30 31h${none ? 14 : 86}v4H30z" fill="#9aa1aa"/>${none ? '' : loaded ? '<path d="M44 12h30v19H44z" fill="#d9dde2"/><path d="M44 12h30v5H44z" fill="#fff"/><path d="M78 7h34v24H78z" fill="#b9c0c9"/><path d="M78 7h34v6H78z" fill="#eef0f3"/><path d="M52 12v19M66 12v19M89 7v24M101 7v24" stroke="#6d757f" stroke-width="1.5"/>' : '<path d="M114 22v9M38 25v6" stroke="#9aa1aa" stroke-width="2.5"/>'}<path d="M3 34V19l7-12h17v27z" fill="${c}"/><path d="M27 7h4v27h-4z" fill="${d}"/><path d="M7 19l5-9h9v9z" fill="#dff0ff"/><path d="M2 32h10v4H2z" fill="#3a3f47"/>${(none ? [14, 34] : [14, 34, 86, 98, 110]).map((x) => /* HTML */ `<circle cx="${x}" cy="38" r="6.5" fill="#15181d" /><circle cx="${x}" cy="38" r="2.6" fill="#b9c0c9" />`).join('')}</svg>`;
}

/** Index of a colour in the pictures. */
export const paintIndex = (c) => Math.max(0, PAINT_COLORS.indexOf(c));

/** Start of the picture names of a make. Those of the MAN, the first one, have none. */
export const makePrefix = (t) => (t?.make && t.make !== 'man' && HEAD_MAKES[t.make] ? `${t.make}-` : '');

/** One button for every colour. The value of the action is `before` and the colour. */
export const paintButtonsHtml = (action, before, chosen) =>
  PAINT_COLORS.map(
    (c, i) =>
      /* HTML */ `<button
        type="button"
        data-act="${action}"
        data-v="${before}${c}"
        style="background:${c}"
        aria-label="${PAINT_NAMES[i]}"
        aria-pressed="${chosen === c}"
      ></button>`,
  ).join('');

/** Options of the make of a head. */
export const makeOptions = (make) => optionsHtml(Object.entries(HEAD_MAKES), make || 'man');

/**
 * Ready-made picture: one file per make and trailer type, one row per colour. The files of the MAN have a last row
 * with the trailer alone.
 */
export const truckPicture = (t, m, c = '') => {
  const k = m ? TRAILER_KINDS[m.type] || 'flat' : 'none',
    p = makePrefix(t),
    n = m && !p ? 7 : 6,
    y = t ? paintIndex(t.paint) : 6;
  return /* HTML */ `<span
    class="pic ${c}"
    role="img"
    aria-label="${escapeHtml([t?.name, m?.type].filter(Boolean).join(' مع '))}"
    style="background-image:url(img/${p}${k}${k === 'flat' || k === 'tipper' ? paintIndex(m.paint) : 0}.webp);background-size:100% ${n * 100}%;background-position:0 ${(y / (n - 1)) * 100}%"
  ></span>`;
};

/** Small truckPicture. */
export const truckThumb = (t, m) => `<span class="mini">${truckPicture(t, m)}</span>`;

/** Button back to the full view. */
export const zoomResetButton = () =>
  /* HTML */ `<button
    type="button"
    id="zr"
    class="chip"
    data-act="zreset"
    ${window.Rig?.zoomed() ? '' : ' hidden'}
  >
    عرض الشاحنة كاملة
  </button>`;

/** Thin bar under the showroom. */
export const showroomControls = (n = 'تدوير الشاحنة', fold = 1) => {
  const tr = n === 'تدوير الشاحنة',
    on = !!window.Snd?.on(),
    kb = (a, d, l, x = '') =>
      /* HTML */ `<button type="button" class="kb" data-act="${a}" aria-label="${l}" title="${l}" ${x}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" /></svg>
      </button>`;
  return /* HTML */ `<div class="deck">
    <div>
      ${
        tr
          ? /* HTML */ `<button type="button" id="eng" data-act="eng" aria-pressed="${on}">
                <span class="face"
                  ><i class="led"></i
                  ><svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 3v8M7 6.200a8 8 0 1 0 10 0" /></svg></span
                ><span class="tx">${on ? 'إطفاء' : 'تشغيل'}</span></button
              ><button type="button" class="kb" id="horn" aria-label="البوق، اضغط مطولًا" title="البوق">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 10v4h3l9 5V5l-9 5zM18 9.500v5M21 7.500v9" />
                </svg>
              </button>`
          : ''
      }${kb('spin', 'M4 12a8 8 0 0 1 13.7-5.6L20 8.7M20 4v4.7h-4.7M20 12a8 8 0 0 1-13.7 5.6L4 15.3M4 20v-4.7h4.7', n, `id="spin" aria-pressed="${!!window.Rig?.spinning()}"`)}<span
        class="zz"
        >${kb('zin', 'M12 5v14M5 12h14', 'تقريب')}${kb('zout', 'M5 12h14', 'تبعيد')}</span
      >
      ${
        fold
          ? /* HTML */ `<button type="button" class="fold" data-act="fold">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>طيّ المعرض
            </button>`
          : ''
      }
    </div>
  </div>`;
};

/** Bar shown when the showroom is folded. */
export const foldedShowroom = (t, m) =>
  /* HTML */ `<div class="fstrip">
    <div class="in">
      ${truckPicture(t, m)}<button type="button" data-act="fold">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>فتح المعرض
      </button>
    </div>
  </div>`;
