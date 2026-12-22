// calibrate.js - the Calibrate tab: click the 3 ground markers on one photo.   Feature C7

EcoSync.screens.calibrate = {
  pictureLink: null,

  async show(surveyId) {
    const esc = EcoSync.esc;
    const survey = await EcoSync.records.getSurvey(surveyId);
    if (!survey) throw new Error("This survey was not found. It may have been deleted.");
    const site = await EcoSync.records.getSite(survey.siteId);
    const photos = (await EcoSync.photos.list(surveyId, "drone")).filter((p) => !p.broken);
    const saved = await EcoSync.calibration.get(surveyId);

    if (photos.length === 0) {
      EcoSync.show(`${EcoSync.surveyTabs(survey, site, "calibrate")}
        <section class="card"><h2>Calibrate</h2>
        <p class="empty">Add a drone photo that shows all 3 ground markers first.</p>
        <p><a class="button" href="#/survey/${esc(survey.id)}/photos">Go to Photos</a></p></section>`);
      return;
    }

    // Work on a copy, so nothing is saved until "Save calibration" is clicked.
    this.cal = saved ? structuredClone(saved) : {
      surveyId, photoId: photos[0].id, o: null, x: null, y: null,
      distXcm: site.plotWidthCm, distYcm: site.plotLengthCm, fourth: null,
    };
    this.survey = survey;
    this.photos = photos;
    this.step = this.cal.o ? "fourth" : "o";

    const options = photos.map((p) =>
      `<option value="${esc(p.id)}" ${p.id === this.cal.photoId ? "selected" : ""}>${esc(p.fileName)}</option>`).join("");

    EcoSync.show(`
      ${EcoSync.surveyTabs(survey, site, "calibrate")}
      <section class="card">
        <div class="title-row">
          <h2>Calibrate: find the 3 ground markers</h2>
          <details class="help"><summary>What is this?</summary>
            Our drone has no GPS, so we measure from 3 markers on the ground:
            <b>O</b> (where Seedbot starts), <b>X</b> (to the right of O) and
            <b>Y</b> (straight ahead of O). Click each marker's centre on the
            photo, then type the tape distances. After that, EcoSync can turn
            any point on the photo into x and y in cm.</details>
        </div>

        <label>Photo that shows all 3 markers
          <select id="cal-photo-choice">${options}</select></label>

        <div class="cal-steps" role="group" aria-label="What to click next">
          <button class="button small step" data-step="o">1. Click marker O</button>
          <button class="button small step" data-step="x">2. Click marker X</button>
          <button class="button small step" data-step="y">3. Click marker Y</button>
          <button class="button small step" data-step="fourth">4. Check: click a 4th marker</button>
        </div>
        <p id="cal-instruction" class="instruction"></p>

        <div class="photo-stage" id="photo-stage">
          <img id="cal-photo" alt="The calibration photo">
          <svg id="cal-svg"></svg>
        </div>

        <form id="cal-form" novalidate>
          <div class="problems" hidden></div>
          <div class="warnings" hidden></div>
          <div class="two">
            <label>Tape distance from O to X (cm)
              <input name="distXcm" type="number" step="any" value="${esc(this.cal.distXcm)}"></label>
            <label>Tape distance from O to Y (cm)
              <input name="distYcm" type="number" step="any" value="${esc(this.cal.distYcm)}"></label>
          </div>
          <div class="button-row">
            <button class="button" type="submit">Save calibration</button>
          </div>
        </form>
      </section>

      <section class="card">
        <h2>Check with a 4th marker</h2>
        <p>Put a 4th marker anywhere on the plot and measure it with the tape:
           how far to the right of O (x) and how far ahead (y). Type the numbers,
           then click step 4 and click the 4th marker on the photo.
           It should come out within ${EcoSync.calibration.ALLOWED_ERROR_CM} cm.</p>
        <div class="two">
          <label>Measured x (cm) <input id="fourth-x" type="number" step="any" value="${esc(this.cal.fourth?.measuredX ?? "")}"></label>
          <label>Measured y (cm) <input id="fourth-y" type="number" step="any" value="${esc(this.cal.fourth?.measuredY ?? "")}"></label>
        </div>
        <p id="fourth-result" class="result" role="status"></p>
      </section>`);

    this.connect();
    await this.loadPhoto();
  },

  photo() {
    return this.photos.find((p) => p.id === this.cal.photoId);
  },

  // Show the chosen photo. The drawing layer (svg) uses the photo's real
  // pixel size, so a click always gives real photo pixels.
  async loadPhoto() {
    const photo = this.photo();
    if (this.pictureLink) URL.revokeObjectURL(this.pictureLink);
    this.pictureLink = URL.createObjectURL(photo.view || photo.file);
    document.getElementById("cal-photo").src = this.pictureLink;
    document.getElementById("cal-svg").setAttribute("viewBox", `0 0 ${photo.widthPx} ${photo.heightPx}`);
    this.draw();
  },

  // Draw the markers clicked so far, and the lines from O.
  draw() {
    const photo = this.photo();
    const svg = document.getElementById("cal-svg");
    const size = Math.max(photo.widthPx, photo.heightPx) / 60; // marker size grows with the photo
    const dot = (p, name, colour) => p ? `
      <circle cx="${p[0]}" cy="${p[1]}" r="${size}" fill="none" stroke="${colour}" stroke-width="${size / 3}"/>
      <text x="${p[0] + size * 1.3}" y="${p[1] - size * 1.3}" font-size="${size * 1.8}" fill="${colour}"
            stroke="#FAF6EE" stroke-width="${size / 6}" paint-order="stroke">${name}</text>` : "";
    const line = (a, b) => a && b ? `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"
      stroke="#C9A227" stroke-width="${size / 4}" stroke-dasharray="${size}"/>` : "";
    svg.innerHTML = line(this.cal.o, this.cal.x) + line(this.cal.o, this.cal.y) +
      dot(this.cal.o, "O", "#A0442C") + dot(this.cal.x, "X", "#3E5C3A") + dot(this.cal.y, "Y", "#5F8597") +
      dot(this.cal.fourth?.px, "4", "#2B2622");

    // Show which step is next.
    for (const button of document.querySelectorAll(".cal-steps .step")) {
      button.classList.toggle("secondary", button.dataset.step !== this.step);
    }
    const words = {
      o: "Click the centre of marker O (where Seedbot starts).",
      x: "Click the centre of marker X (to the right of O).",
      y: "Click the centre of marker Y (straight ahead of O).",
      fourth: "Type the 4th marker's tape distances below, then click its centre.",
    };
    document.getElementById("cal-instruction").textContent = "👉 " + words[this.step];
    this.showFourth();
  },

  connect() {
    document.getElementById("cal-photo-choice").addEventListener("change", (event) => {
      this.cal.photoId = event.target.value;
      this.cal.o = this.cal.x = this.cal.y = null;
      this.cal.fourth = null;
      this.step = "o";
      this.loadPhoto();
    });

    for (const button of document.querySelectorAll(".cal-steps .step")) {
      button.addEventListener("click", () => { this.step = button.dataset.step; this.draw(); });
    }

    // A click on the photo: turn screen position into photo pixels.
    const svg = document.getElementById("cal-svg");
    svg.addEventListener("click", (event) => {
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
      const pixel = [Math.round(point.x * 10) / 10, Math.round(point.y * 10) / 10];
      if (this.step === "fourth") {
        this.cal.fourth = Object.assign({}, this.cal.fourth, { px: pixel });
      } else {
        this.cal[this.step] = pixel;
        this.step = { o: "x", x: "y", y: "fourth" }[this.step];
      }
      this.draw();
    });

    for (const id of ["fourth-x", "fourth-y"]) {
      document.getElementById(id).addEventListener("input", () => this.showFourth());
    }

    const form = document.getElementById("cal-form");
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const values = EcoSync.readForm(form);
      this.cal.distXcm = EcoSync.records.toNumber(values.distXcm);
      this.cal.distYcm = EcoSync.records.toNumber(values.distYcm);
      const result = await EcoSync.calibration.save(this.cal);
      const warnings = form.querySelector(".warnings");
      warnings.hidden = result.warnings.length === 0;
      warnings.innerHTML = result.warnings.map((w) => `⚠ ${EcoSync.esc(w)}`).join("<br>");
      if (!result.ok) { EcoSync.showProblems(form, result.problems); return; }
      form.querySelector(".problems").hidden = true;
      EcoSync.say("Calibration saved. Now open the Map tab.");
    });
  },

  // The 4th-marker result line.
  showFourth() {
    const box = document.getElementById("fourth-result");
    const mx = EcoSync.records.toNumber(document.getElementById("fourth-x").value);
    const my = EcoSync.records.toNumber(document.getElementById("fourth-y").value);
    const cal = this.cal;
    if (!cal.o || !cal.x || !cal.y || !cal.fourth?.px || mx === null || my === null) {
      box.textContent = "";
      return;
    }
    const result = EcoSync.calibration.checkFourth(cal, cal.fourth.px[0], cal.fourth.px[1], mx, my);
    cal.fourth = { px: cal.fourth.px, measuredX: mx, measuredY: my, errorCm: result.errorCm, passed: result.passed };
    box.className = "result " + (result.passed ? "good" : "bad");
    box.textContent = `EcoSync says x = ${result.x} cm, y = ${result.y} cm. That is ${result.errorCm} cm from the tape. ` +
      (result.passed ? "✔ Passed (within 2 cm). Click Save calibration to keep this check."
                     : "✖ More than 2 cm off. Check the tape distances and click the markers' centres again.");
  },
};
