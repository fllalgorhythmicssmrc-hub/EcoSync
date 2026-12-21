# EcoSync 🌱

EcoSync is a web app made by our FLL team. It links our **drone** and our
**Seedbot** robot:

1. The drone takes photos of the ground from above.
2. EcoSync helps us find bare (barren) land in those photos.
3. EcoSync gives Seedbot the exact spots to plant seeds.

It runs in a web browser on our laptops and works **without internet**.

## Quick start (MacBook)

First time only: follow [docs/lesson-00-setup.md](docs/lesson-00-setup.md).

Every time after that, open Terminal and type:

```
cd ~/Desktop/ecosync
source .venv/bin/activate
python3 run.py
```

Then open **http://127.0.0.1:5050** in your browser.
Press **Control + C** in Terminal to stop the app.

## Run the automatic tests

```
python3 -m pytest
```

## Where things are

| File or folder | Its job |
|---|---|
| `run.py` | Starts the app |
| `config.py` | Settings (port number, data folder) |
| `ecosync/` | The Python code. Each file will have one job |
| `templates/` | The HTML pages |
| `static/` | Styles (`css`), browser scripts (`js`) and saved libraries (`lib`) |
| `tests/` | Automatic checks, one file per stage or module |
| `docs/` | Lessons for the team |
| `data/` | Made when the app first runs. Photos and the database live here. Not saved in GitHub |

## Build stages

| Stage | What we build | Status |
|---|---|---|
| 0 | Set up and "Hello EcoSync" page | Built, waiting for approval |
| 1 | Database, sites and surveys | |
| 2 | Photo upload and reading photo information | |
| 3 | Photo checks | |
| 4 | Environment form | |
| 5 | Ground markers, grid and world map | |
| 6 | Zones, vegetation percentage and species | |
| 7 | Targets in cm | |
| 8 | Export and Seedbot route | |
| 9 | Dashboard, history, reports, moving surveys | |
| 10 | Full offline test on a real plot | |
