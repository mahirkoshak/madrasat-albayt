/**
 * Document pictures. Kept in IndexedDB because they are larger than localStorage allows; the ledger stores only their keys.
 */
import { state } from '../state/store.js';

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
          X = K.filter((k) => !all.includes(k));
        return (
          X.length &&
          run('readwrite', (s) => {
            for (const k of X) s.delete(k);
          })
        );
      }),
  };
})();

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

/** Load pictures after a render. */
export const loadThumbnails = () => {
  for (const i of document.querySelectorAll('img[data-pic]:not([src])'))
    pictureStore.get(i.dataset.pic).then(
      (v) => {
        if (v) i.src = v;
        else i.closest('button').hidden = true;
      },
      () => (i.closest('button').hidden = true),
    );
};
