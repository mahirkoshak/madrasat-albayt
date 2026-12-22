/**
 * Turn parts of the program on and off.
 */
import { featureSwitchesHtml } from '../ui/features.js';

export const renderFeatures = () =>
  /* HTML */ `<div class="in">
    <section class="sec">
      <h1>المميزات</h1>
      <p class="soft">ما توقفه يختفي، وتبقى بياناته محفوظة.</p>
      ${featureSwitchesHtml()}
    </section>
  </div>`;
