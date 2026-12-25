/**
 * Workshops: how much each one took, and the usual price of each job.
 */
import { findVehicle } from '../domain/fleet.js';
import { highPrice, jobPrices, workshopTotals } from '../domain/workshops.js';
import { escapeHtml, formatDate, money } from '../lib/format.js';
import { pictureHtml } from '../lib/pictures.js';
import { state } from '../state/store.js';

const PERIODS = { 30: '30 يومًا', 90: '3 أشهر', 365: 'سنة' };

const invoiceHtml = (e) => {
  const high = highPrice(e);
  return /* HTML */ `<li class="item">
    <span
      ><b>${escapeHtml(e.job || e.note || e.kind)}</b
      >${high ? ` <em class="bad">المعتاد ${money(high.usual)}</em>` : ''}<br /><small
        >${formatDate(e.at)}، ${escapeHtml(findVehicle(e.truck)?.name || '')}</small
      >${e.photo ? `<span class="ph">${pictureHtml(e.photo, 'الفاتورة')}</span>` : ''}</span
    ><b class="${high ? 'bad' : ''}">${money(e.amount)}</b>
  </li>`;
};

const workshopHtml = (g) =>
  /* HTML */ `<details class="tr">
    <summary>
      <div class="row">
        <div style="margin-inline-end:auto">
          <h3>${escapeHtml(g.name || 'بلا اسم ورشة')}</h3>
          <span class="soft">${g.list.length === 1 ? 'فاتورة واحدة' : `${g.list.length} فواتير`}</span
          >${g.high ? `<span class="bad">، ${g.high} أعلى من المعتاد</span>` : ''}
        </div>
        <span class="net">${money(g.total)}</span>
      </div>
    </summary>
    <ul class="items">
      ${g.list.map(invoiceHtml).join('')}
    </ul>
  </details>`;

export function renderWorkshops() {
  const days = PERIODS[state.shopdays] ? +state.shopdays : 30,
    L = workshopTotals(days),
    total = L.reduce((s, g) => s + g.total, 0),
    jobs = jobPrices();
  return /* HTML */ `<div class="top">
      <div class="in">
        <h1>الورش أخذت ${money(total)}</h1>
        <div class="tabs-row" role="group" aria-label="الفترة">
          ${Object.entries(PERIODS)
            .map(
              ([k, label]) =>
                `<button data-act="shopdays" data-v="${k}" aria-pressed="${+k === days}">${label}</button>`,
            )
            .join('')}
        </div>
      </div>
    </div>
    <div class="in">
      <section class="sec">
        <h2>كل ورشة</h2>
        <div class="bars">
          ${L.map(workshopHtml).join('') || '<p class="soft">لا توجد فواتير صيانة أو كفرات في هذه الفترة.</p>'}
        </div>
      </section>
      ${
        jobs.length
          ? /* HTML */ `<section class="sec">
              <h2>أسعار الأعمال المتكررة</h2>
              <div class="scroll">
                <table class="reg">
                  <thead>
                    <tr>
                      ${['العمل', 'المرات', 'الأقل', 'المعتاد', 'الأعلى'].map((x) => `<th>${x}</th>`).join('')}
                    </tr>
                  </thead>
                  <tbody>
                    ${jobs
                      .map(
                        (j) =>
                          /* HTML */ `<tr>
                            <td><b>${escapeHtml(j.job)}</b></td>
                            <td>${j.n}</td>
                            <td>${money(j.low)}</td>
                            <td>${money(j.usual)}</td>
                            <td class="${j.high > j.usual * 1.3 ? 'bad' : ''}">${money(j.high)}</td>
                          </tr>`,
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>
            </section>`
          : ''
      }
    </div>`;
}
