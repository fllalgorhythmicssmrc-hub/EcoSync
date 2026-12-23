// dashboard.js - the first screen: one card per site.        Features F1, F5, F8
// Also the site page: a site's details and its list of surveys.

EcoSync.screens.dashboard = {

  // ----- The dashboard: all sites -----
  async show() {
    const esc = EcoSync.esc;
    const sites = await EcoSync.records.listSites();

    let cards = "";
    for (const site of sites) {
      const c = await EcoSync.history.siteCounts(site.id);   // F5
      cards += `
        <a class="site-card" href="#/site/${esc(site.id)}">
          <span class="code">${esc(site.code)}</span>
          <strong>${esc(site.name)}</strong>
          <span>${site.plotWidthCm} × ${site.plotLengthCm} cm plot</span>
          <span>${site.surveyCount} ${site.surveyCount === 1 ? "survey" : "surveys"}</span>
          <span class="target-counts" title="Targets: selected, approved, exported to Seedbot">
            📍 ${c.total} selected · ${c.approved} approved · ${c.exported} exported</span>
        </a>`;
    }
    if (sites.length === 0) {
      cards = `<p class="empty">No sites yet. Start by adding the piece of land you will survey.</p>`;
    }

    EcoSync.show(`
      <section class="card">
        <div class="title-row">
          <h2>Dashboard</h2>
          <details class="help"><summary>What is this?</summary>
            A <b>site</b> is a piece of land we survey again and again.
            A <b>survey</b> is one visit to a site on one date.
            Click a site to see its surveys.</details>
        </div>
        <div class="site-cards">${cards}</div>
        <div class="button-row">
          <a class="button" href="#/site/new">＋ New site</a>
          <label class="button secondary file-button">⬆ Import survey file
            <input type="file" id="import-file" accept=".ecosync,.zip" hidden></label>
        </div>
      </section>`);

    document.getElementById("import-file").addEventListener("change", (event) => {
      const file = event.target.files[0];
      if (file) this.importSurvey(file);
    });
  },

  // Bring in a .ecosync file from another laptop (F8).
  async importSurvey(file) {
    const opened = await EcoSync.transfer.readFile(file);
    if (!opened.ok) { EcoSync.say(opened.problem); return; }
    const { data, zip } = opened;
    let mode = "new";
    const here = await EcoSync.transfer.alreadyHere(data);
    if (here) {
      mode = await EcoSync.askChoice("This survey is already here",
        `This laptop already has survey ${here.code} from ${here.date}. What should happen?`, [
          { value: "keep-both", label: "Keep both (make a copy)" },
          { value: "replace", label: "Replace the one here", style: "danger" },
          { value: "", label: "Cancel", style: "secondary" },
        ]);
      if (!mode) return;
    }
    EcoSync.say("Importing…");
    const result = await EcoSync.transfer.importData(data, zip, mode);
    EcoSync.say(`Imported ${result.site.code}-${result.survey.code} with ${data.photos.length} photos.`);
    EcoSync.go(`/survey/${result.survey.id}`);
  },

  // ----- One site and its surveys -----
  async showSite(siteId) {
    const esc = EcoSync.esc;
    const site = await EcoSync.records.getSite(siteId);
    if (!site) throw new Error("This site was not found. It may have been deleted.");
    const surveys = await EcoSync.records.listSurveys(siteId);

    let rows = "";
    for (const survey of surveys) {
      const statusIcon = survey.status === "finished" ? "✔" : "◔";
      rows += `
        <tr>
          <td><b>${esc(survey.code)}</b></td>
          <td>${esc(survey.date)}</td>
          <td>${esc(survey.purpose)}</td>
          <td>${esc(survey.surveyedBy) || "—"}</td>
          <td><a href="#/survey/${esc(survey.id)}/photos">${survey.photoCount} 📷</a></td>
          <td><span class="status ${survey.status === "finished" ? "done" : "waiting"}">${statusIcon} ${esc(survey.status)}</span></td>
          <td class="actions">
            <a class="button small" href="#/survey/${esc(survey.id)}">Open</a>
            <button class="button small danger" data-delete="${esc(survey.id)}">Delete</button>
          </td>
        </tr>`;
    }
    const table = surveys.length === 0
      ? `<p class="empty">No surveys yet. Click “New survey” after a drone flight.</p>`
      : `<table>
          <thead><tr><th>Code</th><th>Date</th><th>Purpose</th><th>Surveyed by</th><th>Photos</th><th>Status</th><th></th></tr></thead>
          <tbody>${rows}</tbody>
        </table>`;

    const gps = site.originLat === null
      ? "not typed in yet"
      : `${site.originLat}, ${site.originLon}`;

    EcoSync.show(`
      <p><a href="#/">← Dashboard</a></p>
      <section class="card">
        <div class="title-row">
          <h2><span class="code">${esc(site.code)}</span> ${esc(site.name)}</h2>
          <details class="help"><summary>What is this?</summary>
            This page shows one site and every survey of it, newest first.</details>
        </div>
        <p>Plot: <b>${site.plotWidthCm} cm</b> wide (to the X marker) and
           <b>${site.plotLengthCm} cm</b> long (to the Y marker).<br>
           GPS of marker O: ${esc(gps)}</p>
        <div class="button-row">
          <a class="button secondary" href="#/site/${esc(site.id)}/edit">Edit site</a>
          <a class="button secondary" href="#/history/${esc(site.id)}">📈 History</a>
          <button class="button danger" id="delete-site">Delete site</button>
        </div>
      </section>
      <section class="card">
        <h2>Surveys</h2>
        ${table}
        <div class="button-row">
          <a class="button" href="#/survey/new/${esc(site.id)}">＋ New survey</a>
        </div>
      </section>`);

    // What the Delete buttons do.
    document.getElementById("delete-site").addEventListener("click", async () => {
      const count = surveys.length;
      const sure = await EcoSync.askSure(
        `Delete the site “${site.name}” and its ${count} ${count === 1 ? "survey" : "surveys"}, with all their photos? This cannot be undone.`);
      if (!sure) return;
      await EcoSync.records.deleteSite(site.id);
      EcoSync.say(`Site ${site.code} deleted.`);
      EcoSync.go("/");
    });

    for (const button of document.querySelectorAll("[data-delete]")) {
      button.addEventListener("click", async () => {
        const survey = surveys.find((s) => s.id === button.dataset.delete);
        const sure = await EcoSync.askSure(
          `Delete survey ${survey.code} from ${survey.date} and its ${survey.photoCount} ${survey.photoCount === 1 ? "photo" : "photos"}? This cannot be undone.`);
        if (!sure) return;
        await EcoSync.records.deleteSurvey(survey.id);
        EcoSync.say(`Survey ${survey.code} deleted.`);
        this.showSite(site.id);
      });
    }
  },
};
