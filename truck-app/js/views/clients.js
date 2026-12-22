/**
 * Customers: the list, and the file of one customer.
 */
import { clientNames, clientStats, findClient } from '../domain/clients.js';
import { fieldHtml, optionsHtml } from '../lib/dom.js';
import { daysText, escapeHtml, formatDate, formatInt, money } from '../lib/format.js';
import { contactButtonsHtml } from '../lib/phone.js';
import { state } from '../state/store.js';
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
    figure = (label, value, cls = '') =>
      `<div><span class="soft">${label}</span><strong class="${cls}">${value}</strong></div>`;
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
        <button class="go" data-f="quotes" data-act="quotefor" data-v="${name}">عرض سعر له</button
        ><button data-f="quotes" data-act="custpage" data-v="${name}">عرض صفحته كما يراها</button>
      </div>
      <div class="fig">
        ${figure('رحلات منتهية', formatInt(s.trips))}${figure('دخلها دون ضريبة', money(s.income))}${figure(s.profit < 0 ? 'خسارتنا منه' : 'ربحنا منه', money(Math.abs(s.profit)), s.profit < 0 ? 'bad' : 'good')}${figure('عليه الآن', money(s.owed), s.late ? 'bad' : '')}
      </div>
      ${s.late ? `<p class="bad" style="margin-top:10px">منها ${money(s.late)} تأخر سدادها. <button data-act="remind" data-v="${name}">نسخ رسالة تذكير</button></p>` : ''}${s.payDays !== null ? `<p class="soft" style="margin-top:10px">يسدد عادة ${s.payDays ? `بعد ${daysText(s.payDays)} من التسليم` : 'عند التسليم'}.</p>` : ''}
    </section>
    <section class="sec">
      <h2>بياناته</h2>
      ${clientFormHtml(c)}
    </section>
    <section class="sec">
      <h2>رحلاته${s.last ? `، آخرها ${formatDate(s.last)}` : ''}</h2>
      ${s.all.map(tripLineHtml).join('') || '<p class="soft">لا توجد رحلات بعد.</p>'}
    </section>
  </div>`;
}
