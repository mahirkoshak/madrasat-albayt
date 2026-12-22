/**
 * The question before a step that matters: money, approvals, sending, deleting. One tap must never do it.
 */
import { escapeHtml, parseNumber } from '../lib/format.js';

/** The answer works only after this time, so that a double tap cannot answer for the user. */
const WAIT_MS = 400;

/**
 * ask({ title, note, yes, no, danger, amount }, run)
 * title and note are plain text. With `amount` the dialog shows a field with that sum, and run gets what it holds.
 */
export function ask({ title, note = '', yes, no = 'رجوع', danger = false, amount }, run) {
  document.querySelector('#sure')?.remove();
  const dialog = document.createElement('dialog');
  dialog.id = 'sure';
  dialog.setAttribute('aria-labelledby', 'sure-title');
  dialog.innerHTML = /* HTML */ `<form method="dialog">
    <h2 id="sure-title">${escapeHtml(title)}</h2>
    ${note ? `<p>${escapeHtml(note)}</p>` : ''}
    ${
      amount === undefined
        ? ''
        : `<label>المبلغ:<input id="sure-amount" inputmode="decimal" autocomplete="off" value="${amount}" /></label>`
    }
    <div class="row">
      <button value="yes" class="${danger ? 'danger' : 'go'}" disabled>${escapeHtml(yes)}</button
      ><button value="no" formnovalidate autofocus>${escapeHtml(no)}</button>
    </div>
  </form>`;
  const yesButton = dialog.querySelector('[value=yes]');
  dialog.addEventListener('submit', (e) => {
    e.stopPropagation(); // events/submit.js handles the forms of the pages
    if (e.submitter !== yesButton) return;
    const field = dialog.querySelector('#sure-amount'),
      value = field && parseNumber(field.value);
    dialog.addEventListener('close', () => run(value), { once: true });
  });
  dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  setTimeout(() => (yesButton.disabled = false), WAIT_MS);
}
