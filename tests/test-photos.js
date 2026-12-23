// test-photos.js - checks for photo-info.js and photos.js (Stage 2).
//
// The sample photos are in tests/photos/:
//   with-gps.jpg    taken 2026-12-20 10:30, GPS 18.5204, 73.8567
//   other-date.jpg  taken 2026-12-18 09:15, no GPS
//   no-info.jpg     no hidden information at all (like our E88 drone)
//   sample.png       a PNG photo
//   sample.tif      a TIFF photo
//   notes.txt       not a photo: must be refused

// Load a sample file, as if a student had picked it.
async function sampleFile(name) {
  const blob = await (await fetch("photos/" + name)).blob();
  return new File([blob], name, { type: blob.type });
}

// ---------------------------------------------------------------
QUnit.module("Stage 2: reading photo information");

QUnit.test("Only JPG, JPEG, PNG and TIFF are allowed", (assert) => {
  const ok = EcoSync.photoInfo.isAllowed;
  const info = EcoSync.photoInfo;
  for (const name of ["a.jpg", "B.JPG", "c.jpeg", "d.png", "e.tif", "f.TIFF"]) {
    assert.ok(info.isAllowed(name), name + " is allowed");
  }
  for (const name of ["notes.txt", "movie.mp4", "photo", "photo.jpg.zip"]) {
    assert.notOk(info.isAllowed(name), name + " is refused");
  }
  assert.ok(ok, "isAllowed exists");
});

QUnit.test("A photo with GPS: time, latitude and longitude are read", async (assert) => {
  const info = await EcoSync.photoInfo.read(await sampleFile("with-gps.jpg"));
  assert.equal(info.takenAt, "2026-12-20T10:30", "Time taken");
  assert.equal(info.lat, 18.5204, "Latitude");
  assert.equal(info.lon, 73.8567, "Longitude");
  assert.equal(info.heightM, null, "No drone height saved (GPS altitude is above the sea, so it is not used)");
});

QUnit.test("A photo with no information gives back nothing, without crashing", async (assert) => {
  for (const name of ["no-info.jpg", "sample.png", "sample.tif"]) {
    const info = await EcoSync.photoInfo.read(await sampleFile(name));
    assert.deepEqual(info, { takenAt: null, lat: null, lon: null, heightM: null }, name + ": all missing");
  }
});

QUnit.test("TIFF photos are turned into pictures the browser can show", async (assert) => {
  const tif = await EcoSync.photoInfo.makePictures(await sampleFile("sample.tif"));
  assert.equal(tif.widthPx, 640, "Width measured");
  assert.equal(tif.heightPx, 480, "Height measured");
  assert.ok(tif.view instanceof Blob, "A picture to show was made");
  const jpg = await EcoSync.photoInfo.makePictures(await sampleFile("with-gps.jpg"));
  assert.equal(jpg.view, null, "JPG photos can be shown as they are");
  assert.ok(jpg.thumb instanceof Blob, "A small picture for the grid was made");
});

QUnit.test("Missing information is listed", (assert) => {
  const missing = EcoSync.photos.missing;
  assert.deepEqual(missing({ takenAt: null, lat: null, lon: null, heightM: null }), ["time", "GPS", "height"]);
  assert.deepEqual(missing({ takenAt: "2026-12-20T10:30", lat: 1, lon: 2, heightM: 3 }), []);
});

QUnit.test("Checks on typed-in information", (assert) => {
  const NOW = "2026-12-21T09:00";
  const check = (changes) => EcoSync.photos.checkFix(
    Object.assign({ takenAt: "2026-12-20T10:30", lat: 18.5, lon: 73.8, heightM: 3 }, changes), NOW);
  assert.deepEqual(check({}), [], "Good values");
  assert.deepEqual(check({ takenAt: null, lat: null, lon: null, heightM: null }), [], "All empty is OK");
  assert.equal(check({ takenAt: "2027-01-01T10:00" }).length, 1, "A time in the future");
  assert.equal(check({ lat: 18.5, lon: null }).length, 1, "Latitude without longitude");
  assert.equal(check({ heightM: -2 }).length, 1, "A height below the ground");
});

// ---------------------------------------------------------------
QUnit.module("Stage 2: photos in a survey", {
  beforeEach: async () => {
    await EcoSync.storage.open("ecosync-test");
    await EcoSync.storage.deleteEverything();
    await EcoSync.storage.open("ecosync-test");
  },
});

const TODAY2 = "2026-12-21";

// Make a site with one survey dated 2026-12-20.
async function siteWithSurvey() {
  const site = (await EcoSync.records.saveSite(
    { name: "Test plot", plotWidthCm: "100", plotLengthCm: "50", originLat: "", originLon: "" })).site;
  const survey = (await EcoSync.records.saveSurvey(
    { siteId: site.id, date: "2026-12-20", purpose: "restoration", status: "in progress" }, TODAY2)).survey;
  return { site, survey };
}

