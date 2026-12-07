/* Bible Study Review: offline cache.
   To ship an update: change VERSION below, publish the files, and installed copies refresh on their next online visit. */
const VERSION = "v1";
const CACHE = "bible-study-" + VERSION;
const FILES = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "data/books.js",
  "app/app.js",
  "app/cards.js",
  "app/core.js",
  "app/scene.js",
  "app/style.css",
  "app/views.js",
  "app/fonts/inter-latin-400-normal.woff2",
  "app/fonts/inter-latin-500-normal.woff2",
  "app/fonts/inter-latin-600-normal.woff2",
  "app/fonts/inter-latin-700-normal.woff2",
  "app/fonts/newsreader-latin-400-italic.woff2",
  "app/fonts/newsreader-latin-400-normal.woff2",
  "app/fonts/newsreader-latin-500-italic.woff2",
  "app/fonts/newsreader-latin-500-normal.woff2",
  "app/fonts/newsreader-latin-700-normal.woff2",
  "icons/apple-touch-icon.png",
  "icons/favicon-32.png",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/maskable-512.png"
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("bible-study-") && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => (req.mode === "navigate" ? caches.match("index.html") : Response.error()));
    })
  );
});
