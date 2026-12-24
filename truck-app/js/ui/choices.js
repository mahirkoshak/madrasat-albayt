/**
 * A question with several answers, over a form that stays as it is.
 */
import { shrinkImage } from '../lib/dom.js';
import { escapeHtml, isoDate } from '../lib/format.js';
import { keepPicture } from '../lib/pictures.js';
import { toast } from './toast.js';

/** The answer works only after this time, so that a double tap cannot answer for the user. */
const WAIT_MS = 400;

export const dateField = (value = '') =>
  /* HTML */ `<label
    >تاريخ الانتهاء الجديد (إن كان معروفًا)<input
      type="date"
      id="st-date"
      min="${isoDate(Date.now())}"
      value="${value}"
  /></label>`;

export const pictureButton = (text) =>
  /* HTML */ `<label class="btn go up"
    >${text}<input type="file" id="st-file" accept="image/*" hidden
  /></label>`;

/**
 * on: { value of a button: function }. problem(value): why this answer cannot be taken yet, or ''.
 * picture(kept, date): a picture was chosen. Leaving in any other way runs back().
 * The functions get the date that was typed.
 */
export function openChoices({ title, note, body = '', buttons, on, problem, picture, back }) {
  document.querySelector('#sure')?.remove();
  const dialog = document.createElement('dialog'),
    opened = Date.now(),
    readDate = () => +new Date(dialog.querySelector('#st-date')?.value + 'T12:00') || 0;
  let run = back;
  dialog.id = 'sure';
  dialog.className = 'choices';
  dialog.setAttribute('aria-labelledby', 'sure-title');
  dialog.innerHTML = /* HTML */ `<form method="dialog">
    <h2 id="sure-title" tabindex="-1" autofocus>${escapeHtml(title)}</h2>
    ${note ? `<p>${escapeHtml(note)}</p>` : ''}${body}
    <div class="row">${buttons}<button value="back" formnovalidate>رجوع</button></div>
  </form>`;
  dialog.addEventListener('submit', (e) => {
    e.stopPropagation(); // events/submit.js handles the forms of the pages
    const value = e.submitter?.value,
      trouble = value === 'back' ? '' : problem?.(value);
    if (trouble) toast(trouble);
    if (trouble || Date.now() - opened < WAIT_MS) return e.preventDefault();
    run = on[value] || back;
  });
  dialog.addEventListener('input', (e) => e.stopPropagation());
  dialog.addEventListener('change', (e) => {
    e.stopPropagation();
    const file = e.target.files?.[0];
    if (file)
      shrinkImage(
        file,
        (url) =>
          keepPicture(url).then((kept) => {
            run = (date) => picture(kept, date);
            dialog.close();
          }),
        1300,
        0.72,
      );
  });
  dialog.addEventListener('click', (e) => e.target === dialog && dialog.close());
  dialog.addEventListener('close', () => {
    const date = readDate();
    dialog.remove();
    run?.(date);
  });
  document.body.append(dialog);
  dialog.showModal();
}
