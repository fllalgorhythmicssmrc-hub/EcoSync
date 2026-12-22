# Lesson 8: The Seedbot file and the SPIKE route

**Goal:** turn the approved targets into a file for Seedbot, and into
turn-and-move steps the team can build in the SPIKE Prime app.

**Features:** E5 (CSV and JSON), E6 (one fixed file format), E7 (route as
SPIKE blocks).

---

## Big ideas first

- **Only approved targets inside the boundary are exported.** The Export tab
  shows 🔒 until at least one target is approved.
- **One format, written down.** The file format is in `docs/requirements.md`
  ("Seedbot export format", version 1.1). The JSON and CSV are made from the
  same list at the same moment, so they always agree.
- **How a turn and a move are worked out** (`js/logic/route.js`):
  Seedbot starts on O facing Y. To reach a target that is 30 cm right and
  20 cm ahead:
  - move = √(30² + 20²) = 36.06 → **36 cm** (Pythagoras)
  - turn = the angle whose tangent is 30 ÷ 20 = 56.3° → **right 56°**
    (`Math.atan2(dx, dy)` in JavaScript)
  - The next turn is measured from the way Seedbot is facing *now*.
  - Right is a positive number, left is negative, and EcoSync always picks
    the short way round (never more than 180°).
- **The order:** EcoSync goes to the nearest target first, then the nearest
  one from there, and so on ("nearest neighbour"). It keeps the trip short,
  though not always the very shortest.
- **Rounding:** the file has whole cm and whole degrees, because that is what
  we type into SPIKE. EcoSync remembers the rounded turns, so errors don't add up.

## Hands-on test (the Stage 8 test)

1. Approve some targets on the Targets tab, then open **7. Export**.
   ✅ A table of steps and a small route drawing.
2. Click **Download …csv** and open it in Numbers or Excel.
   ✅ Columns: id, x_cm, y_cm, zone, turn_deg, move_cm.
3. **Sample route check (automatic test):** targets at (30, 20), (70, 20)
   and (70, 40) give: right 56 → 36 cm, right 34 → 40 cm, left 90 → 20 cm.
   This matches the table in the requirements.
4. Click **📋 Copy** and paste the route into a note. Build the blocks in SPIKE.
5. **On a test mat:** put Seedbot on O facing Y, run the program, and
   measure where it stops. ✅ Within 5 cm of each target. If it is off, check
   the wheel size (17.6 cm per rotation is for the 56 mm wheel) and the gyro
   turn My Blocks before changing anything in EcoSync.

**Known gap:** the seed dropper may not be at the robot's centre. If it is,
say, 10 cm in front, the seed lands 10 cm past the target. We will measure
Seedbot and decide how to correct this once it is built.
