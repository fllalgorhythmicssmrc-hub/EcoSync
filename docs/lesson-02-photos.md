# Lesson 2: Adding drone photos and reading their hidden information

**Goal:** add drone photos to a survey, see what information is hidden
inside them, and type in what is missing.

**Features:** A1 (many photos at once), A2 (JPG, JPEG, PNG, TIFF),
A3 (read time, GPS, height), A4 (type in missing information),
A5 (photos grouped by date).

**Time:** about 25 minutes.

---

## Big ideas first

- **Metadata** (also called **EXIF**) is hidden information saved inside a
  photo file: when it was taken, where (GPS latitude and longitude), the
  camera, and sometimes the drone's height. You can't see it in the picture,
  but a program can read it.
- **Not every camera saves it.** Phones usually save the time and GPS. Our
  E88 toy drone has no GPS, so its photos will probably have **no GPS and
  no height**, and maybe no time. That is fine: EcoSync shows a ⚠ for each
  missing value, and you type it in with **Fix**.
- **GPS altitude is not drone height.** GPS altitude means "metres above the
  sea". Our school might be 500 m above the sea while the drone flies 3 m
  above the ground. EcoSync only uses **height above the ground**.
- **A survey is one date.** If a photo was taken on a different day from
  its survey, EcoSync flags it and offers to move it to the survey for that
  day (and makes that survey if it does not exist yet).
- **Libraries we added:** `exifr` reads the hidden information. `UTIF`
  opens TIFF photos, because Chrome cannot show TIFF by itself. Both are
  free and saved in `lib/`, so they work offline.

## The new files

| File | Layer | Its job |
|---|---|---|
| `js/logic/photo-info.js` | Logic | Reads time, GPS and height; makes the small grid pictures |
| `js/logic/photos.js` | Logic | Adds photos to a survey, checks typed values, moves photos by date |
| `js/screens/photos.js` | Screen | The Photos tab: drop zone, photo cards, Fix and Delete |

Photos are saved in a new database drawer called `photos`. The original
file is kept exactly as it was, plus a small copy for the grid.

**Also new:** a survey now has a row of tabs (Details, Photos, ...). The
grey tabs are the steps we build in later stages.

**Renamed:** the plot's "depth" is now called **length** (O to the Y marker).
Sites saved in Stage 1 are updated by themselves the first time Stage 2
opens. Look for `version(2)` in `js/storage.js` to see how.

---

## Hands-on test (the Stage 2 test)

You need: the sample photos in the repository folder `tests/photos/`
(download them from GitHub), and if possible one or two **real E88 photos**
downloaded from the SkyDrone Pro app.

### 1. A new survey goes straight to Photos

Open a site, click **＋ New survey**, fill it in, and save.

✅ The **2. Photos** tab opens.

### 2. Add many photos at once (A1, A2)

Drag all 6 files from `tests/photos/` onto the dashed box (or click
**Add photos** and select them all).

✅ "5 photos added".
✅ A red box says **notes.txt was not added**, because it is not a photo.
✅ The TIFF photo (`sample.tif`) shows a picture.

### 3. Read the hidden information (A3)

Look at the card for `with-gps.jpg`.

✅ 🕒 **2026-12-20 10:30** and 📍 **18.5204, 73.8567**, and ⚠ No height.

Look at `no-info.jpg`.

✅ ⚠ No time, ⚠ No GPS, ⚠ No height.

**Now try a real E88 photo.** Write down what EcoSync finds. This answers
one of our open questions: does the E88 save anything at all?

### 4. Type in missing information (A4)

1. Click **Fix** on `no-info.jpg`. Type only the latitude and click **Save**.

   ✅ "Type both latitude and longitude, or leave both empty."

2. Also type the longitude, a height of 3 m and a time. Save.

   ✅ The card shows the values with **(typed)**, so we always know which
   values came from the photo and which were typed by a person.

### 5. Photos from another day (A5)

The survey's date is the day you chose. `other-date.jpg` was taken on
2026-12-18, so its card shows ⚠ **Taken on 2026-12-18**.

Click **Move to the 2026-12-18 survey**.

✅ The photo leaves this survey. Go back to the site: there is now a
survey for 2026-12-18 with 1 photo.

### 6. Restart and offline

Quit Chrome, open EcoSync again, turn Wi-Fi off. ✅ The photos are still there.

### 7. Run the automatic tests

**Help → Run the automatic tests.** ✅ **29 tests, 0 failed.**

---

## Look inside the code

1. `js/logic/photo-info.js`, function `read`: find where it asks exifr for
   the photo's information. What does it give back when there is none?
2. `js/logic/photos.js`, function `missing`: how does it decide what
   is missing?
3. `tests/test-photos.js`: find the test "A photo with GPS". It checks
   the same numbers you saw on the card.

**Think about it:** our drone has no GPS. Why might a photo's GPS still not
be good enough to plant a seed, even on a drone that has one? (Hint: phone
and drone GPS is usually only accurate to a few metres, and our plot is
1 m × 0.5 m. This is why Stage 5 uses ground markers.)
