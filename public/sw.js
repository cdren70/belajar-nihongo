// Service Worker minimal & aman untuk Belajar Nihongo (PWA)
// - HANYA meng-cache aset publik statis (/audio/*.mp3 dan /icons/*).
// - TIDAK PERNAH mencegat/meng-cache HTML terautentikasi, Server Actions, atau Supabase API.

const STATIC_CACHE = "bn-static-v6";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) =>
      cache.addAll(["/icons/icon-192.png", "/icons/icon-512.png"]),
    ),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE)
            .map((oldKey) => caches.delete(oldKey)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Hanya cache klip audio Neural HD & ikon aplikasi yang bersifat publik & immutable
  const isCacheableStatic =
    url.pathname.startsWith("/audio/") || url.pathname.startsWith("/icons/");
  if (!isCacheableStatic) return;

  event.respondWith(
    caches.open(STATIC_CACHE).then(async (cache) => {
      const cached = await cache.match(req);
      if (cached) return cached;

      const networkRes = await fetch(req);
      if (networkRes.ok && networkRes.status === 200) {
        cache.put(req, networkRes.clone());
      }
      return networkRes;
    }),
  );
});
