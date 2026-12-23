# Lesson 6: Zones, vegetation percentage and plant species

**Goal:** colour the plot by what is there (plants, natural bare ground,
damaged ground), see the percentages, and record which plants grow where.

**Features:** C6 (photos and notes per area), D1–D4 (zones, colours,
percentages, change a label), D6 (degraded = where we plant), D7 (species).

---

## Big ideas first

- A **zone** is a shape you draw on the photo map, with one of 3 labels:

  | Label | Colour | Meaning |
  |---|---|---|
  | vegetated | green | already has plants |
  | naturally barren | sand | bare on purpose: a rock, a path, a pond edge. Do not plant. |
  | degraded | clay red | bare land that *should* have plants. **Seedbot plants here.** |

- **Area of a shape** uses the *shoelace formula* (`areaCm2` in
  `js/logic/geometry.js`): go round the corners, multiply criss-cross, add,
  halve. It works for any shape with straight sides.
- **Percentages:** % bare = (naturally barren area + degraded area) ÷
  boundary area × 100. The bit nobody labelled is shown as "Not labelled", so
  you can see what is left to do. (We assume zones do not overlap. If they
  do, the overlap is counted twice.)
- **Why do people draw the zones, not the computer?** Spotting plants from
  colour alone gets fooled by shadows and green paint. In Version 1 humans
  decide. Version 2 could suggest zones from the photo.
- **Species** come from a pick-list of 12 common plants (8 native, 4
  invasive), or "Other" to type your own. Invasive plants get a ⚠ so the
  team knows to remove them, not protect them. The list is a sample: check
  it with your science teacher and change `PICK_LIST` in
  `js/logic/species.js` for your area.

## Hands-on test (the Stage 6 test)

Use the survey from Lesson 5 (calibrated, with the 1 m × 0.5 m boundary).

1. Choose **vegetated** next to "Draw zone", click **Draw zone**, and draw
   the left half of the plot. ✅ It turns green; "Vegetated: 50%".
2. Choose **degraded** and draw the bottom right quarter.
   ✅ "Bare: 25% (degraded 25%)", "Not labelled: 25%".
3. In the zone details, change its label to **naturally barren**.
   ✅ Still 25% bare, but degraded is now 0%. Click **Undo**: back to degraded.
4. Add 3 species to the degraded zone: Lantana, Congress grass and one typed
   with "Other". ✅ Lantana shows "⚠ invasive" and its scientific name.
5. Tick a photo under "Photos of this zone" and type a note. Reload the page.
   ✅ Everything is still there.

**Maths check (automatic test):** a 1,000 m² boundary with a 250 m² degraded
zone must show **25% bare**.
