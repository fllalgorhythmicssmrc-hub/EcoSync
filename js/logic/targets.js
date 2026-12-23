// targets.js - planting points for Seedbot.             Features C4, C5, D5, D6, E1-E4
//
// A target is one spot where Seedbot should drop a seed.
// It is saved in cm from marker O: x to the right, y straight ahead.
// Each target gets an ID like S01-T001 that never repeats (E2).
//
// Status: "waiting" -> "approved" or "rejected" (E3).
// A target can only be approved if it is inside the boundary and inside
// the plot (E4). Targets can only be added in degraded zones (D6).

EcoSync.targets = {
  STATUSES: ["waiting", "approved", "rejected"],

  // ---------- Pure helpers (easy to test) ----------

  // Make the ID from the site code and a number: ("S01", 7) -> "S01-T007".
  makeCode(siteCode, number) {
    return `${siteCode}-T${String(number).padStart(3, "0")}`;
  },

  // The degraded zone that holds a point, or null.
  degradedZoneAt(point, zones) {
    return EcoSync.zones.zoneAt(point, zones.filter((zone) => zone.label === "degraded"));
  },

  // Why this target cannot be approved. An empty list means it can.
  problems(target, boundary, zones, site) {
    const problems = [];
    const point = [target.x, target.y];
    if (!boundary) problems.push("Draw the survey boundary first.");
    else if (!EcoSync.geometry.isInside(point, boundary.points)) problems.push("Outside the survey boundary.");
    if (target.x < 0 || target.y < 0 || target.x > site.plotWidthCm || target.y > site.plotLengthCm) {
      problems.push(`Outside the plot (x 0 to ${site.plotWidthCm}, y 0 to ${site.plotLengthCm}).`);
    }
    if (!this.degradedZoneAt(point, zones)) problems.push("Not in a degraded zone.");
    return problems;
  },

  // Count targets for the dashboard and the table (F5).
  counts(targets) {
    const count = (status) => targets.filter((t) => t.status === status).length;
    return {
      total: targets.length,
      waiting: count("waiting"),
      approved: count("approved"),
      rejected: count("rejected"),
      exported: targets.filter((t) => t.exportedAt).length,
    };
  },

  // ---------- Saving and loading ----------

  async list(surveyId) {
    const targets = await EcoSync.storage.find("targets", "surveyId", surveyId);
    return targets.sort((a, b) => a.code.localeCompare(b.code));
  },

  get(id) {
    return EcoSync.storage.get("targets", id);
  },

  // Everything a check needs: the boundary, zones and site.
  async situation(survey) {
    return {
      boundary: await EcoSync.zones.getBoundary(survey.id),
      zones: await EcoSync.zones.list(survey.id),
      site: await EcoSync.records.getSite(survey.siteId),
    };
  },

  // Add a target where someone clicked (C4). Gives back { ok, problems, target }.
  async add(survey, x, y) {
    const { zones, site } = await this.situation(survey);
    const zone = this.degradedZoneAt([x, y], zones);
    if (!zone) return { ok: false, problems: ["Targets go in degraded (clay red) zones only. Draw one first."] };

    // Take the next number from the site, then count up, so IDs never repeat.
    const number = site.nextTargetNumber || 1;
    site.nextTargetNumber = number + 1;
    await EcoSync.storage.save("sites", site);

    const target = {
      id: EcoSync.records.makeId(),
      surveyId: survey.id,
      siteId: site.id,
      code: this.makeCode(site.code, number),
      label: "",
      notes: "",
      status: "waiting",
      exportedAt: null,
      createdAt: EcoSync.now(),
    };
    this.place(target, x, y, zone, site);
    await EcoSync.storage.save("targets", target);
    return { ok: true, target };
  },

  // Put a target at x, y: remember its zone and GPS (if the site has GPS).
  place(target, x, y, zone, site) {
    target.x = EcoSync.geometry.round1(x);
    target.y = EcoSync.geometry.round1(y);
    target.zoneId = zone ? zone.id : null;
    target.zoneCode = zone ? zone.code : "";
    target.zoneLabel = zone ? zone.label : "";
    target.lat = null;
    target.lon = null;
    if (site.originLat !== null && site.originLat !== undefined && site.originLon !== null && site.originLon !== undefined) {
      const gps = EcoSync.gps.toLatLon(target.x, target.y, site.originLat, site.originLon, site.yBearingDeg || 0);
      target.lat = gps.lat;
      target.lon = gps.lon;
    }
  },

  // A target was dragged (C4, E4). If it now has a problem, it goes back to waiting.
  async move(target, x, y) {
    const { boundary, zones, site } = await this.situation({ id: target.surveyId, siteId: target.siteId });
    this.place(target, x, y, this.degradedZoneAt([x, y], zones), site);
    const problems = this.problems(target, boundary, zones, site);
    if (problems.length > 0 && target.status === "approved") target.status = "waiting";
    await EcoSync.storage.save("targets", target);
    return { ok: true, target, problems };
  },

  // Approve, reject or set back to waiting (E3).
  async setStatus(target, status) {
    if (!this.STATUSES.includes(status)) return { ok: false, problems: ["Unknown status."] };
    if (status === "approved") {
      const { boundary, zones, site } = await this.situation({ id: target.surveyId, siteId: target.siteId });
      const problems = this.problems(target, boundary, zones, site);
      if (problems.length > 0) return { ok: false, problems: [`${target.code} cannot be approved: ${problems[0]}`] };
    }
    target.status = status;
    await EcoSync.storage.save("targets", target);
    return { ok: true, target };
  },

  // Change the name or notes (C4).
  async rename(target, label, notes) {
    target.label = String(label || "").trim().slice(0, 40);
    target.notes = String(notes || "").trim().slice(0, 300);
    await EcoSync.storage.save("targets", target);
    return { ok: true, target };
  },

  remove(id) {
    return EcoSync.storage.remove("targets", id);
  },
};
