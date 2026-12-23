// test-targets.js - checks for targets.js (Stage 7: C4, C5, D5, E1-E4).

QUnit.module("Stage 7: targets", {
  beforeEach: async () => {
    await EcoSync.storage.open("ecosync-test");
    await EcoSync.storage.deleteEverything();
    await EcoSync.storage.open("ecosync-test");
  },
});

// The test plot: boundary = whole plot (100 × 50 cm), right half degraded.
async function plotWithDegradedZone() {
  const { site, survey } = await siteWithSurvey();
  await EcoSync.zones.saveBoundary(survey.id, [[0, 0], [100, 0], [100, 50], [0, 50]]);
  await EcoSync.zones.save({ surveyId: survey.id, label: "vegetated", points: [[0, 0], [50, 0], [50, 50], [0, 50]] });
  await EcoSync.zones.save({ surveyId: survey.id, label: "degraded", points: [[50, 0], [100, 0], [100, 50], [50, 50]] });
  return { site, survey };
}

QUnit.test("IDs look like S01-T001", (assert) => {
  assert.equal(EcoSync.targets.makeCode("S01", 1), "S01-T001");
  assert.equal(EcoSync.targets.makeCode("S12", 42), "S12-T042");
});

QUnit.test("Add 5 targets; the table has 5; IDs never repeat after a delete (E1, E2)", async (assert) => {
  const { site, survey } = await plotWithDegradedZone();
  const codes = [];
  for (const x of [60, 70, 80, 90, 95]) codes.push((await EcoSync.targets.add(survey, x, 25)).target.code);
  assert.deepEqual(codes, ["S01-T001", "S01-T002", "S01-T003", "S01-T004", "S01-T005"], "5 IDs in order");
  assert.equal((await EcoSync.targets.list(survey.id)).length, 5, "5 rows");

  const all = await EcoSync.targets.list(survey.id);
  await EcoSync.targets.remove(all[4].id);   // delete S01-T005
  const next = (await EcoSync.targets.add(survey, 75, 10)).target.code;
  assert.equal(next, "S01-T006", "After deleting T005, the next one is T006, not T005 again");

  // A second survey of the same site keeps counting.
  const survey2 = (await EcoSync.records.saveSurvey(
    { siteId: site.id, date: "2026-12-21", purpose: "monitoring", status: "in progress" }, "2026-12-22")).survey;
  await EcoSync.zones.save({ surveyId: survey2.id, label: "degraded", points: [[50, 0], [100, 0], [100, 50], [50, 50]] });
  assert.equal((await EcoSync.targets.add(survey2, 60, 20)).target.code, "S01-T007", "Survey 2 continues with T007");
});

QUnit.test("A target 50 cm right of O has x = 50, y = 0 (C5, the Stage 7 test)", async (assert) => {
  // Use the Stage 5 sample calibration: click where marker 50 cm right of O is on the photo.
  const cal = { o: [260.0, 690.0], x: [953.2, 592.6], y: [308.7, 343.4], distXcm: 100, distYcm: 50 };
  const pixel = EcoSync.calibration.cmToPixel(cal, 50, 0);
  const cm = EcoSync.calibration.pixelToCm(cal, pixel[0], pixel[1]);
  assert.ok(Math.abs(cm.x - 50) < 2 && Math.abs(cm.y) < 2, `Shows x = ${cm.x.toFixed(1)}, y = ${cm.y.toFixed(1)}`);
});

QUnit.test("Targets only go in degraded zones (D6)", async (assert) => {
  const { survey } = await plotWithDegradedZone();
  const result = await EcoSync.targets.add(survey, 20, 20);   // in the vegetated half
  assert.notOk(result.ok, "Refused in a vegetated zone");
  assert.ok(result.problems[0].includes("degraded"), "The message says why");
});

QUnit.test("Reject leaves a target out; outside the boundary it cannot be approved (E3, E4)", async (assert) => {
  const { survey } = await plotWithDegradedZone();
  const t1 = (await EcoSync.targets.add(survey, 60, 20)).target;
  const t2 = (await EcoSync.targets.add(survey, 80, 30)).target;

  assert.ok((await EcoSync.targets.setStatus(t1, "approved")).ok, "T001 approved");
  assert.ok((await EcoSync.targets.setStatus(t2, "rejected")).ok, "T002 rejected");
  let c = EcoSync.targets.counts(await EcoSync.targets.list(survey.id));
  assert.deepEqual([c.approved, c.rejected], [1, 1], "1 approved, 1 rejected");

  // Drag T001 outside the boundary: it goes back to waiting and cannot be approved.
  const moved = await EcoSync.targets.move(t1, 130, 20);
  assert.ok(moved.problems.includes("Outside the survey boundary."), "Problem: outside the boundary");
  assert.equal(moved.target.status, "waiting", "No longer approved");
  assert.notOk((await EcoSync.targets.setStatus(moved.target, "approved")).ok, "Cannot be approved");

  // Drag it back in: now it can.
  await EcoSync.targets.move(moved.target, 70, 20);
  assert.ok((await EcoSync.targets.setStatus(moved.target, "approved")).ok, "Back inside, approved again");
});

QUnit.test("GPS is worked out when the site has a GPS for marker O", async (assert) => {
  const site = (await EcoSync.records.saveSite(
    { name: "GPS plot", plotWidthCm: "100", plotLengthCm: "50", originLat: "18.5204", originLon: "73.8567" })).site;
  const survey = (await EcoSync.records.saveSurvey(
    { siteId: site.id, date: "2026-12-20", purpose: "restoration", status: "in progress" }, "2026-12-22")).survey;
  await EcoSync.zones.save({ surveyId: survey.id, label: "degraded", points: [[0, 0], [100, 0], [100, 50], [0, 50]] });
  const t = (await EcoSync.targets.add(survey, 0, 50)).target;
  // 50 cm north is 0.5 / 111,320 degrees = 0.0000045
  assert.equal(t.lat, 18.5204045, "Latitude is a little north of O");
  assert.equal(t.lon, 73.8567, "Longitude is the same");
});
