// seedbot-file.js - writes the Seedbot file as JSON and CSV.        Features E5, E6
//
// The format is "ecosync-targets" version 1.1, written down in
// docs/requirements.md ("Seedbot export format"). Rules from docs/design.md:
//  - whole cm and whole degrees in the file
//  - only APPROVED targets that are inside the boundary
//  - JSON and CSV are made from the same list at the same time, so they agree

EcoSync.seedbotFile = {
  FORMAT: "ecosync-targets",
  VERSION: "1.1",

  // Which targets go to Seedbot: approved, with no problems.
  exportable(targets, boundary, zones, site) {
    return targets.filter((t) => t.status === "approved" &&
      EcoSync.targets.problems(t, boundary, zones, site).length === 0);
  },

  // The file name, like "S01-V001-seedbot.json".
  fileName(site, survey, ending) {
    return `${site.code}-${survey.code}-seedbot.${ending}`;
  },

  // Build both files from one list of targets. Gives back { steps, json, csv }.
  build(site, survey, targets) {
    const steps = EcoSync.seedbotRoute.plan(targets);
    const byCode = Object.fromEntries(targets.map((t) => [t.code, t]));
    const ordered = steps.map((s) => byCode[s.target]);

    const data = {
      format: this.FORMAT,
      format_version: this.VERSION,
      site: site.name,
      survey_date: survey.date,
      units: "cm",
      plot: { width_x: site.plotWidthCm, length_y: site.plotLengthCm },
      robot_start: { x: 0, y: 0, facing: "towards the Y marker" },
      origin_gps: { lat: site.originLat ?? null, lon: site.originLon ?? null },
      targets: ordered.map((t) => ({ id: t.code, x: Math.round(t.x), y: Math.round(t.y), zone: t.zoneLabel })),
      route: steps.map((s) => ({ step: s.step, target: s.target, turn_deg: s.turnDeg, move_cm: s.moveCm, action: s.action })),
    };

    const rows = ["id,x_cm,y_cm,zone,turn_deg,move_cm"];
    steps.forEach((s, i) => {
      const t = ordered[i];
      rows.push([t.code, Math.round(t.x), Math.round(t.y), t.zoneLabel, s.turnDeg, s.moveCm].join(","));
    });

    return { steps, json: JSON.stringify(data, null, 2), csv: rows.join("\n") + "\n" };
  },

  // Remember that we exported, and mark the targets as exported (F5).
  async record(survey, targets, format, fileName) {
    const when = EcoSync.now();
    await EcoSync.storage.save("exports", {
      id: EcoSync.records.makeId(), surveyId: survey.id, createdAt: when,
      format, fileName, targetCount: targets.length,
    });
    for (const t of targets) {
      const fresh = await EcoSync.targets.get(t.id);
      fresh.exportedAt = when;
      await EcoSync.storage.save("targets", fresh);
    }
  },

  async history(surveyId) {
    const list = await EcoSync.storage.find("exports", "surveyId", surveyId);
    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
};
