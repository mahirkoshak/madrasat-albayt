/**
 * City fields open the searchable list instead of the list of the browser. css/sheet.css lets the tap reach the label.
 */
import { $ } from '../lib/dom.js';
import { openCityPicker, updateCitySearch } from '../ui/city-picker.js';

const CITY = 'select[data-city]';
let before = ''; // the value of the focused field, to go back to when "+" is chosen

document.addEventListener(
  'click',
  (e) => {
    const select = e.target.closest('label')?.querySelector(CITY);
    if (!select || select.disabled) return;
    e.preventDefault(); // the label would open the list of the browser
    openCityPicker(select);
  },
  true,
);

document.addEventListener('focusin', (e) => {
  if (e.target.matches(CITY)) before = e.target.value;
});

// From the keyboard: "+" is the last option
document.addEventListener(
  'change',
  (e) => {
    if (!e.target.matches(CITY) || e.target.value !== '+') return;
    e.stopImmediatePropagation();
    e.target.value = before;
    openCityPicker(e.target);
  },
  true,
);

document.addEventListener('input', (e) => {
  if (e.target.id === 'city-find') updateCitySearch();
});

document.addEventListener('keydown', (e) => {
  if (e.target.id !== 'city-find' || e.key !== 'Enter' || e.isComposing) return;
  e.preventDefault();
  if (e.target.value.trim()) $('#city-list [data-act=pickcity]')?.click();
});
