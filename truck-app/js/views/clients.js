/**
 * Customers: the list, and the file of one customer.
 */
import { CONTACT_ROLES } from '../config/constants.js';
import { TRAILER_KINDS } from '../config/vehicles.js';
import { clientProblems, clientStatement } from '../domain/client-account.js';
import { clientNames, clientStats, contactFor, findClient } from '../domain/clients.js';
import { isOn } from '../domain/features.js';
import { statementMessage } from '../domain/messages.js';
import { fieldHtml, optionsHtml } from '../lib/dom.js';
import { daysText, escapeHtml, formatDate, formatInt, money, moneyExact } from '../lib/format.js';
import { contactButtonsHtml, normalizePhone } from '../lib/phone.js';
import { state } from '../state/store.js';
import { cityField } from '../ui/fields.js';
import { tripLineHtml } from '../ui/trip.js';

const contactHtml = (c, big) =>
  contactButtonsHtml(c.phone, c.person || c.name, `السلام عليكم ${c.person || ''}، `, big, c.fake);

export function renderClients() {
  const L = clientNames()
    .map((name) => ({ c: findClient(name), s: clientStats(name) }))
    .sort((a, b) => b.s.late - a.s.late || b.s.income - a.s.income);
  return /* HTML */ `<div class="in">
    <section class="sec">
      <div class="row" style="justify-content:space-between">
        <h1>العملاء</h1>
        <button class="go" data-act="addclient">إضافة عميل</button>
      </div>
    </section>
    <div class="two">
      ${
        L.map(
          ({ c, s }) =>
            /* HTML */ `<div class="cust">
              <div class="row" style="justify-content:space-between">
                <div>
                  <h2>
                    <a class="t" href="#client" data-act="client" data-v="${escapeHtml(c.name)}"
                      >${escapeHtml(c.name)}</a
                    >
                  </h2>
                  <p class="soft">
                    ${formatInt(s.trips)} رحلات منتهية${s.open ? `، و${formatInt(s.open)} مفتوحة` : ''}، دخلها
                    ${money(s.income)}
                  </p>
                  ${s.owed ? `<p class="${s.late ? 'bad' : ''}">عليه ${money(s.owed)}${s.late ? `، منها ${money(s.late)} متأخرة` : ''}</p>` : ''}
                </div>
                ${contactHtml(c) || '<span class="soft">لا يوجد جوال</span>'}
              </div>
            </div>`,
        ).join('') || '<p class="sec">لا يوجد عملاء. يُضافون مع أول عرض سعر.</p>'
      }
    </div>
  </div>`;
}

/** Contact details; the name changes on the customer's trips too. */
const clientFormHtml = (c, isNew) =>
  /* HTML */ `<div class="grid" style="margin-top:12px;align-items:end">
      ${fieldHtml('cl-name', 'اسم العميل أو الشركة', c.name || '', 'autocomplete="off" maxlength="80"')}${fieldHtml('cl-person', 'الشخص المسؤول', c.person || '', 'autocomplete="off" maxlength="60"')}${fieldHtml('cl-phone', 'الجوال', c.phone || '', 'inputmode="tel" dir="ltr" autocomplete="off"')}${fieldHtml('cl-tax', 'الرقم الضريبي (للفاتورة)', c.tax || '', 'inputmode="numeric" dir="ltr" autocomplete="off" maxlength="15"')}<label
        >مهلة الدفع المعتادة<select id="cl-term">
          ${optionsHtml(
            [
              ['0', 'عند التسليم'],
              ['15', '15 يومًا'],
              ['30', '30 يومًا'],
              ['45', '45 يومًا'],
              ['60', '60 يومًا'],
              ['90', '90 يومًا'],
            ],
            String(c.term ?? 30),
          )}
        </select></label
      >${fieldHtml('cl-note', 'ملاحظة', c.note || '', 'autocomplete="off" maxlength="200"')}
    </div>
    <button class="go" style="margin-top:14px" data-act="saveclient" data-v="${escapeHtml(c.name || '')}">
      ${isNew ? 'إضافة العميل' : 'حفظ'}
    </button>`;

/** Periods of the statement in days; 0 is everything. */
export const STATEMENT_PERIODS = { 30: '30 يومًا', 90: '3 أشهر', 365: 'سنة', 0: 'الكل' };
export const DEFAULT_PERIOD = 90;

const TABS = [
  ['account', 'الحساب'],
  ['trips', 'الرحلات'],
  ['info', 'البيانات'],
];

const figure = (label, value, cls = '') =>
  `<div><span class="soft">${label}</span><strong class="${cls}">${value}</strong></div>`;

