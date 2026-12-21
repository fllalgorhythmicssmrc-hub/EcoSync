// app.js - starts EcoSync and switches between screens.
// JavaScript runs inside the browser. There is no Python and no server program.

// Everything EcoSync shares lives in one box called EcoSync,
// so our names never clash with names from libraries.
const EcoSync = {
  // Add 1 to the stage number as we build.
  VERSION: "1.0 (Stage 1: sites and surveys)",

  // Each screen file adds itself here, e.g. EcoSync.screens.dashboard
  screens: {},
};

// ---------------------------------------------------------------
// Small helpers that every screen uses
// ---------------------------------------------------------------

// Make text safe to put inside HTML.
// Without this, a site called "<b>Field</b>" would turn bold, or worse.
EcoSync.esc = function (text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
};

// Put a screen's HTML into the page.
EcoSync.show = function (html) {
  document.getElementById("screen").innerHTML = html;
  window.scrollTo(0, 0);
};

// Show a short message at the bottom of the screen for 3 seconds.
EcoSync.say = function (message) {
  const box = document.getElementById("message");
  box.textContent = message;
  box.hidden = false;
  clearTimeout(EcoSync.say.timer);
  EcoSync.say.timer = setTimeout(() => { box.hidden = true; }, 3000);
};

// Ask "Are you sure?" in a pop-up box. Gives back true (yes) or false (no).
EcoSync.askSure = function (question) {
  const dialog = document.getElementById("confirm");
  dialog.querySelector("p").textContent = question;
  dialog.returnValue = ""; // forget the last answer
  dialog.showModal();
  return new Promise((answer) => {
    dialog.addEventListener("close", () => answer(dialog.returnValue === "yes"), { once: true });
  });
};

// Read every box of a form into an object, e.g. { name: "Test plot", ... }
EcoSync.readForm = function (form) {
  return Object.fromEntries(new FormData(form));
};

// Show a list of problems in the form's problem box (with an icon and words).
EcoSync.showProblems = function (form, problems) {
  const box = form.querySelector(".problems");
  box.innerHTML = "<strong>✖ Please fix this:</strong><ul>" +
    problems.map((p) => `<li>${EcoSync.esc(p)}</li>`).join("") + "</ul>";
  box.hidden = false;
  box.scrollIntoView({ block: "nearest" });
};

// Today's date as text, like "2026-12-21".
EcoSync.today = function () {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

// ---------------------------------------------------------------
// Moving between screens
// ---------------------------------------------------------------
// The part of the address after "#" says which screen to show.
// For example  #/site/abc  shows the site whose id is abc.

EcoSync.go = function (address) {
  window.location.hash = address;
};

EcoSync.route = async function () {
  const parts = window.location.hash.replace("#/", "").split("/");
  const [first, second, third] = parts;
  const screens = EcoSync.screens;

  try {
    if (first === "site" && second === "new") {
      await screens.siteForm.show(null);
    } else if (first === "site" && third === "edit") {
      await screens.siteForm.show(second);
    } else if (first === "site" && second) {
      await screens.dashboard.showSite(second);
    } else if (first === "survey" && second === "new") {
      await screens.newSurvey.show(null, third); // third = the site id
    } else if (first === "survey" && second) {
      await screens.newSurvey.show(second);
    } else if (first === "help") {
      await screens.help.show();
    } else {
      await screens.dashboard.show();
    }
  } catch (error) {
    // A friendly message, not a crash.
    EcoSync.show(`<section class="card"><h2>Something went wrong</h2>
      <p>${EcoSync.esc(error.message)}</p>
      <p><a class="button" href="#/">Back to the dashboard</a></p></section>`);
  }
};

// ---------------------------------------------------------------
// Starting the app
// ---------------------------------------------------------------

async function start() {
  document.getElementById("version").textContent = "Version " + EcoSync.VERSION;

  // Save a copy of the app for offline use (see service-worker.js).
  if ("serviceWorker" in navigator) {
    EcoSync.offlineCopy = navigator.serviceWorker.register("service-worker.js")
      .then(() => navigator.serviceWorker.ready);
  }

  // Open the database, and ask the browser to never clear it by itself.
  await EcoSync.storage.open("ecosync");
  EcoSync.storage.askToKeepData();

  // Show the right screen now, and every time the address changes.
  window.addEventListener("hashchange", EcoSync.route);
  await EcoSync.route();
}

// If starting goes wrong, say so on the screen instead of
// leaving "Loading EcoSync…" there forever.
function startFailed(error) {
  EcoSync.show(`<section class="card"><h2>EcoSync could not start</h2>
    <p>${EcoSync.esc(error.message)}</p>
    <p>Try reloading the page (Command + Shift + R). If that does not help,
       use Chrome, and tell the coach what this box says.</p></section>`);
}

// "load" happens after every script file has loaded.
// Only start on the real app page (the test page has no #screen).
window.addEventListener("load", () => {
  if (document.getElementById("screen")) start().catch(startFailed);
});
