/**
 * People of the office and what each one may do: a ready role, or his own list.
 */
import { PERMISSIONS, ROLES } from '../config/access.js';
import { permissionsOf } from '../domain/access.js';
import { optionsHtml } from '../lib/dom.js';
import { escapeHtml } from '../lib/format.js';
import { state } from '../state/store.js';

const roleOptions = (chosen) =>
  optionsHtml(
    Object.entries(ROLES)
      .filter(([k]) => k !== 'driver')
      .map(([k, [label]]) => [k, label]),
    chosen,
  );

const switchesHtml = (u) =>
  Object.entries(PERMISSIONS)
    .map(
      ([key, [label, note]]) =>
        /* HTML */ `<button
          type="button"
          role="switch"
          class="feat"
          data-act="perm"
          data-v="${u.id}:${key}"
          aria-checked="${permissionsOf(u).includes(key)}"
        >
          <span><b>${label}</b><small>${note}</small></span
          ><i class="knob" aria-hidden="true"></i>
        </button>`,
    )
    .join('');

const userHtml = (u) => {
  const owner = u.role === 'owner',
    has = permissionsOf(u);
  return /* HTML */ `<div class="cust">
    <div class="row" style="justify-content:space-between">
      <div>
        <h2>${escapeHtml(u.name)}</h2>
        <p class="soft">
          ${ROLES[u.role][0]}${u.perms ? '، بصلاحيات خاصة' : ''}${owner ? '، كل الصلاحيات' : `: ${has.map((k) => PERMISSIONS[k][0]).join('، ') || 'لا شيء'}`}
        </p>
      </div>
      ${
        owner
          ? ''
          : /* HTML */ `<div class="row">
              <button data-act="useas" data-v="${u.id}">عرض ما يراه</button
              ><button class="no" data-act="deluser" data-v="${u.id}">حذف</button>
            </div>`
      }
    </div>
    ${
      owner
        ? ''
        : /* HTML */ `<details
            class="slim"
            data-more="perm-${u.id}"
            ${state.more?.['perm-' + u.id] ? 'open' : ''}
          >
            <summary>تحديد صلاحياته بالتفصيل</summary>
            <div class="grid pair" style="margin-top:10px;align-items:end">
              <label
                >الدور<select data-role="${u.id}">
                  ${roleOptions(u.role)}
                </select></label
              >${u.perms ? `<button data-act="permreset" data-v="${u.id}">الرجوع إلى صلاحيات ${ROLES[u.role][0]}</button>` : ''}
            </div>
            <div class="feats">${switchesHtml(u)}</div>
          </details>`
    }
  </div>`;
};

export const renderUsers = () =>
  /* HTML */ `<div class="in">
    <section class="sec">
      <h1>المستخدمون والصلاحيات</h1>
      <p class="soft">حضّرها الآن. تعمل بحساب وكلمة مرور لكل شخص عند ربط البرنامج بالسيرفر.</p>
      <div>${state.users.map(userHtml).join('')}</div>
    </section>
    <section class="sec">
      <h2>إضافة مستخدم</h2>
      <div class="grid pair" style="margin-top:12px;align-items:end">
        <label>الاسم<input id="w-name" maxlength="60" autocomplete="off" /></label
        ><label
          >الدور<select id="w-role">
            ${roleOptions('accountant')}
          </select></label
        ><button class="go" data-act="adduser">إضافة</button>
      </div>
      <p class="soft" style="margin-top:12px">
        السواق لا يُضاف هنا: يفتح رابطه الخاص، ولا يرى إلا رحلاته وعهدته.
      </p>
    </section>
  </div>`;

/** For a person who may open nothing. */
export const renderNothing = () =>
  '<div class="in"><section class="sec"><h1>لا توجد صفحات في صلاحياتك</h1><p>اطلبها من المالك.</p></section></div>';
