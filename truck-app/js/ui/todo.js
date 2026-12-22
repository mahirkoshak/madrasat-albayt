/**
 * The list of what needs the owner, with the button that finishes each entry.
 */
import { TODO_GROUPS, todoList } from '../domain/todo.js';
import { escapeHtml } from '../lib/format.js';
import { contactButtonsHtml, iconSvg } from '../lib/phone.js';
import { state } from '../state/store.js';

const SHOWN = 5;
const GROUP_ICON = { trip: 'trip', money: 'cash', care: 'tool', docs: 'doc', idle: 'pause' };
const URGENT_RANK = 5;

const entryHtml = ({ group, rank, text, note, open, todo, contact }) => {
  const people = contact
      ? contactButtonsHtml(contact.phone, contact.name, contact.message, 0, contact.fake)
      : '',
    job = todo
      ? /* HTML */ `<button data-act="${todo[1]}" data-v="${escapeHtml(todo[2])}">${todo[0]}</button>`
      : '';
  return /* HTML */ `<li class="${rank <= URGENT_RANK ? 'hot' : ''}">
    <button class="what" data-act="${open[0]}" data-v="${escapeHtml(open[1])}">
      <i>${iconSvg(GROUP_ICON[group])}</i
      ><span><b>${escapeHtml(text)}</b>${note ? `<br /><small>${escapeHtml(note)}</small>` : ''}</span>
    </button>
    ${job || people ? `<div class="do">${people}${job}</div>` : ''}
  </li>`;
};

export function todoHtml() {
  const all = todoList(),
    groups = Object.keys(TODO_GROUPS).filter((g) => all.some((x) => x.group === g)),
    chosen = groups.includes(state.tg) ? state.tg : '',
    L = chosen ? all.filter((x) => x.group === chosen) : all,
    chip = (g, label, n) =>
      /* HTML */ `<button data-act="todog" data-v="${g}" aria-pressed="${g === chosen}">
        ${label} <b>${n}</b>
      </button>`;
  if (!all.length)
    return /* HTML */ `<p class="calm">${iconSvg('done')}كل شيء على ما يرام، ولا شيء ينتظرك.</p>`;
  return /* HTML */ `${
      groups.length > 1
        ? `<div class="tabs-row" role="group" aria-label="نوع الإجراء">${chip('', 'الكل', all.length)}${groups.map((g) => chip(g, TODO_GROUPS[g], all.filter((x) => x.group === g).length)).join('')}</div>`
        : ''
    }
    <ul class="next">
      ${L.slice(0, SHOWN).map(entryHtml).join('')}
    </ul>
    ${
      L.length > SHOWN
        ? /* HTML */ `<details class="rest-of" ${state.more?.todo ? 'open' : ''} data-more="todo">
            <summary>عرض ${L.length - SHOWN} أخرى</summary>
            <ul class="next">
              ${L.slice(SHOWN).map(entryHtml).join('')}
            </ul>
          </details>`
        : ''
    }`;
}
