/**
 * Pictures of documents, cargo and invoices. Kept in IndexedDB because they are larger than localStorage allows;
 * the ledger stores only their keys. Drawn samples and signatures stay in the ledger as small data URLs.
 */
import { DAY_MS } from '../config/constants.js';
import { state } from '../state/store.js';
import { escapeHtml } from './format.js';

/** put / get / clean. */
export const pictureStore = (() => {
  let d;
  const open = () =>
      (d ??= new Promise((y, n) => {
        const q = indexedDB.open('truck-pics', 1);
        q.onupgradeneeded = () => q.result.createObjectStore('p');
        q.onsuccess = () => y(q.result);
        q.onerror = () => n(q.error);
      })),
    run = (m, f) =>
      open().then(
        (b) =>
          new Promise((y, n) => {
            const t = b.transaction('p', m),
              q = f(t.objectStore('p'));
            t.oncomplete = () => y(q?.result);
            t.onerror = t.onabort = () => n(t.error);
          }),
      );
  return {
    put: (k, v) => run('readwrite', (s) => s.put(v, k)),
    get: (k) => run('readonly', (s) => s.get(k)),
    clean: () =>
      run('readonly', (s) => s.getAllKeys()).then((K) => {
        const all = JSON.stringify(state),
          // a picture of today may belong to a form that is still open in another tab
          isOld = (k) => Date.now() - k.slice(3, 16) > DAY_MS,
          X = K.filter((k) => !all.includes(k) && isOld(k));
        return (
          X.length &&
          run('readwrite', (s) => {
            for (const k of X) s.delete(k);
          })
        );
      }),
  };
})();

/** Store a picture and return what the ledger keeps for it: the key, or the picture itself when storage is blocked. */
export function keepPicture(dataUrl) {
  const key = 'pic' + Date.now() + Math.random().toString(36).slice(2, 7);
  return pictureStore.put(key, dataUrl).then(
    () => key,
    () => dataUrl,
  );
}

/** A picture by its key or data URL. Pressing it opens it in full. */
export const pictureHtml = (value, alt, cls = '') =>
  /* HTML */ `<img
    class="${cls}"
    alt="${escapeHtml(alt)}"
    ${/^pic\w+$/.test(value) ? `data-pic="${value}"` : `src="${escapeHtml(value)}"`}
  />`;

/** Thumbnail that opens the full picture. */
export const pictureThumbHtml = (k, l) =>
  k
    ? /* HTML */ `<button
        type="button"
        class="dpic"
        data-act="zoom"
        data-v="${k}"
        aria-label="تكبير صورة ${l}"
      >
        <img data-pic="${k}" alt="صورة ${l}" />
      </button>`
    : '';

/** Load pictures after a render. A picture that is missing on this device is hidden. */
export const loadThumbnails = () => {
  for (const i of document.querySelectorAll('img[data-pic]:not([src])')) {
    const hide = () => ((i.closest('button') || i).hidden = true);
    pictureStore.get(i.dataset.pic).then((v) => (v ? (i.src = v) : hide()), hide);
  }
};
