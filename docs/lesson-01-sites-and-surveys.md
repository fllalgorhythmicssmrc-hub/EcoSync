# Lesson 1: Sites, surveys and the browser's database

**Goal:** create a site and surveys, change them, delete them, and prove
they are still there after the browser is closed.

**Feature:** F1 (create, edit, save and delete sites and surveys).

**Time:** about 20 minutes.

---

## Big ideas first

- **A site** is a piece of land we survey again and again, like
  "School test plot". Each site gets a short code: **S01**, **S02**, ...
- **A survey** is one visit to a site on one date. Surveys get codes that
  count up inside each site: **V001**, **V002**, ... So the first survey of
  the test plot is **S01-V001**.
- **A database** is an organised place to keep information, like a filing
  cabinet. Each **table** is a drawer (one for sites, one for surveys), and
  each **record** is one card in that drawer.
- **IndexedDB** is the database built into every browser. Our data is saved
  there, **on this laptop only**. We use a small free library called
  **Dexie** to make it easier to use.
- **Every record also has a long hidden ID** like `7f3c9a2e-41d0-…`.
  People use the short codes; the computer uses the long IDs, which never
  clash, even when surveys move between laptops later.

## How the code is split (the 3 layers)

| Layer | File | Its job |
|---|---|---|
| Screens | `js/screens/dashboard.js`, `site-form.js`, `new-survey.js`, `help.js` | Draw the page and react to clicks |
| Logic | `js/logic/records.js` | The rules: check values, make codes, decide what to save |
| Storage | `js/storage.js` | Save and load records in the database |

A screen never talks to the database directly. It asks `records.js`, and
`records.js` asks `storage.js`. That is why we can test all the rules
without clicking anything.

---

## Hands-on test (the Stage 1 test)

Open EcoSync in Chrome.

### 1. Make a site

1. Click **＋ New site**.
2. Leave the name empty and type `95` as the latitude. Click **Save site**.

   ✅ A red box lists what to fix: no name, and latitude 95 is impossible
   (latitude only goes from -90 to 90).

3. Type the name `School test plot`. Width `100`, length `50`.
   Either clear the latitude, or type both GPS numbers for marker O.
   Click **Save site**.

   ✅ The site page opens with the code **S01**.

### 2. Make two surveys

1. Click **＋ New survey**. Pick yesterday's date, purpose **restoration**,
   your names. Click **Save survey**.
2. Do it again with today's date and purpose **monitoring**.

   ✅ The table shows **V001** and **V002**, newest date first.

3. Try a date in the future (type it in by hand).

   ✅ It is refused: "The survey date cannot be in the future."

### 3. Edit a survey

Click **Edit** on V001, change the status to **finished**, and save.

✅ V001 now shows **✔ finished**. Its code is still V001.

### 4. Delete a survey

1. Click **Delete** on V002.

   ✅ A box asks **"Are you sure?"**

2. Click **No, keep it**. ✅ V002 is still there.
3. Click **Delete** again, then **Yes, delete**. ✅ V002 is gone.

### 5. The restart test

1. Quit Chrome completely (Command + Q).
2. Open Chrome and EcoSync again.

   ✅ The dashboard still shows **S01 School test plot, 1 survey**.

3. Turn Wi-Fi off and reload. ✅ Everything still works.

### 6. Run the automatic tests

Click **Help → Run the automatic tests**.

✅ **17 tests, 0 failed.** The Stage 1 tests use their own test database,
so they never touch your real sites.

---

## Look inside the code

1. `js/logic/records.js`: find `nextCode`. How does it work out that after
   S01 and S07 comes S08?
2. Find `checkSite`. Each `problems.push(...)` is one rule. Which rule stops
   a plot that is 0 cm wide?
3. `js/storage.js`: find `stores({`. These are the two "drawers".
4. `tests/test-records.js`: find the test called
   "Create, edit and delete a survey". It does the same steps as you did by
   hand, in a split second.

**Try it (on a copy, not on main):** in `records.js`, change the smallest
plot size from 10 to 20 cm. Which test turns red? Is the test wrong, or the
code?

## Where is my data?

In Chrome: **View → Developer → Developer Tools**, then the **Application**
tab, then **IndexedDB → ecosync**. You can see the `sites` and `surveys`
drawers and every card inside. (Look, but don't change anything there.)

⚠️ Clearing Chrome's "browsing data" for this site deletes all surveys.
Survey export (a backup file) comes in Stage 9.
