/**
 * Every change, newest first.
 */
import { escapeHtml, formatDateTime } from '../lib/format.js';
import { state } from '../state/store.js';

export function renderChangeLog() {
  const L = [...(state.log || [])].reverse();
  return /* HTML */ `<div class="in">
    <section class="sec">
      <h1>النسخ الاحتياطي</h1>

      <div class="row" style="margin-top:12px">
        <button class="go" data-act="backup">حفظ نسخة</button
        ><label class="file"
          >استعادة نسخة<input type="file" id="restore" accept="application/json,.json"
        /></label>
      </div>
    </section>
    <section class="sec">
      <h2>سجل التغييرات</h2>
      <p class="soft">آخر 300 تغيير</p>
      ${
        L.length
          ? /* HTML */ `<table class="stack" style="margin-top:14px">
              <thead>
                <tr>
                  <th>الوقت</th>
                  <th>التغيير</th>
                </tr>
              </thead>
              <tbody>
                ${L.map((x) => `<tr><td data-l="الوقت">${formatDateTime(x.at)}</td><td data-l="التغيير">${escapeHtml(x.m)}</td></tr>`).join('')}
              </tbody>
            </table>`
          : '<p style="margin-top:14px">لا توجد تغييرات بعد.</p>'
      }
    </section>
  </div>`;
}
