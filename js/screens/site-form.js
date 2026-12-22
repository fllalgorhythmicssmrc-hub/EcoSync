// site-form.js - the form to add a new site or change one.     Feature F1

EcoSync.screens.siteForm = {

  // siteId is null for a new site.
  async show(siteId) {
    const esc = EcoSync.esc;
    let site = { name: "", originLat: null, originLon: null, plotWidthCm: 100, plotLengthCm: 50 };
    if (siteId) {
      site = await EcoSync.records.getSite(siteId);
      if (!site) throw new Error("This site was not found. It may have been deleted.");
    }
    const back = siteId ? `#/site/${esc(siteId)}` : "#/";

    EcoSync.show(`
      <p><a href="${back}">← Back</a></p>
      <section class="card">
        <div class="title-row">
          <h2>${siteId ? "Edit site " + esc(site.code) : "New site"}</h2>
          <details class="help"><summary>What is this?</summary>
            Measure the plot with a tape. <b>Width</b> is from marker O to the X marker.
            <b>Length</b> is from marker O to the Y marker. The GPS of marker O is
            optional: stand on it and read it from a phone's map app. The compass
            direction is also optional: it only turns the plot the right way on
            the world map.</details>
        </div>
        <form id="site-form" novalidate>
          <div class="problems" hidden></div>

          <label>Site name
            <input name="name" value="${esc(site.name)}" placeholder="e.g. School test plot" maxlength="60">
          </label>

          <div class="two">
            <label>Plot width in cm (O to X marker)
              <input name="plotWidthCm" type="number" value="${esc(site.plotWidthCm)}">
            </label>
            <label>Plot length in cm (O to Y marker)
              <input name="plotLengthCm" type="number" value="${esc(site.plotLengthCm)}">
            </label>
          </div>

          <div class="two">
            <label>GPS latitude of marker O (optional)
              <input name="originLat" type="number" step="any" value="${esc(site.originLat)}" placeholder="e.g. 18.5204">
            </label>
            <label>GPS longitude of marker O (optional)
              <input name="originLon" type="number" step="any" value="${esc(site.originLon)}" placeholder="e.g. 73.8567">
            </label>
          </div>

          <label>Compass direction from O to the Y marker, in degrees (optional, 0 = north, 90 = east)
            <input name="yBearingDeg" type="number" step="any" value="${esc(site.yBearingDeg ?? "")}" placeholder="e.g. 0">
          </label>

          <div class="button-row">
            <a class="button secondary" href="${back}">Cancel</a>
            <button class="button" type="submit">Save site</button>
          </div>
        </form>
      </section>`);

    // When "Save site" is clicked:
    const form = document.getElementById("site-form");
    form.addEventListener("submit", async (event) => {
      event.preventDefault(); // stop the browser reloading the page
      const values = EcoSync.readForm(form);
      values.id = siteId;
      const result = await EcoSync.records.saveSite(values);
      if (!result.ok) {
        EcoSync.showProblems(form, result.problems);
        return;
      }
      EcoSync.say(`Site ${result.site.code} saved.`);
      EcoSync.go("/site/" + result.site.id);
    });
  },
};
