// survey-overview.js - one page with everything about a survey.   Features F2, F3, F8
// Photos, environment, map summary and targets, plus Report and "Save survey file".

EcoSync.screens.surveyOverview = {
  async show(surveyId) {
    const esc = EcoSync.esc;
    const survey = await EcoSync.records.getSurvey(surveyId);
    if (!survey) throw new Error("This survey was not found. It may have been deleted.");
    const site = await EcoSync.records.getSite(survey.siteId);
    const s = await EcoSync.history.summary(survey);
    const env = await EcoSync.environment.get(surveyId);
    const photos = await EcoSync.photos.list(surveyId);
    const info = await EcoSync.overlay.load(surveyId);
    const species = await EcoSync.species.listForSurvey(surveyId);

    const envWords = ["terrain", "soil", "moisture", "topography"].filter((k) => env[k])
      .map((k) => `${k}: <b>${esc(env[k])}</b>`).join(" · ");
    const weather = [
      env.temperatureC !== null ? `${env.temperatureC} °C` : "",
      env.humidityPct !== null ? `${env.humidityPct}% humidity` : "",
      env.rainfallMm !== null ? `${env.rainfallMm} mm rain` : "",
    ].filter(Boolean).join(" · ");
    const thumbs = photos.slice(0, 8).map((p) => p.thumb
      ? `<img class="mini-thumb" alt="${esc(p.fileName)}" data-thumb="${esc(p.id)}">` : "").join("");

    EcoSync.show(`
      ${EcoSync.surveyTabs(survey, site, "details")}
      <section class="card">
        <div class="title-row">
          <h2>Overview</h2>
          <div class="button-row tight">
            <a class="button small secondary" href="#/survey/${esc(survey.id)}/edit">✎ Edit details</a>
            <a class="button small secondary" href="#/report/${esc(survey.id)}">🖨 Report</a>
            <button class="button small secondary" id="save-file">⬇ Save survey file</button>
          </div>
        </div>
        <p>Purpose: <b>${esc(survey.purpose)}</b> · Status: <b>${esc(survey.status)}</b>
           ${survey.surveyedBy ? ` · By: ${esc(survey.surveyedBy)}` : ""}</p>
        ${survey.notes ? `<p>${esc(survey.notes)}</p>` : ""}
        <div class="overview-grid">
          <div class="overview-box"><h3>📷 Photos</h3><p><b>${s.photoCount}</b> photos</p>
            <div class="mini-thumbs">${thumbs}</div>
            <a href="#/survey/${esc(survey.id)}/photos">Open photos →</a></div>
          <div class="overview-box"><h3>🌦 Environment</h3>
            <p>${envWords || "Not filled in yet."}</p><p>${weather}</p>
            <a href="#/survey/${esc(survey.id)}/environment">Open environment →</a></div>
          <div class="overview-box"><h3>🗺 Land cover</h3>
            ${s.cover.boundaryM2 ? `<p>Area <b>${s.cover.boundaryM2.toFixed(2)} m²</b></p>
              <p>Vegetated <b>${s.cover.vegetatedPct}%</b> · Bare <b>${s.cover.barePct}%</b>
              (degraded ${s.cover.degradedPct}%)</p>` : "<p>No boundary yet.</p>"}
            <p>${s.zoneCount} zones · ${species.length} species records</p>
            <a href="#/survey/${esc(survey.id)}/map">Open map →</a></div>
          <div class="overview-box"><h3>📍 Targets</h3>
            <p><b>${s.targets.total}</b> selected · <b>${s.targets.approved}</b> approved ·
               <b>${s.targets.exported}</b> exported</p>
            <a href="#/survey/${esc(survey.id)}/targets">Open targets →</a></div>
        </div>
      </section>
      <section class="card">
        <h2>Before and after</h2>
        ${info ? EcoSync.overlay.sliderHtml()
          : `<p class="empty">Calibrate a photo and draw zones to see the before and after picture.</p>`}
      </section>`);

    for (const img of document.querySelectorAll("[data-thumb]")) {
      const photo = photos.find((p) => p.id === img.dataset.thumb);
      img.src = URL.createObjectURL(photo.thumb);
    }
    if (info) await EcoSync.overlay.connectSlider(info);

    document.getElementById("save-file").addEventListener("click", async () => {
      EcoSync.say("Making the survey file…");
      const blob = await EcoSync.transfer.makeFile(surveyId);
      EcoSync.download(EcoSync.transfer.fileName(site, survey), blob, "application/zip");
      EcoSync.say(`${EcoSync.transfer.fileName(site, survey)} saved to Downloads. Copy it to the other laptop.`);
    });
  },
};
