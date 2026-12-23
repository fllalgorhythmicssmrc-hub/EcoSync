// photos.js - the rules for a survey's photos.          Features A1, A2, A4, A5, A6-A8
//
// Adds photos to a survey, lets people fix missing information,
// and moves a photo to the survey for the date it was taken.
// The reading of hidden information happens in photo-info.js.

EcoSync.photos = {

  // ---------- Pure helpers ----------

  // The date part of a time: "2026-12-20T10:30" -> "2026-12-20"
  dateOf(takenAt) {
    return takenAt ? takenAt.slice(0, 10) : null;
  },

  // Which information is missing? Gives back a list such as ["time", "GPS"].
  missing(photo) {
    const list = [];
    if (!photo.takenAt) list.push("time");
    if (photo.lat === null || photo.lon === null) list.push("GPS");
    if (photo.heightM === null) list.push("height");
    return list;
  },

  // Is the photo from a different day than its survey?
  isOtherDate(photo, survey) {
    const date = this.dateOf(photo.takenAt);
    return date !== null && date !== survey.date;
  },

  // Check the values typed into the Fix form. "now" is like "2026-12-21T09:00".
  checkFix(values, now) {
    const problems = [];
    if (values.takenAt !== null) {
      if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(values.takenAt)) {
        problems.push("Type the date and time the photo was taken.");
      } else if (values.takenAt > now) {
        problems.push("The photo cannot be taken in the future.");
      }
    }
    if ((values.lat === null) !== (values.lon === null)) {
      problems.push("Type both latitude and longitude, or leave both empty.");
    }
    if (values.lat !== null && !(values.lat >= -90 && values.lat <= 90)) {
      problems.push("Latitude must be a number between -90 and 90.");
    }
    if (values.lon !== null && !(values.lon >= -180 && values.lon <= 180)) {
      problems.push("Longitude must be a number between -180 and 180.");
    }
    if (values.heightM !== null && !(values.heightM >= 0 && values.heightM <= 500)) {
      problems.push("Height must be a number of metres between 0 and 500.");
    }
    return problems;
  },

  // ---------- Saving and loading ----------

  // All photos of a survey, in the order they were added.
  // kind "drone" or "ground" gives only that kind; leave it out for all.
  async list(surveyId, kind) {
    let photos = await EcoSync.storage.find("photos", "surveyId", surveyId);
    if (kind) photos = photos.filter((p) => (p.kind || "drone") === kind);
    return photos.sort((a, b) => a.addedAt.localeCompare(b.addedAt));
  },

  get(id) {
    return EcoSync.storage.get("photos", id);
  },

  // Add one photo file to a survey. kind is "drone" (the default) or "ground".
  // Gives back { ok: true, photo } or { ok: false, problem: "..." }.
  async addOne(surveyId, file, kind) {
    const info = EcoSync.photoInfo;
    const checks = EcoSync.photoChecks;
    if (!info.isAllowed(file.name)) {
      return { ok: false, problem: `${file.name} was not added: EcoSync accepts JPG, JPEG, PNG and TIFF photos.` };
    }

    // A broken file is kept, but marked "Cannot open" (A7).
    let pictures = { widthPx: 0, heightPx: 0, thumb: null, view: null, measures: null };
    let broken = false;
    try {
      pictures = await info.makePictures(file);
    } catch (error) {
      broken = true;
    }
    const found = broken ? { takenAt: null, lat: null, lon: null, heightM: null } : await info.read(file);

    // Same fingerprint as a photo already in this survey? Then it is a duplicate (A6).
    const fingerprint = await checks.fingerprint(file);
    const others = await EcoSync.storage.find("photos", "surveyId", surveyId);
    const twin = others.find((other) => other.fingerprint === fingerprint);

    // Quality flags (A8).
    const flags = broken ? ["Cannot open"] : checks.flags(pictures.measures, pictures.widthPx, pictures.heightPx);
    if (twin) flags.unshift("Duplicate");

    const photo = {
      id: EcoSync.records.makeId(),
      surveyId: surveyId,
      kind: kind || "drone",
      fingerprint: fingerprint,
      duplicateOf: twin ? twin.fileName : null,
      broken: broken,
      measures: pictures.measures,
      flags: flags,
      fileName: file.name,
      fileType: file.type || "",
      sizeBytes: file.size,
      widthPx: pictures.widthPx,
      heightPx: pictures.heightPx,
      takenAt: found.takenAt,
      lat: found.lat,
      lon: found.lon,
      heightM: found.heightM,
      typed: [],               // which values people typed in by hand
      file: file,              // the original photo, kept exactly as it was
      thumb: pictures.thumb,   // small picture for the grid
      view: pictures.view,     // for TIFF: a picture the browser can show
      addedAt: new Date().toISOString(),
    };
    await EcoSync.storage.save("photos", photo);
    return { ok: true, photo };
  },

  // Add many photo files. "progress" is told how far along we are.
  async add(surveyId, files, progress, kind) {
    const added = [];
    const refused = [];
    let count = 0;
    for (const file of files) {
      count += 1;
      if (progress) progress(count, files.length, file.name);
      const result = await this.addOne(surveyId, file, kind);
      if (result.ok) added.push(result.photo);
      else refused.push(result.problem);
    }
    return { added, refused };
  },

  // Save values typed into the Fix form.
  async fix(id, form, now) {
    const toNumber = EcoSync.records.toNumber;
    const values = {
      takenAt: form.takenAt ? form.takenAt : null,
      lat: toNumber(form.lat),
      lon: toNumber(form.lon),
      heightM: toNumber(form.heightM),
    };
    const problems = this.checkFix(values, now);
    if (problems.length > 0) return { ok: false, problems };

    const photo = await this.get(id);
    // Remember which values changed by hand, so the screen can say "typed".
    const typed = new Set(photo.typed);
    if (values.takenAt !== photo.takenAt) typed.add("time");
    if (values.lat !== photo.lat || values.lon !== photo.lon) typed.add("GPS");
    if (values.heightM !== photo.heightM) typed.add("height");

    Object.assign(photo, values, { typed: [...typed] });
    await EcoSync.storage.save("photos", photo);
    return { ok: true, photo };
  },

  // Move a photo to the survey of the same site for the date it was taken.
  // If that survey does not exist yet, it is made (with the same purpose).
  async moveToItsDate(id, today) {
    const photo = await this.get(id);
    const date = this.dateOf(photo.takenAt);
    if (!date) return { ok: false, problem: "This photo has no date, so it cannot be moved." };

    const from = await EcoSync.records.getSurvey(photo.surveyId);
    const surveys = await EcoSync.records.listSurveys(from.siteId);
    let to = surveys.find((s) => s.date === date);

    if (!to) {
      const made = await EcoSync.records.saveSurvey({
        siteId: from.siteId, date: date, purpose: from.purpose,
        surveyedBy: from.surveyedBy, status: "in progress",
      }, today);
      if (!made.ok) return { ok: false, problem: made.problems.join(" ") };
      to = made.survey;
    }

    photo.surveyId = to.id;
    await EcoSync.storage.save("photos", photo);
    return { ok: true, survey: to };
  },

  remove(id) {
    return EcoSync.storage.remove("photos", id);
  },
};
