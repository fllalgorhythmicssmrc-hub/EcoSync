// overlay.js - draws the photo with its zones, boundary and targets on top.   Feature F3
// Used by the survey overview (the before/after slider) and the report.

EcoSync.overlay = {
  // Everything needed to draw. Gives back null if the survey is not calibrated.
  async load(surveyId) {
    const cal = await EcoSync.calibration.get(surveyId);
    if (!cal) return null;
    const photo = await EcoSync.photos.get(cal.photoId);
    if (!photo) return null;
    return {
      cal,
      photo,
      boundary: await EcoSync.zones.getBoundary(surveyId),
      zones: await EcoSync.zones.list(surveyId),
      targets: await EcoSync.targets.list(surveyId),
    };
  },

  // Draw onto a canvas. withShapes = false gives the plain "before" photo.
  async draw(canvas, info, withShapes, maxSide) {
    const bitmap = await createImageBitmap(info.photo.view || info.photo.file);
    const scale = Math.min(1, (maxSide || 1400) / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const pen = canvas.getContext("2d");
    pen.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    if (!withShapes) return;

    // cm -> photo pixels -> canvas pixels
    const at = (x, y) => EcoSync.calibration.cmToPixel(info.cal, x, y).map((v) => v * scale);
    const shape = (points) => {
      pen.beginPath();
      points.forEach(([x, y], i) => { const [px, py] = at(x, y); if (i === 0) pen.moveTo(px, py); else pen.lineTo(px, py); });
      pen.closePath();
    };

    for (const zone of info.zones) {
      const colour = EcoSync.zones.LABELS[zone.label].colour;
      shape(zone.points);
      pen.globalAlpha = 0.35; pen.fillStyle = colour; pen.fill();
      pen.globalAlpha = 1; pen.strokeStyle = colour; pen.lineWidth = 3; pen.stroke();
    }
    if (info.boundary) {
      shape(info.boundary.points);
      pen.setLineDash([12, 8]); pen.strokeStyle = "#C9A227"; pen.lineWidth = 4; pen.stroke(); pen.setLineDash([]);
    }
    const colours = { waiting: "#C9A227", approved: "#7A8B4F", rejected: "#A0442C" };
    pen.font = "bold 14px sans-serif";
    for (const target of info.targets) {
      const [px, py] = at(target.x, target.y);
      pen.beginPath(); pen.arc(px, py, 8, 0, Math.PI * 2);
      pen.fillStyle = colours[target.status]; pen.fill();
      pen.lineWidth = 2; pen.strokeStyle = "#FFFFFF"; pen.stroke();
      pen.fillStyle = "#FFFFFF"; pen.strokeStyle = "#2B2622"; pen.lineWidth = 3;
      const label = target.code.split("-").pop();
      pen.strokeText(label, px + 11, py + 5); pen.fillText(label, px + 11, py + 5);
    }
  },

  // The before/after slider. Gives back the HTML; call connectSlider after showing it.
  sliderHtml() {
    return `<div class="compare-photo" id="compare-photo">
        <canvas id="before-canvas"></canvas>
        <canvas id="after-canvas" class="after"></canvas>
        <span class="compare-label left">Before</span><span class="compare-label right">After</span>
      </div>
      <label class="slider-label">Slide to compare
        <input type="range" id="compare-slider" min="0" max="100" value="50"></label>`;
  },

  async connectSlider(info) {
    await this.draw(document.getElementById("before-canvas"), info, false);
    const after = document.getElementById("after-canvas");
    await this.draw(after, info, true);
    const slider = document.getElementById("compare-slider");
    // Show the "after" picture only to the LEFT of the slider.
    const update = () => { after.style.clipPath = `inset(0 ${100 - slider.value}% 0 0)`; };
    slider.addEventListener("input", update);
    update();
  },
};
