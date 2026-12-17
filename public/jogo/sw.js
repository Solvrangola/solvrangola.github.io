/* A Lei da Vida — offline shell. Bump CACHE when shipping a new version. */
const CACHE = "alv-shell-v18";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./js/util.js",
  "./js/worlds.js",
  "./js/events.js",
  "./js/psychology.js",
  "./js/possibilities.js",
  "./js/validate.js",
  "./js/engine.js",
  "./js/portrait.js",
  "./js/visuals.js",
  "./js/scene.js",
  "./js/trends.js",
  "./js/audio.js",
  "./js/app.js",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match("./index.html")));
    return;
  }
  event.respondWith(
    caches.match(req).then((cached) => cached || fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
      return res;
    }))
  );
});
