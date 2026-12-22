// history.js - every survey of a site over time, and comparing two.   Features F4, F5, F7

EcoSync.history = {
  // The main numbers for one survey.
  async summary(survey) {
    const boundary = await EcoSync.zones.getBoundary(survey.id);
    const zones = await EcoSync.zones.list(survey.id);
    const targets = await EcoSync.targets.list(survey.id);
    const photos = await EcoSync.storage.find("photos", "surveyId", survey.id);
    return {
      survey,
      cover: EcoSync.zones.summary(boundary, zones),
      targets: EcoSync.targets.counts(targets),
      photoCount: photos.length,
      zoneCount: zones.length,
    };
  },

  // All surveys of a site, OLDEST first (a timeline reads left to right).
  async timeline(siteId) {
    const surveys = await EcoSync.storage.find("surveys", "siteId", siteId);
    surveys.sort((a, b) => a.date.localeCompare(b.date) || a.code.localeCompare(b.code));
    const list = [];
    for (const survey of surveys) list.push(await this.summary(survey));
    return list;
  },

  // Compare an earlier and a later survey (F7).
  // A negative bare change is good news: less bare land.
  compare(earlier, later) {
    const a = earlier.cover, b = later.cover;
    if (a.barePct === null || b.barePct === null) {
      return { ok: false, problem: "Both surveys need a boundary to compare." };
    }
    const change = (x, y) => Math.round((y - x) * 10) / 10;
    return {
      ok: true,
      bareChange: change(a.barePct, b.barePct),
      vegetatedChange: change(a.vegetatedPct, b.vegetatedPct),
      degradedChange: change(a.degradedPct, b.degradedPct),
    };
  },

  // Words for a change, like "down 10% (better)".
  changeWords(change, lowerIsBetter) {
    if (change === 0) return "no change";
    const better = lowerIsBetter ? change < 0 : change > 0;
    return `${change > 0 ? "up" : "down"} ${Math.abs(change)} percentage points (${better ? "better" : "worse"})`;
  },

  // Target counts for a whole site, for the dashboard (F5).
  async siteCounts(siteId) {
    const surveys = await EcoSync.storage.find("surveys", "siteId", siteId);
    let targets = [];
    for (const survey of surveys) targets = targets.concat(await EcoSync.storage.find("targets", "surveyId", survey.id));
    return EcoSync.targets.counts(targets);
  },
};
