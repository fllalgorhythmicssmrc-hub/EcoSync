// test-records.js - checks for js/logic/records.js (Stage 1, feature F1).
//
// These tests use their OWN database, called "ecosync-test",
// so they never touch the team's real sites and surveys.

const TODAY = "2026-12-21"; // a fixed "today", so the answers never change

// A good site and a good survey form, to change one box at a time.
function goodSite() {
  return { name: "School test plot", plotWidthCm: "100", plotLengthCm: "50", originLat: "", originLon: "" };
}
function goodSurvey(siteId) {
  return { siteId: siteId, date: "2026-12-20", purpose: "restoration", surveyedBy: "Asha", status: "in progress" };
}

// ---------------------------------------------------------------
QUnit.module("Stage 1: codes and checks");

QUnit.test("Short codes count up", (assert) => {
  const next = EcoSync.records.nextCode;
  assert.equal(next("S", [], 2), "S01", "The first site is S01");
  assert.equal(next("S", ["S01", "S02"], 2), "S03", "After S01 and S02 comes S03");
  assert.equal(next("S", ["S01", "S07"], 2), "S08", "It counts on from the biggest");
  assert.equal(next("V", ["V001"], 3), "V002", "Surveys have 3 digits");
});

QUnit.test("A good site has no problems", (assert) => {
  const site = { name: "Plot", originLat: null, originLon: null, plotWidthCm: 100, plotLengthCm: 50 };
  assert.deepEqual(EcoSync.records.checkSite(site), []);
});

QUnit.test("Bad site values are caught", (assert) => {
  const check = (changes) => EcoSync.records.checkSite(
    Object.assign({ name: "Plot", originLat: null, originLon: null, plotWidthCm: 100, plotLengthCm: 50 }, changes));
  assert.equal(check({ name: "   " }).length, 1, "An empty name");
  assert.equal(check({ originLat: 95, originLon: 73 }).length, 1, "Latitude 95 is impossible");
  assert.equal(check({ originLat: 18.5, originLon: null }).length, 1, "Latitude without longitude");
  assert.equal(check({ plotWidthCm: 0 }).length, 1, "A plot 0 cm wide");
  assert.equal(check({ plotLengthCm: null }).length, 1, "A missing plot length");
});

QUnit.test("Bad survey values are caught", (assert) => {
  const check = (changes) => EcoSync.records.checkSurvey(
    Object.assign({ siteId: "abc", date: "2026-12-20", purpose: "monitoring", status: "finished" }, changes), TODAY);
  assert.deepEqual(check({}), [], "A good survey");
  assert.equal(check({ date: "2027-01-01" }).length, 1, "A date in the future");
  assert.equal(check({ date: "" }).length, 1, "No date");
  assert.equal(check({ purpose: "fun" }).length, 1, "A purpose not in the list");
  assert.equal(check({ siteId: "" }).length, 1, "No site");
});

// ---------------------------------------------------------------
QUnit.module("Stage 1: saving in the database", {
  // Before each test: start with a fresh, empty test database.
  beforeEach: async () => {
    await EcoSync.storage.open("ecosync-test");
    await EcoSync.storage.deleteEverything();
    await EcoSync.storage.open("ecosync-test");
  },
});

QUnit.test("Create a site", async (assert) => {
  const result = await EcoSync.records.saveSite(goodSite());
  assert.ok(result.ok, "It saved");
  assert.equal(result.site.code, "S01", "It got the code S01");
  assert.equal(result.site.plotWidthCm, 100, "The width is saved as the number 100");
  assert.equal(result.site.originLat, null, "An empty GPS box is saved as 'nothing'");

  const second = await EcoSync.records.saveSite(Object.assign(goodSite(), { name: "Back field" }));
  assert.equal(second.site.code, "S02", "The next site is S02");
});

QUnit.test("A bad site is not saved", async (assert) => {
  const result = await EcoSync.records.saveSite(Object.assign(goodSite(), { name: "" }));
  assert.notOk(result.ok, "It was refused");
  assert.equal(result.problems[0], "Give the site a name.", "It says what is wrong");
  assert.equal((await EcoSync.records.listSites()).length, 0, "Nothing was saved");
});

QUnit.test("Create, edit and delete a survey (the Stage 1 test)", async (assert) => {
  const site = (await EcoSync.records.saveSite(goodSite())).site;

  // Create
  const created = await EcoSync.records.saveSurvey(goodSurvey(site.id), TODAY);
  assert.ok(created.ok, "Created");
  assert.equal(created.survey.code, "V001", "The first survey is V001");

  // Edit
  const changes = Object.assign(goodSurvey(site.id), { id: created.survey.id, purpose: "monitoring" });
  const edited = await EcoSync.records.saveSurvey(changes, TODAY);
  assert.ok(edited.ok, "Edited");
  const loaded = await EcoSync.records.getSurvey(created.survey.id);
  assert.equal(loaded.purpose, "monitoring", "The change was saved");
  assert.equal(loaded.code, "V001", "The code did not change");

  // Delete
  await EcoSync.records.deleteSurvey(created.survey.id);
  assert.equal((await EcoSync.records.listSurveys(site.id)).length, 0, "Deleted");
});

QUnit.test("Saved data survives closing and reopening the database", async (assert) => {
  const site = (await EcoSync.records.saveSite(goodSite())).site;
  await EcoSync.records.saveSurvey(goodSurvey(site.id), TODAY);

  // Close it, like quitting the browser, then open it again.
  EcoSync.storage.db.close();
  await EcoSync.storage.open("ecosync-test");

  const sites = await EcoSync.records.listSites();
  assert.equal(sites.length, 1, "The site is still there");
  assert.equal(sites[0].surveyCount, 1, "Its survey is still there");
});

QUnit.test("Survey codes count up within each site", async (assert) => {
  const s1 = (await EcoSync.records.saveSite(goodSite())).site;
  const s2 = (await EcoSync.records.saveSite(goodSite())).site;
  await EcoSync.records.saveSurvey(goodSurvey(s1.id), TODAY);
  const second = await EcoSync.records.saveSurvey(goodSurvey(s1.id), TODAY);
  const other = await EcoSync.records.saveSurvey(goodSurvey(s2.id), TODAY);
  assert.equal(second.survey.code, "V002", "Second survey of S01 is V002");
  assert.equal(other.survey.code, "V001", "First survey of S02 is V001");
});

QUnit.test("Deleting a site deletes its surveys too", async (assert) => {
  const keep = (await EcoSync.records.saveSite(goodSite())).site;
  const remove = (await EcoSync.records.saveSite(goodSite())).site;
  await EcoSync.records.saveSurvey(goodSurvey(keep.id), TODAY);
  await EcoSync.records.saveSurvey(goodSurvey(remove.id), TODAY);
  await EcoSync.records.saveSurvey(goodSurvey(remove.id), TODAY);

  await EcoSync.records.deleteSite(remove.id);

  const sites = await EcoSync.records.listSites();
  assert.equal(sites.length, 1, "One site is left");
  assert.equal(sites[0].id, keep.id, "It is the right one");
  assert.equal((await EcoSync.records.listSurveys(remove.id)).length, 0, "The deleted site's surveys are gone");
  assert.equal(sites[0].surveyCount, 1, "The other site's survey is untouched");
});

QUnit.test("A survey for a site that does not exist is refused", async (assert) => {
  const result = await EcoSync.records.saveSurvey(goodSurvey("no-such-site"), TODAY);
  assert.notOk(result.ok, "Refused");
});
