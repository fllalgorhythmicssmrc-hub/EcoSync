// report.js - a survey report to print or save as PDF.          Feature F6
// Click "Print" and choose "Save as PDF" to keep a copy.

EcoSync.screens.report = {
  async show(surveyId) {
    const esc = EcoSync.esc;
    const survey = await EcoSync.records.getSurvey(surveyId);
    if (!survey) throw new Error("This survey was not found. It may have been deleted.");
    const site = await EcoSync.records.getSite(survey.siteId);
    const s = await EcoSync.history.summary(survey);
    const env = await EcoSync.environment.get(surveyId);
    const zones = await EcoSync.zones.list(surveyId);
    const species = await EcoSync.species.listForSurvey(surveyId);
    const targets = await EcoSync.targets.list(surveyId);
    const cal = await EcoSync.calibration.get(surveyId);
    const info = await EcoSync.overlay.load(surveyId);
    const { boundary } = await EcoSync.targets.situation(survey);
    const ready = EcoSync.seedbotFile.exportable(targets, boundary, zones, site);
    const steps = EcoSync.seedbotRoute.plan(ready);
    const g = EcoSync.geometry;
    const val = (v, unit) => (v === null || v === "" || v === undefined ? "–" : `${esc(v)}${unit || ""}`);

    EcoSync.show(`
      <div class="no-print button-row">
        <a class="button secondary" href="#/survey/${esc(survey.id)}">← Back</a>
        <button class="button" id="print">🖨 Print or save as PDF</button>
      </div>
      <article class="report">
        <h2>EcoSync survey report: ${esc(site.code)}-${esc(survey.code)}</h2>
        <p><b>${esc(site.name)}</b> · surveyed on <b>${esc(survey.date)}</b> · purpose: ${esc(survey.purpose)}
          ${survey.surveyedBy ? ` · by ${esc(survey.surveyedBy)}` : ""}<br>
          Plot ${site.plotWidthCm} × ${site.plotLengthCm} cm · marker O GPS: ${site.originLat !== null ? `${site.originLat}, ${site.originLon}` : "not known"}
          · report made ${esc(EcoSync.showTime(EcoSync.now()))}</p>

        <h3>Summary</h3>
        <table class="data-table"><tbody>
          <tr><th>Survey area</th><td>${s.cover.boundaryM2 ? s.cover.boundaryM2.toFixed(2) + " m²" : "no boundary"}</td></tr>
          <tr><th>Vegetated</th><td>${val(s.cover.vegetatedPct, "%")}</td></tr>
          <tr><th>Bare (degraded)</th><td>${val(s.cover.barePct, "%")} (${val(s.cover.degradedPct, "%")})</td></tr>
          <tr><th>Photos</th><td>${s.photoCount}</td></tr>
          <tr><th>Calibration check</th><td>${cal && cal.fourth ? `4th marker ${cal.fourth.errorCm} cm off (${cal.fourth.passed ? "passed" : "failed"})` : "not checked"}</td></tr>
          <tr><th>Targets</th><td>${s.targets.total} selected · ${s.targets.approved} approved · ${s.targets.exported} exported</td></tr>
        </tbody></table>

        ${info ? `<h3>Map</h3><canvas id="report-picture" class="report-picture"></canvas>` : ""}

        <h3>Environment</h3>
        <p>Terrain ${val(env.terrain)} · soil ${val(env.soil)} · moisture ${val(env.moisture)} · topography ${val(env.topography)}<br>
          Temperature ${val(env.temperatureC, " °C")} · rainfall ${val(env.rainfallMm, " mm")} · humidity ${val(env.humidityPct, "%")}</p>
        ${env.vegetationNotes ? `<p>${esc(env.vegetationNotes)}</p>` : ""}
        ${env.notes ? `<p>${esc(env.notes)}</p>` : ""}

        <h3>Zones</h3>
        ${zones.length ? `<table class="data-table"><thead><tr><th>Zone</th><th>Label</th><th>Area</th><th>Notes</th></tr></thead><tbody>
          ${zones.map((z) => `<tr><td>${esc(z.code)}</td><td>${esc(z.label)}</td>
            <td>${g.cm2ToM2(g.areaCm2(z.points)).toFixed(3)} m²</td><td>${esc(z.notes)}</td></tr>`).join("")}
          </tbody></table>` : "<p>None.</p>"}

        <h3>Plant species</h3>
        ${species.length ? `<table class="data-table"><thead><tr><th>Zone</th><th>Plant</th><th>Scientific name</th><th>Status</th><th>Cover</th><th>Sure?</th></tr></thead><tbody>
          ${species.map((sp) => `<tr><td>${esc(sp.zoneCode)}</td><td>${esc(sp.commonName)}</td><td><i>${esc(sp.scientificName)}</i></td>
            <td>${esc(sp.status)}</td><td>${val(sp.coverPct, "%")}</td><td>${esc(sp.confidence)}</td></tr>`).join("")}
          </tbody></table>` : "<p>None recorded.</p>"}

        <h3>Targets</h3>
        ${targets.length ? `<table class="data-table"><thead><tr><th>ID</th><th>x (cm)</th><th>y (cm)</th><th>Zone</th><th>Status</th></tr></thead><tbody>
          ${targets.map((t) => `<tr><td>${esc(t.code)}</td><td>${t.x}</td><td>${t.y}</td><td>${esc(t.zoneCode)}</td>
            <td>${esc(t.status)}${t.exportedAt ? ", exported" : ""}</td></tr>`).join("")}
          </tbody></table>` : "<p>None.</p>"}

        ${steps.length ? `<h3>Seedbot route</h3><ol>${steps.map((st) =>
          `<li>${esc(st.target)}: ${esc(st.turnDeg === 0 ? "no turn" : EcoSync.seedbotRoute.turnWords(st.turnDeg))}, move ${st.moveCm} cm, drop seed</li>`).join("")}</ol>` : ""}
      </article>`);

    if (info) await EcoSync.overlay.draw(document.getElementById("report-picture"), info, true, 1200);
    document.getElementById("print").addEventListener("click", () => window.print());
  },
};
