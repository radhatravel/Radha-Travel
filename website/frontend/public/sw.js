// Minimal pass-through Service Worker so PWA installability is active
// without serving stale HTML or Vite chunk hashes after redeploys.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", () => {
  // Always let browser fetch fresh assets directly from network/HTTP cache
});
