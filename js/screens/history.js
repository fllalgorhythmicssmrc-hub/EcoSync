// history.js (screen) - a timeline of every survey of a site,     Features F4, F7
// and "Compare two dates".

EcoSync.screens.history = {
  async show(siteId) {
    const esc = EcoSync.esc;
    const sites = await EcoSync.records.listSites();
    if (!siteId) {
      // No site chosen yet: pick one (or go straight there if there is only one).
      if (sites.length === 1) { EcoSync.go(`/history/${sites[0].id}`); return; }
      EcoSync.show(`<section class="card"><h2>History</h2>
        ${sites.length === 0 ? `<p class="empty">No sites yet.</p>` : `<p>Choose a site:</p><ul>${sites.map((s) =>
          `<li><a href="#/history/${esc(s.id)}"><b>${esc(s.code)}</b> ${esc(s.name)}</a> (${s.surveyCount} surveys)</li>`).join("")}</ul>`}
        </section>`);
      return;
    }
    const site = await EcoSync.records.getSite(siteId);
    if (!site) throw new Error("This site was not found. It may have been deleted.");
    const timeline = await EcoSync.history.timeline(siteId);

    const pct = (v) => (v === null ? "–" : `${v}%`);
    const items = timeline.map((t) => `
      <li class="time-item">
        <span class="time-date">${esc(t.survey.date)}</span>
        <a href="#/survey/${esc(t.survey.id)}"><b>${esc(t.survey.code)}</b> ${esc(t.survey.purpose)}</a>
        <div class="bar" title="Vegetated ${pct(t.cover.vegetatedPct)}, bare ${pct(t.cover.barePct)}">
          <span class="bar-green" style="width:${t.cover.vegetatedPct || 0}%"></span><span
                class="bar-bare" style="width:${t.cover.barePct || 0}%"></span>
        </div>
        <span class="small-print">Vegetated ${pct(t.cover.vegetatedPct)} · Bare ${pct(t.cover.barePct)} ·
          ${t.targets.approved} targets approved · ${t.targets.exported} exported</span>
      </li>`).join("");
    const options = timeline.map((t, i) => `<option value="${i}">${esc(t.survey.date)} (${esc(t.survey.code)})</option>`).join("");

    EcoSync.show(`
      <p><a href="#/site/${esc(site.id)}">← ${esc(site.code)} ${esc(site.name)}</a></p>
      <section class="card">
        <div class="title-row"><h2>History of ${esc(site.code)} ${esc(site.name)}</h2>
          <details class="help"><summary>What is this?</summary>
            Every survey of this site, oldest first. The bar shows green for
            plants and clay for bare land. Compare two dates to see if the
            restoration is working: less bare land is better.</details></div>
        ${timeline.length === 0 ? `<p class="empty">No surveys yet.</p>` : `<ol class="timeline">${items}</ol>`}
      </section>
      ${timeline.length >= 2 ? `
      <section class="card">
        <h2>Compare two dates</h2>
        <div class="compare-row">
          <label>Earlier <select id="compare-a">${options}</select></label>
          <label>Later <select id="compare-b">${options}</select></label>
        </div>
        <div id="compare-result" class="result" role="status"></div>
      </section>` : ""}`);

    if (timeline.length < 2) return;
    const a = document.getElementById("compare-a");
    const b = document.getElementById("compare-b");
    b.value = String(timeline.length - 1);
    const showResult = () => {
      const box = document.getElementById("compare-result");
      const earlier = timeline[a.value], later = timeline[b.value];
      const result = EcoSync.history.compare(earlier, later);
      if (!result.ok) { box.textContent = result.problem; return; }
      box.innerHTML = `From ${esc(earlier.survey.date)} to ${esc(later.survey.date)}:<br>
        Bare land: <b>${pct(earlier.cover.barePct)} → ${pct(later.cover.barePct)}</b>,
        ${esc(EcoSync.history.changeWords(result.bareChange, true))}.<br>
        Vegetated: ${pct(earlier.cover.vegetatedPct)} → ${pct(later.cover.vegetatedPct)},
        ${esc(EcoSync.history.changeWords(result.vegetatedChange, false))}.`;
    };
    a.addEventListener("change", showResult);
    b.addEventListener("change", showResult);
    showResult();
  },
};
