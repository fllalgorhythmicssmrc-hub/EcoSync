> **Approved copy.** This is a copy of the Claude Doc
> [EcoSync – App Requirements](https://claude.ai/artifact/KtSCcc5vEjtCo4oghD8tyA),
> approved by Girish on 21 December 2026. If the two differ, the newest approved version wins.
>
> Decisions made at approval:
> - The code file list lives only in [design.md](design.md). The "Folders and files" list below is replaced by it.
> - Use Chrome (or Edge) on the MacBooks, as explained in [design.md](design.md).
>
> Diagrams from the doc are not included in this copy; see the doc link above.

# EcoSync – App Requirements (Draft v0.1)

Dec 21, 2026 · @Girish

## About this document

This is a draft list of what the EcoSync app must do, what tools we will build it with, and how the code will be organised. Nothing here is final until Girish approves it.

It is written for a Grade 6 FLL team. Each feature has a short “How we test it” line, so the team can check every part as it is built.

Key words used in this document:

| Word | What it means |
| --- | --- |
| Site | A piece of land we survey again and again (for example, “School back field”) |
| Survey | One visit to a site on one date, with its photos and notes |
| Metadata | Hidden information saved inside a photo, such as GPS position, time and height |
| Zone | An area we draw on the map and label, such as “barren” or “vegetated” |
| Target | One exact point where Seedbot should plant seeds |
| GPS coordinates | Latitude and longitude, the position on Earth |
| Local coordinates | Distance in centimetres to the right (x) and straight ahead (y) of the origin marker, where Seedbot starts |
| Export | Saving the approved targets into a file that Seedbot can read |

## Goal and scope

EcoSync is the link between the drone and Seedbot. The drone takes photos, EcoSync helps people find barren land in them, and EcoSync gives Seedbot a file of exact points to plant.

It runs in a web browser on a normal laptop and keeps working with no internet after the first visit.

**Inside the app (Version 1):**

- Load drone photos and read any time, GPS or height saved inside them.
- Record soil, terrain and weather for each survey.
- Show the photos and the survey area on a map.
- Let people draw and label barren and vegetated zones by hand.
- Turn chosen points into GPS and local coordinates.
- Let people approve targets, then export them as CSV or JSON.
- Keep a history of every survey so the same site can be compared later.

**Later (Version 2):**

- Automatic detection of barren land from photo colours.
- Help with identifying plant species from photos.

**Outside the app:**

- Flying the drone.
- Programming, steering or driving Seedbot. EcoSync only makes the file Seedbot reads.

## Team equipment and what it changes

The team’s drone has no GPS, so Version 1 measures positions in centimetres using markers placed on the ground. Seedbot is a LEGO SPIKE Prime robot, so EcoSync also gives a step-by-step route of turns and moves that the team can copy into SPIKE blocks.

| Item | Team’s answer | What it changes in EcoSync |
| --- | --- | --- |
| Laptop | MacBook Air | EcoSync opens in Chrome or Safari from a link. Nothing to install. |
| Drone | E88 foldable mini drone (toy, dual camera, Wi-Fi FPV, altitude hold) | Seller listings name only altitude hold and a gyro, not GPS ([Banggood listing](https://www.banggood.com/LSRC-E88-PRO-or-LS-E525-Mini-WiFi-FPV-with-4K-720P-HD-Dual-Camera-Altitude-Hold-Mode-Foldable-RC-Drone-Quadcopter-RTF-p-1982648.html)). Photos upload to the SkyDrone Pro phone app and are downloaded from there. They likely have no GPS or height inside. Positions are found with ground markers instead (see “Finding positions on the photo”). |
| Camera direction | Points straight down | A photo works like a map from above, so one simple scale (pixels to cm) is enough. |
| Drone range | About 20 to 30 m for the Wi-Fi camera, per the same listing | The test plot is 1 m by 0.5 m, well inside this range. |
| Seedbot | LEGO SPIKE Prime robot, built only from SPIKE Prime kit parts (still being built) | Targets are given in cm (x, y) plus a route: turn left or right by so many degrees, then move so many cm. |
| Coding experience | New to coding languages | The app is written in JavaScript. Each build stage comes with a short plain-English lesson, and every code file has simple comments. |
| Plant species | A sample record wanted for Version 1 | Students pick species from a list for each zone. A sample is in “Plant species record”. |
| Sharing surveys | Should be transferable | A survey can be exported as one file and imported on another laptop (F8). |

Two honest limits: the photo quality of this drone is unknown (listings disagree), and a SPIKE robot can slip on loose soil. The robot also takes up a good part of a 1 m by 0.5 m plot, so its seed dropper position matters (see Open questions).

## Features

There are six feature groups, A to F. Each row is one thing the app must do and one simple test that proves it works. Codes like A1 let the team tick off each item as it is built.

### A. Photo and data input

| Code | The app must | How we test it |
| --- | --- | --- |
| A1 | Upload one photo or many at once | Drag 10 photos in. All 10 appear in the list. |
| A2 | Accept JPG, JPEG, PNG and TIFF | Upload one of each type. All four show a preview. A .txt file is refused with a clear message. |
| A3 | Read GPS position, date and time, and height from the photo metadata when the photo has them | Upload an E88 photo and a phone photo. The app shows what each one contains, and says clearly when GPS is missing. |
| A4 | Let people type in or fix missing information | Upload a photo with no GPS. The app asks for it, and the typed value is saved. |
| A5 | Group photos by site and date | Upload photos from two dates. They appear under two separate surveys. |
| A6 | Flag duplicate photos | Upload the same photo twice. The second is marked “Duplicate”. |
| A7 | Flag broken (corrupted) photos | Upload a damaged file. It is marked “Cannot open” and nothing crashes. |
| A8 | Flag poor-quality photos (too dark, too bright, blurry or very small) | Upload a very dark photo. It is marked “Too dark”. |

### B. Terrain and environment details

Each survey has a form with these fields. Choices are given as drop-down lists so they are quick to fill in and always spelled the same way.

| Field | How it is entered |
| --- | --- |
| Location | GPS from photos, or typed by hand |
| Survey area | Square metres (the app can also work this out from the drawn boundary) |
| Terrain type | Grassland, forest, farmland, rocky, urban, other |
| Soil type | Sandy, clay, loamy, silty, unknown |
| Soil moisture | Dry, moist, waterlogged, unknown |
| Topography | Flat, sloping, uneven |
| Existing vegetation | Free text notes |
| Weather | Temperature (°C), rainfall (mm), humidity (%) |
| Survey purpose | Monitoring, restoration, investigation |
| Extra notes and ground photos | Text plus photos taken on the ground (optional) |

| Code | The app must | How we test it |
| --- | --- | --- |
| B1 | Save all the fields above for each survey | Fill the form, close the app, reopen it. Everything is still there. |
| B2 | Check that values make sense | Type a humidity of 150%. The app says it must be between 0 and 100. |
| B3 | Attach extra notes and ground photos | Add 2 ground photos. They show on the survey page, separate from drone photos. |

### C. Map

| Code | The app must | How we test it |
| --- | --- | --- |
| C1 | Show each photo on a local grid in cm, and on a world map that zooms in to the site’s GPS position (map pictures need internet) | Open a calibrated photo. The grid lines up with the ground markers. |
| C2 | Work offline using the grid, with no map pictures needed | Turn off Wi-Fi. The grid, photo and points still show. |
| C3 | Let people draw the survey boundary | Draw a shape. The app shows its area in square metres. |
| C4 | Let people add, label, move and delete target points | Add a point, rename it, drag it, delete it. Each change is saved. |
| C5 | Give every point local x and y in cm from the origin marker | A marker taped 50 cm to the right of the origin shows x = 50, y = 0 (within 2 cm). |
| C6 | Link photos and notes to zones | Click a zone. The photos and notes inside it are listed. |
| C7 | Calibrate a photo from 3 ground markers: origin, a marker along x, a marker along y | Click the 3 markers and type their real distances. A 4th marker, measured with a tape, comes out within 2 cm. |

### D. Barren land identification (manual in Version 1)

| Code | The app must | How we test it |
| --- | --- | --- |
| D1 | Let people draw zones and label them: vegetated, naturally barren, or degraded | Draw one zone of each. Each shows in its own colour with its label. |
| D2 | Work out the percentage of vegetated and bare land | Boundary of 1,000 m² with a 250 m² barren zone shows “25% bare”. |
| D3 | Highlight zones of interest on the photo view as well as the map | Open a photo inside a degraded zone. The zone outline is shown. |
| D4 | Let people edit or remove any zone | Change a zone’s label. The percentages update straight away. |
| D5 | Give the coordinates of the chosen points | Click a point inside a degraded zone. Its x and y in cm are shown. |
| D6 | Keep “naturally barren” (rock, path, water) separate from “degraded” land | Only degraded zones can hold planting targets. |
| D7 | Record plant species seen in each zone from a pick-list, with rough cover and native or invasive | Add 3 species to a zone. They appear in the zone panel and in the report. |

The analysis part is a separate, swappable module. In Version 2 an automatic “greenness” check can be added without changing the rest of the app.

### E. Targets and Seedbot export

| Code | The app must | How we test it |
| --- | --- | --- |
| E1 | List all targets in a table | Add 5 targets. The table shows 5 rows. |
| E2 | Give each target a unique ID | IDs look like S01-T001, S01-T002 and never repeat, even after deleting one. |
| E3 | Let people approve, reject or edit each target | Reject one target. It is left out of the export. |
| E4 | Check every target is inside the survey boundary | Drag a target outside the boundary. It turns red and cannot be approved. |
| E5 | Export approved targets as CSV and JSON | Open the CSV in a spreadsheet. Columns and numbers are correct. |
| E6 | Use one fixed, documented file format for Seedbot | The exported file matches the format in “Seedbot export format” below. |
| E7 | Turn the targets into a Seedbot route: turn and move steps, shown as SPIKE Prime blocks | The sample route below matches the app’s output. On a test mat, the robot stops within 5 cm of each target. |

### F. Dashboard and history

| Code | The app must | How we test it |
| --- | --- | --- |
| F1 | Create, edit, save and delete sites and surveys | Delete a test survey. The app asks “Are you sure?” first. |
| F2 | Show photos, environment details and the map for each survey | Open a survey. All three are on one page. |
| F3 | Show a photo before and after processing side by side | Open a photo with zones. A slider compares the two. |
| F4 | Keep a history of surveys and analysis | Two surveys of one site appear on a timeline. |
| F5 | Count targets that are selected, approved and exported | The dashboard numbers match the targets table. |
| F6 | Make a survey report to download or print | Click “Report”. A page opens that can be saved as PDF. |
| F7 | Compare repeat surveys of the same site | Pick two dates. The app shows the change in percentage of bare land. |
| F8 | Export a whole survey (data and photos) as one file, and import it on another laptop | Export on laptop 1, import on laptop 2. Every photo, zone and target is there. |

## Quality rules (non-functional requirements)

These rules are about how well the app works, not what it does.

| Rule | What it means for EcoSync | How we test it |
| --- | --- | --- |
| Web-based | Opens from a GitHub Pages link in Chrome, Safari, Edge or Firefox | Open it in two different browsers. Both work. |
| Offline | Everything except map pictures works with no internet | Turn off Wi-Fi and run a full survey from upload to export. |
| Local storage | Photos and records stay in the browser on that laptop and are never uploaded | Close the browser, turn off Wi-Fi, reopen the app. Every survey is still there. |
| Easy to use | A Grade 6 student can finish a survey without help | Give a classmate the app and a task. Time them and note where they get stuck. |
| Modular | Analysis, export and maps are separate code files with clear jobs | Swap the analysis module for a test one. The rest still works. |
| Reliable | Bad input gives a friendly message, not a crash | Feed it wrong numbers, missing GPS and broken files. |
| Portable | Runs on an ordinary laptop with no special graphics card | Run it on the oldest laptop the team has. |
| Low cost | Only free, open-source tools | Every tool in the stack list below has a free licence. |

## Technology stack

EcoSync is a web app that runs entirely inside the browser and is hosted free on GitHub Pages. Anyone, including judges, can open it from a link with nothing to install, and after the first visit it keeps working without internet. Girish chose this on 21 December 2026.

| Part | Tool | Why we chose it |
| --- | --- | --- |
| Languages | HTML, CSS and plain JavaScript | The languages every browser understands. No build tools or frameworks to learn |
| Hosting | GitHub Pages | Free. Gives the app a web link, and updates when the team saves new code to GitHub |
| Storage | IndexedDB (built into the browser), used through the Dexie library | Can hold records and whole photos. Data stays on that laptop |
| Offline | A service worker and a web app manifest (a “progressive web app”) | Saves all the app’s files after the first visit. The app can be installed like a normal Mac app |
| Photo information | exifr | Reads GPS, time and height from JPG, PNG and TIFF, when they are there |
| TIFF photos | UTIF.js | Chrome cannot show TIFF photos on its own |
| Duplicate check | Web Crypto (built into the browser) | Makes a “fingerprint” of each photo, so copies are spotted |
| Map | Leaflet with the free Leaflet-Geoman drawing plug-in | Shows OpenStreetMap map pictures when online, and a plain cm grid when offline |
| Survey transfer | JSZip | Packs a survey’s data and photos into one file |
| Reports | A printable web page | The browser’s “Save as PDF” makes the file |
| Testing | A test page (tests.html) that runs in the browser | Each check shows a green tick or a red cross. Nothing to install |
| Code storage | Git and a new GitHub repository | Saves every version, so mistakes can be undone |

All libraries are free and open-source, and copies are kept inside the project so nothing is loaded from other websites.

**Where the data lives.** Surveys and photos are saved in the browser on each laptop, not on GitHub. Clearing the browser’s history and site data deletes them, so the team exports surveys regularly as a backup (F8). The app asks the browser to keep its data permanently. Chrome is the safest choice; Safari can remove saved website data that has not been used for a while, unless the app is added to the Dock.

**Things to know about GitHub Pages.** On a free GitHub account the repository must be public, so anyone can see the code. The survey data is never uploaded, so it stays private. Changes the team saves take a minute or two to appear on the live link.

**Other option considered.** A Python + Flask app on each laptop was approved first. It was replaced because it needs Python installed on every laptop and cannot be opened from a link.

## Code structure

The code is split into small files, and each file has one job. If something breaks, the team knows which file to look in, and each file can be tested on its own.

*Diagram: Drone photos go in on the left, a Seedbot file comes out on the right (How EcoSync's parts fit together)*

The top row is the path a survey takes. Shaded boxes are what people bring in; the highlighted box is what Seedbot receives. The “Map + zones” step uses a swappable analysis module, so automatic detection can replace hand drawing in Version 2.

### Folders and files

```text
ecosync/                  The GitHub repository; GitHub Pages serves it as the app
  index.html              The one page that opens the app
  manifest.json           App name, icon and colours, so it can be installed
  service-worker.js       Saves all app files so it works offline
  css/
    earth.css             Earthy colours and styles
  js/
    app.js                Starts the app and switches between screens
    storage.js            Saves and loads everything in IndexedDB
    sites.js              Sites and surveys: create, edit, delete, list
    photos.js             Upload, read metadata, find duplicates and bad photos
    environment.js        The terrain, soil and weather form and its checks
    calibration.js        Ground markers: turns a click on a photo into x, y in cm
    coordinates.js        Area, inside-boundary check, GPS conversion
    zones.js              Drawn zones, labels and vegetation percentages
    species.js            Plant species pick-list and records per zone
    targets.js            Target IDs, approve and reject, validation
    route.js              Turns targets into Seedbot turn-and-move steps
    export.js             Writes the Seedbot CSV and JSON files
    transfer.js           Packs a survey into one file and unpacks it on another laptop
    reports.js            Builds the printable survey report
    analysis/
      base.js             The "plug" every analysis method must fit
      manual.js           Version 1: zones drawn by people
      greenness.js        Version 2 (later): automatic colour check
    screens/              One small file per screen (dashboard.js, map.js ...)
  lib/                    Saved copies of Leaflet, Geoman, Dexie, exifr, UTIF, JSZip
  tests/
    tests.html            Open it in the browser to run every check
    test-route.js         One test file per module
  docs/                   Team lessons and the Seedbot format guide
```

There is no data folder: surveys and photos are kept in the browser’s storage on each laptop.

### What the app stores in the browser

| Table | One row is | Main columns |
| --- | --- | --- |
| sites | A piece of land we return to | name, origin latitude and longitude, boundary shape |
| surveys | One visit on one date | site, date, purpose, terrain, soil, moisture, topography, weather, notes |
| photos | One uploaded photo | survey, file name, latitude, longitude, altitude, time taken, quality flags, fingerprint for duplicates |
| zones | One drawn area | survey, shape, label (vegetated, naturally barren, degraded), area in m² |
| targets | One planting point | ID, survey, zone, latitude, longitude, x, y, status, notes |
| exports | One file sent to Seedbot | date, file name, number of targets |

Sites and surveys are separate so the same land can be surveyed many times and compared.

### Finding positions on the photo

The E88 saves no position, so every point is measured from 3 markers placed on the ground before the flight. Paper plates or coloured cones work well.

1. **Origin marker (O):** where Seedbot starts. This is x = 0, y = 0.
2. **X marker:** straight to the right of O, measured with a tape. For the test plot this is 100 cm.
3. **Y marker:** straight ahead of O. For the test plot this is 50 cm. Check the corner is square with a 3-4-5 triangle: 30 cm along one side, 40 cm along the other, and 50 cm across.

The drone hovers above the plot and takes one photo that shows all 3 markers. In the app, the student clicks the 3 markers and types the two tape distances.

For any point clicked after that, the app asks: “How far along the O-to-X line, and how far along the O-to-Y line, is this point?” It then multiplies by the tape distances to give x and y in cm. This still works if the photo is slightly turned.

The team also records the GPS of marker O with a phone’s map app and types it in. The app uses it to show the site on the world map, zoomed in, and to turn every x, y into latitude and longitude for the history records:

```latex
\text{lat} = \text{lat}_0 + \frac{y}{m_{\text{lat}}} \qquad \text{lon} = \text{lon}_0 + \frac{x}{m_{\text{lon}}}
```

Here x and y are in metres, m\_lat is about 111,000 metres per degree, and m\_lon is that number multiplied by cos(lat₀). A phone’s GPS is usually only accurate to a few metres, bigger than the whole plot. So the world map shows where the site is, and the calibrated photo shows where each target is.

### Seedbot export format

This is a proposed format. All distances are in centimetres, because SPIKE Prime move blocks use cm.

JSON file:

```json
{
  "format": "ecosync-targets",
  "format_version": "1.1",
  "site": "School test plot",
  "survey_date": "2026-12-20",
  "units": "cm",
  "plot": { "width_x": 100, "length_y": 50 },
  "robot_start": { "x": 0, "y": 0, "facing": "towards the Y marker" },
  "origin_gps": { "lat": null, "lon": null },
  "targets": [
    { "id": "S01-T001", "x": 30, "y": 20, "zone": "degraded" },
    { "id": "S01-T002", "x": 70, "y": 20, "zone": "degraded" },
    { "id": "S01-T003", "x": 70, "y": 40, "zone": "degraded" }
  ],
  "route": [
    { "step": 1, "target": "S01-T001", "turn_deg": 56,  "move_cm": 36, "action": "drop_seed" },
    { "step": 2, "target": "S01-T002", "turn_deg": 34,  "move_cm": 40, "action": "drop_seed" },
    { "step": 3, "target": "S01-T003", "turn_deg": -90, "move_cm": 20, "action": "drop_seed" }
  ]
}
```

In turn\_deg, a positive number means turn right and a negative number means turn left. The same targets as CSV:

```csv
id,x_cm,y_cm,zone,turn_deg,move_cm
S01-T001,30,20,degraded,56,36
S01-T002,70,20,degraded,34,40
S01-T003,70,40,degraded,-90,20
```

Only approved targets inside the boundary are exported.

### Seedbot route for SPIKE Prime

Seedbot starts on marker O, facing the Y marker. For each target the app works out two numbers: how much to turn, and how far to drive. It also puts the targets in an order that keeps the trip short.

| Step | Go to (x, y in cm) | Turn | Then move forward | Then |
| --- | --- | --- | --- | --- |
| 1 | S01-T001 (30, 20) | Right 56° | 36 cm | Drop seed |
| 2 | S01-T002 (70, 20) | Right 34° | 40 cm | Drop seed |
| 3 | S01-T003 (70, 40) | Left 90° | 20 cm | Drop seed |

How step 1 is worked out: the target is 30 cm right and 20 cm ahead. The distance is the square root of (30 × 30 + 20 × 20), which is about 36 cm. The turn is the angle whose tangent is 30 ÷ 20, which is about 56°. After that the robot faces 56° right, and step 2 needs it to face 90° right, so it turns another 34°.

The app also shows the route as SPIKE word blocks for the team to copy:

```text
when program starts
  set movement motors to A + B
  set movement speed to 30 %
  set 1 motor rotation to 17.6 cm moved     (56 mm wheel; measure yours)

  Step 1 - S01-T001
  turn right (56)                           (My Block, see below)
  move forward for 36 cm
  run motor C for 1 rotation                (seed dropper)

  Step 2 - S01-T002
  turn right (34)
  move forward for 40 cm
  run motor C for 1 rotation

  Step 3 - S01-T003
  turn left (90)
  move forward for 20 cm
  run motor C for 1 rotation

My Block "turn right (degrees)" uses the hub's gyro:
  set yaw angle to 0
  start moving, turning right on the spot
  wait until yaw angle >= degrees
  stop moving
```

Block wording differs slightly between SPIKE app versions, so the team should match these to the blocks in their own app. The motor ports (A, B, C) and the seed dropper are guesses until the team confirms how Seedbot is built.

### Plant species record (sample)

In Version 1, students record species by hand from a pick-list. The list starts with common local plants and the team can add more. Version 2 can suggest species automatically.

| Zone | Species (common name) | Scientific name | Native or invasive | Rough cover | Notes |
| --- | --- | --- | --- | --- | --- |
| Z1 vegetated | Neem | Azadirachta indica | Native | 10% | 2 young trees |
| Z1 vegetated | Doob grass | Cynodon dactylon | Native | 60% | Short, patchy |
| Z2 degraded | Lantana | Lantana camara | Invasive | 15% | Remove before planting |
| Z2 degraded | Congress grass | Parthenium hysterophorus | Invasive | 5% | Wear gloves, can cause skin rash |

In the database and exports, each record looks like this:

```json
{ "zone": "Z2", "common_name": "Lantana", "scientific_name": "Lantana camara",
  "status": "invasive", "cover_percent": 15, "photo": "IMG_0042.jpg",
  "recorded_by": "Team member initials", "confidence": "sure" }
```

The confidence field (sure, maybe, unknown) teaches good science: students say how certain they are.

## Look and feel

The app uses earthy colours taken from soil, leaves, clay and sand. It should feel calm and natural, with big clear buttons and one main task per screen.

### Colour palette

| Name | Hex code | Used for |
| --- | --- | --- |
| Paper | #FAF6EE | Page background |
| Sand | #E8DCC4 | Cards and panels |
| Soil brown | #5C4033 | Top bar and headings |
| Charcoal | #2B2622 | Main text |
| Forest green | #3E5C3A | Main buttons, vegetated zones |
| Moss | #7A8B4F | Approved targets, success messages |
| Ochre | #C9A227 | Waiting for review, warnings |
| Clay red | #A0442C | Degraded zones, rejected targets, errors |
| Stone grey | #9A9188 | Naturally barren zones |
| River blue | #5F8597 | Water and soil moisture |

Colour is never the only signal. Every status also has a word and an icon, so colour-blind users can use the app too. Text colours will be checked for enough contrast.

### Main screens

1. **Dashboard:** all sites as cards, with counts of surveys and targets, and a big “New survey” button.
2. **New survey:** four short steps with a progress bar: Site, Photos, Environment, Review.
3. **Photos:** a grid of thumbnails with coloured flags (missing GPS, duplicate, too dark) and a “Fix” button on each.
4. **Map:** the main workspace. A toolbar with Draw boundary, Draw zone, Add target, Undo. Photos appear as pins.
5. **Targets:** a table with Approve and Reject buttons on each row, and a counter such as “8 of 12 approved”. Should show the spaces on the map.
6. **Export:** choose CSV or JSON, see a preview, then save the file.
7. **History:** a timeline of surveys for a site, and a “Compare two dates” view.
8. **Report:** a clean printable page with the map, photos, details and targets.

### Rules that keep it easy to use

- Plain words on buttons: “Add photos”, not “Ingest”.
- Every screen has a small “What is this?” help note.
- Undo is always available on the map.
- The app asks before deleting anything.
- Error messages say what went wrong and how to fix it.
- Buttons are big enough for a touchscreen laptop.
- Work is saved automatically.

## Build plan

The app is built in 10 small stages. Each stage ends with something the team can open and test, and Girish approves it before the next stage starts.

| Stage | What we build | Features | How we know it is done |
| --- | --- | --- | --- |
| 0 | Set up: a new GitHub repository, GitHub Pages, offline files and an earthy “Hello EcoSync” page | — | The page opens from its link, then again with Wi-Fi off |
| 1 | Database, sites and surveys | F1 | Create, edit and delete a survey; it survives a restart |
| 2 | Photo upload and metadata reading | A1–A5 | An E88 photo loads, and the app reports what it contains |
| 3 | Photo checks | A6–A8 | Duplicate, broken and dark test photos are all flagged |
| 4 | Environment form | B1–B3 | Wrong values are caught; saved values reload |
| 5 | Marker calibration, grid and world map | C1–C3, C7 | A 4th taped marker comes out within 2 cm; the map zooms to the typed GPS |
| 6 | Zones, vegetation percentage and species | D1–D4, D6, D7, C6 | The 1,000 m² / 250 m² test shows 25% bare |
| 7 | Targets in cm | C4, C5, D5, E1–E4 | The 50 cm marker test gives x = 50; outside targets turn red |
| 8 | Export and Seedbot route | E5–E7 | The sample route matches; Seedbot reaches each target within 5 cm on a mat |
| 9 | Dashboard, history, compare, reports, survey transfer | F2–F8 | A survey moved to a second laptop is complete; report prints |
| 10 | Full offline test on a real plot | All | A classmate does a whole survey and route with Wi-Fi off |

Version 2 (after this plan): automatic greenness detection as a new analysis module, and help with plant species.

Each stage also adds automatic tests in the tests folder, so later stages cannot quietly break earlier ones.

## Open questions

These answers are needed before the requirements are final.

- [x] Laptops: MacBook Air.
- [x] Technology: browser-only JavaScript app on GitHub Pages (changed from Python + Flask on 21 December 2026).
- [x] Drone: E88 foldable mini drone, camera pointing straight down; photos come from the SkyDrone Pro app.
- [x] Seedbot: LEGO SPIKE Prime, built only from kit parts, still being built.
- [x] Plot size: 1 m by 0.5 m for the first real test.
- [x] Map: show a world map that zooms to the site’s GPS.
- [x] Plant species: a hand-recorded sample for Version 1.
- [x] Coding experience: new to Python, which is OK.
- [x] Sharing: surveys should be transferable.
- [ ] **Drone photos:** Can the team send one or two real E88 photos downloaded from SkyDrone Pro? This confirms the photo size and whether any information is saved inside.
- [ ] **Seedbot build:** When the robot is built, which ports drive the wheels and the seed dropper, and what size are the wheels?
- [ ] **Seed dropper position:** Is the dropper right between the wheels (where the robot turns)? If it sits in front or behind, the app must add that gap to every move, or the seeds land in the wrong spot.
- [ ] **Robot size:** Seedbot is placed on the plot after the drone survey, on marker O, facing the Y marker. (Answered by Girish.)
