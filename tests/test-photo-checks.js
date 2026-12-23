// test-photo-checks.js - checks for photo-checks.js (Stage 3: A6, A7, A8).
// Uses the sample photos in tests/photos/ and sampleFile() from test-photos.js.

QUnit.module("Stage 3: photo quality rules");

QUnit.test("Flags come from brightness, sharpness and size", (assert) => {
  const flags = (brightness, sharpness, w, h) =>
    EcoSync.photoChecks.flags({ brightness, sharpness }, w || 4000, h || 3000);
  assert.deepEqual(flags(120, 900), [], "A good photo has no flags");
  assert.deepEqual(flags(10, 900), ["Too dark"], "Brightness 10 is too dark");
  assert.deepEqual(flags(240, 900), ["Too bright"], "Brightness 240 is too bright");
  assert.deepEqual(flags(120, 5), ["Blurry"], "Sharpness 5 is blurry");
  assert.deepEqual(flags(120, 900, 200, 150), ["Too small"], "200 × 150 pixels is too small");
});

QUnit.test("The same file gives the same fingerprint; a different file does not", async (assert) => {
  const fp = (name) => sampleFile(name).then((file) => EcoSync.photoChecks.fingerprint(file));
  const a = await fp("no-info.jpg");
  assert.equal(a.length, 64, "A fingerprint is 64 letters and digits");
  assert.equal(await fp("no-info.jpg"), a, "Same photo, same fingerprint");
  assert.notEqual(await fp("with-gps.jpg"), a, "Different photo, different fingerprint");
});

QUnit.module("Stage 3: flags on added photos", {
  beforeEach: async () => {
    await EcoSync.storage.open("ecosync-test");
    await EcoSync.storage.deleteEverything();
    await EcoSync.storage.open("ecosync-test");
  },
});

QUnit.test("Duplicate, broken, dark, bright, blurry and tiny photos are all flagged (the Stage 3 test)", async (assert) => {
  const { survey } = await siteWithSurvey();
  const add = async (name) => (await EcoSync.photos.addOne(survey.id, await sampleFile(name))).photo;

  const first = await add("no-info.jpg");
  assert.deepEqual(first.flags, [], "A good photo has no flags");

  const second = await add("no-info.jpg");
  assert.deepEqual(second.flags, ["Duplicate"], "The same photo again is a Duplicate");
  assert.equal(second.duplicateOf, "no-info.jpg", "It says which photo it copies");

  const broken = await add("broken.jpg");
  assert.deepEqual(broken.flags, ["Cannot open"], "A damaged file: Cannot open");
  assert.ok(broken.broken, "It is kept, marked as broken, and nothing crashed");

  assert.deepEqual((await add("too-dark.jpg")).flags, ["Too dark"], "Too dark");
  assert.deepEqual((await add("too-bright.jpg")).flags, ["Too bright"], "Too bright");
  assert.deepEqual((await add("blurry.jpg")).flags, ["Blurry"], "Blurry");
  assert.deepEqual((await add("tiny.jpg")).flags, ["Too small"], "Too small");

  assert.equal((await EcoSync.photos.list(survey.id)).length, 7, "All 7 are saved in the survey");
});
