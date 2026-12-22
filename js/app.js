// app.js - starts EcoSync and switches between screens.
// JavaScript runs inside the browser. There is no Python and no server program.

// Everything EcoSync shares lives in one box called EcoSync,
// so our names never clash with names from libraries.
const EcoSync = {
  // Add 1 to the stage number as we build.
  VERSION: "9.0 (Stage 9: history and reports)",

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
  EcoSync.lockTabs().catch(() => {}); // only a nicety, never stop the screen
};

// Save text as a file in the Downloads folder.
EcoSync.download = function (fileName, text, type) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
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

// Ask a question with several answers. Gives back the value of the chosen
// button, or "" if the box was closed. choices: [{ value, label, style }]
EcoSync.askChoice = function (title, question, choices) {
  const dialog = document.getElementById("panel");
  dialog.innerHTML = `<form method="dialog"><h2>${EcoSync.esc(title)}</h2><p>${EcoSync.esc(question)}</p>
    <div class="button-row">${choices.map((c) =>
      `<button class="button ${c.style || ""}" value="${EcoSync.esc(c.value)}">${EcoSync.esc(c.label)}</button>`).join("")}</div></form>`;
  dialog.returnValue = "";
  dialog.showModal();
  return new Promise((answer) => {
    dialog.addEventListener("close", () => answer(dialog.returnValue), { once: true });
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

// The row of tabs at the top of every survey screen.
// The steps follow the order of a survey. Steps not built yet are greyed out.
EcoSync.surveyTabs = function (survey, site, active) {
  const esc = EcoSync.esc;
  const steps = [
    { key: "details", label: "Overview", address: `#/survey/${survey.id}` },
    { key: "photos", label: "Photos", address: `#/survey/${survey.id}/photos` },
    { key: "environment", label: "Environment", address: `#/survey/${survey.id}/environment` },
    { key: "calibrate", label: "Calibrate", address: `#/survey/${survey.id}/calibrate` },
    { key: "map", label: "Map", address: `#/survey/${survey.id}/map` },
    { key: "targets", label: "Targets", address: `#/survey/${survey.id}/targets` },
    { key: "export", label: "Export", address: `#/survey/${survey.id}/export` },
  ];
  localStorage.setItem("ecosync-current-survey", survey.id); // for "Current survey" in the top bar
  const tabs = steps.map((step, index) => {
    const text = `${index + 1}. ${step.label}`;
    if (step.stage) return `<span class="tab later" title="Coming in Stage ${step.stage}">${text}</span>`;
    const current = step.key === active ? ' aria-current="page"' : "";
    return `<a class="tab" href="${esc(step.address)}"${current}>${text}</a>`;
  }).join("");

  return `
    <p><a href="#/site/${esc(site.id)}">← ${esc(site.code)} ${esc(site.name)}</a></p>
    <h2 class="survey-title"><span class="code">${esc(site.code)}-${esc(survey.code)}</span>
      Survey of ${esc(survey.date)}</h2>
    <nav class="tabs" data-survey="${esc(survey.id)}">${tabs}</nav>`;
};

// After a survey screen is shown: lock the Export tab until a target is approved.
EcoSync.lockTabs = async function () {
  const nav = document.querySelector("nav.tabs[data-survey]");
  if (!nav) return;
  const targets = await EcoSync.targets.list(nav.dataset.survey);
  const tab = nav.querySelector('a[href$="/export"]');
  if (tab && !targets.some((t) => t.status === "approved")) {
    tab.classList.add("locked");
    tab.title = "Approve at least one target first";
    tab.textContent = "🔒 " + tab.textContent;
  }
};

// Today's date as text, like "2026-12-21".
EcoSync.today = function () {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
};

// The time now as text, like "2026-12-21T09:05".
EcoSync.now = function () {
  return EcoSync.photoInfo.timeText(new Date());
};

// Show a time like "2026-12-20T10:30" as "2026-12-20 10:30".
EcoSync.showTime = function (takenAt) {
  return takenAt ? takenAt.replace("T", " ") : "";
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
    } else if (first === "survey" && second && third === "photos") {
      await screens.photos.show(second);
    } else if (first === "survey" && second && third === "environment") {
      await screens.environment.show(second);
    } else if (first === "survey" && second && third === "calibrate") {
      await screens.calibrate.show(second);
    } else if (first === "survey" && second && third === "map") {
      await screens.map.show(second, parts[3]); // parts[3]: a target or zone to zoom to
    } else if (first === "survey" && second && third === "targets") {
      await screens.targets.show(second);
    } else if (first === "survey" && second && third === "export") {
      await screens.export.show(second);
    } else if (first === "survey" && second && third === "edit") {
      await screens.newSurvey.show(second);
    } else if (first === "survey" && second) {
      await screens.surveyOverview.show(second);
    } else if (first === "report" && second) {
      await screens.report.show(second);
    } else if (first === "history") {
      await screens.history.show(second);
    } else if (first === "current") {
      const id = localStorage.getItem("ecosync-current-survey");
      if (id && (await EcoSync.records.getSurvey(id))) EcoSync.go(`/survey/${id}`);
      else { EcoSync.say("No survey open yet. Choose a site, then a survey."); EcoSync.go("/"); }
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
