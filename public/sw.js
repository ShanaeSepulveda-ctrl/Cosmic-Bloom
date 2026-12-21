/* Ancient Rhythm: conservative, first-party app-shell caching.
   Personal browser storage and all third-party astronomy APIs remain outside this cache. */
const CACHE_NAME = "ancient-rhythm-shell-v1";
const APP_SCOPE = self.registration.scope;
const CORE_FILES = [
  "sanctuary.html",
  "index.html",
  "manifest.webmanifest",
  "offline.html",
  "icons/ancient-rhythm-192.png",
  "icons/ancient-rhythm-512.png",
  "legacy/index.html",
  "legacy/moon-engine.js",
  "legacy/cycle-module.js",
  "legacy/awaken-module.js",
  "legacy/share-module.js"
].map((path) => new URL(path, APP_SCOPE).href);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith("ancient-rhythm-shell-") && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Do not cache NASA, ESA, Ko-fi, Google Fonts, or any other third-party data.
  if (url.origin !== self.location.origin || !url.href.startsWith(APP_SCOPE)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request);
      if (response && response.ok && response.type === "basic") {
        await cache.put(request, response.clone());
      }
      return response;
    } catch {
      const cached = await cache.match(request);
      if (cached) return cached;

      if (request.mode === "navigate") {
        const offline = await cache.match(new URL("offline.html", APP_SCOPE).href);
        if (offline) return offline;
      }

      return new Response("This Ancient Rhythm resource is not available offline.", {
        status: 503,
        headers: { "Content-Type": "text/plain; charset=utf-8" }
      });
    }
  })());
});
