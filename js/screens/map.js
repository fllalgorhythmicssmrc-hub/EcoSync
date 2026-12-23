// map.js - the Map tab: the calibrated photo with a cm grid,          Features C1, C2, C3, D3
// the survey boundary, and a world map.
//
// The map uses Leaflet. Leaflet usually shows the world, but with
// "CRS.Simple" it shows a flat picture instead: our photo, in pixels.
// Everything is SAVED in cm; we only turn cm into photo pixels to draw it.
//
// Stage 6 adds zones (map-zones.js) and Stage 7 adds targets
// (map-targets.js). They plug in here through "addOns".

EcoSync.screens.map = {
  addOns: [],   // map-zones.js and map-targets.js add themselves here

  async show(surveyId, focusId) {
    const esc = EcoSync.esc;
    const survey = await EcoSync.records.getSurvey(surveyId);
    if (!survey) throw new Error("This survey was not found. It may have been deleted.");
    const site = await EcoSync.records.getSite(survey.siteId);
    const cal = await EcoSync.calibration.get(surveyId);
    this.survey = survey;
    this.site = site;
    this.cal = cal;
    this.undoList = [];
    this.mode = null;

    const tools = [`<button class="button small" data-tool="boundary">▱ Draw boundary</button>`]
      .concat(this.addOns.flatMap((addOn) => addOn.toolButtons || []))
      .concat([`<button class="button small secondary" data-tool="edit">✥ Move corners</button>`,
               `<button class="button small secondary" data-tool="undo">↶ Undo</button>`]).join("");

    EcoSync.show(`
      ${EcoSync.surveyTabs(survey, site, "map")}
      <section class="card">
        <div class="title-row">
          <h2>Map</h2>
          <details class="help"><summary>What is this?</summary>
            The calibrated photo with a grid every few cm. Move the pointer to see
            x and y. Draw the survey boundary first (click each corner, then click
            the first corner again to finish). Then draw zones and add targets.
            Undo is always there.</details>
        </div>
        ${cal ? `
          <div class="map-tools">${tools}</div>
          <p id="map-instruction" class="instruction">👉 Choose a tool above.</p>
          <div class="map-layout">
            <div id="photo-map" class="photo-map"></div>
            <aside id="map-panel" class="map-panel"></aside>
          </div>
          <p id="map-readout" class="readout" role="status">Move the pointer over the photo to see x and y.</p>`
        : `<p class="empty">This survey has no calibration yet.</p>
           <p><a class="button" href="#/survey/${esc(survey.id)}/calibrate">Go to Calibrate</a></p>`}
      </section>

      <section class="card">
        <h2>World map</h2>
        <p class="small-print">Map pictures come from OpenStreetMap and need the internet.
           With Wi-Fi off it stays grey, but everything above still works.
           Phone GPS is only good to a few metres, so use this map to find the
           site, and the photo above to find the targets.</p>
        <div id="world-map" class="world-map"></div>
      </section>`);

    if (cal) await this.buildPhotoMap();
    await this.buildWorldMap();
    if (cal) this.focus(focusId);
  },

  // ---------- Turning cm into map positions and back ----------

  toLatLng(x, y) {
    const [px, py] = EcoSync.calibration.cmToPixel(this.cal, x, y);
    return L.latLng(-py, px);
  },

  fromLatLng(latlng) {
    const cm = EcoSync.calibration.pixelToCm(this.cal, latlng.lng, -latlng.lat);
    return [Math.round(cm.x * 10) / 10, Math.round(cm.y * 10) / 10];
  },

  // ---------- The photo map ----------

  async buildPhotoMap() {
    const photo = await EcoSync.photos.get(this.cal.photoId);
    if (this.photoMap) this.photoMap.remove();
    if (this.pictureLink) URL.revokeObjectURL(this.pictureLink);
    this.pictureLink = URL.createObjectURL(photo.view || photo.file);

    const map = L.map("photo-map", { crs: L.CRS.Simple, minZoom: -5, maxZoom: 4, zoomSnap: 0.25, attributionControl: false });
    this.photoMap = map;
    L.imageOverlay(this.pictureLink, [[-photo.heightPx, 0], [0, photo.widthPx]], { pmIgnore: true }).addTo(map);

    // Fit the plot (plus a little extra) on the screen.
    const w = this.site.plotWidthCm, l = this.site.plotLengthCm;
    map.fitBounds(L.latLngBounds([this.toLatLng(-0.1 * w, -0.1 * l), this.toLatLng(1.1 * w, 1.1 * l),
                                  this.toLatLng(-0.1 * w, 1.1 * l), this.toLatLng(1.1 * w, -0.1 * l)]));

    this.gridLayer = L.layerGroup().addTo(map);
    this.shapesLayer = L.featureGroup().addTo(map);
    this.drawGrid();
    await this.drawAll();

    // Show x and y under the pointer (C5).
    map.on("mousemove", (event) => {
      const [x, y] = this.fromLatLng(event.latlng);
      document.getElementById("map-readout").textContent = `Pointer at x = ${Math.round(x)} cm, y = ${Math.round(y)} cm`;
    });

    // Geoman: the drawing tools. We use our own buttons, not Geoman's toolbar.
    map.pm.setGlobalOptions({ snappable: false, pmIgnore: false });
    map.on("pm:create", (event) => this.created(event));
    this.connectTools();
  },

  // A grid line every few cm, with numbers along the x and y axes.
  drawGrid() {
    const w = this.site.plotWidthCm, l = this.site.plotLengthCm;
    const step = this.niceStep(Math.max(w, l) / 10);
    const line = { color: "#FAF6EE", weight: 1, opacity: 0.7, interactive: false, pmIgnore: true };
    const axis = { color: "#C9A227", weight: 3, interactive: false, pmIgnore: true };
    const label = (x, y, text) => L.marker(this.toLatLng(x, y), {
      icon: L.divIcon({ className: "grid-label", html: text, iconSize: null }), interactive: false, pmIgnore: true });

    for (let x = 0; x <= w + 0.01; x += step) {
      L.polyline([this.toLatLng(x, 0), this.toLatLng(x, l)], x === 0 ? axis : line).addTo(this.gridLayer);
      label(x, -step * 0.4, `${Math.round(x)}`).addTo(this.gridLayer);
    }
    for (let y = 0; y <= l + 0.01; y += step) {
      L.polyline([this.toLatLng(0, y), this.toLatLng(w, y)], y === 0 ? axis : line).addTo(this.gridLayer);
      if (y > 0) label(-step * 0.5, y, `${Math.round(y)}`).addTo(this.gridLayer);
    }
    label(w + step * 0.6, 0, "x cm →").addTo(this.gridLayer);
    label(-step * 0.5, l + step * 1.1, "↑ y cm").addTo(this.gridLayer);

    // The 3 markers.
    for (const [name, x, y] of [["O", 0, 0], ["X", this.cal.distXcm, 0], ["Y", 0, this.cal.distYcm]]) {
      L.circleMarker(this.toLatLng(x, y), { radius: 7, color: "#FAF6EE", fillColor: "#5C4033", fillOpacity: 1, pmIgnore: true, interactive: false })
        .bindTooltip(name, { permanent: true, direction: "right", className: "marker-label" }).addTo(this.gridLayer);
    }
  },

  // A tidy grid spacing: 1, 2, 5, 10, 20, 50, 100 ... cm
  niceStep(rough) {
    for (const step of [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000]) {
      if (step >= rough) return step;
    }
    return 10000;
  },

  // Draw the boundary, then whatever the add-ons draw (zones, targets).
  async drawAll() {
    this.shapesLayer.clearLayers();
    this.boundary = await EcoSync.zones.getBoundary(this.survey.id);
    if (this.boundary) {
      const layer = L.polygon(this.boundary.points.map(([x, y]) => this.toLatLng(x, y)),
        { color: "#C9A227", weight: 4, fill: false, dashArray: "10 6" });
      layer.on("pm:edit", () => this.shapeEdited("boundary", this.boundary, layer));
      layer.addTo(this.shapesLayer);
    }
    for (const addOn of this.addOns) await addOn.draw(this);
    await this.showPanel();
  },

  // The side panel: summary, plus whatever the add-ons show.
  async showPanel(selected) {
    const panel = document.getElementById("map-panel");
    if (!panel) return;
    let html = "";
    if (this.boundary) {
      const m2 = EcoSync.geometry.cm2ToM2(EcoSync.geometry.areaCm2(this.boundary.points));
      html += `<h3>Survey boundary</h3><p>Area: <b>${m2.toFixed(2)} m²</b></p>`;
    } else {
      html += `<h3>Survey boundary</h3><p class="empty">Not drawn yet. Click “Draw boundary”.</p>`;
    }
    for (const addOn of this.addOns) html += await addOn.panel(this, selected);
    panel.innerHTML = html;
    for (const addOn of this.addOns) if (addOn.connectPanel) addOn.connectPanel(this, selected);
  },

  // ---------- Tools ----------

  connectTools() {
    for (const button of document.querySelectorAll("[data-tool]")) {
      button.addEventListener("click", () => this.useTool(button.dataset.tool));
    }
  },

  instruct(text) {
    document.getElementById("map-instruction").textContent = "👉 " + text;
  },

  stopTools() {
    const map = this.photoMap;
    map.pm.disableDraw();
    if (map.pm.globalEditModeEnabled()) map.pm.disableGlobalEditMode();
    for (const button of document.querySelectorAll("[data-tool]")) button.classList.remove("active");
  },

  async useTool(tool) {
    const map = this.photoMap;
    const wasEditing = map.pm.globalEditModeEnabled();
    const button = document.querySelector(`[data-tool="${tool}"]`);
    const wasActive = button.classList.contains("active");
    this.stopTools();
    // Clicking a tool that is already on turns it off.
    if (wasActive && tool !== "undo" && tool !== "edit") { this.instruct("Choose a tool above."); return; }
    if (tool === "undo") return this.undo();
    if (tool === "edit") {
      if (wasEditing) { this.instruct("Done moving corners."); return; }
      map.pm.enableGlobalEditMode({ allowSelfIntersection: false });
      document.querySelector('[data-tool="edit"]').classList.add("active");
      this.instruct("Drag a corner (or a target) to move it. Click “Move corners” again when done.");
      return;
    }
    document.querySelector(`[data-tool="${tool}"]`).classList.add("active");
    this.mode = tool;
    if (tool === "boundary") {
      map.pm.enableDraw("Polygon", { pathOptions: { color: "#C9A227" } });
      this.instruct("Click each corner of the survey area. Click the first corner again to finish.");
    }
    for (const addOn of this.addOns) if (addOn.startTool) addOn.startTool(this, tool);
  },

  // Geoman finished drawing a shape or a point.
  async created(event) {
    const layer = event.layer;
    this.photoMap.removeLayer(layer); // we draw it again from what is saved
    if (this.mode === "boundary") {
      const points = layer.getLatLngs()[0].map((ll) => this.fromLatLng(ll));
      const before = this.boundary;
      const result = await EcoSync.zones.saveBoundary(this.survey.id, points);
      if (!result.ok) { EcoSync.say(result.problems[0]); return; }
      this.remember("zones", before, result.boundary.id);
      EcoSync.say("Boundary saved.");
    } else {
      for (const addOn of this.addOns) if (addOn.created) await addOn.created(this, this.mode, layer);
    }
    this.stopTools();
    this.instruct("Choose a tool above.");
    await this.drawAll();
  },

  // A shape's corners were moved: save its new points in cm.
  async shapeEdited(kind, record, layer) {
    const before = structuredClone(record);
    const points = layer.getLatLngs()[0].map((ll) => this.fromLatLng(ll));
    const result = kind === "boundary"
      ? await EcoSync.zones.saveBoundary(this.survey.id, points)
      : await EcoSync.zones.save(Object.assign({}, record, { points }));
    if (!result.ok) { EcoSync.say(result.problems[0]); return; }
    this.remember("zones", before, record.id);
    await this.showPanel();
  },

  // ---------- Undo ----------
  // Before each change we remember how the record looked (or that it was new).

  remember(table, before, id) {
    this.undoList.push({ table, before: before ? structuredClone(before) : null, id });
  },

  async undo() {
    const last = this.undoList.pop();
    if (!last) { EcoSync.say("Nothing to undo."); return; }
    if (last.before) await EcoSync.storage.save(last.table, last.before);
    else await EcoSync.storage.remove(last.table, last.id);
    EcoSync.say("Undone.");
    await this.drawAll();
  },

  // Choose one zone or target to show in the panel (only one at a time).
  select(chosenAddOn, id) {
    for (const addOn of this.addOns) addOn.selectedId = null;
    chosenAddOn.selectedId = id;
  },

  // Zoom to one target or zone (used by "Show on map").
  focus(id) {
    for (const addOn of this.addOns) if (id && addOn.focus) addOn.focus(this, id);
  },

  // ---------- The world map (C1) ----------

  async buildWorldMap() {
    const box = document.getElementById("world-map");
    if (this.worldMap) { this.worldMap.remove(); this.worldMap = null; }
    const site = this.site;
    if (site.originLat === null) {
      box.innerHTML = `<p class="empty">Type the GPS of marker O on the site to see it on the world map.</p>`;
      box.classList.add("no-map");
      return;
    }
    const map = L.map(box, { maxZoom: 19 }).setView([site.originLat, site.originLon], 19);
    this.worldMap = map;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19, attribution: "© OpenStreetMap contributors", pmIgnore: true,
    }).addTo(map);

    const gps = (x, y) => {
      const p = EcoSync.gps.toLatLon(x, y, site.originLat, site.originLon, site.yBearingDeg);
      return [p.lat, p.lon];
    };
    L.circleMarker([site.originLat, site.originLon], { radius: 8, color: "#5C4033", fillColor: "#5C4033", fillOpacity: 1 })
      .bindTooltip(`${site.code} marker O`, { permanent: true, direction: "right" }).addTo(map);

    const boundary = await EcoSync.zones.getBoundary(this.survey.id);
    if (boundary) L.polygon(boundary.points.map(([x, y]) => gps(x, y)), { color: "#C9A227", fill: false }).addTo(map);
    for (const addOn of this.addOns) if (addOn.drawWorld) await addOn.drawWorld(this, map, gps);

    // Photos that have GPS inside them (or typed in).
    const photos = await EcoSync.photos.list(this.survey.id);
    for (const photo of photos.filter((p) => p.lat !== null)) {
      L.circleMarker([photo.lat, photo.lon], { radius: 6, color: "#5F8597", fillColor: "#5F8597", fillOpacity: 0.8 })
        .bindPopup(`📷 ${EcoSync.esc(photo.fileName)}`).addTo(map);
    }
  },
};
