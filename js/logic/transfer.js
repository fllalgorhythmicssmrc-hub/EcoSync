// transfer.js - move a whole survey to another laptop.                Feature F8
//
// A ".ecosync" file is a zip folder with a different name. Inside:
//   survey.json        everything except the pictures
//   photos/<id>/...    each original photo (and its small copies)
// We use the JSZip library to make and read zip files.
//
// Every record has a long random ID, so the other laptop can tell
// whether it already has this survey. If it does, the team chooses
// "Keep both" (a copy with new IDs) or "Replace".

EcoSync.transfer = {
  FORMAT: "ecosync-survey",
  VERSION: "1.0",

  fileName(site, survey) {
    return `${site.code}-${survey.code}.ecosync`;
  },

  // Collect every record of one survey.
  async collect(surveyId) {
    const survey = await EcoSync.records.getSurvey(surveyId);
    const find = (table) => EcoSync.storage.find(table, "surveyId", surveyId);
    return {
      site: await EcoSync.records.getSite(survey.siteId),
      survey,
      environment: (await EcoSync.storage.get("environment", surveyId)) || null,
      calibration: (await EcoSync.storage.get("calibrations", surveyId)) || null,
      zones: await find("zones"),        // the boundary is in here too
      species: await find("species"),
      targets: await find("targets"),
      exports: await find("exports"),
      photos: await find("photos"),
    };
  },

  // Make the .ecosync file. Gives back a Blob.
  async makeFile(surveyId) {
    const all = await this.collect(surveyId);
    const zip = new JSZip();
    const photos = all.photos.map((photo) => {
      const folder = `photos/${photo.id}/`;
      const info = Object.assign({}, photo);
      delete info.file; delete info.thumb; delete info.view;
      info.files = {};
      for (const part of ["file", "thumb", "view"]) {
        if (!photo[part]) continue;
        const name = folder + (part === "file" ? photo.fileName : part);
        zip.file(name, photo[part]);
        info.files[part] = { path: name, type: photo[part].type || "" };
      }
      return info;
    });
    const data = Object.assign({}, all, {
      format: this.FORMAT,
      format_version: this.VERSION,
      exported_at: EcoSync.now(),
      app_version: EcoSync.VERSION,
      photos,
    });
    zip.file("survey.json", JSON.stringify(data, null, 2));
    return zip.generateAsync({ type: "blob", mimeType: "application/zip" });
  },

  // Open a .ecosync file. Gives back { ok, problem, data, zip }.
  async readFile(file) {
    let zip;
    try {
      zip = await JSZip.loadAsync(file);
    } catch (error) {
      return { ok: false, problem: "This is not an EcoSync survey file (it is not a zip)." };
    }
    const entry = zip.file("survey.json");
    if (!entry) return { ok: false, problem: "This file has no survey.json inside." };
    let data;
    try {
      data = JSON.parse(await entry.async("string"));
    } catch (error) {
      return { ok: false, problem: "survey.json inside the file is damaged." };
    }
    if (data.format !== this.FORMAT) return { ok: false, problem: "This is not an EcoSync survey file." };
    if (String(data.format_version).split(".")[0] !== "1") {
      return { ok: false, problem: `This file is format ${data.format_version}. This EcoSync reads format 1.x.` };
    }
    return { ok: true, data, zip };
  },

  // Is this survey already on this laptop?
  async alreadyHere(data) {
    return (await EcoSync.records.getSurvey(data.survey.id)) || null;
  },

  // Bring the survey in. mode: "new" (not here yet), "keep-both" or "replace".
  // Gives back { ok, survey, site }.
  async importData(data, zip, mode) {
    if (mode === "replace") await EcoSync.records.deleteSurvey(data.survey.id);

    // "Keep both": every record gets a new ID, so nothing clashes.
    const newIds = {};
    const id = (old) => {
      if (mode !== "keep-both" || !old) return old;
      if (!newIds[old]) newIds[old] = EcoSync.records.makeId();
      return newIds[old];
    };

    // 1. The site: use the one on this laptop if it is the same site.
    let site = await EcoSync.records.getSite(data.site.id);
    if (site) {
      // Keep target numbers unique: count on from the bigger of the two.
      site.nextTargetNumber = Math.max(site.nextTargetNumber || 1, data.site.nextTargetNumber || 1);
    } else {
      site = Object.assign({}, data.site);
      delete site.surveyCount;
      const codes = (await EcoSync.storage.getAll("sites")).map((s) => s.code);
      if (codes.includes(site.code)) site.code = EcoSync.records.nextCode("S", codes, 2);
    }
    await EcoSync.storage.save("sites", site);

    // 2. The survey: a new code if this site already uses it.
    const survey = Object.assign({}, data.survey, { id: id(data.survey.id), siteId: site.id });
    delete survey.photoCount;
    const others = (await EcoSync.storage.find("surveys", "siteId", site.id)).filter((s) => s.id !== survey.id);
    if (others.some((s) => s.code === survey.code)) {
      survey.code = EcoSync.records.nextCode("V", others.map((s) => s.code), 3);
    }
    await EcoSync.storage.save("surveys", survey);

    // 3. Photos, with their picture files from the zip.
    for (const info of data.photos) {
      const photo = Object.assign({}, info, { id: id(info.id), surveyId: survey.id });
      delete photo.files;
      for (const [part, where] of Object.entries(info.files || {})) {
        const entry = zip.file(where.path);
        if (!entry) continue;
        const blob = await entry.async("blob");
        photo[part] = part === "file"
          ? new File([blob], info.fileName, { type: where.type })
          : new Blob([blob], { type: where.type });
      }
      await EcoSync.storage.save("photos", photo);
    }

    // 4. Everything else, pointing at the new IDs.
    if (data.environment) await EcoSync.storage.save("environment", Object.assign({}, data.environment, { surveyId: survey.id }));
    if (data.calibration) {
      await EcoSync.storage.save("calibrations", Object.assign({}, data.calibration,
        { surveyId: survey.id, photoId: id(data.calibration.photoId) }));
    }
    for (const zone of data.zones) {
      await EcoSync.storage.save("zones", Object.assign({}, zone,
        { id: id(zone.id), surveyId: survey.id, photoIds: (zone.photoIds || []).map(id) }));
    }
    for (const record of data.species) {
      await EcoSync.storage.save("species", Object.assign({}, record,
        { id: id(record.id), zoneId: id(record.zoneId), surveyId: survey.id }));
    }
    for (const target of data.targets) {
      await EcoSync.storage.save("targets", Object.assign({}, target,
        { id: id(target.id), zoneId: id(target.zoneId), surveyId: survey.id, siteId: site.id }));
    }
    for (const record of data.exports) {
      await EcoSync.storage.save("exports", Object.assign({}, record, { id: id(record.id), surveyId: survey.id }));
    }
    return { ok: true, survey, site };
  },
};
