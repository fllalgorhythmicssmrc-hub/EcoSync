// photos.js - the Photos tab of a survey.            Features A1-A8
// Add photos, see what information each one holds, fix what is missing.

EcoSync.screens.photos = {
  // Small picture addresses made for this screen, so we can free them later.
  pictureLinks: [],

  async show(surveyId) {
    const esc = EcoSync.esc;
    const survey = await EcoSync.records.getSurvey(surveyId);
    if (!survey) throw new Error("This survey was not found. It may have been deleted.");
    const site = await EcoSync.records.getSite(survey.siteId);
    const photos = await EcoSync.photos.list(surveyId, "drone");

    // Free the picture addresses from last time (they use memory).
    this.pictureLinks.forEach((link) => URL.revokeObjectURL(link));
    this.pictureLinks = [];

    const needFixing = photos.filter((p) => EcoSync.photos.missing(p).length > 0).length;
    let summary = `${photos.length} ${photos.length === 1 ? "photo" : "photos"}`;
    if (needFixing > 0) summary += ` · ⚠ ${needFixing} missing some information`;
    const flagged = photos.filter((p) => (p.flags || []).length > 0).length;
    if (flagged > 0) summary += ` · ✖ ${flagged} with a problem`;

    const cards = photos.map((photo) => this.card(photo, survey)).join("");

    EcoSync.show(`
      ${EcoSync.surveyTabs(survey, site, "photos")}
      <section class="card">
        <div class="title-row">
          <h2>Photos</h2>
          <details class="help"><summary>What is this?</summary>
            Add the drone photos from this flight. EcoSync reads the time, GPS
            and height hidden inside each photo. Our E88 drone may not save
            them, so a ⚠ shows what is missing. Click <b>Fix</b> to type it in.</details>
        </div>

        <label class="drop-zone" id="drop-zone">
          <input type="file" id="file-picker" multiple
                 accept=".jpg,.jpeg,.png,.tif,.tiff,image/jpeg,image/png,image/tiff">
          <span class="big">📷 Drag photos here</span>
          <span>or <span class="button">Add photos</span></span>
          <span class="small-print">JPG, JPEG, PNG or TIFF · one or many at once</span>
        </label>
        <div id="add-report" role="status"></div>

        <p class="summary">${esc(summary)}</p>
        <div class="photo-grid">${cards}</div>
        ${photos.length === 0 ? '<p class="empty">No photos yet.</p>' : ""}
      </section>`);

    this.connectButtons(survey, photos);
  },

  // What each problem flag means, in plain words.
  FLAG_HELP: {
    "Duplicate": "This exact photo is already in this survey.",
    "Cannot open": "The file is damaged. Download it again from the drone app.",
    "Too dark": "Hard to see the ground. Fly when there is more light.",
    "Too bright": "Washed out. Avoid direct sun into the camera.",
    "Blurry": "The drone may have moved. Hover still before taking the photo.",
    "Too small": "Very few pixels. Use the camera's biggest photo size.",
  },

  // One photo card in the grid.
  card(photo, survey) {
    const esc = EcoSync.esc;
    let picture = `<div class="no-picture">✖ Cannot open</div>`;
    if (photo.thumb) {
      const link = URL.createObjectURL(photo.thumb);
      this.pictureLinks.push(link);
      picture = `<img src="${link}" alt="${esc(photo.fileName)}">`;
    }

    // Problem flags (A6, A7, A8): a word, an icon and a short tip.
    const flags = (photo.flags || []).map((flag) => {
      let words = flag;
      if (flag === "Duplicate" && photo.duplicateOf) words += ` of ${photo.duplicateOf}`;
      return `<li class="flag" title="${esc(this.FLAG_HELP[flag] || "")}">✖ ${esc(words)}
                <span class="small-print">${esc(this.FLAG_HELP[flag] || "")}</span></li>`;
    }).join("");
    const typed = (what) => photo.typed.includes(what) ? ' <span class="typed">(typed)</span>' : "";

    const time = photo.takenAt
      ? `<li class="ok">🕒 ${esc(EcoSync.showTime(photo.takenAt))}${typed("time")}</li>`
      : `<li class="warn">⚠ No time</li>`;
    const gps = photo.lat !== null
      ? `<li class="ok">📍 ${photo.lat}, ${photo.lon}${typed("GPS")}</li>`
      : `<li class="warn">⚠ No GPS</li>`;
    const height = photo.heightM !== null
      ? `<li class="ok">↕ ${photo.heightM} m above the ground${typed("height")}</li>`
      : `<li class="warn">⚠ No height</li>`;

    let otherDate = "";
    if (EcoSync.photos.isOtherDate(photo, survey)) {
      const date = EcoSync.photos.dateOf(photo.takenAt);
      otherDate = `
        <div class="other-date">⚠ Taken on ${esc(date)}, not ${esc(survey.date)}.
          <button class="button small" data-move="${esc(photo.id)}">Move to the ${esc(date)} survey</button>
        </div>`;
    }

    return `
      <article class="photo-card">
        ${picture}
        <div class="photo-text">
          <strong title="${esc(photo.fileName)}">${esc(photo.fileName)}</strong>
          <span class="small-print">${photo.broken ? "" : `${photo.widthPx} × ${photo.heightPx} pixels · `}${Math.round(photo.sizeBytes / 1024)} KB</span>
          ${flags ? `<ul class="photo-flags">${flags}</ul>` : ""}
          <ul class="photo-info">${time}${gps}${height}</ul>
          ${otherDate}
          <div class="button-row">
            <button class="button small secondary" data-fix="${esc(photo.id)}">Fix</button>
            <button class="button small danger" data-delete="${esc(photo.id)}">Delete</button>
          </div>
        </div>
      </article>`;
  },

  // Make the buttons and the drop zone work.
  connectButtons(survey, photos) {
    const picker = document.getElementById("file-picker");
    const zone = document.getElementById("drop-zone");

    picker.addEventListener("change", () => this.addFiles(survey, [...picker.files]));

    // Drag and drop: stop the browser opening the photo itself.
    zone.addEventListener("dragover", (event) => { event.preventDefault(); zone.classList.add("over"); });
    zone.addEventListener("dragleave", () => zone.classList.remove("over"));
    zone.addEventListener("drop", (event) => {
      event.preventDefault();
      zone.classList.remove("over");
      this.addFiles(survey, [...event.dataTransfer.files]);
    });

    for (const button of document.querySelectorAll("[data-fix]")) {
      button.addEventListener("click", () =>
        this.showFixForm(survey, photos.find((p) => p.id === button.dataset.fix)));
    }

    for (const button of document.querySelectorAll("[data-delete]")) {
      button.addEventListener("click", async () => {
        const photo = photos.find((p) => p.id === button.dataset.delete);
        if (!(await EcoSync.askSure(`Delete the photo ${photo.fileName}? This cannot be undone.`))) return;
        await EcoSync.photos.remove(photo.id);
        EcoSync.say("Photo deleted.");
        this.show(survey.id);
      });
    }

    for (const button of document.querySelectorAll("[data-move]")) {
      button.addEventListener("click", async () => {
        const result = await EcoSync.photos.moveToItsDate(button.dataset.move, EcoSync.today());
        if (!result.ok) { EcoSync.say(result.problem); return; }
        EcoSync.say(`Photo moved to survey ${result.survey.code} (${result.survey.date}).`);
        this.show(survey.id);
      });
    }
  },

  // Add the chosen photo files, then show what happened.
  async addFiles(survey, files) {
    const report = document.getElementById("add-report");
    const result = await EcoSync.photos.add(survey.id, files, (count, total, name) => {
      report.textContent = `Adding photo ${count} of ${total}: ${name}…`;
    });
    await this.show(survey.id);

    const box = document.getElementById("add-report");
    let html = `<p class="added">✔ ${result.added.length} ${result.added.length === 1 ? "photo" : "photos"} added.</p>`;
    if (result.refused.length > 0) {
      html += `<div class="problems"><strong>✖ Not added:</strong><ul>` +
        result.refused.map((r) => `<li>${EcoSync.esc(r)}</li>`).join("") + "</ul></div>";
    }
    box.innerHTML = html;
  },

  // The Fix form, in a pop-up box.
  showFixForm(survey, photo) {
    const esc = EcoSync.esc;
    const panel = document.getElementById("panel");
    panel.innerHTML = `
      <form id="fix-form" novalidate>
        <h2>Fix: ${esc(photo.fileName)}</h2>
        <p>Type what the photo did not save. Leave a box empty if you do not know.</p>
        <div class="problems" hidden></div>
        <label>Date and time the photo was taken
          <input name="takenAt" type="datetime-local" value="${esc(photo.takenAt)}">
        </label>
        <div class="two">
          <label>GPS latitude
            <input name="lat" type="number" step="any" value="${esc(photo.lat)}" placeholder="e.g. 18.5204">
          </label>
          <label>GPS longitude
            <input name="lon" type="number" step="any" value="${esc(photo.lon)}" placeholder="e.g. 73.8567">
          </label>
        </div>
        <label>Drone height above the ground, in metres
          <input name="heightM" type="number" step="any" value="${esc(photo.heightM)}" placeholder="e.g. 3">
        </label>
        <div class="button-row">
          <button class="button secondary" type="button" id="fix-cancel">Cancel</button>
          <button class="button" type="submit">Save</button>
        </div>
      </form>`;
    panel.showModal();

    document.getElementById("fix-cancel").addEventListener("click", () => panel.close());
    const form = document.getElementById("fix-form");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const result = await EcoSync.photos.fix(photo.id, EcoSync.readForm(form), EcoSync.now());
      if (!result.ok) { EcoSync.showProblems(form, result.problems); return; }
      panel.close();
      EcoSync.say("Photo information saved.");
      this.show(survey.id);
    });
  },
};