QUnit.test("Add many photos at once; a .txt file is refused with a clear message", async (assert) => {
  const { survey } = await siteWithSurvey();
  const names = ["with-gps.jpg", "other-date.jpg", "no-info.jpg", "sample.png", "sample.tif", "notes.txt"];
  const files = await Promise.all(names.map(sampleFile));

  const result = await EcoSync.photos.add(survey.id, files);
  assert.equal(result.added.length, 5, "5 photos added (one of each kind)");
  assert.equal(result.refused.length, 1, "1 file refused");
  assert.ok(result.refused[0].includes("notes.txt"), "The message names the file: " + result.refused[0]);
  assert.equal((await EcoSync.photos.list(survey.id)).length, 5, "5 photos are saved in the survey");
});

QUnit.test("Typed information is saved and marked as typed", async (assert) => {
  const { survey } = await siteWithSurvey();
  const photo = (await EcoSync.photos.addOne(survey.id, await sampleFile("no-info.jpg"))).photo;

  const result = await EcoSync.photos.fix(photo.id,
    { takenAt: "2026-12-20T11:00", lat: "18.5204", lon: "73.8567", heightM: "3" }, "2026-12-21T09:00");
  assert.ok(result.ok, "Saved");

  const saved = await EcoSync.photos.get(photo.id);
  assert.equal(saved.lat, 18.5204, "The typed latitude is saved");
  assert.equal(saved.heightM, 3, "The typed height is saved");
  assert.deepEqual(saved.typed.sort(), ["GPS", "height", "time"], "All three are marked as typed");
  assert.deepEqual(EcoSync.photos.missing(saved), [], "Nothing is missing now");
});

QUnit.test("Photos from another date move to that date's survey (A5)", async (assert) => {
  const { site, survey } = await siteWithSurvey();
  const right = (await EcoSync.photos.addOne(survey.id, await sampleFile("with-gps.jpg"))).photo;
  const wrong = (await EcoSync.photos.addOne(survey.id, await sampleFile("other-date.jpg"))).photo;

  assert.notOk(EcoSync.photos.isOtherDate(right, survey), "The 2026-12-20 photo belongs here");
  assert.ok(EcoSync.photos.isOtherDate(wrong, survey), "The 2026-12-18 photo is flagged");

  const moved = await EcoSync.photos.moveToItsDate(wrong.id, TODAY2);
  assert.ok(moved.ok, "Moved");
  assert.equal(moved.survey.date, "2026-12-18", "Into a survey dated 2026-12-18");
  assert.equal(moved.survey.code, "V002", "A new survey V002 was made for it");

  const surveys = await EcoSync.records.listSurveys(site.id);
  assert.equal(surveys.length, 2, "The site now has 2 surveys, one per date");
  assert.equal((await EcoSync.photos.list(survey.id)).length, 1, "1 photo is left in the 2026-12-20 survey");

  // A second photo from 2026-12-18 goes into the SAME survey, not a new one.
  const another = (await EcoSync.photos.addOne(survey.id, await sampleFile("other-date.jpg"))).photo;
  await EcoSync.photos.moveToItsDate(another.id, TODAY2);
  assert.equal((await EcoSync.records.listSurveys(site.id)).length, 2, "Still 2 surveys");
  assert.equal((await EcoSync.photos.list(moved.survey.id)).length, 2, "The 2026-12-18 survey has 2 photos");
});

QUnit.test("Deleting a survey deletes its photos", async (assert) => {
  const { survey } = await siteWithSurvey();
  await EcoSync.photos.addOne(survey.id, await sampleFile("sample.png"));
  await EcoSync.records.deleteSurvey(survey.id);
  assert.equal((await EcoSync.storage.getAll("photos")).length, 0, "No photos are left behind");
});

QUnit.test("Sites saved by Stage 1 get 'depth' renamed to 'length'", async (assert) => {
  // Make an old Stage 1 database by hand.
  EcoSync.storage.db.close();
  await Dexie.delete("ecosync-test");
  const old = new Dexie("ecosync-test");
  old.version(1).stores({ sites: "id, code", surveys: "id, siteId, date" });
  await old.open();
  await old.table("sites").put({ id: "old-1", code: "S01", name: "Old plot", plotWidthCm: 100, plotDepthCm: 50 });
  old.close();

  // Open it with today's EcoSync: the update runs by itself.
  await EcoSync.storage.open("ecosync-test");
  const site = await EcoSync.records.getSite("old-1");
  assert.equal(site.plotLengthCm, 50, "plotLengthCm is 50");
  assert.notOk("plotDepthCm" in site, "plotDepthCm is gone");
});
