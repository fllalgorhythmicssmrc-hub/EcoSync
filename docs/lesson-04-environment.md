# Lesson 4: Recording soil, terrain and weather

**Goal:** record what the land and the weather were like on survey day.

**Features:** B1 (save the form), B2 (check values make sense),
B3 (notes and ground photos).

---

## Big ideas first

- **Drop-down lists** keep answers spelled the same way every time
  ("loamy", never "Loamy soil" or "lomy"). That matters when we compare
  surveys later.
- **Validation** means checking a value can be true before saving it.
  Humidity is a percentage, so 150% is impossible. EcoSync says what is
  wrong and does not save until it is fixed.
- **Autosave.** Every time a box changes, EcoSync checks and saves the whole
  form. "✔ Saved" appears under the form.
- **Ground photos** are close-ups taken standing on the plot (soil, plants).
  They are kept apart from drone photos, because they cannot be used for
  measuring positions.

## Allowed ranges

| Box | Smallest | Biggest |
|---|---|---|
| Temperature | -30 °C | 60 °C |
| Rainfall | 0 mm | 1000 mm |
| Humidity | 0 % | 100 % |
| Survey area | 0 m² | 1,000,000 m² |

These live in `NUMBERS` at the top of `js/logic/environment-rules.js`.

## Hands-on test (the Stage 4 test)

1. Open a survey → **3. Environment**.
2. Choose terrain, soil, moisture and topography. Type temperature 29,
   rainfall 0, humidity 45. ✅ "✔ Saved" appears.
3. Change humidity to **150**. ✅ "Humidity must be between 0 and 100 %."
   Change it back to 45. ✅ Saved again.
4. Add 2 ground photos. ✅ They appear under **Ground photos**, and the
   **Photos** tab still shows only the drone photos.
5. If marker O has no GPS yet but a photo has GPS, a button offers to use it.
6. Quit Chrome, open the survey again. ✅ Every value is still there.
7. Run the automatic tests. ✅ 0 failed.