/** Figures, then every charge and payment with the balance after it, newest first. */
function accountHtml(c, s) {
  const days = STATEMENT_PERIODS[state.kdays] ? +state.kdays : DEFAULT_PERIOD,
    account = clientStatement(c.name, days),
    name = escapeHtml(c.name),
    to = contactFor(c.name, 'accounts'),
    phone = normalizePhone(to.phone),
    balance = (v) => (v < 0 ? `له ${moneyExact(-v)}` : moneyExact(v));
  return /* HTML */ `<section class="sec">
      <div class="fig">
        ${figure('عليه الآن', money(s.owed), s.late ? 'bad' : '')}${figure('رحلات منتهية', formatInt(s.trips))}${figure('دخلها دون ضريبة', money(s.income))}${isOn('profit') ? figure(s.profit < 0 ? 'خسارتنا منه' : 'ربحنا منه', money(Math.abs(s.profit)), s.profit < 0 ? 'bad' : 'good') : ''}
      </div>
      ${s.late ? `<p class="bad" style="margin-top:10px">منها ${money(s.late)} تأخر سدادها. <button data-act="remind" data-v="${name}">نسخ رسالة تذكير</button></p>` : ''}${s.payDays !== null ? `<p class="soft" style="margin-top:10px">يسدد عادة ${s.payDays ? `بعد ${daysText(s.payDays)} من التسليم` : 'عند التسليم'}.</p>` : ''}
    </section>
    <section class="sec">
      <h2>كشف الحساب</h2>
      <p class="soft">شامل الضريبة</p>
      <div class="chips">
        ${Object.entries(STATEMENT_PERIODS)
          .sort(([a], [b]) => (+a || 1e9) - (+b || 1e9))
          .map(
            ([k, label]) =>
              `<button type="button" data-act="kdays" data-v="${k}" aria-pressed="${+k === days}">${label}</button>`,
          )
          .join('')}
      </div>
      <div class="row" style="margin-top:12px">
        ${phone ? (to.fake ? '<button class="go" data-act="faketel">إرسال على واتساب</button>' : `<a class="btn go" target="_blank" rel="noopener" href="https://wa.me/${phone}?text=${encodeURIComponent(statementMessage(c.name, account))}">إرسال على واتساب</a>`) : `<button class="go" data-act="copystatement" data-v="${name}">نسخ الكشف</button>`}<button
          data-act="statementpdf"
          data-v="${name}"
        >
          ملف PDF
        </button>
      </div>
      ${
        account.rows.length || account.opening
          ? /* HTML */ `<ul class="items" id="stm">
              ${account.rows
                .slice()
                .reverse()
                .map(
                  (x) =>
                    /* HTML */ `<li>
                      <button class="item" data-act="trip" data-v="${x.trip}">
                        <span
                          >${escapeHtml(x.text)}<br /><small
                            >${[formatDate(x.at), escapeHtml(x.note), 'الرصيد ' + balance(x.balance)].filter(Boolean).join('، ')}</small
                          ></span
                        ><b class="${x.paid ? 'good' : ''}"
                          >${x.paid ? '− ' : ''}${moneyExact(x.paid || x.charge)}</b
                        >
                      </button>
                    </li>`,
                )
                .join('')}
              ${account.opening ? `<li class="item"><span>رصيد سابق</span><b>${balance(account.opening)}</b></li>` : ''}
            </ul>`
          : '<p class="soft" style="margin-top:12px">لا توجد حركة في هذه المدة.</p>'
      }
    </section>`;
}

const PROBLEMS_SHOWN = 4;

const problemHtml = (x) =>
  /* HTML */ `<li>
    <button class="item" data-act="trip" data-v="${x.trip}">
      <span><b>${x.kind}</b><br /><small>${escapeHtml(x.text)}</small></span
      ><small>${formatDate(x.at)}</small>
    </button>
  </li>`;

function tripsHtml(c, s) {
  const problems = clientProblems(c.name),
    more = problems.slice(PROBLEMS_SHOWN);
  return /* HTML */ `<section class="sec">
      <h2>المشاكل${problems.length ? `: ${formatInt(problems.length)}` : ''}</h2>
      ${
        problems.length
          ? /* HTML */ `<ul class="items">
                ${problems.slice(0, PROBLEMS_SHOWN).map(problemHtml).join('')}
              </ul>
              ${
                more.length
                  ? /* HTML */ `<details>
                      <summary>الأقدم (${formatInt(more.length)})</summary>
                      <ul class="items">
                        ${more.map(problemHtml).join('')}
                      </ul>
                    </details>`
                  : ''
              }`
          : '<p class="soft">لا توجد مشاكل مسجّلة معه.</p>'
      }
    </section>
    <section class="sec">
      <h2>رحلاته${s.last ? `، آخرها ${formatDate(s.last)}` : ''}</h2>
      ${s.all.map(tripLineHtml).join('') || '<p class="soft">لا توجد رحلات بعد.</p>'}
    </section>`;
}

const deleteButton = (act, id) =>
  `<button type="button" class="no" data-act="${act}" data-v="${id}">حذف</button>`;

