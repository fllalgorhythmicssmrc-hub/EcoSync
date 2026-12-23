// test-zones.js - checks for zones.js and species.js (Stage 6: D1, D2, D4, D6, D7).

QUnit.module("Stage 6: vegetation percentages");

// A square in cm with a given side length, starting at (left, bottom).
function square(left, bottom, side) {
  return [[left, bottom], [left + side, bottom], [left + side, bottom + side], [left, bottom + side]];
}

QUnit.test("1,000 m² boundary with a 250 m² barren zone shows 25% bare (the Stage 6 test)", (assert) => {
  // 1,000 m² = 10,000,000 cm². A 5000 cm × 2000 cm rectangle.
  const boundary = { points: [[0, 0], [5000, 0], [5000, 2000], [0, 2000]] };
  // 250 m² = 2,500,000 cm². A 2500 cm × 1000 cm rectangle.
  const barren = { label: "degraded", points: [[0, 0], [2500, 0], [2500, 1000], [0, 1000]] };
  const s = EcoSync.zones.summary(boundary, [barren]);
  assert.equal(s.boundaryM2, 1000, "Boundary is 1,000 m²");
  assert.equal(s.bareM2, 250, "Bare land is 250 m²");
  assert.equal(s.barePct, 25, "25% bare");
});

QUnit.test("Changing a label changes the percentages (D4)", (assert) => {
  const boundary = { points: square(0, 0, 100) };             // 1 m²
  const zone = { label: "vegetated", points: square(0, 0, 50) }; // 0.25 m²
  assert.equal(EcoSync.zones.summary(boundary, [zone]).vegetatedPct, 25, "25% vegetated");
  zone.label = "naturally barren";
  const after = EcoSync.zones.summary(boundary, [zone]);
  assert.equal(after.vegetatedPct, 0, "Now 0% vegetated");
  assert.equal(after.barePct, 25, "and 25% bare");
});

QUnit.module("Stage 6: zones and species in a survey", {
  beforeEach: async () => {
    await EcoSync.storage.open("ecosync-test");
    await EcoSync.storage.deleteEverything();
    await EcoSync.storage.open("ecosync-test");
  },
});

QUnit.test("Draw one zone of each label (D1)", async (assert) => {
  const { survey } = await siteWithSurvey();
  const codes = [];
  for (const label of ["vegetated", "naturally barren", "degraded"]) {
    const result = await EcoSync.zones.save({ surveyId: survey.id, label, points: square(codes.length * 30, 0, 20) });
    assert.ok(result.ok, label + " zone saved");
    codes.push(result.zone.code);
  }
  assert.deepEqual(codes, ["Z1", "Z2", "Z3"], "Codes Z1, Z2, Z3");
  assert.notOk((await EcoSync.zones.save({ surveyId: survey.id, label: "mud", points: square(0, 0, 10) })).ok, "An unknown label is refused");
  assert.equal((await EcoSync.zones.list(survey.id)).length, 3, "3 zones listed (the boundary is not a zone)");
});

QUnit.test("Add 3 species to a zone (D7)", async (assert) => {
  const { survey } = await siteWithSurvey();
  const zone = (await EcoSync.zones.save({ surveyId: survey.id, label: "degraded", points: square(0, 0, 40) })).zone;

  const lantana = await EcoSync.species.add(zone, { pick: "Lantana", coverPct: "15", confidence: "sure", recordedBy: "AK" });
  assert.ok(lantana.ok, "Lantana added");
  assert.equal(lantana.record.scientificName, "Lantana camara", "Scientific name filled in from the list");
  assert.equal(lantana.record.status, "invasive", "Marked invasive");

  assert.ok((await EcoSync.species.add(zone, { pick: "Congress grass", coverPct: "5", confidence: "maybe" })).ok, "Congress grass added");
  const other = await EcoSync.species.add(zone, { pick: "", otherName: "Ghaneri", otherScientific: "", otherStatus: "unknown", coverPct: "", confidence: "unknown" });
  assert.ok(other.ok, "A plant not in the list can be typed");

  assert.equal((await EcoSync.species.list(zone.id)).length, 3, "3 species in the zone");
  assert.notOk((await EcoSync.species.add(zone, { pick: "Neem", coverPct: "140", confidence: "sure" })).ok, "Cover 140% is refused");

  await EcoSync.zones.remove(zone.id);
  assert.equal((await EcoSync.species.listForSurvey(survey.id)).length, 0, "Deleting the zone deletes its species");
});

QUnit.test("A corner on the boundary line counts as inside", (assert) => {
  const box = square(0, 0, 100);
  assert.ok(EcoSync.geometry.isInside([100, 50], box), "On the right edge");
  assert.ok(EcoSync.geometry.isInside([100.3, 50], box), "0.3 cm outside is close enough");
  assert.notOk(EcoSync.geometry.isInside([102, 50], box), "2 cm outside is outside");
});
