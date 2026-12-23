// test-history.js - checks for history.js and transfer.js (Stage 9: F4, F5, F7, F8).

QUnit.module("Stage 9: history and moving surveys", {
  beforeEach: async () => {
    await EcoSync.storage.open("ecosync-test");
    await EcoSync.storage.deleteEverything();
    await EcoSync.storage.open("ecosync-test");
  },
});

// A survey of the 100 × 50 cm plot with a degraded strip "bareWidth" cm wide.
async function surveyWithBareStrip(site, date, bareWidth) {
  const survey = (await EcoSync.records.saveSurvey(
    { siteId: site.id, date, purpose: "monitoring", status: "finished" }, "2026-12-31")).survey;
  await EcoSync.zones.saveBoundary(survey.id, [[0, 0], [100, 0], [100, 50], [0, 50]]);
  await EcoSync.zones.save({ surveyId: survey.id, label: "degraded",
    points: [[0, 0], [bareWidth, 0], [bareWidth, 50], [0, 50]] });
  return survey;
}

QUnit.test("Two surveys of one site are on the timeline; compare shows the change in bare land (F4, F7)", async (assert) => {
  const { site } = await siteWithSurvey();   // makes an empty survey on 2026-12-20 too
  await surveyWithBareStrip(site, "2026-12-01", 40);   // 40% bare
  await surveyWithBareStrip(site, "2026-12-28", 30);   // 30% bare

  const timeline = await EcoSync.history.timeline(site.id);
  assert.deepEqual(timeline.map((t) => t.survey.date), ["2026-12-01", "2026-12-20", "2026-12-28"], "Oldest first");
  const result = EcoSync.history.compare(timeline[0], timeline[2]);
  assert.equal(result.bareChange, -10, "Bare land went down by 10 percentage points");
  assert.equal(EcoSync.history.changeWords(result.bareChange, true), "down 10 percentage points (better)");
  assert.notOk(EcoSync.history.compare(timeline[0], timeline[1]).ok, "A survey with no boundary cannot be compared");
});

QUnit.test("Dashboard counts match the targets (F5)", async (assert) => {
  const { site } = await siteWithSurvey();
  const survey = await surveyWithBareStrip(site, "2026-12-01", 100);
  const a = (await EcoSync.targets.add(survey, 10, 10)).target;
  await EcoSync.targets.add(survey, 20, 10);
  await EcoSync.targets.setStatus(a, "approved");
  await EcoSync.seedbotFile.record(survey, [a], "json", "x.json");
  const c = await EcoSync.history.siteCounts(site.id);
  assert.deepEqual([c.total, c.approved, c.exported], [2, 1, 1], "2 selected, 1 approved, 1 exported");
});

QUnit.test("Export a survey file and import it again: everything is there (F8)", async (assert) => {
  // Laptop 1: a full survey.
  const { site, survey } = await siteWithSurvey();
  const photo = (await EcoSync.photos.addOne(survey.id, await sampleFile("with-gps.jpg"))).photo;
  await EcoSync.environment.save(survey.id, { soil: "clay", temperatureC: "28" });
  await EcoSync.calibration.save({ surveyId: survey.id, photoId: photo.id,
    o: [100, 400], x: [500, 400], y: [100, 200], distXcm: 100, distYcm: 50, fourth: null });
  await EcoSync.zones.saveBoundary(survey.id, [[0, 0], [100, 0], [100, 50], [0, 50]]);
  const zone = (await EcoSync.zones.save({ surveyId: survey.id, label: "degraded",
    points: [[50, 0], [100, 0], [100, 50], [50, 50]], photoIds: [photo.id] })).zone;
  await EcoSync.species.add(zone, { pick: "Lantana", coverPct: "15", confidence: "sure" });
  const t = (await EcoSync.targets.add(survey, 70, 20)).target;
  await EcoSync.targets.setStatus(t, "approved");

  const file = new File([await EcoSync.transfer.makeFile(survey.id)], "S01-V001.ecosync");
  assert.equal(EcoSync.transfer.fileName(site, survey), "S01-V001.ecosync", "File name");

  // Laptop 2: an empty database.
  await EcoSync.storage.deleteEverything();
  await EcoSync.storage.open("ecosync-test");
  const opened = await EcoSync.transfer.readFile(file);
  assert.ok(opened.ok, "The file opens");
  assert.equal(opened.data.format, "ecosync-survey", "Format name");
  assert.notOk(await EcoSync.transfer.alreadyHere(opened.data), "Not on laptop 2 yet");
  await EcoSync.transfer.importData(opened.data, opened.zip, "new");

  const photos = await EcoSync.photos.list(survey.id);
  assert.equal(photos.length, 1, "The photo is there");
  assert.equal(photos[0].file.size, photo.file.size, "The photo file is the same size");
  assert.equal(photos[0].file.name, "with-gps.jpg", "and has its name");
  assert.ok(photos[0].thumb instanceof Blob, "The small picture is there");
  assert.equal((await EcoSync.environment.get(survey.id)).soil, "clay", "Environment is there");
  assert.ok(await EcoSync.calibration.get(survey.id), "Calibration is there");
  assert.ok(await EcoSync.zones.getBoundary(survey.id), "Boundary is there");
  assert.equal((await EcoSync.zones.list(survey.id)).length, 1, "The zone is there");
  assert.equal((await EcoSync.species.listForSurvey(survey.id)).length, 1, "The species is there");
  const targets = await EcoSync.targets.list(survey.id);
  assert.deepEqual(targets.map((x) => [x.code, x.status]), [["S01-T001", "approved"]], "The target is there, still approved");
  assert.equal((await EcoSync.records.getSite(site.id)).nextTargetNumber, 2, "The next target will be T002");

  // Import the same file again: "Keep both" makes a copy with new IDs.
  const again = await EcoSync.transfer.readFile(file);
  assert.ok(await EcoSync.transfer.alreadyHere(again.data), "Now it is already here");
  const copy = await EcoSync.transfer.importData(again.data, again.zip, "keep-both");
  assert.notEqual(copy.survey.id, survey.id, "The copy has a new ID");
  assert.equal(copy.survey.code, "V002", "and the next survey code");
  const copyZone = (await EcoSync.zones.list(copy.survey.id))[0];
  const copyPhoto = (await EcoSync.photos.list(copy.survey.id))[0];
  assert.deepEqual(copyZone.photoIds, [copyPhoto.id], "The copy's zone points at the copy's photo");

  // "Replace" keeps just one.
  await EcoSync.transfer.importData(again.data, again.zip, "replace");
  assert.equal((await EcoSync.storage.find("surveys", "siteId", site.id)).length, 2, "Still 2 surveys (original replaced, plus the copy)");
});

QUnit.test("A file that is not a survey is refused", async (assert) => {
  const result = await EcoSync.transfer.readFile(new File(["hello"], "notes.ecosync"));
  assert.notOk(result.ok, "Refused");
  assert.ok(result.problem.includes("not"), result.problem);
});
