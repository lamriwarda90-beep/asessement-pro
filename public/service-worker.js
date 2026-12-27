const CACHE_NAME = "assessment-pro-offline-v2";

const LOCAL_ASSETS = [
  "/",
  "/index.html",
  "/manifest.json",

  // Local signature font
  "/fonts/GreatVibes-Regular.ttf",

  // Application icons
  "/images/icon-192.png",
  "/images/icon-512.png",

  // Homepage pictures
  "/images/BIrtsnd.jpeg",
  "/images/Mw4SsQh.jpeg",
  "/images/oA3sv3U.jpeg",
  "/images/QGysh2d.jpeg",
  "/images/v4ASggm.jpeg",
  "/images/wFtta4v.jpeg",
  "/images/WZJsRet.jpeg",
];

// INSTALL
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const response = await fetch("/asset-manifest.json", {
        cache: "no-store",
      });

      if (!response.ok) {
        throw new Error("Production manifest unavailable");
      }

      const manifest = await response.json();

      if (!manifest.files) {
        throw new Error("Invalid production manifest");
      }

      const buildAssets = Object.values(manifest.files).filter((url) => {
        const parsed = new URL(url, self.location.origin);

        return (
          parsed.origin === self.location.origin &&
          parsed.pathname.startsWith("/static/") &&
          !parsed.pathname.endsWith(".map")
        );
      });

      const cache = await caches.open(CACHE_NAME);

      await cache.addAll([...new Set([...LOCAL_ASSETS, ...buildAssets])]);
    })()
  );
});

// ACTIVATE
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(
            (key) =>
              key.startsWith("assessment-pro-offline-") && key !== CACHE_NAME
          )
          .map((key) => caches.delete(key))
      );

      await self.clients.claim();
    })()
  );
});

// OFFLINE REQUESTS
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);

        const cached = await cache.match("/index.html");

        return cached || fetch(request);
      })()
    );

    return;
  }

  if (
    url.pathname.startsWith("/static/") ||
    url.pathname.startsWith("/images/") ||
    url.pathname.startsWith("/fonts/") ||
    url.pathname === "/manifest.json"
  ) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);

        const cached = await cache.match(request);

        return cached || fetch(request);
      })()
    );
  }
});
