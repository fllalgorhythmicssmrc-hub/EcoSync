// species.js - plant species seen in each zone.                       Feature D7
//
// In Version 1, students pick species from a list by hand.
// Version 2 can suggest species from photos automatically.

EcoSync.species = {
  // The starting pick-list: common plants around Indian school grounds.
  // The team can type any other plant with "Other".
  PICK_LIST: [
    { commonName: "Neem", scientificName: "Azadirachta indica", status: "native" },
    { commonName: "Doob grass", scientificName: "Cynodon dactylon", status: "native" },
    { commonName: "Babul", scientificName: "Vachellia nilotica", status: "native" },
    { commonName: "Karanj", scientificName: "Pongamia pinnata", status: "native" },
    { commonName: "Peepal", scientificName: "Ficus religiosa", status: "native" },
    { commonName: "Amla", scientificName: "Phyllanthus emblica", status: "native" },
    { commonName: "Tulsi", scientificName: "Ocimum tenuiflorum", status: "native" },
    { commonName: "Vetiver (khus)", scientificName: "Chrysopogon zizanioides", status: "native" },
    { commonName: "Lantana", scientificName: "Lantana camara", status: "invasive" },
    { commonName: "Congress grass", scientificName: "Parthenium hysterophorus", status: "invasive" },
    { commonName: "Vilayati babul", scientificName: "Prosopis juliflora", status: "invasive" },
    { commonName: "Siam weed", scientificName: "Chromolaena odorata", status: "invasive" },
  ],
  STATUSES: ["native", "invasive", "unknown"],
  CONFIDENCE: ["sure", "maybe", "unknown"],

  // Check a species record. Gives back a list of problems.
  check(record) {
    const problems = [];
    if (!record.commonName) problems.push("Choose a plant, or type its name.");
    if (record.commonName.length > 80 || record.scientificName.length > 80) problems.push("The plant name is too long.");
    if (!this.STATUSES.includes(record.status)) problems.push("Choose native, invasive or unknown.");
    if (!this.CONFIDENCE.includes(record.confidence)) problems.push("Choose how sure you are.");
    if (record.coverPct !== null && !(record.coverPct >= 0 && record.coverPct <= 100)) {
      problems.push("Cover must be a percentage between 0 and 100.");
    }
    return problems;
  },

  // Add a species to a zone from the form. Gives back { ok, problems, record }.
  async add(zone, form) {
    let picked = this.PICK_LIST.find((p) => p.commonName === form.pick);
    if (!picked) {
      picked = { commonName: (form.otherName || "").trim(), scientificName: (form.otherScientific || "").trim(),
                 status: form.otherStatus || "unknown" };
    }
    const record = {
      id: EcoSync.records.makeId(),
      zoneId: zone.id,
      surveyId: zone.surveyId,
      zoneCode: zone.code,
      commonName: picked.commonName,
      scientificName: picked.scientificName,
      status: picked.status,
      coverPct: EcoSync.records.toNumber(form.coverPct),
      confidence: form.confidence || "",
      recordedBy: (form.recordedBy || "").trim().slice(0, 40),
      notes: (form.notes || "").trim().slice(0, 300),
    };
    const problems = this.check(record);
    if (problems.length > 0) return { ok: false, problems };
    await EcoSync.storage.save("species", record);
    return { ok: true, record };
  },

  list(zoneId) {
    return EcoSync.storage.find("species", "zoneId", zoneId);
  },

  listForSurvey(surveyId) {
    return EcoSync.storage.find("species", "surveyId", surveyId);
  },

  remove(id) {
    return EcoSync.storage.remove("species", id);
  },
};
