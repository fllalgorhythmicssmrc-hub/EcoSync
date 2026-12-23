// test-calibration.js - checks for geometry.js, calibration.js, gps.js
// and the survey boundary (Stage 5: C1, C3, C5, C7).

// The sample photo tests/photos/plot-markers.jpg was made with the markers at
// these photo pixels (O, X = 100 cm, Y = 50 cm, and a 4th marker at x 70, y 30).
// The photo is turned 8° on purpose.
const MARKERS = { O: [260.0, 690.0], X: [953.2, 592.6], Y: [308.7, 343.4], fourth: [774.5, 413.8] };
const SAMPLE_CAL = { o: MARKERS.O, x: MARKERS.X, y: MARKERS.Y, distXcm: 100, distYcm: 50 };

QUnit.module("Stage 5: shapes, markers and GPS");

QUnit.test("Area of shapes (shoelace formula)", (assert) => {
  const g = EcoSync.geometry;
  assert.equal(g.areaCm2([[0, 0], [100, 0], [100, 50], [0, 50]]), 5000, "100 × 50 cm = 5000 cm²");
  assert.equal(g.cm2ToM2(5000), 0.5, "5000 cm² = 0.5 m²");
  assert.equal(g.areaCm2([[0, 0], [10, 0], [0, 10]]), 50, "A triangle: half of 10 × 10");
});

QUnit.test("Is a point inside a shape?", (assert) => {
  const plot = [[0, 0], [100, 0], [100, 50], [0, 50]];
  assert.ok(EcoSync.geometry.isInside([30, 20], plot), "(30, 20) is inside");
  assert.notOk(EcoSync.geometry.isInside([130, 20], plot), "(130, 20) is outside");
  assert.notOk(EcoSync.geometry.isInside([30, -1], plot), "(30, -1) is outside");
});

QUnit.test("Markers on the photo give the right cm (C5)", (assert) => {
  const cal = EcoSync.calibration;
  const near = (a, b) => Math.abs(a - b) < 0.5;
  const o = cal.pixelToCm(SAMPLE_CAL, ...MARKERS.O);
  const x = cal.pixelToCm(SAMPLE_CAL, ...MARKERS.X);
  const y = cal.pixelToCm(SAMPLE_CAL, ...MARKERS.Y);
  assert.ok(near(o.x, 0) && near(o.y, 0), "O is (0, 0)");
  assert.ok(near(x.x, 100) && near(x.y, 0), "X is (100, 0)");
  assert.ok(near(y.x, 0) && near(y.y, 50), "Y is (0, 50)");

  // Half way from O to X: a marker taped 50 cm to the right of O.
  const half = cal.cmToPixel(SAMPLE_CAL, 50, 0);
  const back = cal.pixelToCm(SAMPLE_CAL, ...half);
  assert.ok(near(back.x, 50) && near(back.y, 0), `50 cm right of O comes out as x = ${back.x.toFixed(1)}, y = ${back.y.toFixed(1)}`);
});

QUnit.test("The 4th marker comes out within 2 cm (C7, the Stage 5 test)", (assert) => {
  const result = EcoSync.calibration.checkFourth(SAMPLE_CAL, ...MARKERS.fourth, 70, 30);
  assert.ok(result.passed, `It came out ${result.errorCm} cm from the tape (x = ${result.x}, y = ${result.y})`);

  // Clicking 10 pixels off the centre is still within 2 cm here (7 pixels per cm).
  const sloppy = EcoSync.calibration.checkFourth(SAMPLE_CAL, MARKERS.fourth[0] + 10, MARKERS.fourth[1], 70, 30);
  assert.ok(sloppy.passed, `10 pixels off: ${sloppy.errorCm} cm`);

  // A wrong tape distance is caught.
  const wrong = EcoSync.calibration.checkFourth(SAMPLE_CAL, ...MARKERS.fourth, 80, 30);
  assert.notOk(wrong.passed, `Tape said 80 cm: ${wrong.errorCm} cm off, so it fails`);
});

QUnit.test("Bad calibrations are caught", (assert) => {
  const check = (changes) => EcoSync.calibration.check(Object.assign({}, SAMPLE_CAL, changes));
  assert.deepEqual(check({}).problems, [], "The sample is fine");
  assert.equal(check({ y: null }).problems.length, 1, "Marker Y not clicked");
  assert.equal(check({ distXcm: 0 }).problems.length, 1, "No tape distance");
  assert.equal(check({ y: [606.6, 641.3] }).problems.length, 1, "Y on the line from O to X");
  assert.equal(check({ y: [600, 400] }).warnings.length, 1, "A corner far from 90° gives a warning");
});

QUnit.test("x, y in cm become GPS (for the world map)", (assert) => {
  const gps = EcoSync.gps;
  const o = gps.toLatLon(0, 0, 18.5204, 73.8567);
  assert.deepEqual([o.lat, o.lon], [18.5204, 73.8567], "Marker O is the typed GPS");
  const north = gps.toLatLon(0, 11132, 18.5204, 73.8567);   // 111.32 m north
  assert.ok(Math.abs(north.lat - 18.5214) < 0.00001, "111 m north is 0.001° more latitude");
  const turned = gps.toLatLon(0, 11132, 18.5204, 73.8567, 90); // Y marker points east
  assert.ok(Math.abs(turned.lat - 18.5204) < 0.00001 && turned.lon > 73.8567, "With Y pointing east, 'ahead' is east");
});

QUnit.module("Stage 5: saving the calibration and boundary", {
  beforeEach: async () => {
    await EcoSync.storage.open("ecosync-test");
    await EcoSync.storage.deleteEverything();
    await EcoSync.storage.open("ecosync-test");
  },
});

QUnit.test("Calibration and boundary are saved (C3)", async (assert) => {
  const { survey } = await siteWithSurvey();
  const saved = await EcoSync.calibration.save(Object.assign({ surveyId: survey.id, photoId: "p1" }, SAMPLE_CAL));
  assert.ok(saved.ok, "Calibration saved");
  assert.equal((await EcoSync.calibration.get(survey.id)).distXcm, 100, "It reloads");

  const result = await EcoSync.zones.saveBoundary(survey.id, [[0, 0], [100, 0], [100, 50], [0, 50]]);
  assert.ok(result.ok, "Boundary saved");
  const again = await EcoSync.zones.saveBoundary(survey.id, [[0, 0], [90, 0], [90, 50], [0, 50]]);
  assert.equal(again.boundary.id, result.boundary.id, "Drawing it again replaces it (one boundary per survey)");
  const boundary = await EcoSync.zones.getBoundary(survey.id);
  assert.equal(EcoSync.geometry.cm2ToM2(EcoSync.geometry.areaCm2(boundary.points)), 0.45, "Area 0.45 m²");
  assert.notOk((await EcoSync.zones.saveBoundary(survey.id, [[0, 0], [10, 0]])).ok, "2 corners are not a shape");
});
