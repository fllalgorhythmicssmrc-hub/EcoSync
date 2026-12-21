# Lesson 0: Opening, installing and testing EcoSync

**Goal:** open EcoSync from its link, install it like an app, and prove it
works with no internet.

**Time:** about 15 minutes.

---

## Big ideas first

- **A web page** is made of 3 languages:
  **HTML** (the words and boxes), **CSS** (the colours and layout) and
  **JavaScript** (the actions). Every browser understands all three.
- **GitHub Pages** is a free service that puts the files in our GitHub
  repository on the web, at a link. Change a file on `main`, and a minute
  or two later the link shows the change.
- **A service worker** is a small helper script. The first time you open
  EcoSync, it saves a copy of every app file inside the browser. Next time,
  if there is no Wi-Fi, the browser uses that saved copy.
- **Nothing is uploaded.** Our surveys and photos will be saved in the
  browser on each laptop, never on GitHub.

---

## Step 1: Open EcoSync

1. Open **Chrome** on the MacBook.
2. Go to **https://fllalgorhythmicssmrc-hub.github.io/ecosync/**

✅ You see a soil-brown top bar and **"Hello, EcoSync!"**.

✅ Under **Stage 0 checks**, the first three lines have a green ✔.
The last line says **"Internet is ON"**.

## Step 2: The offline test

1. Keep the EcoSync tab open.
2. Turn **Wi-Fi off** (click the Wi-Fi icon at the top of the screen).
3. Reload the page (Command + R).

✅ The page still shows, and the last check says
**"Internet is OFF, and EcoSync still works. Offline test passed!"**

4. Harder test: quit Chrome completely (Command + Q), open it again with
   Wi-Fi still off, and go to the EcoSync link.

✅ EcoSync still opens.

Turn Wi-Fi back on.

## Step 3: Install it like an app (optional)

1. With EcoSync open in Chrome, look at the right end of the address bar
   for a small **Install** icon (a screen with a down arrow).
2. Click it, then click **Install**.

✅ EcoSync opens in its own window, with the sprout icon in the Dock.

## Step 4: Run the automatic tests

Click the green **Run the automatic tests** button at the bottom of the
page (or add `tests/tests.html` to the end of the link).

✅ The top bar of the test page turns **green** and says
**5 tests completed ... 0 failed**. Click a test name to see each check inside it.

**What do the tests check?**

| Test | It checks that... |
|---|---|
| The app knows its version | `js/app.js` loaded |
| All 10 earthy colours are set | every colour in `css/earth.css` has the right code |
| The install file is correct | `manifest.json` has the name and 2 icons |
| Every file in the offline list really exists | nothing is missing from the offline copy |
| The home page loads nothing from other websites | the app cannot break when Wi-Fi is off |

## Step 5: Test on the laptop before publishing (VS Code)

The live link only shows what is on `main`. To try a change before it goes
live, run EcoSync on your own laptop:

1. Install **VS Code** (free, from code.visualstudio.com).
2. In VS Code, click the Extensions icon (four squares) and install
   **Live Preview** by Microsoft.
3. Download the EcoSync code (green **Code** button on GitHub → **Download ZIP**),
   unzip it, and in VS Code choose **File → Open Folder...** and pick the folder.
4. Right-click `index.html` and choose **Show Preview**, then open the address
   it shows (it starts with `http://127.0.0.1:`) in Chrome.

✅ The same "Hello, EcoSync!" page opens, and `tests/tests.html` shows 5 green tests.

(Double-clicking `index.html` is not enough: the offline helper and the tests
only work when a small web server like Live Preview sends the files.)

---

## Look inside the code

On the GitHub page, open these files and read the comments
(lines starting with `//` in JavaScript, `/* */` in CSS, `<!-- -->` in HTML):

1. `index.html`: the words on the page.
2. `css/earth.css`: the 10 colours and their short names.
3. `js/app.js`: fills in the Stage 0 checks.
4. `service-worker.js`: the offline helper. Find the `FILES` list.

**Try it (on a copy, not on main):** in `css/earth.css`, change `--soil` to
another colour. What changes on the page? Which test turns red? Why?

## If something goes wrong

| Problem | Fix |
|---|---|
| The link says "404" | GitHub Pages is not turned on yet, or the change is still publishing. Wait 2 minutes |
| A check line has a red ✖ | Read its message. "Please use Chrome" means the browser cannot work offline |
| Offline reload shows "No internet" | Open the page once **with** Wi-Fi first, so the copy can be saved |
| A test is red | Click it to see which check failed, and tell the coach |
