/**
 * What the driver sees on his phone, in his language: his trip, expenses, problems and trip list.
 */
import { custodyOf, hasCustody } from '../domain/custody.js';
import { isOn } from '../domain/features.js';
import { isFuelRun } from '../domain/fuel.js';
import { fromName, toName } from '../domain/trip-places.js';
import { RUNNING_STATUSES } from '../config/constants.js';
import { activeDrivers, findDriver } from '../domain/drivers.js';
import { findTrailer, findTruck } from '../domain/fleet.js';
import {
  activeTrip,
  activeTrips,
  arrivedAtStop,
  currentStop,
  findTrip,
  isDelivered,
  proofCode,
  tripTruckName,
} from '../domain/trips.js';
import { bookingsOf, openIssues } from '../domain/workflow.js';
import { DRIVER_TEXT } from '../i18n/driver-text.js';
import { fieldHtml, optionsHtml } from '../lib/dom.js';
import { formatInt, escapeHtml, formatDate, money, moneyExact } from '../lib/format.js';
import { contactButtonsHtml } from '../lib/phone.js';
import { pictureHtml } from '../lib/pictures.js';
import { state } from '../state/store.js';
import { draftOf } from '../ui/render.js';
import { officeBarHtml } from '../ui/phone-frame.js';

const isRunning = (r) => RUNNING_STATUSES.includes(r.status);

/** The driver on screen: one of ours, or the driver of an outside carrier. */
function shownDriver() {
  const trip = state.drv?.[0] === 'x' ? findTrip(state.drv.slice(1)) : null;
  if (trip?.ext) return { id: state.drv, name: trip.ext.driver || trip.ext.name, outside: trip };
  const d = findDriver(state.drv);
  return d && !d.gone ? d : activeDrivers().find((x) => activeTrip(x.id)) || activeDrivers()[0];
}

/** Choices above the phone, for the office only. */
function toolbarHtml(d) {
  const outside = state.trips.filter((x) => x.ext && isRunning(x));
  return officeBarHtml(
    /* HTML */ `<label
        >العرض كسواق<select id="drv">
          ${optionsHtml(
            [
              ...activeDrivers().map((x) => [x.id, x.name + (activeTrip(x.id) ? '، لديه رحلة' : '')]),
              ...outside.map((x) => ['x' + x.id, (x.ext.driver || x.ext.name) + '، خارجية']),
            ],
            d.id,
          )}
        </select></label
      ><label
        >لغة السواق<select id="lang">
          ${optionsHtml(
            [
              ['ar', 'العربية'],
              ['en', 'English'],
              ['ur', 'اردو'],
              ['hi', 'हिन्दी'],
            ],
            state.lang,
          )}
        </select></label
      >`,
  );
}

/** Cities of the trip and its main facts. */
function tripFactsHtml(r, A) {
  const c = currentStop(r),
    stops = c.k === 'p' ? A.lp : A.dp,
    next = encodeURIComponent(c.place === c.city ? c.city : `${c.place}، ${c.city}`),
    list = (first, more) => [first, ...more].map(escapeHtml).join(' + ');
  return /* HTML */ `<div class="leg">
      <div>
        <small>${A.from}</small
        ><b
          >${list(
            fromName(r),
            (r.loads || []).map((x) => x.city),
          )}</b
        >
      </div>
      <i aria-hidden="true"></i>
      <div>
        <small>${A.to}</small
        ><b>${(r.more || []).map((x) => escapeHtml(x.city) + ' + ').join('')}${escapeHtml(toName(r))}</b>
      </div>
    </div>
    ${c.n > 1 ? `<p style="font-weight:600;margin-top:10px">${stops} ${c.j} ${A.of} ${c.n}: ${escapeHtml(c.place)}</p>` : ''}
    <dl>
      <dt>${A.cargo}</dt>
      <dd>
        ${escapeHtml(r.cargo)}${isFuelRun(r) ? (r.liters ? `، ${formatInt(r.liters)} L` : '') : `، ${r.weight} ${A.ton}`}
      </dd>
      ${r.trailer ? `<dt>${A.trl}</dt><dd>${escapeHtml(findTrailer(r.trailer)?.name || '')}</dd>` : ''}
      <dt>${A.bayan}</dt>
      <dd>${escapeHtml(r.bayan) || `<span class="bad">${A.nob}</span>`}</dd>
      ${c.k === 'p' && r.loadDate ? `<dt>${A.loadOn}</dt><dd>${formatDate(r.loadDate)}</dd>` : ''}${r.eta ? `<dt>${A.eta}</dt><dd>${formatDate(r.eta)}</dd>` : ''}
    </dl>
    ${arrivedAtStop(r, c) ? '' : `<p style="margin-top:12px"><a class="t" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=${next}">${A.route}</a></p>`}`;
}

