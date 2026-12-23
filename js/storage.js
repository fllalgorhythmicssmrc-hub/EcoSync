// storage.js - saves and loads records in the browser's database.
//
// The browser has a built-in database called IndexedDB.
// We use a small library called Dexie that makes it easier to use.
// The data stays on this laptop, inside this browser. Nothing is uploaded.
//
// Only the logic files (js/logic/) should use this file.
// Screens ask the logic files instead.

EcoSync.storage = {
  db: null,

  // Open (or create) the database.
  // The app uses the name "ecosync"; the tests use a separate one.
  open(name) {
    this.db = new Dexie(name);

    // The tables, like drawers in a filing cabinet.
    // The words after the table name are what we can search by quickly.
    // "id" comes first: it is the record's unique long ID.
    //
    // Each time we change the drawers, we add a new version and KEEP the
    // old ones, so laptops with older data can be updated step by step.

    // Version 1 (Stage 1): sites and surveys.
    this.db.version(1).stores({
      sites: "id, code",
      surveys: "id, siteId, date",
    });

    // Version 2 (Stage 2): a photos drawer, and "depth" is now called "length".
    this.db.version(2).stores({
      sites: "id, code",
      surveys: "id, siteId, date",
      photos: "id, surveyId",
    }).upgrade((change) => {
      // Rename plotDepthCm to plotLengthCm in sites saved by Stage 1.
      return change.table("sites").toCollection().modify((site) => {
        if ("plotDepthCm" in site) {
          site.plotLengthCm = site.plotDepthCm;
          delete site.plotDepthCm;
        }
      });
    });

    // Version 3 (Stages 4 to 9): the rest of the drawers.
    // environment uses the survey's id as its own id: one form per survey.
    this.db.version(3).stores({
      sites: "id, code",
      surveys: "id, siteId, date",
      photos: "id, surveyId",
      environment: "surveyId",
      calibrations: "surveyId",
      zones: "id, surveyId",
      species: "id, zoneId, surveyId",
      targets: "id, surveyId",
      exports: "id, surveyId",
    });

    return this.db.open();
  },

  // Ask the browser to keep our data, even when the laptop is low on space.
  askToKeepData() {
    if (navigator.storage && navigator.storage.persist) {
      return navigator.storage.persist();
    }
    return Promise.resolve(false);
  },

  // Every record in a table.
  getAll(table) {
    return this.db.table(table).toArray();
  },

  // One record, by its long ID. Gives back undefined if it is not there.
  get(table, id) {
    return this.db.table(table).get(id);
  },

  // All records where a box has a certain value,
  // e.g. find("surveys", "siteId", "abc") = all surveys of site abc.
  find(table, field, value) {
    return this.db.table(table).where(field).equals(value).toArray();
  },

  // Save a record. If one with the same id exists, it is replaced.
  save(table, record) {
    return this.db.table(table).put(record);
  },

  // Delete one record by its long ID.
  remove(table, id) {
    return this.db.table(table).delete(id);
  },

  // Delete the WHOLE database. Only the tests use this.
  deleteEverything() {
    return this.db.delete();
  },
};
