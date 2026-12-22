/**
 * Keeps the app usable without internet. Pages, code and styles always come from the network when there is one,
 * so an update is never hidden by an old copy; pictures and fonts come from the copy and are refreshed behind it.
 */
const CACHE = 'truck-ledger-1';
const NETWORK_WAIT = 5000;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  const old = caches
    .keys()
    .then((names) =>
      Promise.all(
        names.filter((n) => n.startsWith('truck-ledger-') && n !== CACHE).map((n) => caches.delete(n)),
      ),
    );
  event.waitUntil(old.then(() => self.clients.claim()));
});

async function save(request, response) {
  if (!response.ok && response.type !== 'opaque') return response;
  const kept = response.clone(),
    cache = await caches.open(CACHE);
  if (/\.(js|css)$/.test(new URL(request.url).pathname)) await cache.delete(request, { ignoreSearch: true }); // earlier versions
  await cache.put(request, kept);
  return response;
}

const copyOf = (request) => caches.match(request, { ignoreSearch: request.mode === 'navigate' });

async function networkFirst(request) {
  const network = fetch(request, { cache: 'no-cache' }).then((r) => save(request, r));
  const slow = new Promise((resolve) => setTimeout(resolve, NETWORK_WAIT)).then(() => copyOf(request));
  try {
    return (await Promise.race([network, slow])) || (await network);
  } catch {
    return (await copyOf(request)) || Response.error();
  }
}

async function copyFirst(request) {
  const copy = await copyOf(request),
    network = fetch(request).then((r) => save(request, r));
  if (!copy) return network;
  network.catch(() => {});
  return copy;
}

self.addEventListener('fetch', (event) => {
  const { request } = event,
    url = new URL(request.url),
    own = url.origin === location.origin;
  if (request.method !== 'GET' || !(own || /(^|\.)(gstatic|googleapis)\.com$/.test(url.hostname))) return;
  const heavy = !own || /\/(img|vendor|fonts)\//.test(url.pathname);
  event.respondWith(heavy ? copyFirst(request) : networkFirst(request));
});