/** Photos, name, signature and code at a stop. */
function proofFormHtml(r, A) {
  const c = currentStop(r),
    pick = c.k === 'p',
    k = c.key,
    D = state.draft[k] || { photos: [], name: '', note: '', sig: '', otp: '' };
  return /* HTML */ `${photoFieldHtml(k, D, A.photos, A)}
    <label class="ck"
      ><input type="checkbox" id="p-bad" data-ck="${k}" ${D.bad ? ' checked' : ''} />${A.badq}</label
    >
    ${fieldHtml('p-name', pick ? A.giver : A.taker, D.name, `data-d="${k}" data-k="name" autocomplete="off"`)}<label
      >${D.bad ? A.badn : pick ? A.cond : A.dmg}<textarea id="p-note" rows="2" data-d="${k}" data-k="note">
${escapeHtml(D.note)}</textarea>
    </label>
    <p style="margin-top:14px;font-size:14px" class="soft">${A.sign}</p>
    <canvas id="sig" data-d="${k}" role="img" aria-label="${A.sign}"></canvas
    ><button data-act="clr" data-v="${k}" style="margin-top:6px">${A.clear}</button>
    ${fieldHtml('p-otp', pick ? A.otpg : A.otp, D.otp, `data-d="${k}" data-k="otp" inputmode="numeric" maxlength="4" autocomplete="off"`)}
    <p class="soft otp">${A.otpn} <b>${proofCode(k)}</b></p>
    <button class="go" data-act="${pick ? 'picked' : 'dropped'}" data-v="${r.id}">
      ${pick ? A.okp : A.okd}
    </button>`;
}

/** Camera button with the pictures taken so far. */
const photoFieldHtml = (key, D, label, A) =>
  /* HTML */ `<p style="margin-top:18px;font-weight:600">${label}</p>
    <div class="ph">${D.photos.map((p) => pictureHtml(p, '')).join('')}</div>
    <div class="row">
      <label class="file"
        >${A.take}<input type="file" accept="image/*" capture="environment" data-up="${key}" /></label
      ><button data-act="sph" data-v="${key}">${A.sample}</button>
    </div>`;

/** Choices as buttons. */
const choicesHtml = (key, options, chosen) =>
  `<div class="chips" style="margin-top:12px">${Object.entries(options)
    .map(
      ([k, l]) =>
        `<button type="button" data-act="rkind" data-v="${key}:${k}" aria-pressed="${k === chosen}">${l}</button>`,
    )
    .join('')}</div>`;

function tripTab(r, L, A) {
  if (!r) return `<h2>${A.none}</h2><p>${A.none2}</p>`;
  const c = currentStop(r),
    pick = c.k === 'p',
    at = arrivedAtStop(r, c),
    switcher =
      L.length > 1
        ? /* HTML */ `<p class="soft">${A.many}</p>
            <div class="chips" style="margin:6px 0 14px">
              ${L.map((x) => `<button data-act="dt" data-v="${x.id}" aria-pressed="${x === r}">${escapeHtml(x.cargo)}، ${escapeHtml(x.to)}</button>`).join('')}
            </div>`
        : '';
  return /* HTML */ `${switcher}${openIssues(r)
      .map(
        (x) =>
          `<div class="box warnbox" style="margin:0 0 14px"><b>${A.kinds[x.kind] || A.kinds.other}</b><p>${A.open}</p></div>`,
      )
      .join('')}
    <h2>${at ? (pick ? A.pick : A.drop) : pick ? A.goload : A.way}</h2>
    ${tripFactsHtml(r, A)}
    ${at ? proofFormHtml(r, A) : `<button class="go" data-act="arrive" data-v="${r.id}">${pick ? A.arrL : A.arrived}</button>`}`;
}

function expenseTab(r, A) {
  if (!r) return `<h2>${A.expTitle}</h2><p>${A.noExpTrip}</p>`;
  const D = draftOf('road'),
    kind = D.kind || 'ديزل',
    mine = state.exps.filter((e) => e.trip === r.id).sort((a, b) => b.at - a.at);
  return /* HTML */ `<h2>${A.expTitle}</h2>
    ${isOn('cash') && hasCustody(r.driver) ? `<p>${A.custody}: <b>${money(custodyOf(r.driver).balance)}</b></p>` : ''}
    <p class="soft">${escapeHtml(fromName(r))} ← ${escapeHtml(toName(r))}</p>
    ${choicesHtml('road', A.exps, kind)}${fieldHtml('d-amount', A.amount, D.amount || '', 'data-d="road" data-k="amount" inputmode="decimal" autocomplete="off"')}${kind === 'ديزل' ? fieldHtml('d-liters', A.liters, D.liters || '', 'data-d="road" data-k="liters" inputmode="decimal" autocomplete="off"') : ''}${photoFieldHtml('road', D, A.invoice, A)}${fieldHtml('d-note', A.note, D.note, 'data-d="road" data-k="note" maxlength="160" autocomplete="off"')}
    <button class="go" data-act="roadexp" data-v="${r.id}">${A.sendExp}</button>
    <h3 style="margin-top:24px">${A.mine}</h3>
    ${
      mine
        .map(
          (e) =>
            /* HTML */ `<div class="line">
              <span
                >${A.exps[e.kind] || escapeHtml(e.kind)}<br /><small class="soft"
                  >${formatDate(e.at)}${e.by ? '، ' + (e.wait ? A.waiting : A.okd2) : ''}</small
                ></span
              ><b>${moneyExact(e.amount)}</b>
            </div>`,
        )
        .join('') || `<p class="soft">${A.noExp}</p>`
    }`;
}

