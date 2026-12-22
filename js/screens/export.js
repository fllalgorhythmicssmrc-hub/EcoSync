// export.js (screen) - the Seedbot file and the SPIKE route.         Features E5, E6, E7
// Only approved targets inside the boundary are exported.

EcoSync.screens.export = {
  async show(surveyId) {
    const esc = EcoSync.esc;
    const survey = await EcoSync.records.getSurvey(surveyId);
    if (!survey) throw new Error("This survey was not found. It may have been deleted.");
    const { boundary, zones, site } = await EcoSync.targets.situation(survey);
    const all = await EcoSync.targets.list(surveyId);
    const ready = EcoSync.seedbotFile.exportable(all, boundary, zones, site);
    const tabs = EcoSync.surveyTabs(survey, site, "export");

    if (ready.length === 0) {
      EcoSync.show(`${tabs}
        <section class="card"><h2>Export for Seedbot</h2>
          <p class="empty">🔒 Locked: approve at least one target first.</p>
          <p><a class="button" href="#/survey/${esc(survey.id)}/targets">Go to Targets</a></p></section>`);
      return;
    }

    const built = EcoSync.seedbotFile.build(site, survey, ready);
    const spike = EcoSync.seedbotRoute.spikeText(built.steps, `EcoSync ${site.code}-${survey.code} ${survey.date}`);
    const left = all.filter((t) => !ready.includes(t)).length;
    const history = await EcoSync.seedbotFile.history(surveyId);
    const rows = built.steps.map((s) => `<tr><td>${s.step}</td><td><b>${esc(s.target)}</b></td>
        <td class="number">${Math.round(s.x)}, ${Math.round(s.y)}</td>
        <td>${s.turnDeg === 0 ? "no turn" : s.turnDeg > 0 ? `Right ${s.turnDeg}°` : `Left ${-s.turnDeg}°`}</td>
        <td class="number">${s.moveCm} cm</td><td>Drop seed</td></tr>`).join("");

    EcoSync.show(`${tabs}
      <section class="card">
        <div class="title-row">
          <h2>Export for Seedbot</h2>
          <details class="help"><summary>What is this?</summary>
            Seedbot starts on marker O, facing the Y marker. For each target it
            turns, drives forward, and drops a seed. Right turns are positive
            numbers, left turns are negative. EcoSync visits the nearest target
            each time, to keep the trip short.</details>
        </div>
        <p class="counter"><b>${ready.length} approved targets</b> will be exported.
          ${left ? `${left} other targets (waiting, rejected or with a problem) are left out.` : ""}</p>
        <div class="export-layout">
          <table class="data-table">
            <thead><tr><th>Step</th><th>Target</th><th>x, y (cm)</th><th>Turn</th><th>Move</th><th>Then</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
          ${this.routePicture(site, built.steps)}
        </div>
        <div class="button-row">
          <button class="button" id="download-json">⬇ Download ${esc(EcoSync.seedbotFile.fileName(site, survey, "json"))}</button>
          <button class="button" id="download-csv">⬇ Download ${esc(EcoSync.seedbotFile.fileName(site, survey, "csv"))}</button>
        </div>
      </section>

      <section class="card">
        <div class="title-row"><h2>SPIKE Prime route</h2>
          <button class="button small secondary" id="copy-spike">📋 Copy</button></div>
        <p class="small-print">Build these blocks in the SPIKE app. Block names differ a little between
          SPIKE versions, and the motor ports (A, B, C) are a guess until Seedbot is built.</p>
        <pre class="spike" id="spike-text">${esc(spike)}</pre>
      </section>

      <section class="card">
        <h2>Earlier exports</h2>
        ${history.length === 0 ? `<p class="empty">None yet.</p>` : `<ul>${history.map((h) =>
          `<li>${esc(EcoSync.showTime(h.createdAt))}: ${esc(h.fileName)} (${h.targetCount} targets)</li>`).join("")}</ul>`}
      </section>`);

    const download = async (ending, text, type) => {
      const name = EcoSync.seedbotFile.fileName(site, survey, ending);
      EcoSync.download(name, text, type);
      await EcoSync.seedbotFile.record(survey, ready, ending, name);
      EcoSync.say(`${name} saved to your Downloads folder.`);
      setTimeout(() => this.show(surveyId), 400);
    };
    document.getElementById("download-json").addEventListener("click", () => download("json", built.json, "application/json"));
    document.getElementById("download-csv").addEventListener("click", () => download("csv", built.csv, "text/csv"));
    document.getElementById("copy-spike").addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(spike);
        EcoSync.say("Route copied.");
      } catch (error) {
        EcoSync.say("Could not copy. Select the text and press Cmd+C.");
      }
    });
  },

  // A small drawing of the plot from above, with the route as arrows.
  routePicture(site, steps) {
    const w = site.plotWidthCm, l = site.plotLengthCm;
    const scale = 420 / Math.max(w, l);
    const pad = 24;
    const X = (x) => pad + x * scale;
    const Y = (y) => pad + (l - y) * scale;          // y goes up the page
    let points = `${X(0)},${Y(0)}`;
    let dots = "";
    for (const s of steps) {
      points += ` ${X(s.x)},${Y(s.y)}`;
      dots += `<circle cx="${X(s.x)}" cy="${Y(s.y)}" r="9" class="route-dot"/>
               <text x="${X(s.x)}" y="${Y(s.y) + 4}" class="route-number">${s.step}</text>`;
    }
    return `<svg class="route-picture" viewBox="0 0 ${w * scale + pad * 2} ${l * scale + pad * 2}"
        role="img" aria-label="Route seen from above">
      <rect x="${X(0)}" y="${Y(l)}" width="${w * scale}" height="${l * scale}" class="route-plot"/>
      <polyline points="${points}" class="route-line"/>
      <text x="${X(0) - 4}" y="${Y(0) + 18}" class="route-label">O</text>
      <text x="${X(w)}" y="${Y(0) + 18}" class="route-label">X</text>
      <text x="${X(0) - 16}" y="${Y(l) + 4}" class="route-label">Y</text>
      ${dots}</svg>`;
  },
};
