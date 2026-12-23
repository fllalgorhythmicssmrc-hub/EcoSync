// map-targets.js - adds planting targets to the Map tab.        Features C4, C5, D5, E4
// Click "Add target", then click inside a degraded zone. Drag a dot to move it.
// Dots: ochre = waiting, moss = approved, clay with a cross = rejected,
// red with "!" = has a problem (for example outside the boundary).

EcoSync.screens.mapTargets = {
  toolButtons: [`<button class="button small" data-tool="target">📍 Add target</button>`],

  selectedId: null,

  startTool(map, tool) {
    if (tool !== "target") return;
    map.instruct("Click inside a degraded (clay red) zone to add a target. Keep clicking to add more.");
    if (this.clickConnected === map.photoMap) return;
    this.clickConnected = map.photoMap;
    map.photoMap.on("click", async (event) => {
      if (!document.querySelector('[data-tool="target"].active')) return;
      const [x, y] = map.fromLatLng(event.latlng);
      const result = await EcoSync.targets.add(map.survey, x, y);
      if (!result.ok) { EcoSync.say(result.problems[0]); return; }
      map.remember("targets", null, result.target.id);
      map.select(this, result.target.id);
      EcoSync.say(`${result.target.code} added at x = ${Math.round(x)} cm, y = ${Math.round(y)} cm.`);
      await map.drawAll();
    });
  },

  async draw(map) {
    const site = map.site;
    const zones = await EcoSync.zones.list(map.survey.id);
    this.targets = await EcoSync.targets.list(map.survey.id);
    this.markers = {};
    for (const target of this.targets) {
      target.problems = EcoSync.targets.problems(target, map.boundary, zones, site);
      const look = target.status === "rejected" ? "rejected"
        : target.problems.length ? "problem" : target.status;
      const symbol = { rejected: "✖", problem: "!", approved: "✔", waiting: "" }[look];
      const marker = L.marker(map.toLatLng(target.x, target.y), {
        draggable: target.status !== "rejected",
        pmIgnore: true,
        icon: L.divIcon({ className: `target-dot ${look}${target.id === this.selectedId ? " selected" : ""}`,
                          html: symbol, iconSize: [22, 22] }),
      });
      marker.bindTooltip(`${target.code} (${Math.round(target.x)}, ${Math.round(target.y)})`, { direction: "top" });
      marker.on("click", () => { map.select(this, target.id); map.drawAll(); });
      marker.on("dragend", async () => {
        const before = structuredClone(target);
        delete before.problems;
        const [x, y] = map.fromLatLng(marker.getLatLng());
        const result = await EcoSync.targets.move(await EcoSync.targets.get(target.id), x, y);
        map.remember("targets", before, target.id);
        map.select(this, target.id);
        if (result.problems.length) EcoSync.say(`${target.code}: ${result.problems[0]}`);
        await map.drawAll();
      });
      marker.addTo(map.shapesLayer);
      this.markers[target.id] = marker;
    }
  },

  async panel(map) {
    const esc = EcoSync.esc;
    const c = EcoSync.targets.counts(this.targets);
    let html = `<h3>Targets</h3><p>${c.total} targets · <b>${c.approved} approved</b> · ${c.rejected} rejected</p>`;
    if (c.total) {
      html += `<p><a href="#/survey/${esc(map.survey.id)}/targets">Open the targets table →</a></p>`;
      html += `<ul class="zone-list">` + this.targets.map((t) => `<li><button class="link-button" data-target="${esc(t.id)}">
        ${t.id === this.selectedId ? "▶ " : ""}<b>${esc(t.code)}</b> (${Math.round(t.x)}, ${Math.round(t.y)}) ·
        ${esc(t.status)}${t.problems.length ? " ⚠" : ""}</button></li>`).join("") + `</ul>`;
    }
    const target = this.targets.find((t) => t.id === this.selectedId);
    if (target) {
      html += `<div class="zone-details">
        <h3>Target ${esc(target.code)}</h3>
        <p class="xy">x = <b>${target.x}</b> cm, y = <b>${target.y}</b> cm</p>
        <p class="small-print">${target.zoneCode ? `In zone ${esc(target.zoneCode)} (${esc(target.zoneLabel)}).` : "Not in a degraded zone."}
          ${target.lat !== null ? ` GPS about ${target.lat}, ${target.lon}.` : ""}</p>
        ${target.problems.map((p) => `<p class="warn-line">⚠ ${esc(p)}</p>`).join("")}
        <p>Status: <b>${esc(target.status)}</b></p>
        <label>Name (optional) <input id="target-label" maxlength="40" value="${esc(target.label)}"></label>
        <label>Notes <textarea id="target-notes" rows="2">${esc(target.notes)}</textarea></label>
        <div class="button-row">
          <button class="button small approve" data-status="approved" ${target.problems.length ? "disabled" : ""}>✔ Approve</button>
          <button class="button small secondary" data-status="rejected">✖ Reject</button>
          <button class="button small secondary" data-status="waiting">Waiting</button>
          <button class="button small danger" id="target-delete">Delete</button>
        </div></div>`;
    }
    return html;
  },

  connectPanel(map) {
    for (const button of document.querySelectorAll("[data-target]")) {
      button.addEventListener("click", () => { map.select(this, button.dataset.target); map.drawAll(); });
    }
    const target = (this.targets || []).find((t) => t.id === this.selectedId);
    if (!target) return;
    const fresh = async () => EcoSync.targets.get(target.id);

    for (const button of document.querySelectorAll("[data-status]")) {
      button.addEventListener("click", async () => {
        const record = await fresh();
        const before = structuredClone(record);
        const result = await EcoSync.targets.setStatus(record, button.dataset.status);
        if (!result.ok) { EcoSync.say(result.problems[0]); return; }
        map.remember("targets", before, record.id);
        await map.drawAll();
      });
    }
    const saveWords = async () => {
      const record = await fresh();
      map.remember("targets", structuredClone(record), record.id);
      await EcoSync.targets.rename(record, document.getElementById("target-label").value,
                                   document.getElementById("target-notes").value);
      EcoSync.say("✔ Saved");
    };
    document.getElementById("target-label").addEventListener("change", saveWords);
    document.getElementById("target-notes").addEventListener("change", saveWords);
    document.getElementById("target-delete").addEventListener("click", async () => {
      if (!(await EcoSync.askSure(`Delete target ${target.code}? Its ID will not be used again.`))) return;
      const record = await fresh();
      map.remember("targets", record, record.id);
      await EcoSync.targets.remove(record.id);
      this.selectedId = null;
      await map.drawAll();
    });
  },

  async drawWorld(map, world, gps) {
    for (const target of await EcoSync.targets.list(map.survey.id)) {
      if (target.status === "rejected") continue;
      L.circleMarker(gps(target.x, target.y), { radius: 5, color: "#5C4033", fillColor: "#C9A227", fillOpacity: 1, weight: 1 })
        .bindTooltip(target.code).addTo(world);
    }
  },

  focus(map, id) {
    const marker = this.markers && this.markers[id];
    if (!marker) return;
    map.select(this, id);
    map.photoMap.setView(marker.getLatLng(), Math.max(map.photoMap.getZoom(), 0.5));
    map.drawAll();
  },
};

EcoSync.screens.map.addOns.push(EcoSync.screens.mapTargets);
