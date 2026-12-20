/**
 * The bar above the driver's and the customer's page. Only the office sees it; their own links hide it.
 */
import { fieldHtml } from '../lib/dom.js';
import { state } from '../state/store.js';

/** Choices of the page, and the office number that both call. */
export const officeBarHtml = (fields) =>
  /* HTML */ `<section class="sec officebar">
    <div class="grid">
      ${fields}${fieldHtml('office', 'رقم المكتب الذي يتصلون به', state.cfg.phone || '', 'inputmode="tel" dir="ltr" autocomplete="off"')}
    </div>
  </section>`;
