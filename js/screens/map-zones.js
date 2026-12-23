// map-zones.js - adds zones to the Map tab.        Features C6, D1, D2, D3, D4, D6, D7
// Draw areas by hand and label them: vegetated, naturally barren or degraded.
// (In Version 2, an automatic "greenness" check could suggest these zones.)

EcoSync.screens.mapZones = {
  toolButtons: [
    `<select id="zone-label" aria-label="Label for the next zone">
       <option value="degraded">degraded</option>
       <option value="vegetated">vegetated</option>
       <option value="naturally barren">naturally barren</option>
     </select>`,
    `<button class="button small" data-tool="zone">▱ Draw zone</button>`,
  ],

  selectedId: null,

  startTool(map, tool) {
    if (tool !== "zone") return;
    const label = document.getElementById("zone-label").value;
    map.photoMap.pm.enableDraw("Polygon", { pathOptions: { color: EcoSync.zones.LABELS[label].colour } });
    map.instruct(`Click each corner of the ${label} zone. Click the first corner again to finish.`);
  },

  async created(map, mode, layer) {
    if (mode !== "zone") return;
    const points = layer.getLatLngs()[0].map((ll) => map.fromLatLng(ll));
    const label = document.getElementById("zone-label").value;
    const result = await EcoSync.zones.save({ surveyId: map.survey.id, label, points });
    if (!result.ok) { EcoSync.say(result.problems[0]); return; }
    map.remember("zones", null, result.zone.id);
    map.select(this, result.zone.id);
    EcoSync.say(`Zone ${result.zone.code} (${label}) saved.`);
  },

  // Draw every zone in its colour, see-through so the photo shows (D1, D3).
  async draw(map) {
    this.zones = await EcoSync.zones.list(map.survey.id);
    this.layers = {};   // zone id -> its shape on the map
    for (const zone of this.zones) {
      const colour = EcoSync.zones.LABELS[zone.label].colour;
      const layer = L.polygon(zone.points.map(([x, y]) => map.toLatLng(x, y)), {
        color: colour, weight: zone.id === this.selectedId ? 5 : 2, fillColor: colour, fillOpacity: 0.35,
      });
      layer.bindTooltip(`${zone.code} ${zone.label}`, { sticky: true });
      layer.on("click", () => {
        if (document.querySelector('[data-tool="target"].active')) return; // adding a target, not choosing a zone
        map.select(this, zone.id);
        map.drawAll();
      });
      layer.on("pm:edit", () => map.shapeEdited("zone", zone, layer));
      layer.addTo(map.shapesLayer);
      this.layers[zone.id] = layer;
    }
  },

  // The panel: percentages, the list of zones, and the chosen zone's details.
  async panel(map) {
    const esc = EcoSync.esc;
    const zones = this.zones;
    const s = EcoSync.zones.summary(map.boundary, zones);
    let html = `<h3>Land cover</h3>`;
    if (s.boundaryM2) {
      html += `<ul class="cover">
        <li><span class="swatch-dot" style="background:#3E5C3A"></span> Vegetated: <b>${s.vegetatedPct}%</b></li>
        <li><span class="swatch-dot" style="background:#A0442C"></span> Bare: <b>${s.barePct}%</b>
            <span class="small-print">(degraded ${s.degradedPct}%)</span></li>
        <li><span class="swatch-dot" style="background:#FAF6EE;border:1px solid #9A9188"></span> Not labelled: ${s.notLabelledPct}%</li></ul>`;
    } else {
      html += `<p class="small-print">Draw the boundary to see percentages.</p>`;
    }

    html += `<h3>Zones</h3>`;
    html += zones.length === 0 ? `<p class="empty">No zones yet.</p>` : `<ul class="zone-list">` + zones.map((z) => {
      const m2 = EcoSync.geometry.cm2ToM2(EcoSync.geometry.areaCm2(z.points));
      return `<li><button class="link-button" data-zone="${esc(z.id)}">${z.id === this.selectedId ? "▶ " : ""}<b>${esc(z.code)}</b> ${esc(z.label)} · ${m2.toFixed(3)} m²</button></li>`;
    }).join("") + `</ul>`;

    const zone = zones.find((z) => z.id === this.selectedId);
    if (zone) html += await this.zoneDetails(map, zone);
    return html;
  },

  // Details of one zone: label (D4), photos and notes (C6), species (D7).
  async zoneDetails(map, zone) {
    const esc = EcoSync.esc;
    const labels = Object.keys(EcoSync.zones.LABELS).map((l) =>
      `<option ${l === zone.label ? "selected" : ""}>${l}</option>`).join("");
    const photos = await EcoSync.photos.list(map.survey.id);
    const photoBoxes = photos.map((p) => `<label class="tick"><input type="checkbox" data-photo="${esc(p.id)}"
        ${zone.photoIds.includes(p.id) ? "checked" : ""}> ${p.kind === "ground" ? "🌱" : "📷"} ${esc(p.fileName)}</label>`).join("");
    const species = await EcoSync.species.list(zone.id);
    const speciesRows = species.map((sp) => `<li><b>${esc(sp.commonName)}</b> <i>${esc(sp.scientificName)}</i>
        · ${sp.status === "invasive" ? "⚠ invasive" : esc(sp.status)} · ${sp.coverPct ?? "?"}% · ${esc(sp.confidence)}
        <button class="link-button" data-remove-species="${esc(sp.id)}">✖</button></li>`).join("");
    const pick = EcoSync.species.PICK_LIST.map((p) => `<option>${esc(p.commonName)}</option>`).join("");
    const outside = map.boundary && !EcoSync.geometry.allInside(zone.points, map.boundary.points);

    return `
      <div class="zone-details">
        <h3>Zone ${esc(zone.code)}</h3>
        ${outside ? `<p class="warn-line">⚠ Part of this zone is outside the boundary.</p>` : ""}
        <p class="small-print">${esc(EcoSync.zones.LABELS[zone.label].words)}</p>
        <label>Label <select id="zone-edit-label">${labels}</select></label>
        <label>Notes <textarea id="zone-notes" rows="2">${esc(zone.notes)}</textarea></label>
        <details><summary>Photos of this zone (${zone.photoIds.length})</summary>${photoBoxes || "<p>No photos yet.</p>"}</details>
        <h3>Plant species</h3>
        <ul class="species-list">${speciesRows || "<li class='empty'>None recorded.</li>"}</ul>
        <form id="species-form" novalidate>
          <div class="problems" hidden></div>
          <label>Plant <select name="pick">${pick}<option value="">Other (type it)</option></select></label>
          <div id="other-plant" hidden>
            <label>Common name <input name="otherName"></label>
            <label>Scientific name <input name="otherScientific"></label>
            <label>Native or invasive <select name="otherStatus"><option>unknown</option><option>native</option><option>invasive</option></select></label>
          </div>
          <label>Rough cover (%) <input name="coverPct" type="number" min="0" max="100"></label>
          <label>How sure are you? <select name="confidence"><option>sure</option><option>maybe</option><option>unknown</option></select></label>
          <label>Recorded by (initials) <input name="recordedBy" maxlength="40"></label>
          <button class="button small" type="submit">＋ Add species</button>
        </form>
        <div class="button-row"><button class="button small danger" id="zone-delete">Delete zone</button></div>
      </div>`;
  },

  connectPanel(map) {
    for (const button of document.querySelectorAll("[data-zone]")) {
      button.addEventListener("click", () => { map.select(this, button.dataset.zone); map.drawAll(); });
    }
    const zone = (this.zones || []).find((z) => z.id === this.selectedId);
    if (!zone) return;

    const saveZone = async (changes) => {
      const before = structuredClone(zone);
      const result = await EcoSync.zones.save(Object.assign({}, zone, changes));
      if (!result.ok) { EcoSync.say(result.problems[0]); return; }
      map.remember("zones", before, zone.id);
      await map.drawAll();
    };
    document.getElementById("zone-edit-label").addEventListener("change", (e) => saveZone({ label: e.target.value }));
    document.getElementById("zone-notes").addEventListener("change", (e) => saveZone({ notes: e.target.value }));
    for (const box of document.querySelectorAll("[data-photo]")) {
      box.addEventListener("change", () => {
        const ids = [...document.querySelectorAll("[data-photo]:checked")].map((b) => b.dataset.photo);
        saveZone({ photoIds: ids });
      });
    }

    const form = document.getElementById("species-form");
    form.querySelector('[name="pick"]').addEventListener("change", (e) => {
      document.getElementById("other-plant").hidden = e.target.value !== "";
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const result = await EcoSync.species.add(zone, EcoSync.readForm(form));
      if (!result.ok) { EcoSync.showProblems(form, result.problems); return; }
      EcoSync.say(`${result.record.commonName} added to ${zone.code}.`);
      await map.showPanel();
    });
    for (const button of document.querySelectorAll("[data-remove-species]")) {
      button.addEventListener("click", async () => {
        await EcoSync.species.remove(button.dataset.removeSpecies);
        await map.showPanel();
      });
    }

    document.getElementById("zone-delete").addEventListener("click", async () => {
      if (!(await EcoSync.askSure(`Delete zone ${zone.code} and its plant species?`))) return;
      await EcoSync.zones.remove(zone.id);
      this.selectedId = null;
      await map.drawAll();
    });
  },

  async drawWorld(map, world, gps) {
    for (const zone of await EcoSync.zones.list(map.survey.id)) {
      const colour = EcoSync.zones.LABELS[zone.label].colour;
      L.polygon(zone.points.map(([x, y]) => gps(x, y)), { color: colour, fillColor: colour, fillOpacity: 0.35, weight: 1 })
        .bindTooltip(`${zone.code} ${zone.label}`).addTo(world);
    }
  },

  focus(map, id) {
    const zone = (this.zones || []).find((z) => z.id === id);
    if (zone) { map.select(this, id); map.photoMap.fitBounds(this.layers[id].getBounds(), { maxZoom: 2 }); map.drawAll(); }
  },
};

EcoSync.screens.map.addOns.push(EcoSync.screens.mapZones);
