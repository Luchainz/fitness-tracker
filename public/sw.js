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
