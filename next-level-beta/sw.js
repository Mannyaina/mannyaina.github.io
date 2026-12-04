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
    data: { url: d.go ? "#" + d.go : (d.url || "/") }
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
      if (c.url.startsWith(self.registration.scope)) { await c.focus(); c.postMessage({ nav: url }); return; }
    }
    await self.clients.openWindow(url);
  })());
});

/* Keep the app itself on the phone so it opens instantly, even on a weak signal.
   The app's files are shown from the phone straight away and quietly refreshed in the background,
   so a new version is there the next time it opens (or after pull-to-refresh). */
const SHELL = "nl-shell-v1";
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("nl-shell-") && k !== SHELL).map(k => caches.delete(k))))));
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  if (/\.(mp4|webm)$/i.test(url.pathname) || /version\.txt$/.test(url.pathname) || req.headers.has("range")) return;   // the opening film handles itself
  const forever = /\/(vendor|icons|op)\//.test(url.pathname);                    // these files never change once published
  e.respondWith(caches.open(SHELL).then(async c => {
    const home = req.mode === "navigate" && /(\/|\/index\.html)$/.test(url.pathname);
    const key = home ? new URL("./", self.registration.scope).href : req;
    const hit = await c.match(key, { ignoreSearch: home });
    const fresh = fetch(req).then(r => { if (r && r.ok && r.type === "basic") c.put(key, r.clone()); return r; });
    if (hit) { if (!forever) e.waitUntil(fresh.catch(() => {})); return hit; }
    return fresh.catch(() => hit || Response.error());
  }));
});
