/**
 * Fleet map on the home page.
 */
import { TRUCK_STATE_LABEL } from '../config/constants.js';
import { MAP_SHAPES } from '../config/map-shapes.js';
import { CITIES, ROADS } from '../config/roads.js';
import { cityCoordinates } from '../domain/cities.js';
import { drawnWay } from '../domain/routes.js';
import { currentStop, isLate, tripProgress } from '../domain/trips.js';
import { $ } from '../lib/dom.js';
import { escapeHtml } from '../lib/format.js';

/** Edges of the drawing in degrees, Mercator. */
const EDGE = { west: 33.6, east: 60.2, south: 15.2, north: 32.9 },
  mercator = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

/** Map position of a city, undefined if we do not know where it is or it is outside the drawing. */
export const cityPosition = (c) => {
  if (Object.hasOwn(MAP_SHAPES.xy, c)) return MAP_SHAPES.xy[c];
  const at = cityCoordinates(c);
  if (!at) return;
  const [north, south] = [mercator(EDGE.north), mercator(EDGE.south)],
    x = ((at[0] - EDGE.west) / (EDGE.east - EDGE.west)) * MAP_SHAPES.W,
    y = ((north - mercator(at[1])) / (north - south)) * MAP_SHAPES.H;
  if (x > 0 && x < MAP_SHAPES.W && y > 0 && y < MAP_SHAPES.H) return [Math.round(x), Math.round(y)];
};

/** State of a truck, with late trips apart. */
export const mapStateOf = (s) => (s.r && isLate(s.r) ? 'late' : s.k);

/** Where a truck is drawn: a recorded stop, or an estimate between two stops. */
export function truckPosition(t, s) {
  const r = s.r;
  if (!r || s.k === 'assigned') return cityPosition(t.city) || (r && cityPosition(r.from));
  const p = drawnWay(r.from, r.to).map(cityPosition).filter(Boolean);
  if (p.length < 2 || s.k === 'arrived')
    return cityPosition(currentStop(r).city) || cityPosition(r.to) || p[0];
  const L = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]));
  let g = L.reduce((a, b) => a + b, 0) * Math.min(0.97, Math.max(0.03, tripProgress(r).share));
  for (let i = 0; i < L.length; i++) {
    if (g <= L[i])
      return [p[i][0] + ((p[i + 1][0] - p[i][0]) * g) / L[i], p[i][1] + ((p[i + 1][1] - p[i][1]) * g) / L[i]];
    g -= L[i];
  }
  return p[p.length - 1];
}

