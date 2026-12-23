// new-survey.js - the form to start a new survey or change one.   Features F1, A5
//
// After saving a new survey, the next step is its Photos tab.

EcoSync.screens.newSurvey = {

  // surveyId is null for a new survey. siteId says which site it is for.
  async show(surveyId, siteId) {
    const esc = EcoSync.esc;
    const records = EcoSync.records;

    let survey = { siteId: siteId, date: EcoSync.today(), purpose: "", surveyedBy: "", status: "in progress" };
    if (surveyId) {
      survey = await records.getSurvey(surveyId);
      if (!survey) throw new Error("This survey was not found. It may have been deleted.");
    }

    const sites = await records.listSites();
    if (sites.length === 0) throw new Error("Add a site first, then a survey.");

    // Build the drop-down lists.
    const siteOptions = sites.map((s) =>
      `<option value="${esc(s.id)}" ${s.id === survey.siteId ? "selected" : ""}>${esc(s.code)} – ${esc(s.name)}</option>`).join("");
    const purposeOptions = records.PURPOSES.map((p) =>
      `<option ${p === survey.purpose ? "selected" : ""}>${p}</option>`).join("");
    const statusOptions = records.STATUSES.map((s) =>
      `<option ${s === survey.status ? "selected" : ""}>${s}</option>`).join("");

    const back = `#/site/${esc(survey.siteId)}`;

    // An existing survey shows the row of survey tabs on top.
    let top = `<p><a href="${back}">← Back</a></p>`;
    if (surveyId) {
      const site = await records.getSite(survey.siteId);
      top = EcoSync.surveyTabs(survey, site, "details");
    }

    EcoSync.show(`
      ${top}
      <section class="card">
        <div class="title-row">
          <h2>${surveyId ? "Edit survey " + esc(survey.code) : "New survey"}</h2>
          <details class="help"><summary>What is this?</summary>
            A survey is one visit to a site on one date. Each survey gets a
            code such as V001. After saving, add the drone photos in the
            Photos tab. The soil and weather form comes in Stage 4.</details>
        </div>
        <form id="survey-form" novalidate>
          <div class="problems" hidden></div>

          <label>Site
            <select name="siteId">${siteOptions}</select>
          </label>

          <div class="two">
            <label>Date of the survey
              <input name="date" type="date" value="${esc(survey.date)}" max="${EcoSync.today()}">
            </label>
            <label>Purpose
              <select name="purpose">
                <option value="">Choose…</option>
                ${purposeOptions}
              </select>
            </label>
          </div>

          <div class="two">
            <label>Surveyed by (optional)
              <input name="surveyedBy" value="${esc(survey.surveyedBy)}" placeholder="e.g. Asha and Rohan" maxlength="80">
            </label>
            <label>Status
              <select name="status">${statusOptions}</select>
            </label>
          </div>

          <div class="button-row">
            <a class="button secondary" href="${back}">Cancel</a>
            <button class="button" type="submit">Save survey</button>
          </div>
        </form>
      </section>`);

    const form = document.getElementById("survey-form");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const values = EcoSync.readForm(form);
      values.id = surveyId;
      const result = await records.saveSurvey(values, EcoSync.today());
      if (!result.ok) {
        EcoSync.showProblems(form, result.problems);
        return;
      }
      EcoSync.say(`Survey ${result.survey.code} saved.`);
      if (surveyId) {
        EcoSync.go("/survey/" + result.survey.id);   // back to the overview
      } else {
        // A new survey: the next step is adding its photos.
        EcoSync.go("/survey/" + result.survey.id + "/photos");
      }
    });
  },
};
