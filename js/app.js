// app.js - starts EcoSync.
// JavaScript runs inside the browser. There is no Python and no server program.

// Everything EcoSync shares lives in one box called EcoSync,
// so our names never clash with names from libraries.
const EcoSync = {
  // Add 1 to the stage number as we build.
  VERSION: "0.0 (Stage 0: set up)",
};

// Change one line in the "Stage 0 checks" list.
// kind is "ok", "info", "waiting" or "problem".
function setCheck(id, kind, message) {
  const icons = { ok: "✔", info: "ℹ", waiting: "…", problem: "✖" };
  const line = document.getElementById(id);
  if (!line) return; // this page has no such line (for example, the test page)
  line.className = kind;
  line.querySelector(".icon").textContent = icons[kind];
  line.querySelector("span:last-child").textContent = message;
}

// Check: is the laptop online? EcoSync should work either way.
function showInternet() {
  if (navigator.onLine) {
    setCheck("check-internet", "info",
      "Internet is ON. To test offline: turn Wi-Fi off and reload this page.");
  } else {
    setCheck("check-internet", "ok",
      "Internet is OFF, and EcoSync still works. Offline test passed!");
  }
}

// Start the service worker: the helper that saves a copy of the app
// inside the browser, so it opens without Wi-Fi next time.
function startOfflineCopy() {
  if (!("serviceWorker" in navigator)) {
    setCheck("check-offline", "problem",
      "This browser cannot keep an offline copy. Please use Chrome.");
    return;
  }
  navigator.serviceWorker.register("service-worker.js")
    .then(() => navigator.serviceWorker.ready)
    .then(() => {
      setCheck("check-offline", "ok", "An offline copy of EcoSync is saved in this browser.");
    })
    .catch((error) => {
      setCheck("check-offline", "problem",
        "The offline copy could not be saved: " + error.message);
    });
}

// This runs when the page has loaded.
function start() {
  document.getElementById("version").textContent = "Version " + EcoSync.VERSION;
  setCheck("check-script", "ok", "JavaScript works.");
  showInternet();
  startOfflineCopy();

  // Update the internet line if Wi-Fi is switched on or off.
  window.addEventListener("online", showInternet);
  window.addEventListener("offline", showInternet);
}

// Only start the app on the real app page, not on the test page.
if (document.getElementById("version")) {
  start();
}
