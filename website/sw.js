// Verve&Co Service Worker — public-site offline shell only.
// Strictly bypasses private Workspace pages, Firebase config, and all external API traffic.

const CACHE_NAME = "verveco-static-v2";

const PRECACHE_URLS = [
  "/",
  "/index.html",
  "/services.html",
  "/work.html",
  "/process.html",
  "/pricing.html",
  "/contact.html",
  "/privacy.html",
  "/terms.html",
  "/404.html",
  "/styles.css",
  "/script.js",
  "/pwa.js",
  "/manifest.webmanifest",
  "/assets/brand/verve-logo.png",
  "/assets/brand/verve-share.jpg",
  "/assets/brand/pwa-192x192.png",
  "/assets/brand/pwa-512x512.png",
  "/assets/brand/pwa-maskable-512x512.png",
  "/assets/brand/apple-touch-icon.png",
  "/assets/fonts/fraunces-regular.ttf",
  "/assets/fonts/fraunces-semibold.ttf",
  "/assets/fonts/dm-sans-regular.ttf",
  "/assets/fonts/dm-sans-bold.ttf",
  "/assets/work/study-posters.jpg",
  "/assets/work/study-brand.jpg",
  "/assets/work/study-web.jpg",
  "/assets/work/study-video.jpg",
];

const NEVER_CACHE_PATHS = new Set([
  "/firebase-applet-config.json",
  "/workspace",
  "/workspace.html",
  "/workspace.js",
  "/firebase-contact.js",
  "/sw.js",
]);

function isExcludedRequest(request, url) {
  if (request.method !== "GET") return true;
  if (url.origin !== self.location.origin) return true;
  if (NEVER_CACHE_PATHS.has(url.pathname)) return true;
  if (url.pathname.startsWith("/workspace")) return true;
  return false;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (isExcludedRequest(request, url)) {
    return;
  }

  // Network-first for HTML navigations so deploys always win when online.
  if (request.mode === "navigate" || url.pathname.endsWith(".html")) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached =
            (await caches.match(request, { ignoreSearch: true })) ||
            (await caches.match(`${url.pathname}.html`)) ||
            (await caches.match("/index.html"));
          return (
            cached ||
            new Response("Offline — please reconnect to view this page.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        })
    );
    return;
  }

  // Cache-first for static styles, scripts, fonts, manifest, and imagery.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});
