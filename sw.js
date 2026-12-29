/* Service worker for the encrypted Planner app (29/12/2026).
   Keeps the locked app and its icons on the phone so it opens offline.
   Strategy: show the saved copy straight away, and fetch any newer one in the background
   (so after you upload an update, it appears the second time you open the app).
   Only files from this site are handled; GOV.UK and the weather service go straight to the internet. */
var CACHE = "planner-app-v1";
var FILES = ["./", "index.html", "manifest.webmanifest", "icon-180.png", "icon-512.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  var r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  if (/lock\.html$/.test(new URL(r.url).pathname)) return; // the locker always comes from the internet
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(r, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(r).then(function (res) { if (res && res.ok) c.put(r, res.clone()); return res; }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
