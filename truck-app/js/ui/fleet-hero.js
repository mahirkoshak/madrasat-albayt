/**
 * Home picture: the owner's own trucks standing in the showroom.
 *
 * The empty room is one picture. Each place in it has ready layers rendered from the 3D model with
 * the same camera: one head per make and colour, one trailer per type. Shadow and floor reflection are part
 * of the layers, so a layer only fits the place it was rendered for (`HERO_LAYERS`).
 */
import { HERO_LAYERS } from '../config/hero-layers.js';
import { TRAILER_KINDS } from '../config/vehicles.js';
import { findTrailer } from '../domain/fleet.js';
import { escapeHtml } from '../lib/format.js';
import { makePrefix, paintIndex } from './vehicle.js';

/** Trucks that fit in the picture. */
export const HERO_SIZE = 5;

/** Number of trucks → places, first truck on the right. Places are numbered from the left. */
const PLACES = [[], [2], [3, 1], [3, 2, 1], [4, 3, 1, 0], [4, 3, 2, 1, 0]];

/** Trailer types painted in the trailer's own colour. The others have one look. */
const PAINTED_KINDS = ['flat', 'tipper'];

/** The first five trucks with their places, the farthest first, so that nearer trucks cover them. */
export function heroTrucks(trucks) {
  const shown = trucks.slice(0, HERO_SIZE),
    depth = (place) => Math.abs(place - 2);
  return shown
    .map((truck, i) => ({ truck, place: PLACES[shown.length][i] }))
    .sort((a, b) => depth(b.place) - depth(a.place));
}

/** Pictures of one truck in its place: the trailer behind, then the head. */
export function heroLayers(truck, place) {
  const trailer = findTrailer(truck.trailer),
    layers = [`${makePrefix(truck) || 'h'}${place}${paintIndex(truck.paint)}`];
  if (trailer) {
    const kind = TRAILER_KINDS[trailer.type] || 'flat';
    layers.unshift(`${kind}${place}${PAINTED_KINDS.includes(kind) ? paintIndex(trailer.paint) : 0}`);
  }
  return layers;
}

/** The showroom with up to five of the trucks. Pressing a truck opens its page. */
export function fleetHeroHtml(trucks) {
  if (!trucks.length)
    return /* HTML */ `<picture
      ><source media="(max-width:720px)" srcset="img/fleet-s.webp" />
      <img src="img/fleet.webp" width="2880" height="1200" alt="معرض الشاحنات"
    /></picture>`;
  const truckHtml = ({ truck, place }, order) => {
    const layers = HERO_LAYERS[place],
      boxOf = (name) => layers[name.split('-')[0]] || layers.box,
      at = ([left, top, width, height]) => `left:${left}%;top:${top}%;width:${width}%;height:${height}%`;
    return (
      heroLayers(truck, place)
        .map(
          (name) =>
            `<img src="img/hero/${name}.webp" style="${at(boxOf(name))};--i:${order}" decoding="sync" alt="" />`,
        )
        .join('') +
      `<button data-act="open" data-v="${truck.id}" style="${at(layers.tap)}" aria-label="${escapeHtml(truck.name)}" title="${escapeHtml(truck.name)}"></button>`
    );
  };
  return /* HTML */ `<div class="scene">
    <div class="room">${heroTrucks(trucks).map(truckHtml).join('')}</div>
  </div>`;
}
