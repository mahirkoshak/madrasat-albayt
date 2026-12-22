/**
 * "Other city" and "new customer" inputs, and Arabic messages for incomplete fields.
 */
import { clearFieldError } from '../lib/dom.js';
import { toast } from '../ui/toast.js';

document.addEventListener(
  'change',
  (e) => {
    const t = e.target;
    if (t.matches?.('.oth')) {
      e.stopImmediatePropagation();
      const q = t.closest('label').querySelector('select');
      if (q.value)
        q.dispatchEvent(
          new Event('change', {
            bubbles: true,
          }),
        );
      return;
    }
    if (t.tagName !== 'SELECT') return;
    clearFieldError(t);
    const L = t.closest('label'),
      old = L?.querySelector('.oth');
    if (t.value === '+') {
      e.stopImmediatePropagation();
      let o = [...t.options].find((o) => o.dataset.o);
      if (!o) {
        o = new Option('اكتب الاسم أدناه', '');
        o.dataset.o = 1;
        t.add(o, 0);
      } else {
        o.value = '';
        o.text = 'اكتب الاسم أدناه';
      }
      o.selected = true;
      if (!old) {
        const n = document.createElement('input');
        n.className = 'oth';
        n.autocomplete = 'off';
        n.placeholder = n.ariaLabel = t.dataset.nw
          ? 'اسم ' + (t.dataset.nw === 'عميل جديد' ? 'العميل' : 'البضاعة')
          : 'اسم المدينة';
        t.after(n);
      } else old.value = '';
      L.querySelector('.oth').focus();
    } else if (old && !t.selectedOptions[0].dataset.o) old.remove();
  },
  true,
);

document.addEventListener(
  'invalid',
  (e) => {
    e.preventDefault();
    const t = e.target,
      f = t.form;
    clearFieldError(t);
    t.setAttribute('aria-invalid', 'true');
    const oth = t.parentNode.querySelector('.oth'),
      m = document.createElement('span');
    m.className = 'err';
    m.textContent = oth
      ? 'اكتب الاسم'
      : t.validity.badInput
        ? 'القيمة غير صحيحة'
        : t.tagName === 'SELECT'
          ? 'اختر من القائمة'
          : 'هذا الحقل مطلوب';
    t.closest('label')?.append(m);
    if (!f._iv) {
      f._iv = 1;
      for (let d = t.closest('details'); d; d = d.parentElement.closest('details')) d.open = true;
      (oth || t).focus();
      t.scrollIntoView({
        block: 'center',
      });
      toast('أكمل الحقول المحددة بالأحمر');
      setTimeout(() => (f._iv = 0));
    }
  },
  true,
);
