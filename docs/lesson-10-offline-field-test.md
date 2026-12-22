# Lesson 10: The full offline test on a real plot

**Goal:** prove that EcoSync works from start to finish in the field, with
no internet, used by someone who did not build it.

**The Stage 10 test:** a classmate does a whole survey and route with Wi-Fi
off. Nothing new is built in this stage. We test, write down what goes wrong,
and fix it.

---

## Roles

| Role | Job |
|---|---|
| **Tester** | A classmate who did *not* build EcoSync. Only they touch the laptop. |
| **Recorder** | Writes the time, what the tester did and anything that went wrong. |
| **Helper** | Answers questions *only* if the tester is stuck for 2 minutes. Each answer = a note for the recorder. |
| **Robot team** | Puts Seedbot on the mat and measures where seeds land. |

## Before the day (with internet)

- [ ] Open https://fllalgorhythmicssmrc-hub.github.io/EcoSync/ in **Chrome** on the test laptop.
- [ ] Open **Help**. All app checks are ✔, including "offline copy".
- [ ] Run **tests/tests.html**. Every test passes.
- [ ] Make the site **S01** with the plot size 100 × 50 cm. If you can, type the
      GPS of marker O and the compass direction from O to Y.
- [ ] Charge the drone, the laptop and the SPIKE hub.
- [ ] Pack: 4 markers (O, X, Y, 4), a tape measure, a set square or 3-4-5 string,
      sticky tape, a pen, this checklist.

## On the plot

1. [ ] Tape **O**, then **X** 100 cm to the right, then **Y** 50 cm straight
       ahead of O. Check the corner is square (30, 40, 50 cm triangle).
2. [ ] Tape marker **4** somewhere inside the plot. Measure its x and y with
       the tape and write them down: x = ____ cm, y = ____ cm.
3. [ ] Fly the E88 straight above the plot. Take 3 or more photos where all
       4 markers are clearly visible.
4. [ ] Take 2 ground photos with a phone (close-ups of plants or bare soil).
5. [ ] Copy the photos from the SkyDrone Pro app to the laptop.

## The offline survey (Wi-Fi OFF from here)

Turn Wi-Fi off on the laptop (Control Centre → Wi-Fi). Reload EcoSync.
Recorder: write the start time ______.

| # | Step | Expected | ✔ / ✖ | Notes |
|---|---|---|---|---|
| 1 | Dashboard → S01 → **New survey** | Survey V00x made, Photos tab opens | | |
| 2 | Add the drone photos | Each photo shows; any problem has a badge | | |
| 3 | **Environment**: fill in soil, terrain, weather; add the 2 ground photos | "✔ Saved" | | |
| 4 | **Calibrate**: click O, X, Y; type 100 and 50 | Saved | | |
| 5 | 4th marker check with the taped x and y | "Passed (within 2 cm)" | | |
| 6 | **Map**: grid shows. World map is grey (that is OK offline) | Grid lines every 10 cm | | |
| 7 | Draw the boundary around the plot | About 0.50 m² | | |
| 8 | Draw at least one vegetated and one degraded zone | Percentages update | | |
| 9 | Add 2 species to a zone | They show in the list | | |
| 10 | Add 3 targets in degraded zones | S01-T00x dots | | |
| 11 | Drag one target outside the boundary, then back | Turns red, then normal | | |
| 12 | **Targets**: approve 3 | "3 of 3 approved" | | |
| 13 | **Export**: download JSON and CSV, copy the SPIKE route | Files in Downloads | | |
| 14 | **Overview**: slide before/after | Zones appear | | |
| 15 | **Report** → Save as PDF | A PDF in Downloads | | |
| 16 | **Save survey file** | S01-V00x.ecosync in Downloads | | |

Recorder: write the end time ______. How long did it take? ______

## Seedbot on the mat

1. [ ] Put Seedbot on marker O, facing marker Y.
2. [ ] Build the route from the copied SPIKE text and run it.
3. [ ] For each target, measure the distance from where the seed landed to
       the target: T00_ ____ cm, T00_ ____ cm, T00_ ____ cm.
4. [ ] ✅ Pass if every one is **within 5 cm**.

If Seedbot misses: check the wheel setting (17.6 cm per rotation for the
56 mm wheel), the gyro turns, and where the seed dropper sits on the robot,
before changing EcoSync.

## Back at school (Wi-Fi on)

- [ ] Import the .ecosync file on a second laptop. Everything is there.
- [ ] Open **History**. If there is an earlier survey, compare the % bare.
- [ ] As a team, read the recorder's notes. For each problem, decide:
      fix now, fix later, or not a problem. Write them as GitHub issues.

## What counts as a pass

- Steps 1–16 all ✔ with Wi-Fi off.
- The 4th marker is within 2 cm.
- Seedbot lands within 5 cm of each target.
- The tester needed the helper no more than 3 times.
