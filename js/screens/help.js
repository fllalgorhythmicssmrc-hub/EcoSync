// help.js - the Help screen: what EcoSync is, app checks, colours and build plan.

EcoSync.screens.help = {

  async show() {
    EcoSync.show(`
      <section class="card welcome">
        <h2>About EcoSync</h2>
        <p>
          EcoSync links our drone and Seedbot. The drone takes photos from above.
          EcoSync helps us find bare land in those photos. Then it tells Seedbot
          exactly where to plant seeds.
        </p>
        <p class="help-note"><strong>Your data stays on this laptop.</strong>
          Sites and surveys are saved inside this browser. Clearing the browser's
          history and site data deletes them, so use Chrome and keep backups:
          open a survey and click “Save survey file”.</p>
      </section>

      <section class="card">
        <h2>App checks</h2>
        <ul class="checks">
          <li class="ok"><span class="icon" aria-hidden="true">✔</span>
            <span>The page opened, and the earthy styles loaded.</span></li>
          <li class="ok"><span class="icon" aria-hidden="true">✔</span>
            <span>JavaScript works.</span></li>
          <li id="check-database" class="waiting"><span class="icon" aria-hidden="true">…</span>
            <span>Checking the database…</span></li>
          <li id="check-offline" class="waiting"><span class="icon" aria-hidden="true">…</span>
            <span>Checking the offline copy…</span></li>
          <li id="check-internet" class="waiting"><span class="icon" aria-hidden="true">…</span>
            <span>Checking the internet connection…</span></li>
        </ul>
      </section>

      <section class="card">
        <h2>Our colours</h2>
        <div class="palette">
          <div class="swatch" style="background: var(--paper)">Paper</div>
          <div class="swatch" style="background: var(--sand)">Sand</div>
          <div class="swatch light-text" style="background: var(--soil)">Soil brown</div>
          <div class="swatch light-text" style="background: var(--ink)">Charcoal</div>
          <div class="swatch light-text" style="background: var(--forest)">Forest green</div>
          <div class="swatch" style="background: var(--moss)">Moss</div>
          <div class="swatch" style="background: var(--ochre)">Ochre</div>
          <div class="swatch light-text" style="background: var(--clay)">Clay red</div>
          <div class="swatch" style="background: var(--stone)">Stone grey</div>
          <div class="swatch" style="background: var(--river)">River blue</div>
        </div>
      </section>

      <section class="card">
        <h2>Build plan</h2>
        <ol class="stages" start="0">
          <li class="done">Set up and "Hello EcoSync" <span class="tag">Done</span></li>
          <li class="done">Database, sites and surveys <span class="tag">Done</span></li>
          <li class="done">Photo upload and reading photo information <span class="tag">Done</span></li>
          <li class="done">Photo checks (duplicate, broken, too dark, blurry, too small) <span class="tag">Built, waiting for approval</span></li>
          <li class="done">Environment form <span class="tag">Built, waiting for approval</span></li>
          <li class="done">Ground markers, grid and world map <span class="tag">Built, waiting for approval</span></li>
          <li class="done">Zones, vegetation percentage and plant species <span class="tag">Built, waiting for approval</span></li>
          <li class="done">Targets in cm <span class="tag">Built, waiting for approval</span></li>
          <li class="done">Export and Seedbot route <span class="tag">Built, waiting for approval</span></li>
          <li class="done">Dashboard, history, reports and moving surveys <span class="tag">Built, waiting for approval</span></li>
          <li class="now">Full offline test on a real plot (docs/lesson-10) <span class="tag">Now</span></li>
        </ol>
        <p><a class="button" href="tests/tests.html">Run the automatic tests</a></p>
      </section>`);

    this.runChecks();
  },

  // Fill in the "App checks" lines.
  runChecks() {
    const setCheck = (id, kind, message) => {
      const icons = { ok: "✔", info: "ℹ", waiting: "…", problem: "✖" };
      const line = document.getElementById(id);
      if (!line) return; // the student has left the Help screen
      line.className = kind;
      line.querySelector(".icon").textContent = icons[kind];
      line.querySelector("span:last-child").textContent = message;
    };

    // Database
    EcoSync.records.listSites()
      .then((sites) => setCheck("check-database", "ok",
        `The database works. It holds ${sites.length} ${sites.length === 1 ? "site" : "sites"}.`))
      .catch((error) => setCheck("check-database", "problem", "Database problem: " + error.message));

    // Offline copy
    if (!EcoSync.offlineCopy) {
      setCheck("check-offline", "problem", "This browser cannot keep an offline copy. Please use Chrome.");
    } else {
      EcoSync.offlineCopy
        .then(() => setCheck("check-offline", "ok", "An offline copy of EcoSync is saved in this browser."))
        .catch((error) => setCheck("check-offline", "problem", "The offline copy could not be saved: " + error.message));
    }

    // Internet
    if (navigator.onLine) {
      setCheck("check-internet", "info", "Internet is ON. To test offline: turn Wi-Fi off and reload.");
    } else {
      setCheck("check-internet", "ok", "Internet is OFF, and EcoSync still works. Offline test passed!");
    }
  },
};