function issueTab(r, A) {
  if (!r) return `<h2>${A.none}</h2><p>${A.none2}</p>`;
  const D = draftOf('issue');
  return /* HTML */ `<h2>${A.issueTitle}</h2>
    ${choicesHtml('issue', A.kinds, D.kind)}
    <div style="margin-top:14px">
      <button type="button" class="stopq" data-act="rstop" data-v="issue" aria-pressed="${!!D.stop}">
        ${A.stopq}
      </button>
    </div>
    ${photoFieldHtml('issue', D, A.take, A)}${fieldHtml('d-inote', A.note, D.note, 'data-d="issue" data-k="note" maxlength="200" autocomplete="off"')}
    <button class="go" data-act="issue" data-v="${r.id}">${A.sendIssue}</button>`;
}

function listTab(d, A) {
  const line = (r) =>
      /* HTML */ `<div class="line">
        <span
          ><b>${escapeHtml(fromName(r))} ← ${escapeHtml(toName(r))}</b><br /><small class="soft"
            >${escapeHtml(r.cargo)}، ${escapeHtml(tripTruckName(r))}</small
          ></span
        ><span>${formatDate(r.endAt || r.loadDate || r.eta)}</span>
      </div>`,
    next = bookingsOf(d.id),
    past = state.trips
      .filter((r) => r.driver === d.id && isDelivered(r))
      .sort((a, b) => b.endAt - a.endAt)
      .slice(0, 8);
  return /* HTML */ `<h2>${A.upcoming}</h2>
    ${next.map(line).join('') || `<p class="soft">${A.noTrips}</p>`}
    <h2 style="margin-top:24px">${A.past}</h2>
    ${past.map(line).join('') || `<p class="soft">${A.noTrips}</p>`}`;
}

/** Expenses can still come in after the delivery, on the way back. */
const expenseTrip = (d, running) =>
  running ||
  state.trips
    .filter((r) => r.driver === d.id && r.status === 'delivered' && findTruck(r.truck))
    .sort((a, b) => b.endAt - a.endAt)[0];

export function renderDriverScreen() {
  const d = shownDriver();
  if (!d) return '<div class="in"><p class="sec">لا يوجد سواقين. أضفهم من صفحة السواقين.</p></div>';
  const A = DRIVER_TEXT[state.lang],
    L = d.outside ? [d.outside].filter(isRunning) : activeTrips(d.id),
    r = L.find((x) => x.id === state.dt) || L[0],
    tabs = d.outside
      ? { trip: A.tabTrip, issue: A.tabIssue }
      : { trip: A.tabTrip, exp: A.tabExp, issue: A.tabIssue, list: A.tabList },
    tab = tabs[state.dtab] ? state.dtab : 'trip',
    body = {
      trip: () => tripTab(r, L, A),
      exp: () => expenseTab(expenseTrip(d, r), A),
      issue: () => issueTab(r, A),
      list: () => listTab(d, A),
    }[tab](),
    ltr = ['hi', 'en'].includes(state.lang);
  return /* HTML */ `<div class="in">
    ${toolbarHtml(d)}
    <div class="phone" dir="${ltr ? 'ltr' : 'rtl'}" lang="${state.lang}">
      <div class="hd">
        <div>
          <h2>${escapeHtml(d.name)}</h2>
          <p>${r ? escapeHtml(tripTruckName(r)) : ''}</p>
        </div>
        ${contactButtonsHtml(state.cfg.phone, A.call, '', 0, state.cfg.fake)}
      </div>
      <div class="bd">${body}</div>
      <div class="tabs" role="group">
        ${Object.entries(tabs)
          .map(([k, l]) => `<button data-act="dtab" data-v="${k}" aria-pressed="${k === tab}">${l}</button>`)
          .join('')}
      </div>
    </div>
  </div>`;
}
