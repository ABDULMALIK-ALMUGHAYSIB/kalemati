// Offline shell for Kalemati.
//
// The app is used on a phone, often on a commute. Static assets are served
// cache-first so the app opens with no network; Supabase and the AI endpoints
// are never cached because stale words or a replayed generation would be worse
// than an error.

const CACHE = "kalemati-shell-v3";
const SHELL = ["/", "/index.html", "/manifest.webmanifest", "/icon-192.png", "/icon-512.png"];

/**
 * Vite names the JS and CSS bundles with a content hash, so they cannot be
 * listed here. Reading index.html at install time finds whatever this build
 * produced. Without this the bundles only reach the cache if the worker
 * happens to intercept a network request for them — and it does not when the
 * browser serves them from its own HTTP cache, which left the app unable to
 * start offline.
 */
async function precacheBuildAssets(cache) {
  try {
    const response = await fetch("/index.html", { cache: "reload" });
    if (!response.ok) return;

    const html = await response.text();
    const urls = new Set();

    for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
      urls.add(match[1]);
    }

    await Promise.all(
      [...urls].map((url) => cache.add(url).catch(() => undefined))
    );
  } catch {
    // A failed precache must not block installation — the worker still works,
    // it just fills the cache lazily from the fetch handler instead.
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(SHELL).catch(() => undefined);
      await precacheBuildAssets(cache);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

function isCacheable(request, url) {
  if (request.method !== "GET") return false;
  if (url.origin !== self.location.origin) return false;
  if (url.pathname.startsWith("/api/")) return false;
  return true;
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  if (!isCacheable(event.request, url)) return;

  // Navigations: try the network so a deploy is picked up, fall back to the
  // cached shell when offline.
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put("/index.html", copy));
          return response;
        })
        // ignoreVary: responses come back with "Vary: Origin", so a lookup
        // that respects Vary can miss and leave the user with a blank page.
        .catch(() => caches.match("/index.html", { ignoreVary: true }))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request, { ignoreVary: true }).then((cached) => {
      if (cached) return cached;

      return fetch(event.request).then((response) => {
        if (response.ok && response.type === "basic") {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      });
    })
  );
});
