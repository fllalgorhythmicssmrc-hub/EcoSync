// environment.js - the Environment tab of a survey.             Features B1, B2, B3
// The soil, terrain and weather form (saved automatically),
// the site's location, and photos taken on the ground.

EcoSync.screens.environment = {
  pictureLinks: [],

  async show(surveyId) {
    const esc = EcoSync.esc;
    const env = EcoSync.environment;
    const survey = await EcoSync.records.getSurvey(surveyId);
    if (!survey) throw new Error("This survey was not found. It may have been deleted.");
    const site = await EcoSync.records.getSite(survey.siteId);
    const values = await env.get(surveyId);
    const groundPhotos = await EcoSync.photos.list(surveyId, "ground");
    const dronePhotos = await EcoSync.photos.list(surveyId, "drone");

    // A drop-down list for each choice box.
    const select = (box, label) => {
      const options = env.CHOICES[box].map((choice) =>
        `<option ${choice === values[box] ? "selected" : ""}>${choice}</option>`).join("");
      return `<label>${label}<select name="${box}"><option value="">Choose…</option>${options}</select></label>`;
    };
    // A number box with its unit.
    const number = (box) => {
      const [label, low, high, unit] = env.NUMBERS[box];
      return `<label>${label} (${unit})
        <input name="${box}" type="number" step="any" min="${low}" max="${high}" value="${esc(values[box])}"></label>`;
    };

    // Location: marker O's GPS, typed on the site, or taken from a photo.
    const photoWithGps = dronePhotos.find((p) => p.lat !== null);
    let location = `📍 Marker O: <b>${site.originLat}, ${site.originLon}</b>`;
    if (site.originLat === null) {
      location = `⚠ The GPS of marker O is not known yet.`;
      if (photoWithGps) {
        location += ` <button class="button small" id="use-photo-gps">Use ${esc(photoWithGps.lat)}, ${esc(photoWithGps.lon)} from ${esc(photoWithGps.fileName)}</button>`;
      }
      location += ` <a href="#/site/${esc(site.id)}/edit">Type it on the site</a>`;
    }

    // Ground photos (B3): kept apart from the drone photos.
    this.pictureLinks.forEach((link) => URL.revokeObjectURL(link));
    this.pictureLinks = [];
    const groundCards = groundPhotos.map((photo) => {
      let picture = `<div class="no-picture">✖ Cannot open</div>`;
      if (photo.thumb) {
        const link = URL.createObjectURL(photo.thumb);
        this.pictureLinks.push(link);
        picture = `<img src="${link}" alt="${esc(photo.fileName)}">`;
      }
      return `<article class="photo-card small">${picture}
        <div class="photo-text"><strong>${esc(photo.fileName)}</strong>
          <button class="button small danger" data-delete="${esc(photo.id)}">Delete</button></div></article>`;
    }).join("");

    EcoSync.show(`
      ${EcoSync.surveyTabs(survey, site, "environment")}
      <section class="card">
        <div class="title-row">
          <h2>Environment</h2>
          <details class="help"><summary>What is this?</summary>
            Record what the land and weather were like on the survey day.
            Fill in what you know; empty boxes are fine. Every change is
            saved by itself.</details>
        </div>
        <p>${location}</p>
        <form id="env-form" novalidate>
          <div class="problems" hidden></div>
          <div class="two">${select("terrain", "Terrain type")}${select("soil", "Soil type")}</div>
          <div class="two">${select("moisture", "Soil moisture")}${select("topography", "Topography")}</div>
          <div class="three">${number("temperatureC")}${number("rainfallMm")}${number("humidityPct")}</div>
          <div class="two">${number("areaM2")}
            <p class="small-print">Not sure? Leave it empty. Stage 6 works out the area from the boundary drawn on the map.</p></div>
          <label>Existing vegetation (what plants did you see?)
            <textarea name="vegetationNotes" rows="3">${esc(values.vegetationNotes)}</textarea></label>
          <label>Other observations
            <textarea name="notes" rows="3">${esc(values.notes)}</textarea></label>
          <p id="save-state" class="small-print" role="status">${values.savedAt ? "✔ Saved" : ""}</p>
        </form>
      </section>

      <section class="card">
        <h2>Ground photos</h2>
        <p>Photos taken standing on the plot, such as close-ups of soil or plants.
           They are kept apart from the drone photos.</p>
        <label class="drop-zone compact">
          <input type="file" id="ground-picker" multiple accept=".jpg,.jpeg,.png,.tif,.tiff,image/jpeg,image/png,image/tiff">
          <span>📷 <span class="button">Add ground photos</span></span>
        </label>
        <div id="ground-report" role="status"></div>
        <div class="photo-grid">${groundCards}</div>
        ${groundPhotos.length === 0 ? '<p class="empty">No ground photos yet.</p>' : ""}
      </section>`);

    this.connect(survey, site, photoWithGps);
  },

  connect(survey, site, photoWithGps) {
    // Save by itself whenever a box changes.
    const form = document.getElementById("env-form");
    form.addEventListener("change", async () => {
      const result = await EcoSync.environment.save(survey.id, EcoSync.readForm(form));
      const state = document.getElementById("save-state");
      if (result.ok) {
        form.querySelector(".problems").hidden = true;
        state.textContent = "✔ Saved";
      } else {
        EcoSync.showProblems(form, result.problems);
        state.textContent = "✖ Not saved yet: please fix the box above.";
      }
    });

    const useGps = document.getElementById("use-photo-gps");
    if (useGps) {
      useGps.addEventListener("click", async () => {
        await EcoSync.records.saveSite(Object.assign({}, site, {
          originLat: photoWithGps.lat, originLon: photoWithGps.lon }));
        EcoSync.say("Marker O's GPS saved on the site.");
        this.show(survey.id);
      });
    }

    const picker = document.getElementById("ground-picker");
    picker.addEventListener("change", async () => {
      const result = await EcoSync.photos.add(survey.id, [...picker.files], null, "ground");
      await this.show(survey.id);
      let html = `<p class="added">✔ ${result.added.length} ground ${result.added.length === 1 ? "photo" : "photos"} added.</p>`;
      if (result.refused.length > 0) {
        html += `<div class="problems"><strong>✖ Not added:</strong><ul>` +
          result.refused.map((r) => `<li>${EcoSync.esc(r)}</li>`).join("") + "</ul></div>";
      }
      document.getElementById("ground-report").innerHTML = html;
    });

    for (const button of document.querySelectorAll("[data-delete]")) {
      button.addEventListener("click", async () => {
        if (!(await EcoSync.askSure("Delete this ground photo? This cannot be undone."))) return;
        await EcoSync.photos.remove(button.dataset.delete);
        this.show(survey.id);
      });
    }
  },
};