function pricesHtml(c) {
  const L = c.prices || [];
  return /* HTML */ `<section class="sec">
    <h2>الأسعار المتفق عليها</h2>
    <p class="soft">دون ضريبة، وتُملأ وحدها في رحلاته.</p>
    ${
      L.length
        ? `<ul class="items">${L.map(
            (p) =>
              /* HTML */ `<li class="item">
                <span
                  >${escapeHtml(p.from)} ← ${escapeHtml(p.to)}<br /><small
                    >${escapeHtml(p.need || 'أي مقطورة')}</small
                  ></span
                ><span class="row"><b>${money(p.price)}</b>${deleteButton('delprice', p.id)}</span>
              </li>`,
          ).join('')}</ul>`
        : ''
    }
    <details ${L.length ? '' : 'open'}>
      <summary>إضافة سعر</summary>
      <div class="grid pair" style="margin-top:8px;align-items:end">
        ${cityField('cp-from', 'من', '')}${cityField('cp-to', 'إلى', '')}<label
          >المقطورة<select id="cp-need">
            ${optionsHtml([['', 'أي نوع'], ...Object.keys(TRAILER_KINDS).map((k) => [k, k])], '')}
          </select></label
        >${fieldHtml('cp-price', 'السعر', '', 'inputmode="decimal"')}
      </div>
      <button style="margin-top:12px" data-act="addprice" data-v="${escapeHtml(c.name)}">حفظ السعر</button>
    </details>
  </section>`;
}

function contactsHtml(c) {
  const L = c.contacts || [];
  return /* HTML */ `<section class="sec">
    <h2>مسؤولون آخرون</h2>
    ${
      L.length
        ? `<ul class="items">${L.map(
            (x) =>
              /* HTML */ `<li class="item">
                <span>${escapeHtml(x.name)}<br /><small>${CONTACT_ROLES[x.role]}</small></span
                ><span class="row"
                  >${contactButtonsHtml(x.phone, x.name, `السلام عليكم ${x.name}، `, 0, x.fake ?? c.fake)}${deleteButton('delcontact', x.id)}</span
                >
              </li>`,
          ).join('')}</ul>`
        : ''
    }
    <details ${L.length ? '' : 'open'}>
      <summary>إضافة مسؤول</summary>
      <div class="grid pair" style="margin-top:8px;align-items:end">
        ${fieldHtml('cc-name', 'الاسم', '', 'autocomplete="off" maxlength="60"')}<label
          >مسؤول عن<select id="cc-role">
            ${optionsHtml(Object.entries(CONTACT_ROLES), 'accounts')}
          </select></label
        >${fieldHtml('cc-phone', 'الجوال', '', 'inputmode="tel" dir="ltr" autocomplete="off" placeholder="05xxxxxxxx"')}
      </div>
      <button style="margin-top:12px" data-act="addcontact" data-v="${escapeHtml(c.name)}">
        حفظ المسؤول
      </button>
    </details>
  </section>`;
}

export function renderClient() {
  const back = '<button data-act="view" data-v="clients">كل العملاء</button>';
  if (!clientNames().includes(state.kf))
    return /* HTML */ `<div class="in">
      <section class="sec">
        ${back}
        <h1 style="margin-top:14px">عميل جديد</h1>
        ${clientFormHtml({}, true)}
      </section>
    </div>`;
  const c = findClient(state.kf),
    s = clientStats(c.name),
    name = escapeHtml(c.name),
    tabs = TABS.filter(([k]) => k !== 'account' || isOn('due')),
    tab = tabs.some(([k]) => k === state.ktab) ? state.ktab : tabs[0][0];
  return /* HTML */ `<div class="in">
    <section class="sec">
      ${back}
      <div class="row" style="justify-content:space-between;margin-top:14px">
        <div>
          <h1>${name}</h1>
          <p class="soft">${escapeHtml(c.person || '')}</p>
        </div>
        ${contactHtml(c, true)}
      </div>
      <div class="row" style="margin-top:14px">
        <button class="go" data-act="direct" data-v="${name}">رحلة مباشرة له</button
        ><button data-f="quotes" data-act="quotefor" data-v="${name}">عرض سعر له</button
        ><button data-f="quotes" data-act="custpage" data-v="${name}">صفحته كما يراها</button>
      </div>
      <div class="seg" role="group" aria-label="أقسام الملف" style="margin-top:20px">
        ${tabs
          .map(
            ([k, label]) =>
              `<button type="button" data-act="ktab" data-v="${k}" aria-pressed="${tab === k}">${label}</button>`,
          )
          .join('')}
      </div>
    </section>
    ${
      tab === 'account'
        ? accountHtml(c, s)
        : tab === 'trips'
          ? tripsHtml(c, s)
          : `<section class="sec"><h2>بياناته</h2>${clientFormHtml(c)}</section>${contactsHtml(c)}${pricesHtml(c)}`
    }
  </div>`;
}
