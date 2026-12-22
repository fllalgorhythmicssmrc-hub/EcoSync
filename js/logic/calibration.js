// calibration.js - turns a click on a photo into x, y in cm.      Features C5, C7
//
// Before the flight, 3 markers are placed on the ground:
//   O: where Seedbot starts (x = 0, y = 0)
//   X: straight to the right of O, measured with a tape (e.g. 100 cm)
//   Y: straight ahead of O, measured with a tape (e.g. 50 cm)
// The student clicks the 3 markers on one photo. Then, for any other
// point P on the photo, we ask: "how far along the O-to-X line, and how
// far along the O-to-Y line, is P?" That works even if the photo is turned.

EcoSync.calibration = {
  // A 4th marker must come out within this many cm (requirement C7).
  ALLOWED_ERROR_CM: 2,

  // Photo pixel [px, py] -> ground point { x, y } in cm.
  pixelToCm(cal, px, py) {
    const [ox, oy] = cal.o;
    const ux = cal.x[0] - ox, uy = cal.x[1] - oy;   // the O-to-X arrow, in pixels
    const vx = cal.y[0] - ox, vy = cal.y[1] - oy;   // the O-to-Y arrow, in pixels
    const dx = px - ox, dy = py - oy;               // the O-to-P arrow, in pixels

    // Solve  P - O = a × (O-to-X) + b × (O-to-Y)  for a and b (two equations).
    const det = ux * vy - uy * vx;
    const a = (dx * vy - dy * vx) / det;
    const b = (ux * dy - uy * dx) / det;

    // a = 1 means "all the way to X", so multiply by the tape distances.
    return { x: a * cal.distXcm, y: b * cal.distYcm };
  },

  // Ground point in cm -> photo pixel [px, py]. (The same idea, backwards.)
  cmToPixel(cal, x, y) {
    const a = x / cal.distXcm;
    const b = y / cal.distYcm;
    return [
      cal.o[0] + a * (cal.x[0] - cal.o[0]) + b * (cal.y[0] - cal.o[0]),
      cal.o[1] + a * (cal.x[1] - cal.o[1]) + b * (cal.y[1] - cal.o[1]),
    ];
  },

  // The angle at O between the O-to-X and O-to-Y lines on the photo, in degrees.
  // On the ground it is 90°. On a photo taken straight down it should be close to 90°.
  angleDeg(cal) {
    const ux = cal.x[0] - cal.o[0], uy = cal.x[1] - cal.o[1];
    const vx = cal.y[0] - cal.o[0], vy = cal.y[1] - cal.o[1];
    const cos = (ux * vx + uy * vy) / (Math.hypot(ux, uy) * Math.hypot(vx, vy));
    return Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
  },

  // Check a calibration. Gives back { problems: [...], warnings: [...] }.
  check(cal) {
    const problems = [];
    const warnings = [];
    for (const [key, name] of [["o", "O"], ["x", "X"], ["y", "Y"]]) {
      if (!Array.isArray(cal[key])) problems.push(`Click marker ${name} on the photo.`);
    }
    for (const [key, name] of [["distXcm", "O to X"], ["distYcm", "O to Y"]]) {
      if (!(cal[key] >= 1 && cal[key] <= 10000)) problems.push(`Type the tape distance from ${name} in cm (1 to 10000).`);
    }
    if (problems.length > 0) return { problems, warnings };

    const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) >= 10;
    if (!far(cal.o, cal.x) || !far(cal.o, cal.y) || !far(cal.x, cal.y)) {
      problems.push("Two markers are clicked almost on top of each other. Click each marker's centre.");
      return { problems, warnings };
    }
    const angle = this.angleDeg(cal);
    if (angle < 20 || angle > 160) {
      problems.push("The 3 markers are almost in a straight line. X must be to the right of O and Y straight ahead.");
    } else if (Math.abs(angle - 90) > 15) {
      warnings.push(`The corner at O looks like ${Math.round(angle)}°, not 90°. Check the markers were placed square and the photo was taken straight down.`);
    }
    return { problems, warnings };
  },

  // The 4th-marker test: where does the clicked 4th marker come out,
  // compared with where the tape says it is?
  checkFourth(cal, px, py, measuredX, measuredY) {
    const found = this.pixelToCm(cal, px, py);
    const errorCm = Math.hypot(found.x - measuredX, found.y - measuredY);
    return {
      x: Math.round(found.x * 10) / 10,
      y: Math.round(found.y * 10) / 10,
      errorCm: Math.round(errorCm * 10) / 10,
      passed: errorCm <= this.ALLOWED_ERROR_CM,
    };
  },

  // ---------- Saving and loading (one calibration per survey) ----------

  get(surveyId) {
    return EcoSync.storage.get("calibrations", surveyId);
  },

  // Save. Gives back { ok, problems, warnings, cal }.
  async save(cal) {
    const { problems, warnings } = this.check(cal);
    if (problems.length > 0) return { ok: false, problems, warnings };
    cal.savedAt = new Date().toISOString();
    await EcoSync.storage.save("calibrations", cal);
    return { ok: true, problems, warnings, cal };
  },
};
