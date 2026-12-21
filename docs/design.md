> **Approved copy.** This is a copy of the Claude Doc
> [EcoSync design document](https://claude.ai/artifact/MMbEtde4WeioGsAcSa85tj),
> approved by Girish on 21 December 2026. If the two differ, the newest approved version wins.
>
> Decisions made at approval:
> - Browser: Chrome (or Edge) on the MacBooks.
> - The code file list lives only in this document.
> - VS Code is OK on the laptops: the team tests with its free Live Preview extension before publishing.
> - "S01" in target IDs is the site code (the site where seeds are dropped). T001 counts up across all surveys of that site.
>
> Diagrams from the doc are not included in this copy; see the doc link above.

# EcoSync design document

Dec 21, 2026 · @Girish

## About this document

This is a draft. It explains **how** EcoSync is built. The [requirements document](https://claude.ai/artifact/KtSCcc5vEjtCo4oghD8tyA) explains **what** EcoSync must do. Nothing here is final until Girish approves it.

Think of it like building a house. The requirements are the list of rooms the family wants. This design is the floor plan: where each room goes, how the pipes connect, and what colour the walls are.

Feature codes such as A1 or E7 point back to the requirements document, so you can check that every feature has a place in the design.

**Stack:** EcoSync is a web app that runs only in the browser and is hosted on GitHub Pages. Girish chose this on 21 December 2026, in place of the earlier Python + Flask plan.

## The big picture

EcoSync sits between the drone and Seedbot. The team brings in photos, marker distances and field notes; EcoSync turns them into an approved list of planting points and a route Seedbot can follow. Every survey is kept, so the same plot can be checked again later.

*Diagram: A survey flows from drone photos to a Seedbot route (how a survey moves through EcoSync · 3 inputs, 6 steps, 1 output)*

The 6 steps match the survey tabs described under “Screens and how you move between them”. Steps 3 to 5 are done by people in Version 1; in Version 2 an automatic check can suggest zones in step 3.

## Screens and how you move between them

EcoSync has 9 screens. A top bar is always visible with four links: **Dashboard**, **Current survey**, **History** and **Help**. Inside a survey, a row of tabs shows the steps in order, so a student always knows where they are and what comes next.

| Screen | What you see | Main buttons | Features |
| --- | --- | --- | --- |
| Dashboard | One card per site, with its number of surveys and targets | New site, New survey, Import survey | F1, F5 |
| New survey | 4 steps with a progress bar: Site, Photos, Environment, Review | Next, Back | F1, A5 |
| Photos | Thumbnails with flags such as “No GPS”, “Duplicate”, “Too dark” | Add photos, Fix | A1 to A8 |
| Environment | The soil, terrain and weather form, with drop-down lists | Save | B1 to B3 |
| Calibrate | One photo; click the O, X and Y markers, type the tape distances | Check with 4th marker | C7 |
| Map | The photo on a cm grid, plus a world map when online | Draw boundary, Draw zone, Add target, Undo | C1 to C6, D1 to D7 |
| Targets | A table of targets with a counter such as “8 of 12 approved” | Approve, Reject, Show on map | E1 to E4 |
| Export | A preview of the Seedbot file and the SPIKE route | Save CSV, Save JSON, Copy route | E5 to E7 |
| History | A timeline of surveys for one site | Compare two dates, Report, Export survey | F2 to F8 |

A normal survey goes through the screens in this order:

1. **Dashboard** → pick a site or make a new one.
2. **New survey** → give the date and purpose.
3. **Photos** → add drone photos and fix any flags.
4. **Environment** → fill in soil, terrain and weather.
5. **Calibrate** → click the 3 ground markers on one photo.
6. **Map** → draw the boundary, draw zones, add species, add targets.
7. **Targets** → approve or reject each target.
8. **Export** → save the Seedbot file and copy the route into SPIKE.

The student can jump back to any earlier tab. Each tab shows a small tick when its step is complete, and the Export tab stays locked until at least one target is approved.

**Layout rules for every screen:** one main task per screen, the main button in the bottom right, a “What is this?” help note in the top right, and work saved automatically after every change.

## Look and feel

EcoSync uses the 10 earthy colours from the requirements document. Each colour gets a short name in the code, so if the team changes a colour, they change it in one place and the whole app updates.

| Colour | Hex | Name in the code | Used for | Text on it |
| --- | --- | --- | --- | --- |
| Paper | #FAF6EE | `--paper` | Page background | Charcoal |
| Sand | #E8DCC4 | `--sand` | Cards and panels | Charcoal |
| Soil brown | #5C4033 | `--soil` | Top bar, headings | White |
| Charcoal | #2B2622 | `--ink` | Main text | (it is the text) |
| Forest green | #3E5C3A | `--forest` | Main buttons, vegetated zones | White |
| Moss | #7A8B4F | `--moss` | Approved targets, success | None: shapes and icons only |
| Ochre | #C9A227 | `--ochre` | Waiting for review, warnings | Charcoal |
| Clay red | #A0442C | `--clay` | Degraded zones, rejected targets, errors | White |
| Stone grey | #9A9188 | `--stone` | Naturally barren zones | Charcoal |
| River blue | #5F8597 | `--river` | Water, soil moisture | None: shapes and icons only |

Every text pairing above was checked against the web’s readability rule (a contrast of at least 4.5 to 1). Charcoal on Paper scores about 14, and White on Forest about 7.5. Moss and River blue score under 4 with both white and charcoal text, so they are used only for map shapes, dots and icons, never behind words.

**Map colours.** Zones are filled with their colour at 35% see-through, so the photo still shows underneath, with a solid outline. Vegetated zones are Forest, degraded zones are Clay, naturally barren zones are Stone. Targets are round dots: Ochre while waiting, Moss when approved, Clay with a cross when rejected.

**Text and buttons.** The app uses the laptop’s own system font, so nothing has to be downloaded. Body text is 16 px; buttons are at least 44 px tall with rounded corners. Every status has a word and an icon as well as a colour, for example “✓ Approved”, so colour-blind users are not left out.

## What EcoSync stores

EcoSync keeps its information as **records**, like index cards in a box. There are 9 kinds of record. Each card has a fixed list of boxes to fill in, and some cards point to other cards, the way a survey card says which site it belongs to.

The records fit together like a family tree:

- **Site** (a piece of land, such as “School test plot”)
  - **Survey** (one visit on one date), which holds:
    - **Photos** (drone photos and ground photos)
    - **Environment** (soil, terrain, weather: one per survey)
    - **Calibration** (the 3 markers on one photo: one per survey)
    - **Zones**, each with its **Species** records
    - **Targets** (planting points)
    - **Exports** (each time a Seedbot file was saved)

| Record | One record is | Main boxes to fill in |
| --- | --- | --- |
| Site | A piece of land we return to | code (S01), name, GPS of marker O, plot width and depth in cm |
| Survey | One visit on one date | code (V001), site, date, purpose, who surveyed, status (in progress or finished) |
| Photo | One uploaded picture | survey, kind (drone or ground), file name, size in pixels, time taken, GPS and height if present, quality flags, fingerprint |
| Environment | The form for one survey | terrain, soil, moisture, topography, temperature °C, rainfall mm, humidity %, vegetation notes |
| Calibration | How one photo maps to cm | photo, pixel position of markers O, X and Y, tape distance to X and to Y in cm |
| Zone | One drawn area | survey, label (vegetated, naturally barren, degraded), shape as a list of x, y points in cm, area in m² |
| Species | One plant seen in a zone | zone, common name, scientific name, native or invasive, cover %, confidence (sure, maybe, unknown), recorded by |
| Target | One planting point | ID (S01-T001), survey, zone, x and y in cm, latitude and longitude if known, status (waiting, approved, rejected), notes |
| Export | One saved Seedbot file | survey, date and time, format (CSV or JSON), number of targets |

**Three design choices worth knowing:**

1. **Shapes are stored in cm, not in photo pixels.** A zone drawn on the photo is turned into cm straight away using the calibration. That way, a different photo of the same plot can still show the same zones.
2. **Every record also has a long hidden ID**, such as `7f3c9a2e-…`. The short codes (S01, V001, T001) are for people. The long ID stops two laptops from clashing when a survey is moved from one to another (F8).
3. **Nothing is ever really deleted from history.** A rejected target stays in the record with the status “rejected”. Only deleting a whole survey removes things, and the app asks first.

## Files EcoSync reads and writes

EcoSync reads 1 kind of file and writes 4. Every file EcoSync writes starts with a `format` name and a `format_version` number, so a future version of the app can tell old files from new ones.

| File | Direction | Example name | What is inside |
| --- | --- | --- | --- |
| Drone or ground photo | In | IMG\_0042.jpg | A JPG, PNG or TIFF picture, maybe with time, GPS and height inside |
| Seedbot targets, JSON | Out | S01-V001-seedbot.json | Targets and route, for computers |
| Seedbot targets, CSV | Out | S01-V001-seedbot.csv | The same targets and route, for spreadsheets |
| SPIKE route | Out (copy) | (copied as text) | The route as SPIKE word blocks to rebuild by hand |
| Survey transfer file | Out and in | S01-V001.ecosync | One whole survey, to move to another laptop |

### Seedbot file rules

The Seedbot format is the one in the requirements document, version 1.1. The design adds these rules so the numbers are always the same, whoever makes the file:

1. **Units are whole centimetres and whole degrees.** The app works with decimals inside, and rounds to the nearest whole number only when it writes the file. SPIKE move blocks take cm, and a SPIKE robot can’t be more exact than about 1 cm anyway.
2. **x is to the right of marker O, y is straight ahead.** Both are 0 or more, and never bigger than the plot (100 cm by 50 cm for the test plot).
3. **turn\_deg is between -180 and 180.** A positive number means turn right, a negative number means turn left. The app always picks the shorter way round.
4. **The route starts at marker O, facing the Y marker**, and visits targets in the saved order. Each step is: turn, move forward, drop seed.
5. **Only approved targets inside the boundary are written.** If none are approved, the Export button stays locked.
6. **The JSON file and the CSV file are made from the same list in one go**, so they can never disagree.

Worked example, the same as in the requirements: target S01-T001 is 30 cm right and 20 cm ahead. The move is √(30×30 + 20×20) = 36.06, written as 36. The turn is the angle whose tangent is 30 ÷ 20, which is 56.3°, written as 56.

### Survey transfer file

A `.ecosync` file is a zip folder with a new name. Inside it:

```text
S01-V001.ecosync
  survey.json        all records for this survey: site, survey, environment,
                     calibration, zones, species, targets, exports
  photos/            every drone and ground photo, as the original files
```

`survey.json` begins with `"format": "ecosync-survey"` and `"format_version": "1.0"`. When a file is imported, the app uses the long hidden IDs to check whether that survey is already on the laptop. If it is, the app asks: “Keep both, or replace the old one?”

## Tech stack

EcoSync is a web app that runs entirely inside the browser. GitHub Pages hosts its files for free, so anyone opens it from a link with nothing to install. There is no server program: all the thinking happens in the browser on the student’s laptop, and all data stays on that laptop.

| Part | Tool | What it does for EcoSync | Licence |
| --- | --- | --- | --- |
| Hosting | [GitHub Pages](https://pages.github.com/) | Serves the app’s files from the repository at a web address | Free |
| Language | JavaScript, HTML, CSS | The three languages every browser understands | Free |
| Storage | IndexedDB, through [Dexie](https://dexie.org/) | The browser’s built-in database; Dexie makes it simple to save and find records | Apache 2.0 |
| Photo info | [exifr](https://github.com/MikeKovarik/exifr) | Reads time, GPS and height from JPG, PNG and TIFF photos | MIT |
| TIFF pictures | [UTIF.js](https://github.com/photopea/UTIF.js) | Chrome and Edge can’t show TIFF photos on their own; this turns them into pictures they can show | MIT |
| Map | [Leaflet](https://leafletjs.com/) + [Leaflet-Geoman](https://github.com/geoman-io/leaflet-geoman) | Shows the photo on a cm grid, the world map when online, and lets people draw shapes | BSD and MIT |
| Survey transfer | [JSZip](https://stuk.github.io/jszip/) | Packs a survey and its photos into one `.ecosync` file and unpacks it | MIT |
| Offline mode | Service worker (built into browsers) | Keeps a copy of the app so it opens without Wi-Fi | Free |
| Testing | [QUnit](https://qunitjs.com/) | Runs automatic checks on a test page in the browser | MIT |
| Code storage | Git and the EcoSync GitHub repository | Saves every version; publishing to `main` updates the live app | Free |

**No build tools.** The library files are saved inside the repository in a `lib/` folder, not loaded from other websites. The code the team writes is exactly the code the browser runs. This keeps things easy to explain, and it is also what lets the app work offline.

**Browser.** Use **Chrome or Edge** on the MacBooks. Safari can wipe a website’s saved data after 7 days of Safari use without visiting that site ([WebKit storage policy](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/)), which could delete surveys. Whatever the browser, the team exports each finished survey as a backup.

**What changed from the Python plan.** JavaScript replaces Python and Flask, IndexedDB replaces SQLite, exifr and UTIF.js replace Pillow, and QUnit replaces pytest. Stage 0 has to be redone as a GitHub Pages page; the build plan’s later stages stay the same.

**Honest limits.** Data lives in one browser on one laptop, so clearing the browser’s history and site data deletes it unless surveys were exported. Very large TIFF photos may be slow to open in the browser. Browsers limit how much each site can store, but the limit is usually a large share of the free disk space, far more than a few hundred drone photos need.

## Code files and their jobs

The code is split into small files with one job each, in three layers. A layer only talks to the layer below it, like floors in a building.

| Layer | Folder | Its job | Can it touch the screen? | Can it touch the database? |
| --- | --- | --- | --- | --- |
| Screens | `js/screens/` | Draws a screen and reacts to clicks | Yes | No: it asks the logic layer |
| Logic | `js/logic/` | Does the maths and the rules | No | Only through `storage.js` |
| Storage | `js/storage.js` | Saves and loads records in IndexedDB | No | Yes |

Keeping the maths away from the screen is the most important rule in this design. A logic file takes numbers in and gives numbers out, so a test can check it in a split second without clicking anything. For example, the test for `route.js` gives it the point (30, 20) and checks that the answer is “turn right 56, move 36”.

```text
ecosync/                     the GitHub repository
  index.html                 the one page the browser opens
  manifest.json              name, icon and colours for installing the app
  service-worker.js          keeps a copy of the app for offline use
  css/
    earth.css                the 10 earthy colours (see Look and feel)
    app.css                  layout, buttons, cards, tables
  js/
    app.js                   starts the app and switches between screens
    storage.js               saves and loads records (Dexie + IndexedDB)
    screens/
      dashboard.js           site cards and counts               F1, F5
      new-survey.js          the 4-step wizard                    F1, A5
      photos.js              thumbnails, flags and Fix buttons    A1-A8
      environment.js         soil, terrain and weather form       B1-B3
      calibrate.js           click the 3 markers                  C7
      map.js                 grid, world map, drawing tools       C1-C6, D1-D7
      targets.js             approve and reject table             E1-E4
      export.js              file preview and SPIKE route         E5-E7
      history.js             timeline, compare, report            F2-F8
    logic/
      photo-info.js          reads time, GPS and height (exifr)   A3
      photo-checks.js        duplicate, broken, dark, blurry      A6-A8
      environment-rules.js   checks the form values make sense    B2
      calibration.js         turns a click on a photo into x, y cm C5, C7
      geometry.js            area, inside-the-boundary check      C3, D2, E4
      gps.js                 x, y in cm to latitude and longitude C1
      zones.js               labels and vegetation percentages    D1-D6
      species.js             the plant pick-list                  D7
      targets.js             target IDs and approval rules        E1-E4
      route.js               turn and move steps for Seedbot      E7
      seedbot-file.js        writes the JSON and CSV              E5, E6
      transfer.js            packs and unpacks .ecosync files     F8
      analysis/
        manual.js            Version 1: zones drawn by people
        greenness.js         Version 2 (later): automatic colour check
  lib/                       library files, saved here for offline use
  tests/
    tests.html               open this page to run every test (QUnit)
    test-*.js                one test file per logic file
  docs/
    lesson-00-*.md           one short lesson per build stage
```

**The analysis plug.** `manual.js` and the later `greenness.js` both give the same kind of answer: a list of zones with labels. The map screen doesn’t care which one made the list. That is how Version 2 can add automatic detection without changing the rest of the app.

## Working without Wi-Fi

EcoSync needs the internet only once per laptop: the first time it is opened. After that, everything works offline except the world-map pictures.

**How it works.** On the first visit, a small helper script called a **service worker** saves a copy of every app file (pages, code, colours, library files) inside the browser. Next time, the browser opens that saved copy, Wi-Fi or not. The team can also click **Install** in Chrome’s address bar, so EcoSync opens from the Dock like a normal app.

| Part of the app | Wi-Fi on | Wi-Fi off |
| --- | --- | --- |
| Opening the app | Works | Works, after the first visit |
| Photos, form, calibration, zones, targets | Works | Works |
| Cm grid with photo and points | Works | Works |
| World map pictures (OpenStreetMap) | Works | Grey: only areas seen before may show |
| Seedbot export and SPIKE route | Works | Works |
| Survey transfer file | Works | Works |
| Getting a new version of EcoSync | Updates on next open | Waits until Wi-Fi is back |

**Updates.** When the team publishes a new version to GitHub, each laptop gets it the next time it opens EcoSync with Wi-Fi. A small banner says “A new version is ready. Reload?”, so nobody loses work in the middle of a survey. Saved surveys are kept across updates.

**Keeping data safe.** The app asks the browser to keep its data permanently (a feature called persistent storage). The History screen also shows the date of the last export for each survey, and shows an Ochre warning if a finished survey has never been exported.

**How we test it.** Open the app once with Wi-Fi, turn Wi-Fi off, close the browser, reopen EcoSync and run a whole survey from photos to Seedbot file. This is the Stage 10 test in the build plan.

## How each part is tested

Every stage is tested in two ways before Girish approves it.

1. **Automatic tests.** Each logic file has a test file. Opening `tests/tests.html` runs all of them and shows a green or red line for each check. Tests from earlier stages keep running, so a new stage can’t quietly break an old one.
2. **Hands-on test.** A team member follows the “How we test it” line from the requirements document on the live GitHub Pages link, and writes down what happened.

The automatic tests use known answers that a student can check with a calculator or a tape measure: the 36 cm and 56° route step, the 25% bare land example, and a 4th marker that must come out within 2 cm.

## Open questions

- **Testing on the laptop before publishing.** Browsers won’t run this kind of code by double-clicking `index.html`; it needs a small local web server. The simplest choice is the free Live Preview extension in VS Code. Is VS Code OK for the team?
- **What “S01” means in target IDs.** This design reads it as the site code, with T001 counting up across all surveys of that site, so IDs never repeat. Is that right?
- **Seed dropper position and wheel size.** Still open from the requirements; they change the move distances.
- **One file list, not two.** The requirements document also lists files, as one flat js folder. This design splits them into screens and logic so the maths can be tested on its own. The file list should live here only, with the requirements document pointing to it.
