// environment-rules.js - the soil, terrain and weather form.     Features B1, B2
//
// One environment record per survey. This file lists the choices,
// checks that typed numbers make sense, and saves the record.

EcoSync.environment = {
  // Drop-down choices: always spelled the same way.
  CHOICES: {
    terrain: ["grassland", "forest", "farmland", "rocky", "urban", "other"],
    soil: ["sandy", "clay", "loamy", "silty", "unknown"],
    moisture: ["dry", "moist", "waterlogged", "unknown"],
    topography: ["flat", "sloping", "uneven"],
  },

  // Number boxes: [label, smallest, biggest, unit].
  NUMBERS: {
    temperatureC: ["Temperature", -30, 60, "°C"],
    rainfallMm: ["Rainfall", 0, 1000, "mm"],
    humidityPct: ["Humidity", 0, 100, "%"],
    areaM2: ["Survey area", 0, 1000000, "m²"],
  },

  // An empty form for a new survey.
  blank(surveyId) {
    return {
      surveyId: surveyId, terrain: "", soil: "", moisture: "", topography: "",
      vegetationNotes: "", temperatureC: null, rainfallMm: null, humidityPct: null,
      areaM2: null, notes: "",
    };
  },

  // Check the values. Gives back a list of problems (empty = all good).
  // Empty boxes are allowed: people fill in what they know.
  check(env) {
    const problems = [];
    for (const [box, choices] of Object.entries(this.CHOICES)) {
      if (env[box] !== "" && !choices.includes(env[box])) {
        problems.push(`Choose a ${box} from the list.`);
      }
    }
    for (const [box, [label, low, high, unit]] of Object.entries(this.NUMBERS)) {
      const value = env[box];
      if (value !== null && !(value >= low && value <= high)) {
        problems.push(`${label} must be between ${low} and ${high} ${unit}.`);
      }
    }
    if (env.vegetationNotes.length > 1000 || env.notes.length > 2000) {
      problems.push("The notes are too long.");
    }
    return problems;
  },

  // Load a survey's environment record (or a blank one).
  async get(surveyId) {
    return (await EcoSync.storage.get("environment", surveyId)) || this.blank(surveyId);
  },

  // Save the form. Gives back { ok: true, env } or { ok: false, problems }.
  async save(surveyId, form) {
    const toNumber = EcoSync.records.toNumber;
    const env = this.blank(surveyId);
    for (const box of Object.keys(this.CHOICES)) env[box] = form[box] || "";
    for (const box of Object.keys(this.NUMBERS)) env[box] = toNumber(form[box]);
    env.vegetationNotes = (form.vegetationNotes || "").trim();
    env.notes = (form.notes || "").trim();

    const problems = this.check(env);
    if (problems.length > 0) return { ok: false, problems };
    env.savedAt = new Date().toISOString();
    await EcoSync.storage.save("environment", env);
    return { ok: true, env };
  },
};
