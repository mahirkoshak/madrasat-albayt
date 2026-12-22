/**
 * The switches of the features, for the first run and for the features page.
 */
import { FEATURES } from '../config/features.js';
import { isOn } from '../domain/features.js';
import { state } from '../state/store.js';

export const featureSwitchesHtml = () =>
  /* HTML */ `<div class="feats">
    <div class="feat on">
      <span><b>الشاحنات والرحلات</b><small>أين كل شاحنة، ومتى خرجت ووصلت</small></span
      ><small>دائمًا</small>
    </div>
    ${Object.entries(FEATURES)
      .map(
        ([key, [label, note]]) =>
          /* HTML */ `<button
            type="button"
            role="switch"
            class="feat"
            data-act="feature"
            data-v="${key}"
            aria-checked="${isOn(key)}"
          >
            <span><b>${label}</b><small>${note}</small></span
            ><i class="knob" aria-hidden="true"></i>
          </button>`,
      )
      .join('')}
    <button type="button" data-act="allfeatures">${state.off?.length ? 'تشغيل الكل' : 'إيقاف الكل'}</button>
  </div>`;