/** The map. The customer's copy says where his truck is, without the office words such as "late". */
export function fleetMapHtml(L, forCustomer) {
  const C = {
      late: '#ff7d4d',
      arrived: '#ff7d4d',
      transit: '#e3ba74',
      assigned: '#7fb0e6',
    },
    used = new Set(),
    G = [],
    off = [];
  let R = '',
    Dn = '';
  for (const { t, s } of L) {
    const k = forCustomer ? s.k : mapStateOf(s),
      r = s.r,
      q = truckPosition(t, s);
    if (r && C[k]) {
      const p = drawnWay(r.from, r.to).map(cityPosition).filter(Boolean);
      used.add(r.from);
      used.add(r.to);
      if (p.length > 1) {
        const d = 'M' + p.map((a) => a.join(' ')).join('L');
        R += /* HTML */ `<path d="${d}" stroke="${C[k]}" stroke-opacity=".16" stroke-width="13" /><path
            d="${d}"
            stroke="${C[k]}"
            stroke-width="3.500"
            ${s.k === 'assigned' ? ' stroke-dasharray="2 10"' : ''}
          /><path class="flow" d="${d}" stroke="#fff" stroke-width="3.500" pathLength="100" />`;
      }
    } else used.add(t.city);
    if (!q) {
      off.push(t.name);
      continue;
    }
    const g = G.find((g) => Math.hypot(g.q[0] - q[0], g.q[1] - q[1]) < 26);
    g
      ? g.a.push([t, k, r])
      : G.push({
          q,
          a: [[t, k, r]],
        });
  }
  for (const c of ['الرياض', 'جدة', 'الدمام']) used.add(c); // last, their names give way to the cities of the trips
  for (const c of new Set([...CITIES, ...used])) {
    const p = cityPosition(c);
    if (p)
      Dn += `<circle cx="${p[0]}" cy="${p[1]}" r="${used.has(c) ? 5 : 2.6}" fill="${used.has(c) ? '#f6f1e8' : '#8f8472'}"/>`;
  }
  return /* HTML */ `<div class="map" id="map">
      <svg
        viewBox="0 0 ${MAP_SHAPES.W} ${MAP_SHAPES.H}"
        fill="none"
        stroke-linejoin="round"
        stroke-linecap="round"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="kg" x1="0" y1="0" x2="1" y2="1">
            <stop stop-color="#4b4034" />
            <stop offset="1" stop-color="#2b241d" />
          </linearGradient>
          <pattern id="kd" width="11" height="11" patternUnits="userSpaceOnUse">
            <circle cx="5.500" cy="5.500" r="1" fill="#d9ae66" fill-opacity=".2" />
          </pattern>
        </defs>
        <path d="${MAP_SHAPES.land}" stroke="#2f5263" stroke-opacity=".28" stroke-width="22" />
        <path d="${MAP_SHAPES.land}" stroke="#2f5263" stroke-opacity=".35" stroke-width="9" />
        <path d="${MAP_SHAPES.land}" fill="#1c1916" />
        <path d="${MAP_SHAPES.ksa}" stroke="#d9ae66" stroke-opacity=".13" stroke-width="13" />
        <path
          d="${MAP_SHAPES.ksa}"
          fill="url(#kg)"
          stroke="#d9ae66"
          stroke-opacity=".75"
          stroke-width="1.800"
        />
        <path d="${MAP_SHAPES.ksa}" fill="url(#kd)" />
        <g stroke="#f6f1e8" stroke-opacity=".09" stroke-width="1.500">
          ${ROADS.map(([a, b]) => (cityPosition(a) && cityPosition(b) ? `<path d="M${cityPosition(a).join(' ')}L${cityPosition(b).join(' ')}"/>` : '')).join('')}
        </g>
        ${R}${Dn}${G.map((g) => `<circle class="ring${g.a.some(([, k]) => k === 'late' || k === 'arrived') ? ' hot' : ''}" cx="${g.q[0]}" cy="${g.q[1]}" r="13" stroke="${C[g.a[0][1]] || '#d9ae66'}" stroke-width="3"/>`).join('')}${G.map((g) => /* HTML */ `<circle cx="${g.q[0]}" cy="${g.q[1]}" r="11" fill="#14110e" stroke="#fff" stroke-width="4" />`).join('')}
      </svg>
      ${[...used]
        .filter(cityPosition)
        .map(
          (c) =>
            `<span class="c" style="left:${(cityPosition(c)[0] / MAP_SHAPES.W) * 100}%;top:${(cityPosition(c)[1] / MAP_SHAPES.H) * 100}%">${escapeHtml(c)}</span>`,
        )
        .join('')}
      <svg class="ln" aria-hidden="true" fill="none" stroke="#f9f5ee" stroke-width="2"></svg>${G.map(
        (g) =>
          `<div class="m" data-x="${g.q[0] / MAP_SHAPES.W}" data-y="${g.q[1] / MAP_SHAPES.H}">${g.a
            .slice(0, 4)
            .map(
              ([t, k, r]) =>
                /* HTML */ `<button
                  data-act="${r ? 'trip' : 'open'}"
                  data-v="${r ? r.id : t.id}"
                  ${forCustomer ? 'disabled' : `title="${TRUCK_STATE_LABEL[k]}"`}
                  aria-label="${escapeHtml(t.name)}، ${TRUCK_STATE_LABEL[k]}"
                >
                  <i class="st s-${k}"></i><span>${escapeHtml(t.name)}</span>
                </button>`,
            )
            .join(
              '',
            )}${g.a.length > 4 ? `<button data-act="view" data-v="truck">و${g.a.length - 4} غيرها</button>` : ''}</div>`,
      ).join('')}
    </div>
    <div class="lg">
      ${forCustomer ? '' : [...new Set(L.map((x) => mapStateOf(x.s)))].map((k) => `<span><i class="st s-${k}"></i>${TRUCK_STATE_LABEL[k]}</span>`).join('')}
    </div>
    ${L.some(({ s }) => s.r && !tripProgress(s.r).sure) ? '<p class="soft" style="margin-top:6px">المكان على الطريق تقديري، من وقت التحميل. لا يوجد تتبع مباشر.</p>' : ''}
    ${off.length ? /* HTML */ `<p class="soft" style="margin-top:6px">لا تظهر على الخريطة لأن مدينتها غير معروفة: ${escapeHtml(off.join('، '))}</p>` : ''}`;
}

