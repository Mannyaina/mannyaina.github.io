/* Next Level · background worker: shows notifications when the app is closed. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Next Level", {
    body: d.body || "", tag: d.tag, renotify: !!d.tag,
    icon: "icons/icon-192.png", badge: "icons/badge-96.png",
    requireInteraction: !!d.lead, vibrate: d.lead ? [120, 60, 120, 60, 240] : undefined,
    data: { url: d.url || "/" }
  }));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  // Open this copy of the app (wherever it lives), at the page the notification is about
  let hash = "";
  try { hash = new URL((e.notification.data && e.notification.data.url) || "", self.registration.scope).hash; } catch (x) {}
  const url = new URL(hash, self.registration.scope).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of wins) {
      if (new URL(c.url).origin === self.location.origin) { await c.focus(); c.postMessage({ nav: url }); return; }
    }
    await self.clients.openWindow(url);
  })());
});
