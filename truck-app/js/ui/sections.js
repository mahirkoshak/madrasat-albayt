/**
 * Switch between the two sides of the business, shown when the fleet has both.
 */
import { chosenSide, hasBothSides, SIDES } from '../domain/sections.js';

export const sideSwitchHtml = () =>
  hasBothSides()
    ? /* HTML */ `<div class="seg sides" role="group" aria-label="القسم">
        ${Object.entries(SIDES)
          .map(
            ([k, label]) =>
              `<button type="button" data-act="side" data-v="${k}" aria-pressed="${k === chosenSide()}">${label}</button>`,
          )
          .join('')}
      </div>`
    : '';
