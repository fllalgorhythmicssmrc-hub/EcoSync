# Lesson 9: Overview, history, reports and moving surveys

**Goal:** see a whole survey on one page, watch a site change over time,
print a report, and move a survey to another laptop.

**Features:** F1 (create, edit, delete with "Are you sure?"), F2 (one page
per survey), F3 (before and after slider), F4 (history), F5 (target counts),
F6 (report), F7 (compare dates), F8 (survey file).

---

## Big ideas first

- **Overview** (`#/survey/<id>`): photos, environment, land cover and targets
  on one page. "Edit details" moved to its own button.
- **Before and after:** two pictures on top of each other. The slider cuts
  the top one (with zones and targets drawn on it) so you see the plain photo
  on the right and the "after" on the left. This uses the CSS `clip-path`.
- **History** (top bar): every survey of a site, oldest first, with a green
  and clay bar. **Compare two dates** subtracts: later % bare − earlier % bare.
  Negative means less bare land: the restoration is working.
  "Percentage points" means we subtract percentages (40% → 30% is
  10 percentage points down).
- **Dashboard counts:** each site card shows targets selected, approved and
  exported, added up over all its surveys.
- **Report:** a clean page. Click "Print or save as PDF" and choose
  "Save as PDF" in Chrome's print box.
- **Survey file (.ecosync):** a zip file. Inside is `survey.json` (all the
  records) and a `photos/` folder with the original photos. Every record has
  a long random ID, so the other laptop knows if it already has the survey and
  asks: **Keep both** (a copy with new IDs and the next survey code) or
  **Replace**.

## Hands-on test (the Stage 9 test)

1. Open a survey. ✅ The Overview shows photos, environment and the map
   summary together. Drag the slider. ✅ Zones appear and disappear.
2. Click **🖨 Report**, then **Print or save as PDF**. ✅ A clean page without
   the top bar. Save it as a PDF.
3. Make a second survey of the same site, draw its boundary and zones.
   Click **History** in the top bar. ✅ Both surveys on the timeline; compare
   shows the change in % bare.
4. Check a dashboard card. ✅ The target numbers match the Targets table.
5. **Two laptops:** on laptop 1 click **⬇ Save survey file**. Copy the
   `.ecosync` file (AirDrop or a USB stick). On laptop 2 click
   **⬆ Import survey file** on the dashboard. ✅ Every photo, zone, species
   and target is there.
6. Import the same file again. ✅ It asks "Keep both" or "Replace".

**Known limits:** "Keep both" copies keep the same target IDs (S01-T001...)
as the original, because they are the same spots on the ground. If a site on
laptop 2 already uses the same site code for a *different* site, the imported
site gets the next free code, but its targets keep their old IDs.