/** Place truck labels so that they do not overlap. */
export function placeMapLabels() {
  const m = $('#map');
  if (!m) return;
  let ln = '';
  const W = m.clientWidth,
    H = m.clientHeight,
    bx = m.getBoundingClientRect(),
    B = [],
    E = [...m.querySelectorAll('.m')];
  for (const c of m.querySelectorAll('.c')) {
    const b = c.getBoundingClientRect(),
      [x, y, w, h] = [b.left - bx.left, b.top - bx.top, b.width, b.height],
      covered = B.some((q) => x < q[0] + q[2] && q[0] < x + w && y < q[1] + q[3] - 3 && q[1] < y + h - 3);
    c.style.visibility = covered ? 'hidden' : '';
    if (!covered) B.push([x, y, w, h, 0.6]);
  }
  for (const e of E) B.push([e.dataset.x * W - 9, e.dataset.y * H - 9, 18, 18, 1]);
  for (const e of E) {
    const x = e.dataset.x * W,
      y = e.dataset.y * H,
      w = e.offsetWidth,
      h = e.offsetHeight;
    let best,
      bs = 1e9;
    for (const g of [13, 30, 50, 76])
      for (const [X, Y] of [
        [x - w / 2, y - h - g],
        [x + g, y - h / 2],
        [x - w - g, y - h / 2],
        [x + g * 0.7, y - h - g * 0.5],
        [x - w - g * 0.7, y - h - g * 0.5],
        [x + g * 0.7, y + g * 0.5],
        [x - w - g * 0.7, y + g * 0.5],
        [x - w / 2, y + g + 8],
      ]) {
        const a = Math.max(4, Math.min(W - w - 4, X)),
          b = Math.max(4, Math.min(H - h - 4, Y)),
          c =
            B.reduce(
              (s, q) =>
                s +
                q[4] *
                  Math.max(0, Math.min(a + w + 3, q[0] + q[2]) - Math.max(a - 3, q[0])) *
                  Math.max(0, Math.min(b + h + 3, q[1] + q[3]) - Math.max(b - 3, q[1])),
              0,
            ) +
            g * 0.6;
        if (c < bs) {
          bs = c;
          best = [a, b];
        }
      }
    e.style.transform = `translate(${best[0]}px,${best[1]}px)`;
    B.push([best[0], best[1], w, h, 1]);
    ln += `<path d="M${x} ${y}L${Math.max(best[0] + 8, Math.min(best[0] + w - 8, x))} ${Math.max(best[1] + 8, Math.min(best[1] + h - 8, y))}"/>`;
  }
  const o = $('.ln', m);
  o.setAttribute('viewBox', `0 0 ${W} ${H}`);
  o.innerHTML = ln;
}
