// GIDDIT service worker: shows push notifications and opens the app where they point.
self.addEventListener("push", (event) => {
  let msg = { title: "GIDDIT", body: "", url: "/" };
  try { msg = { ...msg, ...event.data.json() }; } catch (e) {}
  event.waitUntil(self.registration.showNotification(msg.title, { body: msg.body, icon: "/icon-192.png", badge: "/icon-192.png", data: { url: msg.url } }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if ("focus" in c) { await c.focus(); if ("navigate" in c) await c.navigate(url); return; }
    }
    await self.clients.openWindow(url);
  })());
});

// Offline (owner, Dec 12, round 24): the gym often has no signal. Pages you've opened before still load, and your
// workouts are saved on the phone anyway, so you can train with no connection. Pages: try the network first, fall back
// to the last copy. App files, fonts and pictures: use the saved copy (their names change when they change).
// Never cache /api (GIDD, food lookups, sign-in): those need the internet and fail politely on their own.
const CACHE = "giddit-offline-v1";
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("giddit-offline-") && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/") || url.pathname.startsWith("/_next/webpack-hmr")) return;
  const fixed = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/tour/") || /\.(png|jpg|jpeg|svg|webp|woff2?)$/.test(url.pathname);
  if (fixed) {
    event.respondWith((async () => {
      const hit = await caches.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
      return res;
    })());
    return;
  }
  if (req.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res.ok) (await caches.open(CACHE)).put(req, res.clone());
        return res;
      } catch (e) {
        return (await caches.match(req, { ignoreSearch: true })) || (await caches.match("/")) || Response.error();
      }
    })());
  }
});
