// Minimal Service Worker so PWA installability is active
// without intercepting fetch or serving stale HTML/chunk hashes after redeploys.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});
