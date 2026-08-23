const CACHE_NAME = "speechbuddy-practice-v2";
const CORE_PATHS = ["/", "/practice", "/parent-practice", "/practice-progress", "/when-to-seek-help"];

const shouldAlwaysUseNetwork = (request, url) =>
  request.mode === "navigate" ||
  url.pathname === "/@vite/client" ||
  url.pathname.startsWith("/@fs/") ||
  url.pathname.startsWith("/src/") ||
  url.pathname.startsWith("/__manus__/");

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_PATHS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith("speechbuddy-practice-") && key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  const url = new URL(event.request.url);

  if (shouldAlwaysUseNetwork(event.request, url)) {
    event.respondWith(fetch(event.request).catch(() => caches.match("/")));
    return;
  }

  event.respondWith(caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
    const copy = response.clone();
    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
    return response;
  }).catch(() => caches.match("/"))));
});
