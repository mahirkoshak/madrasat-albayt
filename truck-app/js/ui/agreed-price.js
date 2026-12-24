/**
 * Filling the price agreed with a customer into a form, without touching a price that the user typed.
 */
import { agreedPrice } from '../domain/clients.js';
import { clearFieldError } from '../lib/dom.js';
import { money } from '../lib/format.js';

/** Fill or clear `field` for this customer and road. Returns the agreed price, or undefined. */
export function fillAgreedPrice(field, customer, from, to, need) {
  const agreed = agreedPrice(customer, from, to, need);
  if (field.dataset.hand) return agreed;
  if (agreed) {
    field.value = agreed.price;
    field.dataset.auto = 1;
    clearFieldError(field);
  } else if (field.dataset.auto) {
    field.value = '';
    delete field.dataset.auto;
  }
  return agreed;
}

/** The user chose this price himself. */
export function keepTypedPrice(field) {
  delete field.dataset.auto;
  if (field.value.trim()) field.dataset.hand = 1;
  else delete field.dataset.hand;
}

/** One tap to use the agreed price, or nothing. */
export const agreedPriceHtml = (agreed) =>
  agreed
    ? /* HTML */ `<button type="button" data-act="useprice" data-v="${agreed.price}">
        المتفق عليه ${money(agreed.price)}
      </button>`
    : '';
