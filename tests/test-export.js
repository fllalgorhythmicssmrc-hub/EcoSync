// test-export.js - checks for route.js and seedbot-file.js (Stage 8: E5, E6, E7).

QUnit.module("Stage 8: Seedbot route");

// The 3 sample targets from the requirements document.
const SAMPLE = [
  { code: "S01-T001", x: 30, y: 20, zoneLabel: "degraded" },
  { code: "S01-T002", x: 70, y: 20, zoneLabel: "degraded" },
  { code: "S01-T003", x: 70, y: 40, zoneLabel: "degraded" },
];

QUnit.test("The sample route matches the requirements (the Stage 8 test)", (assert) => {
  const steps = EcoSync.seedbotRoute.plan(SAMPLE);
  assert.deepEqual(steps.map((s) => [s.target, s.turnDeg, s.moveCm]), [
    ["S01-T001", 56, 36],
    ["S01-T002", 34, 40],
    ["S01-T003", -90, 20],
  ], "Right 56 then 36 cm; right 34 then 40 cm; left 90 then 20 cm");
});

QUnit.test("Targets are visited nearest first, whatever order they were added in", (assert) => {
  const mixed = [SAMPLE[2], SAMPLE[0], SAMPLE[1]];
  assert.deepEqual(EcoSync.seedbotRoute.plan(mixed).map((s) => s.target), ["S01-T001", "S01-T002", "S01-T003"]);
});

QUnit.test("Turns always go the short way round", (assert) => {
  const r = EcoSync.seedbotRoute;
  assert.equal(r.shortWay(270), -90, "270° right is 90° left");
  assert.equal(r.shortWay(-200), 160, "200° left is 160° right");
  // Go to (50, 10), then straight ahead to (50, 40): the robot must turn back to face Y.
  const steps = r.steps([{ code: "A", x: 50, y: 10 }, { code: "B", x: 50, y: 40 }]);
  assert.equal(steps[1].turnDeg, -79, "From facing 79° right, turn left 79 to face Y again");
});

QUnit.test("SPIKE text has one block group per step", (assert) => {
  const text = EcoSync.seedbotRoute.spikeText(EcoSync.seedbotRoute.plan(SAMPLE), "Test");
  assert.ok(text.includes("turn right (56)"), "turn right (56)");
  assert.ok(text.includes("move forward for 36 cm"), "move forward for 36 cm");
  assert.ok(text.includes("turn left (90)"), "turn left (90)");
  assert.equal((text.match(/run motor C/g) || []).length, 3, "3 seed drops");
});

QUnit.module("Stage 8: Seedbot file");

const SITE = { code: "S01", name: "School test plot", plotWidthCm: 100, plotLengthCm: 50, originLat: null, originLon: null };
const SURVEY = { code: "V001", date: "2026-12-20" };

QUnit.test("The JSON file matches the documented format exactly (E6)", (assert) => {
  const built = EcoSync.seedbotFile.build(SITE, SURVEY, SAMPLE);
  const expected = {
    format: "ecosync-targets",
    format_version: "1.1",
    site: "School test plot",
    survey_date: "2026-12-20",
    units: "cm",
    plot: { width_x: 100, length_y: 50 },
    robot_start: { x: 0, y: 0, facing: "towards the Y marker" },
    origin_gps: { lat: null, lon: null },
    targets: [
      { id: "S01-T001", x: 30, y: 20, zone: "degraded" },
      { id: "S01-T002", x: 70, y: 20, zone: "degraded" },
      { id: "S01-T003", x: 70, y: 40, zone: "degraded" },
    ],
    route: [
      { step: 1, target: "S01-T001", turn_deg: 56, move_cm: 36, action: "drop_seed" },
      { step: 2, target: "S01-T002", turn_deg: 34, move_cm: 40, action: "drop_seed" },
      { step: 3, target: "S01-T003", turn_deg: -90, move_cm: 20, action: "drop_seed" },
    ],
  };
  assert.deepEqual(JSON.parse(built.json), expected, "Same as the example in docs/requirements.md");
  assert.equal(EcoSync.seedbotFile.fileName(SITE, SURVEY, "json"), "S01-V001-seedbot.json", "File name");
});

QUnit.test("The CSV file has the right columns and numbers (E5)", (assert) => {
  const built = EcoSync.seedbotFile.build(SITE, SURVEY, SAMPLE);
  assert.equal(built.csv,
    "id,x_cm,y_cm,zone,turn_deg,move_cm\n" +
    "S01-T001,30,20,degraded,56,36\n" +
    "S01-T002,70,20,degraded,34,40\n" +
    "S01-T003,70,40,degraded,-90,20\n");
});

QUnit.module("Stage 8: only approved targets are exported", {
  beforeEach: async () => {
    await EcoSync.storage.open("ecosync-test");
    await EcoSync.storage.deleteEverything();
    await EcoSync.storage.open("ecosync-test");
  },
});

QUnit.test("A rejected target is left out of the export (E3)", async (assert) => {
  const { survey } = await siteWithSurvey();
  await EcoSync.zones.saveBoundary(survey.id, [[0, 0], [100, 0], [100, 50], [0, 50]]);
  await EcoSync.zones.save({ surveyId: survey.id, label: "degraded", points: [[0, 0], [100, 0], [100, 50], [0, 50]] });
  const a = (await EcoSync.targets.add(survey, 30, 20)).target;
  const b = (await EcoSync.targets.add(survey, 70, 20)).target;
  const c = (await EcoSync.targets.add(survey, 70, 40)).target;
  await EcoSync.targets.setStatus(a, "approved");
  await EcoSync.targets.setStatus(b, "rejected");
  await EcoSync.targets.setStatus(c, "approved");

  const { boundary, zones, site } = await EcoSync.targets.situation(survey);
  const ready = EcoSync.seedbotFile.exportable(await EcoSync.targets.list(survey.id), boundary, zones, site);
  assert.deepEqual(ready.map((t) => t.code), ["S01-T001", "S01-T003"], "Only T001 and T003");

  await EcoSync.seedbotFile.record(survey, ready, "csv", "S01-V001-seedbot.csv");
  const counts = EcoSync.targets.counts(await EcoSync.targets.list(survey.id));
  assert.equal(counts.exported, 2, "2 targets marked as exported");
  assert.equal((await EcoSync.seedbotFile.history(survey.id)).length, 1, "The export is remembered");
});
