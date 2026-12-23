# Lesson 3: Spotting bad photos

**Goal:** EcoSync warns us about photos we should not trust.

**Features:** A6 (duplicates), A7 (broken files), A8 (poor quality).

---

## Big ideas first

- **A flag is a warning, not a "no".** Flagged photos are kept. People decide
  whether to delete them or fly again.
- **Fingerprint.** EcoSync makes a 64-character code from every byte of a file
  (called SHA-256). The same file always gives the same code, even if it
  is renamed. If a new photo's code matches one already in the survey, it is
  a **Duplicate**.
- **Brightness** is the average of all pixels, from 0 (black) to 255 (white).
  Below 45 is **Too dark**; above 215 is **Too bright**.
- **Sharpness.** For each pixel, EcoSync compares it with its 4 neighbours.
  In a sharp photo, neighbours differ a lot at every edge (leaves, stones).
  In a blurry photo, they hardly differ. Below 40 is **Blurry**.
- **Too small** means the shorter side has fewer than 400 pixels.
- **Cannot open** means the file is damaged. It is kept so you can see it
  happened, and nothing crashes.

All the limits are in one place: `LIMITS` at the top of
`js/logic/photo-checks.js`. If real E88 photos get flagged when they look fine
(or the other way round), the team can change a number and test again.

## Hands-on test (the Stage 3 test)

Use the sample photos from `tests/photos/`. In a new survey's **Photos** tab:

1. Add `no-info.jpg`, then add `no-info.jpg` again.
   ✅ The second card says **✖ Duplicate of no-info.jpg**.
2. Add `broken.jpg`. ✅ **✖ Cannot open**, and the app keeps working.
3. Add `too-dark.jpg`, `too-bright.jpg`, `blurry.jpg` and `tiny.jpg`.
   ✅ Each one is flagged with the right word and a tip.
4. Add a real E88 photo. ✅ Write down its flags. Does it look right?
5. **Help → Run the automatic tests.** ✅ 0 failed.

## Look inside the code

- `measure` in `photo-checks.js` works out brightness and sharpness.
- `flags` turns the numbers into words.
- In `photos.js`, `addOne` now keeps broken files instead of refusing them.

**Experiment:** open Developer Tools → Console on the Photos tab and type
`EcoSync.photoChecks.LIMITS`. What would happen if `darkBelow` were 100?
