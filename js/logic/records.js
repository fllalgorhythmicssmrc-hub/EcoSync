// records.js - the rules for sites and surveys.            Features F1, A5
//
// This file checks that values make sense, makes the short codes
// (S01, V001) and asks storage.js to save, load and delete records.
// It never touches the screen, so the tests can check it on its own.

EcoSync.records = {
  // The choices for drop-down lists. Always spelled the same way.
  PURPOSES: ["monitoring", "restoration", "investigation"],
  STATUSES: ["in progress", "finished"],

  // ---------- Pure helpers (numbers in, answers out) ----------

  // A long random ID such as "7f3c9a2e-…". It never clashes,
  // even when a survey moves to another laptop.
  makeId() {
    return crypto.randomUUID();
  },

  // The next short code. Example: letter "S", used ["S01","S02"], 2 digits -> "S03".
  nextCode(letter, usedCodes, digits) {
    let biggest = 0;
    for (const code of usedCodes) {
      const number = parseInt(code.slice(letter.length), 10);
      if (number > biggest) biggest = number;
    }
    return letter + String(biggest + 1).padStart(digits, "0");
  },

  // Turn the text from a box into a number, or null if the box is empty.
  toNumber(text) {
    if (text === null || text === undefined || String(text).trim() === "") return null;
    return Number(text);
  },

  // Check a site. Gives back a list of problems (an empty list means all good).
  checkSite(site) {
    const problems = [];
    const name = (site.name || "").trim();
    if (name === "") problems.push("Give the site a name.");
    if (name.length > 60) problems.push("The site name must be 60 letters or fewer.");

    const lat = site.originLat;
    const lon = site.originLon;
    if ((lat === null) !== (lon === null)) {
      problems.push("Type both latitude and longitude, or leave both empty.");
    }
    if (lat !== null && !(lat >= -90 && lat <= 90)) {
      problems.push("Latitude must be a number between -90 and 90.");
    }
    if (lon !== null && !(lon >= -180 && lon <= 180)) {
      problems.push("Longitude must be a number between -180 and 180.");
    }

    if (site.yBearingDeg !== null && site.yBearingDeg !== undefined &&
        !(site.yBearingDeg >= 0 && site.yBearingDeg <= 360)) {
      problems.push("The compass direction must be between 0 and 360 degrees.");
    }

    for (const [box, label] of [["plotWidthCm", "Plot width"], ["plotLengthCm", "Plot length"]]) {
      const value = site[box];
      if (!(value >= 10 && value <= 10000)) {
        problems.push(`${label} must be a number of cm between 10 and 10000.`);
      }
    }
    return problems;
  },

  // Check a survey. Gives back a list of problems.
  checkSurvey(survey, today) {
    const problems = [];
    if (!survey.siteId) problems.push("Choose which site this survey is for.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(survey.date || "")) {
      problems.push("Give the survey date.");
    } else if (survey.date > today) {
      problems.push("The survey date cannot be in the future.");
    }
    if (!this.PURPOSES.includes(survey.purpose)) problems.push("Choose a survey purpose.");
    if (!this.STATUSES.includes(survey.status)) problems.push("Choose a status.");
    if ((survey.surveyedBy || "").length > 80) problems.push("Names must be 80 letters or fewer.");
    return problems;
  },

  // ---------- Sites ----------

  // All sites, sorted by code, each with how many surveys it has.
  async listSites() {
    const sites = await EcoSync.storage.getAll("sites");
    for (const site of sites) {
      const surveys = await EcoSync.storage.find("surveys", "siteId", site.id);
      site.surveyCount = surveys.length;
    }
    return sites.sort((a, b) => a.code.localeCompare(b.code));
  },

  getSite(id) {
    return EcoSync.storage.get("sites", id);
  },

  // Save a new or changed site.
  // Gives back { ok: true, site } or { ok: false, problems: [...] }.
  async saveSite(form) {
    const site = {
      id: form.id || null,
      name: (form.name || "").trim(),
      originLat: this.toNumber(form.originLat),
      originLon: this.toNumber(form.originLon),
      plotWidthCm: this.toNumber(form.plotWidthCm),
      plotLengthCm: this.toNumber(form.plotLengthCm),
      yBearingDeg: this.toNumber(form.yBearingDeg),
    };
    const problems = this.checkSite(site);
    if (problems.length > 0) return { ok: false, problems };

    if (site.id) {
      // Changing a site: keep its code and creation date.
      const old = await this.getSite(site.id);
      site.code = old.code;
      site.createdAt = old.createdAt;
      site.nextTargetNumber = old.nextTargetNumber || 1;
    } else {
      // A new site: give it a long ID and the next short code.
      const sites = await EcoSync.storage.getAll("sites");
      site.id = this.makeId();
      site.code = this.nextCode("S", sites.map((s) => s.code), 2);
      site.createdAt = new Date().toISOString();
      site.nextTargetNumber = 1; // target IDs S01-T001, T002, ... never repeat
    }
    await EcoSync.storage.save("sites", site);
    return { ok: true, site };
  },

  // Delete a site AND all of its surveys (and their photos).
  async deleteSite(id) {
    const surveys = await EcoSync.storage.find("surveys", "siteId", id);
    for (const survey of surveys) {
      await this.deleteSurvey(survey.id);
    }
    await EcoSync.storage.remove("sites", id);
  },

  // ---------- Surveys ----------

  // All surveys of one site, newest date first, each with its number of photos.
  async listSurveys(siteId) {
    const surveys = await EcoSync.storage.find("surveys", "siteId", siteId);
    for (const survey of surveys) {
      const photos = await EcoSync.storage.find("photos", "surveyId", survey.id);
      survey.photoCount = photos.length;
    }
    return surveys.sort((a, b) => b.date.localeCompare(a.date) || b.code.localeCompare(a.code));
  },

  getSurvey(id) {
    return EcoSync.storage.get("surveys", id);
  },

  // Save a new or changed survey. Same answer shape as saveSite.
  async saveSurvey(form, today) {
    const survey = {
      id: form.id || null,
      siteId: form.siteId || "",
      date: form.date || "",
      purpose: form.purpose || "",
      surveyedBy: (form.surveyedBy || "").trim(),
      status: form.status || "in progress",
    };
    const problems = this.checkSurvey(survey, today);
    if (!(await this.getSite(survey.siteId))) problems.push("That site does not exist.");
    if (problems.length > 0) return { ok: false, problems };

    if (survey.id) {
      const old = await this.getSurvey(survey.id);
      survey.code = old.code;
      survey.createdAt = old.createdAt;
      if (old.siteId !== survey.siteId) {
        // Moved to another site: it gets that site's next code.
        const others = await EcoSync.storage.find("surveys", "siteId", survey.siteId);
        survey.code = this.nextCode("V", others.map((s) => s.code), 3);
      }
    } else {
      // Survey codes count up within each site: V001, V002, ...
      const others = await EcoSync.storage.find("surveys", "siteId", survey.siteId);
      survey.id = this.makeId();
      survey.code = this.nextCode("V", others.map((s) => s.code), 3);
      survey.createdAt = new Date().toISOString();
    }
    await EcoSync.storage.save("surveys", survey);
    return { ok: true, survey };
  },

  // Delete a survey AND everything that belongs to it.
  async deleteSurvey(id) {
    for (const table of ["photos", "zones", "species", "targets", "exports"]) {
      const records = await EcoSync.storage.find(table, "surveyId", id);
      for (const record of records) {
        await EcoSync.storage.remove(table, record.id);
      }
    }
    await EcoSync.storage.remove("environment", id);
    await EcoSync.storage.remove("calibrations", id);
    await EcoSync.storage.remove("surveys", id);
  },
};
