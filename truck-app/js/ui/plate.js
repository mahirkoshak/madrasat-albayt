/**
 * The number plate as it looks on the truck: Arabic above, Latin below. Shown on pages, and filled in forms.
 */
import { arabicDigits, cleanPlate, latinLetters, letterFit, plateText, readPlate } from '../domain/plates.js';
import { escapeHtml } from '../lib/format.js';

const spaced = (letters) => [...letters].join(' ');

/** Every sign in a box of its own, so that they stand apart evenly as on a real plate. */
const signs = (text) => [...text].map((sign) => `<b>${sign}</b>`).join('');

/** Goods transport carries the yellow strip. */
const STRIP = '<i aria-hidden="true"><small>السعودية</small><b>K</b><b>S</b><b>A</b></i>';

/** A small plate next to a name, or nothing. */
export function plateHtml(stored) {
  const plate = cleanPlate(stored);
  if (!plate) return '';
  const { l, n } = plate;
  return /* HTML */ `<span class="plate" dir="ltr" role="img" aria-label="لوحة ${plateText(plate)}"
    ><span class="ar-n">${signs(arabicDigits(n))}</span
    ><span class="ar-l" dir="rtl" style="--fit:${letterFit(l)}">${signs(l)}</span
    ><span class="en-n">${signs(n)}</span><span class="en-l">${signs(latinLetters(l))}</span>${STRIP}</span
  >`;
}

/**
 * The plate as a field. `target` says whose it is: 'new', 'ob:0' for a row of the first setup, or a vehicle's id.
 * Letters can be typed in either row; the other row follows. events/plate.js does the typing.
 */
export function plateFieldHtml(target, plate) {
  const { l, n } = readPlate(`${plate?.l ?? ''}${plate?.n ?? ''}`),
    text = 'type="text" autocomplete="off" autocorrect="off" spellcheck="false"';
  return /* HTML */ `<fieldset class="plate-field">
    <legend>اللوحة</legend>
    <div class="plate" dir="ltr" data-plate="${escapeHtml(target)}">
      <output class="ar-n" aria-hidden="true">${signs(arabicDigits(n))}</output
      ><input
        class="ar-l"
        style="--fit:${letterFit(l)}"
        data-row="arabic"
        dir="rtl"
        ${text}
        aria-label="حروف اللوحة بالعربي"
        placeholder="ا ب ح"
        value="${spaced(l)}"
      /><input
        class="en-n"
        data-row="digits"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        aria-label="أرقام اللوحة"
        placeholder="1234"
        value="${n}"
      /><input
        class="en-l"
        data-row="latin"
        ${text}
        autocapitalize="characters"
        aria-label="حروف اللوحة بالإنجليزي"
        placeholder="J B A"
        value="${spaced(latinLetters(l))}"
      />${STRIP}
    </div>
  </fieldset>`;
}

/** Read the plate from its field after typing in one box, and fill the other boxes. */
export function syncPlateField(field, typed, rewriteTyped) {
  const box = (row) => field.querySelector(`[data-row=${row}]`),
    read = readPlate(typed.value),
    before = readPlate(box('arabic').value).l,
    isDigits = typed.dataset.row === 'digits',
    l = isDigits ? read.l || before : read.l,
    n = isDigits || read.n ? read.n : readPlate(box('digits').value).n,
    fill = { arabic: spaced(l), latin: spaced(latinLetters(l)), digits: n };
  for (const [row, value] of Object.entries(fill)) {
    const input = box(row);
    if ((input !== typed || rewriteTyped) && input.value !== value) input.value = value;
  }
  box('arabic').style.setProperty('--fit', letterFit(l));
  field.querySelector('output').innerHTML = signs(arabicDigits(n)); // digits only, see readPlate
  return { l, n };
}
