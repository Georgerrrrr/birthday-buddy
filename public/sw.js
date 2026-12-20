// Birthday Buddy service worker: offline support + push notifications.
const VERSION = "bb-v3";
const OFFLINE_URL = "/offline";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll([OFFLINE_URL, "/icons/icon-192.png", "/manifest.webmanifest"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Pages: always fresh from the network, offline page as a fallback.
  if (req.mode === "navigate") {
    event.respondWith(fetch(req).catch(() => caches.match(OFFLINE_URL)));
    return;
  }
  // Build assets are content-hashed and never change: cache first.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "Birthday Buddy", body: event.data ? event.data.text() : "" };
  }
  const options = {
    body: data.body || "",
    icon: "/icons/icon-192.png",
    badge: "/icons/badge-96.png",
    data: { url: data.url || "/dashboard", wishUrl: data.wishUrl || null },
  };
  if (data.loud) {
    // A reminder should stand out: big picture, stays until dismissed, long buzz, sound, re-alert.
    Object.assign(options, {
      image: data.image,
      tag: data.tag,
      renotify: Boolean(data.tag),
      requireInteraction: true,
      silent: false, // use the phone's notification sound
      vibrate: [500, 150, 500, 150, 500, 150, 900, 250, 500, 150, 500],
      actions: (data.actions || []).slice(0, 2),
      timestamp: Date.now(),
    });
  }
  event.waitUntil(
    Promise.all([
      self.registration.showNotification(data.title || "Birthday Buddy", options),
      // If the site is open on screen, add a cheerful chime of our own.
      self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
        for (const c of list) if (c.visibilityState === "visible") c.postMessage({ type: "bb-chime" });
      }),
    ]),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  if (event.action === "wish" && data.wishUrl) {
    event.waitUntil(self.clients.openWindow(data.wishUrl));
    return;
  }
  const url = data.url || "/dashboard";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      for (const client of list) {
        if ("focus" in client && client.url.startsWith(self.location.origin)) {
          client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
