// test-stage0.js - automatic checks for Stage 0.
//
// Open tests/tests.html in the browser to run them.
// Each QUnit.test is one check. assert.equal(a, b) means "a must equal b".

QUnit.module("Stage 0: set up");

QUnit.test("The app knows its version", (assert) => {
  assert.ok(EcoSync.VERSION.length > 0, "Version is " + EcoSync.VERSION);
});

QUnit.test("All 10 earthy colours are set in earth.css", (assert) => {
  const colours = {
    "--paper": "#FAF6EE", "--sand": "#E8DCC4", "--soil": "#5C4033",
    "--ink": "#2B2622", "--forest": "#3E5C3A", "--moss": "#7A8B4F",
    "--ochre": "#C9A227", "--clay": "#A0442C", "--stone": "#9A9188",
    "--river": "#5F8597",
  };
  const page = getComputedStyle(document.documentElement);
  for (const name in colours) {
    const found = page.getPropertyValue(name).trim().toUpperCase();
    assert.equal(found, colours[name], name + " is " + colours[name]);
  }
});

QUnit.test("The install file (manifest.json) is correct", async (assert) => {
  const response = await fetch("../manifest.json");
  assert.ok(response.ok, "manifest.json was found");
  const manifest = await response.json();
  assert.equal(manifest.name, "EcoSync", "The app is called EcoSync");
  assert.equal(manifest.icons.length, 2, "It has 2 icons");
});

QUnit.test("Every file in the offline list really exists", async (assert) => {
  // Read the list of files from service-worker.js
  const code = await (await fetch("../service-worker.js")).text();
  const list = code.match(/const FILES = \[([\s\S]*?)\];/)[1];
  const files = list.match(/"([^"]+)"/g).map((name) => name.replaceAll('"', ""));
  assert.ok(files.length >= 5, files.length + " files are in the list");

  for (const file of files) {
    const response = await fetch("../" + file);
    assert.ok(response.ok, file + " exists");
  }
});

QUnit.test("Every file the home page uses is in the offline list", async (assert) => {
  // If a file is missing from the list, the app breaks with Wi-Fi off.
  const page = await (await fetch("../index.html")).text();
  const code = await (await fetch("../service-worker.js")).text();
  const used = [...page.matchAll(/(?:src|href)="([^"#]+)"/g)].map((m) => m[1]);
  for (const file of used) {
    if (file.startsWith("tests/")) continue; // the tests are not needed offline
    assert.ok(code.includes('"' + file + '"'), file + " is in the offline list");
  }
});

QUnit.test("The offline helper always asks for the newest files", async (assert) => {
  // Without this, after an update the browser can mix old and new files,
  // and the app gets stuck on "Loading EcoSync…".
  const code = await (await fetch("../service-worker.js")).text();
  assert.ok(code.includes('fetch(event.request, { cache: "no-cache" })'), "It checks for new files every time");
});

QUnit.test("The home page loads nothing from other websites", async (assert) => {
  // If it did, it would break with Wi-Fi off.
  const page = await (await fetch("../index.html")).text();
  assert.notOk(page.includes("http://"), "No http:// links");
  assert.notOk(page.includes("https://"), "No https:// links");
});
