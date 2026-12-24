/**
 * What the program asks when the chosen truck, trailer or driver has a problem. Nothing is forbidden:
 * the owner says that the paper was renewed (with its picture now or later), or goes on and takes it upon himself.
 */
import { replacePart } from '../domain/parts.js';
import { awaitsDate, paperDate, paperOwner, renewPaper } from '../domain/renewals.js';
import { isoDate } from '../lib/format.js';
import { addLogEntry, saveState } from '../state/store.js';
import { dateField, openChoices, pictureButton } from './choices.js';
import { requestButtonHtml } from './requests.js';
import { toast } from './toast.js';

/** What the owner took upon himself: form → Set of texts. A form is 'new' or the id of a trip. */
const accepted = new Map();
const textOf = (check, issue) => `${check.x.name}: ${issue.text}`;

export const forgetAccepted = (form) => accepted.delete(form);
export const isAccepted = (form, check, issue) => !!accepted.get(form)?.has(textOf(check, issue));

/** What was accepted for these checks, to keep on the trip. */
export const acceptedOf = (form, checks) =>
  checks.flatMap((c) =>
    c.issues.filter((i) => isAccepted(form, c, i)).map((i) => ({ text: textOf(c, i), at: Date.now() })),
  );

/** Save without drawing the page again, because a form is open on it. */
function saveQuietly(message, fn) {
  fn();
  addLogEntry(message);
  saveState();
  toast(message);
}

/** Ask the driver or the person in charge, from inside the question. Without a known number there is nothing to open. */
const requestRow = (x) => {
  const button = requestButtonHtml(x);
  return button && !button.includes('data-act="manager"') ? `<p>${button}</p>` : '';
};

function askAbout(form, check, issue, count, next, back) {
  const { x } = check,
    accept = () => {
      if (!accepted.has(form)) accepted.set(form, new Set());
      accepted.get(form).add(textOf(check, issue));
      next();
    },
    title = textOf(check, issue),
    more = count > 1 ? ` (وبعدها ${count - 1})` : '';
  if (issue.kind === 'shop')
    return openChoices({
      title,
      note: 'هل خرجت؟' + more,
      buttons: '<button class="go" value="out">نعم، خرجت من الورشة</button>',
      on: {
        out: () => {
          saveQuietly(`${x.name} خرجت من الورشة`, () => (x.shop = false));
          next();
        },
      },
      back,
    });
  if (issue.kind === 'part')
    return openChoices({
      title,
      note: 'العمر تقديري من قراءة العداد.' + more,
      body: requestRow(x),
      buttons:
        '<button class="go" value="done">تم التغيير</button><button value="go">متابعة على مسؤوليتي</button>',
      on: {
        done: () => {
          saveQuietly(`${x.name}: سُجّل التغيير`, () => replacePart(x, issue.key));
          next();
        },
        go: accept,
      },
      back,
    });
  const renew = (date, pic) => {
    saveQuietly(pic || date ? `${x.name}: حُفظ التجديد` : `${x.name}: سنذكّرك بإكمال الوثيقة`, () =>
      renewPaper(x, issue.key, { date, pic }),
    );
    next();
  };
  openChoices({
    title,
    note: 'هل تم التجديد؟' + more,
    body: dateField() + requestRow(x),
    buttons: `${pictureButton('تم التجديد، وأرفع الصورة الآن')}<button value="later">تم التجديد، وأرفعها لاحقًا</button><button value="go">متابعة دون تجديد، على مسؤوليتي</button>`,
    on: { later: (date) => renew(date), go: accept },
    picture: (pic, date) => renew(date, pic),
    back,
  });
}

/** Ask about every open problem of these checks, one after the other. done() when all are settled, back() if he returns. */
export function settle(form, checks, done, back) {
  const open = checks.flatMap((c) => c.issues.filter((i) => !isAccepted(form, c, i)).map((i) => [c, i]));
  const step = (n) =>
    n === open.length ? done() : askAbout(form, ...open[n], open.length - n, () => step(n + 1), back);
  step(0);
}

/** Complete a renewal from the list of things to do. save(fn) runs the change. */
export function completeRenewal(id, key, label, save) {
  const x = paperOwner(id);
  openChoices({
    title: `${x.name}: ${label}`,
    note: awaitsDate(x, key) ? 'ينقصه التاريخ الجديد أو الصورة.' : 'تنقصه الصورة.',
    body: dateField(awaitsDate(x, key) ? '' : isoDate(paperDate(x, key))),
    buttons: `${pictureButton('حفظ مع صورة')}<button value="save">حفظ دون صورة</button>`,
    on: { save: (date) => save(x, { date }) },
    picture: (pic, date) => save(x, { date, pic }),
  });
}
