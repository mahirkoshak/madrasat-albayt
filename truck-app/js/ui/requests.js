/**
 * The WhatsApp button that asks for what is missing: ready message, to the right person.
 */
import { requestFor } from '../domain/requests.js';
import { $ } from '../lib/dom.js';
import { escapeHtml } from '../lib/format.js';
import { iconSvg, normalizePhone, PHONE_HELP, tidyPhone } from '../lib/phone.js';
import { addLogEntry, saveState, state } from '../state/store.js';
import { openChoices } from './choices.js';

const whatsappUrl = (phone, message) =>
  `https://wa.me/${normalizePhone(phone)}?text=${encodeURIComponent(message)}`;

/** The button for one truck, trailer or driver; '' when nothing is needed. `also`: papers this trip needs. */
export function requestButtonHtml(x, also) {
  const request = requestFor(x, also);
  if (!request) return '';
  const { to, person, message } = request,
    text = `${iconSvg('wa')}<span>${to === 'driver' ? 'طلبها من السواق' : `طلبها من ${escapeHtml(person.name || 'المسؤول')}`}</span>`;
  if (normalizePhone(person.phone))
    return person.fake
      ? `<button type="button" class="wa ask" data-act="faketel">${text}</button>`
      : `<a class="wa ask" target="_blank" rel="noopener" href="${escapeHtml(whatsappUrl(person.phone, message))}">${text}</a>`;
  return to === 'driver'
    ? '<span class="soft">جوال السواق غير مسجّل.</span>'
    : `<button type="button" class="wa ask" data-act="manager" data-v="${escapeHtml(x.id)}">${text}</button>`;
}

/** Choose the person in charge of the trucks. The form behind stays as it is; done() runs after saving. */
export function askManager(done) {
  const now = state.cfg.manager || {},
    value = (id) => $('#' + id).value.trim();
  let name, phone;
  openChoices({
    title: 'من المسؤول عن الشاحنات؟',
    note: 'تصله طلبات الوثائق والعداد والقطع على واتساب.',
    body: /* HTML */ `<label
        >الاسم<input
          id="mg-name"
          autocomplete="off"
          maxlength="60"
          value="${escapeHtml(now.name || '')}" /></label
      ><label
        >الجوال<input
          id="mg-phone"
          inputmode="tel"
          dir="ltr"
          autocomplete="off"
          placeholder="05xxxxxxxx"
          value="${escapeHtml(now.phone || '')}"
      /></label>`,
    buttons: '<button class="go" value="save">حفظ</button>',
    problem() {
      name = value('mg-name');
      phone = tidyPhone(value('mg-phone'));
      return !name ? 'اكتب الاسم أولًا' : normalizePhone(phone) ? '' : PHONE_HELP;
    },
    on: {
      save() {
        state.cfg.manager = { name, phone, fake: 0 };
        addLogEntry(`المسؤول عن الشاحنات: ${name}`);
        saveState();
        // the buttons on the page now lead to him
        for (const b of document.querySelectorAll('[data-act=manager][data-v]')) {
          const x = [...state.trucks, ...state.trailers].find((t) => t.id === b.dataset.v);
          if (x) b.outerHTML = requestButtonHtml(x);
        }
        done?.();
      },
    },
  });
}
