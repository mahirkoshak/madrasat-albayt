/**
 * Typing a number plate. Letters in one alphabet fill the other, and after the third letter the digits are next.
 */
import { findVehicle } from '../domain/fleet.js';
import { cleanPlate, plateProblem } from '../domain/plates.js';
import { commit, saveState, state } from '../state/store.js';
import { syncPlateField } from '../ui/plate.js';
import { toast } from '../ui/toast.js';

const fieldOf = (target) => target.closest?.('[data-plate]');

/** The record behind a field. None when the page of the field is already gone. */
function ownerOf(field) {
  const [kind, i] = field.dataset.plate.split(':');
  return kind === 'new' ? state.nt : kind === 'ob' ? state.ob?.T[+i] : findVehicle(kind);
}

const isVehicle = (field) => !/^(new|ob:)/.test(field.dataset.plate);

/** What is typed for a saved vehicle, kept here until the field is left. */
let typedPlate = null;

function type(e, done) {
  const field = fieldOf(e.target);
  if (!field || !ownerOf(field)) return;
  // A phone keyboard that is still composing a word must keep its text; the other row follows anyway
  const plate = syncPlateField(field, e.target, done || (!e.isComposing && !isDeleting(e)));
  if (isVehicle(field)) typedPlate = plate;
  else {
    ownerOf(field).plate = plate;
    saveState();
  }
  const digits = field.querySelector('[data-row=digits]');
  if (e.type === 'input' && !isDeleting(e) && plate.l.length === 3 && e.target !== digits && !digits.value)
    digits.focus();
}

const isDeleting = (e) => e.inputType?.startsWith('delete');

document.addEventListener('input', (e) => type(e, false));
document.addEventListener('compositionend', (e) => type(e, true));

document.addEventListener('focusout', (e) => {
  const field = fieldOf(e.target);
  if (!field || !ownerOf(field)) return;
  type(e, true);
  if (!isVehicle(field) || field.contains(e.relatedTarget)) return;
  const vehicle = ownerOf(field),
    plate = typedPlate,
    { l = '', n = '' } = vehicle.plate || {};
  typedPlate = null;
  if (plate.l === l && plate.n === n) return;
  const problem = plateProblem(plate, vehicle.id);
  if (problem) return toast(problem);
  commit('حُفظت اللوحة', () => (vehicle.plate = cleanPlate(plate)));
});
