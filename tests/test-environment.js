// test-environment.js - checks for environment-rules.js (Stage 4: B1, B2, B3).

QUnit.module("Stage 4: environment form", {
  beforeEach: async () => {
    await EcoSync.storage.open("ecosync-test");
    await EcoSync.storage.deleteEverything();
    await EcoSync.storage.open("ecosync-test");
  },
});

// A filled-in form, as the boxes give it (text).
function goodEnvironment() {
  return {
    terrain: "grassland", soil: "loamy", moisture: "dry", topography: "flat",
    temperatureC: "29", rainfallMm: "0", humidityPct: "45", areaM2: "0.5",
    vegetationNotes: "Patchy doob grass", notes: "Hot and sunny",
  };
}

QUnit.test("Wrong values are caught (B2)", async (assert) => {
  const { survey } = await siteWithSurvey();
  const save = (changes) => EcoSync.environment.save(survey.id, Object.assign(goodEnvironment(), changes));

  const wet = await save({ humidityPct: "150" });
  assert.notOk(wet.ok, "Humidity 150% is refused");
  assert.equal(wet.problems[0], "Humidity must be between 0 and 100 %.", "The message says the range");

  assert.notOk((await save({ temperatureC: "80" })).ok, "80 °C is refused");
  assert.notOk((await save({ rainfallMm: "-3" })).ok, "Negative rainfall is refused");
  assert.notOk((await save({ soil: "chocolate" })).ok, "A soil type not in the list is refused");
  assert.ok((await save({ temperatureC: "", humidityPct: "" })).ok, "Empty boxes are fine");
});

QUnit.test("Saved values reload, also after closing the database (B1)", async (assert) => {
  const { survey } = await siteWithSurvey();
  assert.ok((await EcoSync.environment.save(survey.id, goodEnvironment())).ok, "Saved");

  EcoSync.storage.db.close();
  await EcoSync.storage.open("ecosync-test");

  const env = await EcoSync.environment.get(survey.id);
  assert.equal(env.soil, "loamy", "Soil type");
  assert.equal(env.humidityPct, 45, "Humidity is the number 45");
  assert.equal(env.areaM2, 0.5, "Area");
  assert.equal(env.vegetationNotes, "Patchy doob grass", "Notes");
});

QUnit.test("Ground photos are kept apart from drone photos (B3)", async (assert) => {
  const { survey } = await siteWithSurvey();
  await EcoSync.photos.addOne(survey.id, await sampleFile("with-gps.jpg"), "drone");
  await EcoSync.photos.add(survey.id, [await sampleFile("no-info.jpg"), await sampleFile("sample.png")], null, "ground");

  assert.equal((await EcoSync.photos.list(survey.id, "drone")).length, 1, "1 drone photo");
  assert.equal((await EcoSync.photos.list(survey.id, "ground")).length, 2, "2 ground photos");
});

QUnit.test("Deleting a survey deletes its environment form", async (assert) => {
  const { survey } = await siteWithSurvey();
  await EcoSync.environment.save(survey.id, goodEnvironment());
  await EcoSync.records.deleteSurvey(survey.id);
  assert.equal((await EcoSync.storage.getAll("environment")).length, 0, "Nothing left behind");
});
