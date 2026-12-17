// Service worker that lets the app open offline.
// The service-worker plugin in vite.config.js fills in these two placeholders
// at build time and writes the result to dist/sw.js.
const VERSION = __SW_VERSION__;
const FILES = __SW_FILES__;

const CACHE_PREFIX = 'dice-roller-';
const CACHE_NAME = CACHE_PREFIX + VERSION;
const SLOW_NETWORK_MS = 3000;

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      // "reload" skips the HTTP cache so a new version never saves old files
      .then((cache) =>
        cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' })))
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((n) => n.startsWith(CACHE_PREFIX) && n !== CACHE_NAME)
            .map((n) => caches.delete(n))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function fromCache(request) {
  const cache = await caches.open(CACHE_NAME);
  return cache.match(request, { ignoreVary: true });
}

/** Latest page when online; saved page when offline, slow or server is down */
async function getPage(request) {
  const network = fetch(request).then((response) => {
    if (response.status >= 500) throw new Error(`HTTP ${response.status}`);
    return response;
  });
  let timerId;
  const timeout = new Promise((_, reject) => {
    timerId = setTimeout(reject, SLOW_NETWORK_MS, new Error('Slow network'));
  });
  try {
    return await Promise.race([network, timeout]);
  } catch {
    return (await fromCache('/')) ?? network;
  } finally {
    clearTimeout(timerId);
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (
    request.method !== 'GET' ||
    new URL(request.url).origin !== self.location.origin
  ) {
    return;
  }

  event.respondWith(
    request.mode === 'navigate'
      ? getPage(request)
      : fromCache(request).then((saved) => saved ?? fetch(request))
  );
});
