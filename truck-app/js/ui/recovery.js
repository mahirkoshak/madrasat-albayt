/**
 * What is shown when something breaks. The data is never touched: the user can keep a copy of it and go on.
 */
import { STORAGE_KEY } from '../config/constants.js';
import { $ } from '../lib/dom.js';
import { isoDate } from '../lib/format.js';
import { saveFile } from '../lib/share.js';

/** Instead of a page that could not be drawn. The menus still work. */
export const brokenPageHtml = () =>
  /* HTML */ `<div class="in">
    <section class="sec">
      <h1>تعذّر فتح هذه الصفحة</h1>
      <p>بياناتك محفوظة. افتح صفحة أخرى، أو احفظ نسخة منها.</p>
      <div class="row" style="margin-top:16px">
        <button class="go" data-act="view" data-v="fleet">الرئيسية</button
        ><button data-act="backup">حفظ نسخة</button>
      </div>
    </section>
  </div>`;

/** Instead of the whole app, when the saved ledger cannot be opened at all. The click handlers do not run yet. */
export function showRecovery() {
  $('#app').innerHTML = /* HTML */ `<div class="in">
    <section class="sec">
      <h1>تعذّر فتح دفترك</h1>
      <p>بياناتك ما زالت محفوظة في هذا الجهاز. نزّل نسخة منها قبل أي خطوة أخرى.</p>
      <div class="row" style="margin-top:16px">
        <button class="go" id="rec-save">تنزيل نسخة من بياناتي</button
        ><button id="rec-again">المحاولة مرة أخرى</button
        ><button class="no" id="rec-new">البدء من جديد</button>
      </div>
    </section>
  </div>`;
  const saved = () => localStorage.getItem(STORAGE_KEY) || '';
  $('#rec-save').onclick = (e) => {
    e.stopPropagation();
    saveFile(
      new File([saved()], `truck-ledger-${isoDate(Date.now())}-raw.json`, { type: 'application/json' }),
    );
  };
  $('#rec-again').onclick = () => location.reload();
  $('#rec-new').onclick = () => {
    if (!confirm('البدء من جديد؟ تبقى البيانات القديمة محفوظة جانبًا في هذا الجهاز.')) return;
    localStorage.setItem(`${STORAGE_KEY}-unreadable`, saved());
    localStorage.removeItem(STORAGE_KEY);
    location.reload();
  };
}
