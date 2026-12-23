# EcoSync 🌱

EcoSync is a web app made by our FLL team. It links our **drone** and our
**Seedbot** robot:

1. The drone takes photos of the ground from above.
2. EcoSync helps us find bare (barren) land in those photos.
3. EcoSync gives Seedbot the exact spots to plant seeds.

It runs inside the web browser, opens from a link, and keeps working
**without internet** after the first visit. Nothing to install.

- **Open the app:** https://fllalgorhythmicssmrc-hub.github.io/ecosync/ (after GitHub Pages is turned on)
- **Run the tests:** add `tests/tests.html` to the end of that link
- **Use Chrome** (or Edge). Safari can delete saved surveys after 7 days.

## Documents

- [What the app must do (requirements)](docs/requirements.md)
- [How the app is built (design)](docs/design.md)
- [Lesson 0: open, install and test EcoSync](docs/lesson-00-setup.md)
- [Lesson 1: sites, surveys and the browser's database](docs/lesson-01-sites-and-surveys.md)
- [Lesson 2: adding drone photos and reading their hidden information](docs/lesson-02-photos.md)
- [Lesson 3: photo checks](docs/lesson-03-photo-checks.md)
- [Lesson 4: the environment form](docs/lesson-04-environment.md)
- [Lesson 5: ground markers, the cm grid and the world map](docs/lesson-05-markers-and-maps.md)
- [Lesson 6: zones, vegetation percentage and plant species](docs/lesson-06-zones-and-species.md)
- [Lesson 7: targets in cm](docs/lesson-07-targets.md)
- [Lesson 8: the Seedbot file and the SPIKE route](docs/lesson-08-export-and-route.md)
- [Lesson 9: overview, history, reports and moving surveys](docs/lesson-09-history-and-reports.md)
- [Lesson 10: the full offline test on a real plot](docs/lesson-10-offline-field-test.md)

## Where things are

| File or folder | Its job |
|---|---|
| `index.html` | The one page the browser opens |
| `manifest.json` | Name, icon and colours, so Chrome can install EcoSync like an app |
| `service-worker.js` | Saves a copy of the app inside the browser, for offline use |
| `css/earth.css` | The 10 earthy colours |
| `css/app.css` | Layout, cards and buttons |
| `js/app.js` | Starts the app and switches between screens |
| `js/storage.js` | Saves and loads records in the browser's database |
| `js/logic/` | The rules and maths. No screen code, so it is easy to test |
| `js/screens/` | One file per screen: draws it and reacts to clicks |
| `icons/` | The app icon |
| `lib/` | Free libraries we use (saved here so they work offline) |
| `tests/` | Automatic checks. Open `tests/tests.html`. Sample photos are in `tests/photos/` |
| `docs/` | Requirements, design and one lesson per stage |

The full file plan for later stages is in [docs/design.md](docs/design.md).

## Build stages

| Stage | What we build | Status |
|---|---|---|
| 0 | Set up, offline copy and "Hello EcoSync" page | ✔ Done |
| 1 | Database, sites and surveys | ✔ Done |
| 2 | Photo upload and reading photo information | ✔ Done |
| 3 | Photo checks | Built, waiting for approval |
| 4 | Environment form | Built, waiting for approval |
| 5 | Ground markers, grid and world map | Built, waiting for approval |
| 6 | Zones, vegetation percentage and species | Built, waiting for approval |
| 7 | Targets in cm | Built, waiting for approval |
| 8 | Export and Seedbot route | Built, waiting for approval |
| 9 | Dashboard, history, reports, moving surveys | Built, waiting for approval |
| 10 | Full offline test on a real plot | Checklist ready; needs the real plot |
