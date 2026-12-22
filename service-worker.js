// service-worker.js - keeps a copy of EcoSync inside the browser,
// so the app opens even with Wi-Fi off.
//
// How it works, in plain words:
//   1. The first time EcoSync opens, save a copy of every file in FILES.
//   2. Every time the app asks for a file:
//        - try the internet first (so we always get the newest version),
//        - if there is no internet, use the saved copy.

// Change this name whenever FILES changes, so old copies are cleared out.
const CACHE_NAME = "ecosync-stage-10";

// Every file the app needs. When you add a new file to the app, add it here too.
// (A test checks that every file in this list really exists.)
const FILES = [
  "./",
  "index.html",
  "manifest.json",
  "css/earth.css",
  "css/app.css",
  "lib/leaflet/leaflet.css",
  "lib/leaflet-geoman/leaflet-geoman.css",
  "js/app.js",
  "js/storage.js",
  "js/logic/records.js",
  "js/logic/photo-info.js",
  "js/logic/photo-checks.js",
  "js/logic/photos.js",
  "js/logic/environment-rules.js",
  "js/logic/geometry.js",
  "js/logic/calibration.js",
  "js/logic/gps.js",
  "js/logic/zones.js",
  "js/logic/species.js",
  "js/logic/targets.js",
  "js/logic/route.js",
  "js/logic/seedbot-file.js",
  "js/logic/history.js",
  "js/logic/transfer.js",
  "js/screens/dashboard.js",
  "js/screens/site-form.js",
  "js/screens/new-survey.js",
  "js/screens/photos.js",
  "js/screens/environment.js",
  "js/screens/calibrate.js",
  "js/screens/map.js",
  "js/screens/map-zones.js",
  "js/screens/map-targets.js",
  "js/screens/targets.js",
  "js/screens/export.js",
  "js/screens/overlay.js",
  "js/screens/survey-overview.js",
  "js/screens/history.js",
  "js/screens/report.js",
  "js/screens/help.js",
  "lib/dexie/dexie.min.js",
  "lib/exifr/exifr.full.umd.js",
  "lib/utif/UTIF.js",
  "lib/leaflet/leaflet.js",
  "lib/leaflet-geoman/leaflet-geoman.min.js",
  "lib/jszip/jszip.min.js",
  "icons/icon-192.png",
  "icons/icon-512.png",
];

// Step 1: save the copy.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(FILES.map((file) => new Request(file, { cache: "no-cache" }))))
  );
  self.skipWaiting(); // use the new helper straight away
});

// Clear out copies from older versions.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) =>
      Promise.all(names.filter((name) => name !== CACHE_NAME)
                       .map((name) => caches.delete(name)))
    )
  );
  self.clients.claim();
});

// Step 2: internet first, saved copy if offline.
//
// cache: "no-cache" tells the browser: "always check with GitHub that this
// file is the newest one". Without it, the browser may reuse an old copy
// for up to 10 minutes, and mix old and new files after an update.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request, { cache: "no-cache" })
      .then((response) => {
        // Got it from the internet: also refresh our saved copy.
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }))
  );
});
