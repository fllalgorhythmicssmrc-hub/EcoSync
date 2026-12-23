// zones.js - the survey boundary and the zones drawn inside it.   Features C3, C6, D1, D2, D4, D6
//
// Shapes are saved in cm (not photo pixels), using the calibration.
// The boundary is saved as a zone with the label "boundary" (one per survey).

EcoSync.zones = {
  // The 3 labels a zone can have, with their colour and meaning.
  LABELS: {
    "vegetated": { colour: "#3E5C3A", words: "Vegetated: plants are growing here" },
    "naturally barren": { colour: "#9A9188", words: "Naturally barren: rock, path or water. Do not plant." },
    "degraded": { colour: "#A0442C", words: "Degraded: bare land that should have plants. Plant here." },
  },

  // ---------- Pure helpers ----------

  // Check a shape: at least 3 corners and a real area.
  checkShape(points) {
    if (!Array.isArray(points) || points.length < 3) return ["A shape needs at least 3 corners."];
    if (EcoSync.geometry.areaCm2(points) < 1) return ["This shape has no area. Draw it again."];
    return [];
  },

  // Percentages of vegetated and bare land inside the boundary (D2).
  // Bare land = naturally barren + degraded.
  summary(boundary, zones) {
    const g = EcoSync.geometry;
    const m2 = (points) => g.cm2ToM2(g.areaCm2(points));
    const total = { "vegetated": 0, "naturally barren": 0, "degraded": 0 };
    for (const zone of zones) total[zone.label] += m2(zone.points);

    const boundaryM2 = boundary ? m2(boundary.points) : null;
    const percent = (part) => (boundaryM2 ? Math.round((part / boundaryM2) * 1000) / 10 : null);
    const bareM2 = total["naturally barren"] + total["degraded"];
    return {
      boundaryM2,
      vegetatedM2: total["vegetated"],
      naturallyBarrenM2: total["naturally barren"],
      degradedM2: total["degraded"],
      bareM2,
      vegetatedPct: percent(total["vegetated"]),
      barePct: percent(bareM2),
      degradedPct: percent(total["degraded"]),
      notLabelledPct: boundaryM2 ? Math.max(0, Math.round((100 - percent(total["vegetated"]) - percent(bareM2)) * 10) / 10) : null,
    };
  },

  // ---------- The boundary ----------

  async getBoundary(surveyId) {
    const all = await EcoSync.storage.find("zones", "surveyId", surveyId);
    return all.find((z) => z.label === "boundary") || null;
  },

  // Save (or replace) the survey's boundary. Gives back { ok, problems, boundary }.
  async saveBoundary(surveyId, points) {
    const problems = this.checkShape(points);
    if (problems.length > 0) return { ok: false, problems };
    const old = await this.getBoundary(surveyId);
    const boundary = {
      id: old ? old.id : EcoSync.records.makeId(),
      surveyId, code: "B", label: "boundary", points: points.map(([x, y]) => [round1(x), round1(y)]),
      notes: "", photoIds: [],
    };
    await EcoSync.storage.save("zones", boundary);
    return { ok: true, boundary };
  },

  // ---------- Zones ----------

  // All zones of a survey (not the boundary), in the order they were made.
  async list(surveyId) {
    const all = await EcoSync.storage.find("zones", "surveyId", surveyId);
    return all.filter((z) => z.label !== "boundary")
      .sort((a, b) => parseInt(a.code.slice(1), 10) - parseInt(b.code.slice(1), 10));
  },

  get(id) {
    return EcoSync.storage.get("zones", id);
  },

  // Save a new or changed zone. Gives back { ok, problems, zone }.
  async save(zone) {
    const problems = this.checkShape(zone.points);
    if (!this.LABELS[zone.label]) problems.push("Choose a label: vegetated, naturally barren or degraded.");
    if ((zone.notes || "").length > 1000) problems.push("The notes are too long.");
    if (problems.length > 0) return { ok: false, problems };

    const record = Object.assign({ notes: "", photoIds: [] }, zone);
    record.points = zone.points.map(([x, y]) => [round1(x), round1(y)]);
    if (!record.id) {
      // New zone: next code Z1, Z2, ... in this survey.
      const others = await this.list(zone.surveyId);
      record.id = EcoSync.records.makeId();
      record.code = EcoSync.records.nextCode("Z", others.map((z) => z.code), 1);
    }
    await EcoSync.storage.save("zones", record);
    return { ok: true, zone: record };
  },

  // Delete a zone and the plant species recorded in it.
  async remove(id) {
    const species = await EcoSync.storage.find("species", "zoneId", id);
    for (const record of species) await EcoSync.storage.remove("species", record.id);
    await EcoSync.storage.remove("zones", id);
  },

  // The zone a point is in (the last drawn one wins if zones overlap).
  zoneAt(point, zones) {
    const found = zones.filter((zone) => EcoSync.geometry.isInside(point, zone.points));
    return found.length ? found[found.length - 1] : null;
  },
};

// Round to 1 decimal place (used above).
function round1(number) {
  return Math.round(number * 10) / 10;
}
