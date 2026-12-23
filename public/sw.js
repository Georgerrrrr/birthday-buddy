// Birthday Buddy service worker: offline support + push notifications.
const VERSION = "bb-v4";

// The "no connection / updating" page lives inside this file, so it never goes stale, needs no
// network, and is the same for every client: it picks Bulgarian or English by itself and
// retries until the site answers.
const OFFLINE_HTML = `<!doctype html>
<html lang="en" data-offline>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#fff7f1">
<title>Birthday Buddy</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px;
    background:#fff7f1;color:#2b1a12;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;text-align:center}
  main{max-width:360px}
  .cake{font-size:56px;line-height:1}
  h1{margin:16px 0 8px;font-size:24px;line-height:1.25}
  p{margin:0;color:#7a6253}
  button{margin-top:24px;min-height:48px;width:100%;border:0;border-radius:999px;background:#c2441f;color:#fff;font:inherit;font-weight:800;cursor:pointer}
  .dots{margin-top:20px;font-size:13px;color:#7a6253}
</style>
</head>
<body>
<main>
  <div class="cake" aria-hidden="true">🎂</div>
  <h1 id="t"></h1>
  <p id="d"></p>
  <button id="b" type="button"></button>
  <div class="dots" id="s"></div>
</main>
<script>
(function () {
  var bg = /(^|; )lang=bg/.test(document.cookie) || (!/(^|; )lang=en/.test(document.cookie) && /^bg/i.test(navigator.language || ""));
  var online = navigator.onLine !== false;
  var T = bg
    ? { title: online ? "Обновяваме, връщаме се след секунди" : "Няма връзка", text: online ? "Birthday Buddy се обновява. Напомнянията ти продължават да работят." : "Провери интернета си. Напомнянията ти продължават да работят.", btn: "Опитай пак", wait: "Опитваме пак сами…" }
    : { title: online ? "Updating, back in a few seconds" : "No connection", text: online ? "Birthday Buddy is being updated. Your reminders keep working." : "Check your internet. Your reminders keep working.", btn: "Try again", wait: "Trying again by itself…" };
  document.documentElement.lang = bg ? "bg" : "en";
  document.getElementById("t").textContent = T.title;
  document.getElementById("d").textContent = T.text;
  document.getElementById("b").textContent = T.btn;
  document.getElementById("s").textContent = T.wait;
  document.getElementById("b").onclick = function () { location.reload(); };
  function probe() {
    fetch("/api/version", { cache: "no-store" }).then(function (r) { if (r.ok) location.reload(); }).catch(function () {});
  }
  setInterval(probe, 4000);
  window.addEventListener("online", probe);
})();
</script>
</body>
</html>`;

function offlineResponse() {
  return new Response(OFFLINE_HTML, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

// Cloudflare answers 502-504 (and 52x) when our server is restarting during an update.
function serverIsUpdating(status) {
  return status === 502 || status === 503 || status === 504 || (status >= 520 && status <= 530);
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(["/icons/icon-192.png", "/manifest.webmanifest"]))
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

  // Pages: always fresh from the network; a friendly page while we are offline or being updated.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).then(
        (res) => (serverIsUpdating(res.status) ? offlineResponse() : res),
        () => offlineResponse(),
      ),
    );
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
    data: { url: data.url || "/dashboard", wishUrl: data.wishUrl || null, ackUrl: data.ackUrl || null },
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
  if (event.action === "seen" && data.ackUrl) {
    // "Seen": confirm quietly, without opening the app.
    event.waitUntil(fetch(data.ackUrl, { method: "POST" }).catch(() => {}));
    return;
  }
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
