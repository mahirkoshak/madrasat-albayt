/**
 * Names of the two ends of a trip. `from` and `to` are always cities, for distances and the map.
 * A fuel run also keeps the exact site (`fromSite`, `toSite`), because both ends are often in one city.
 */
export const fromName = (r) => r.fromSite || r.from;
export const toName = (r) => r.toSite || r.to;
