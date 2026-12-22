# Lesson 7: Targets in cm

**Goal:** mark the spots where Seedbot should plant, give each one an x and y
in cm, and decide which ones to approve.

**Features:** C4 (add, name, move, delete points), C5 (x and y in cm from
marker O), D5 (coordinates of chosen points), E1–E4 (table, IDs, approve or
reject, inside the boundary).

---

## Big ideas first

- A **target** is one planting spot. It is saved as **x** (cm to the right of
  marker O) and **y** (cm straight ahead). Those are the numbers Seedbot needs.
- **Targets only go in degraded zones.** Clicking anywhere else gives a
  message. This stops us planting on a path or on top of existing plants.
- **IDs never repeat.** The site remembers the next number
  (`nextTargetNumber`). Deleting S01-T005 does not free "T005": the next one
  is T006. That way an old export never gets mixed up with a new one.
- **The robot needs a promise.** A target can only be approved if it is
  inside the boundary, inside the plot, and in a degraded zone. If you drag
  an approved target outside, it turns red with "!" and goes back to
  "waiting".
- **Colours:** ochre = waiting, moss green ✔ = approved, clay ✖ = rejected,
  red ! = has a problem.
- Rejected targets are kept (not deleted), so the history shows what was
  decided. They are left out of the Seedbot file.

## Hands-on test (the Stage 7 test)

Use the survey from Lesson 6, with a degraded zone in the right half.

1. On the **Map** tab click **📍 Add target**, then click 4 spots in the
   degraded zone. ✅ Dots S01-T001 to S01-T004 appear. Click once in the
   green zone. ✅ A message says targets go in degraded zones only.
2. Click **Add target** again to switch it off. Click a dot. ✅ The panel
   shows its x and y in cm.
3. **The 50 cm test:** tape a marker 50 cm to the right of O on the real
   plot, photograph it, and put a target on it. ✅ x = 50, y = 0 (within 2 cm).
4. Drag one dot outside the boundary. ✅ It turns red with "!" and the
   panel says "Outside the survey boundary". The Approve button is greyed out.
5. Open **6. Targets**. ✅ The table has one row per target and a counter
   like "3 of 4 approved". Reject one. ✅ It stays in the table as rejected.
6. Delete a target, then add a new one. ✅ The new ID is the next number,
   not the deleted one.
