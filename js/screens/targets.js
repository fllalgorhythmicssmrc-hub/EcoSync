// targets.js (screen) - the table of all targets in a survey.        Features E1, E3, E4
// Approve or reject each one. Only approved targets go to Seedbot.

EcoSync.screens.targets = {
  async show(surveyId) {
    const esc = EcoSync.esc;
    const survey = await EcoSync.records.getSurvey(surveyId);
    if (!survey) throw new Error("This survey was not found. It may have been deleted.");
    const { boundary, zones, site } = await EcoSync.targets.situation(survey);
    const targets = await EcoSync.targets.list(surveyId);
    const c = EcoSync.targets.counts(targets);

    const rows = targets.map((t) => {
      const problems = EcoSync.targets.problems(t, boundary, zones, site);
      return `<tr class="${esc(t.status)}${problems.length ? " has-problem" : ""}">
        <td><b>${esc(t.code)}</b>${t.label ? `<br><span class="small-print">${esc(t.label)}</span>` : ""}</td>
        <td class="number">${t.x}</td>
        <td class="number">${t.y}</td>
        <td>${esc(t.zoneCode || "–")}</td>
        <td><span class="status ${esc(t.status)}">${esc(t.status)}</span>
            ${t.exportedAt ? `<br><span class="small-print">exported</span>` : ""}
            ${problems.map((p) => `<br><span class="problem-text">⚠ ${esc(p)}</span>`).join("")}</td>
        <td class="actions">
          <button class="button small approve" data-id="${esc(t.id)}" data-status="approved"
            ${problems.length || t.status === "approved" ? "disabled" : ""}>✔ Approve</button>
          <button class="button small secondary" data-id="${esc(t.id)}" data-status="rejected"
            ${t.status === "rejected" ? "disabled" : ""}>✖ Reject</button>
          <a href="#/survey/${esc(survey.id)}/map/${esc(t.id)}">Show on map</a>
        </td></tr>`;
    }).join("");

    EcoSync.show(`
      ${EcoSync.surveyTabs(survey, site, "targets")}
      <section class="card">
        <div class="title-row">
          <h2>Targets</h2>
          <details class="help"><summary>What is this?</summary>
            Every planting point you added on the map. x is cm to the right of
            marker O, y is cm straight ahead. Approve the ones Seedbot should
            plant. A target with ⚠ is outside the boundary or not in a degraded
            zone, so it cannot be approved. Move it on the map first.</details>
        </div>
        <p class="counter"><b>${c.approved} of ${c.total} approved</b> · ${c.rejected} rejected · ${c.waiting} waiting</p>
        ${targets.length === 0 ? `<p class="empty">No targets yet. Add them on the Map tab with “Add target”.</p>
          <p><a class="button" href="#/survey/${esc(survey.id)}/map">Go to the map</a></p>` : `
        <div class="button-row">
          <button class="button small secondary" id="approve-all">✔ Approve all that can be approved</button>
        </div>
        <table class="data-table">
          <thead><tr><th>ID</th><th>x (cm)</th><th>y (cm)</th><th>Zone</th><th>Status</th><th></th></tr></thead>
          <tbody>${rows}</tbody>
        </table>`}
      </section>`);

    for (const button of document.querySelectorAll("[data-status]")) {
      button.addEventListener("click", async () => {
        const result = await EcoSync.targets.setStatus(await EcoSync.targets.get(button.dataset.id), button.dataset.status);
        if (!result.ok) EcoSync.say(result.problems[0]);
        await this.show(surveyId);
      });
    }
    const all = document.getElementById("approve-all");
    if (all) all.addEventListener("click", async () => {
      let approved = 0;
      for (const t of targets) {
        if (t.status !== "waiting") continue;   // rejected ones stay rejected
        if ((await EcoSync.targets.setStatus(t, "approved")).ok) approved += 1;
      }
      EcoSync.say(`${approved} targets approved.`);
      await this.show(surveyId);
    });
  },
};
