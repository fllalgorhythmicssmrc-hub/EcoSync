# Lesson 5: Ground markers, the cm grid and the world map

**Goal:** turn any point on a drone photo into x and y in centimetres,
draw the survey boundary, and see the site on a world map.

**Features:** C1 (grid and world map), C2 (works offline), C3 (boundary and
its area), C7 (calibrate with 3 markers).

---

## Big ideas first

- **Why markers?** Our drone has no GPS, and even phone GPS is only good to
  a few metres. Our plot is 1 m × 0.5 m! So we put 3 markers on the ground
  and measure from them with a tape:
  - **O** where Seedbot starts (x = 0, y = 0)
  - **X** 100 cm to the right of O
  - **Y** 50 cm straight ahead of O (check the corner is square with a
    3-4-5 triangle: 30 cm, 40 cm, 50 cm)
- **Calibration** means teaching EcoSync where O, X and Y are on the photo.
  For any other point P, EcoSync asks: "how far along the O-to-X line, and
  how far along the O-to-Y line, is P?" If P is half way to X, then
  x = 0.5 × 100 cm = 50 cm. This still works when the photo is turned.
  (The maths solves two equations with two unknowns; see `pixelToCm` in
  `js/logic/calibration.js`.)
- **The 4th marker** is our proof. We put a 4th marker somewhere, measure it
  with the tape, and click it. If EcoSync agrees with the tape within 2 cm,
  we can trust the calibration.
- **Everything is saved in cm, not in photo pixels.** So the boundary and
  zones still make sense if we use a different photo later.
- **The world map** uses map pictures from OpenStreetMap, which need the
  internet. With Wi-Fi off it is grey, but the photo map and grid still work.
  If you type the compass direction from O to Y on the site, the plot is
  turned the right way on the world map.

## Hands-on test (the Stage 5 test)

Use `tests/photos/plot-markers.jpg` first (it has markers O, X, Y and 4),
then a real drone photo of the test plot.

1. Add the photo in **Photos**, then open **4. Calibrate**.
2. Click the centres of **O**, **X** and **Y** (the buttons show which is next).
3. Tape distances: O to X = **100**, O to Y = **50**.
4. In "Check with a 4th marker", type x = **70**, y = **30**, then click
   step 4 and click marker **4**.
   ✅ "Passed (within 2 cm)". Click **Save calibration**.
5. Open **5. Map**. ✅ The photo has a grid every 10 cm, numbered along x and y.
6. Move the pointer onto marker 4. ✅ The readout says about x = 70, y = 30.
7. Click **Draw boundary**, click the 4 corners of the plot, then click the
   first corner again. ✅ The panel says **0.50 m²**.
8. Try **Move corners**, then **Undo**. ✅ The boundary goes back.
9. If the site has GPS for marker O, the world map zooms to it.
10. Turn Wi-Fi off and reload. ✅ The grid, photo and boundary still show.

**On the real plot:** a marker taped 50 cm to the right of O must show
x = 50, y = 0 (within 2 cm).
