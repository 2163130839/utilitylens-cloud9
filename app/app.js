(function () {
  "use strict";

  const logic = globalThis.UtilityLens;
  const STORAGE_KEY = "utilitylens-v1";
  const mapNames = Object.keys(logic.MAPS);
  const demoEvents = logic.generateSampleEvents();
  const filters = { map: mapNames[0], side: "", role: "", type: "", phase: "", player: "", from: 1, to: 20 };
  const state = { events: demoEvents, source: { kind: "demo", label: "Synthetic demo data" }, filters, mode: "both", primary: logic.DEMO_PLAYERS[0], peer: logic.DEMO_PLAYERS[1], rounds: [] };
  const els = {};
  let toastTimer = null;

  function $$(selector, parent = document) { return [...parent.querySelectorAll(selector)]; }
  function $(id) { return document.getElementById(id); }
  function text(node, value) { node.textContent = value; return node; }
  function create(name, className, value) { const node = document.createElement(name); if (className) node.className = className; if (value != null) node.textContent = value; return node; }
  function option(value, labelText, selected = false) { const node = create("option"); node.value = value; node.textContent = labelText; node.selected = selected; return node; }
  function showToast(message, duration = 3600) {
    clearTimeout(toastTimer);
    text(els.toast, message); els.toast.hidden = false;
    toastTimer = setTimeout(() => { els.toast.hidden = true; }, duration);
  }
  function safeFilename(value) { return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 54) || "utilitylens"; }
  function download(filename, contents, mime) {
    const blob = new Blob([contents], { type: mime });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url; anchor.download = filename; document.body.appendChild(anchor); anchor.click(); anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function persist() {
    try {
      const payload = { version: 1, source: state.source.kind === "imported" ? state.source : null, events: state.source.kind === "imported" ? state.events : null, filters: state.filters, primary: state.primary, peer: state.peer };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      els.storageStatus.classList.remove("storage-error"); text(els.storageLabel, "Data stays in this browser.");
    } catch {
      els.storageStatus.classList.add("storage-error"); text(els.storageLabel, "Browser storage unavailable; session is temporary.");
    }
  }
  function loadPersistence() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const payload = JSON.parse(raw);
      if (payload?.version !== 1) return;
      if (payload.source?.kind === "imported" && Array.isArray(payload.events)) {
        state.events = logic.normalizeEvents(payload.events);
        state.source = payload.source;
      }
      if (payload.filters && typeof payload.filters === "object") Object.assign(state.filters, payload.filters);
      if (!mapNames.includes(state.filters.map)) state.filters.map = mapNames[0];
      ["side", "role", "type", "phase", "player"].forEach((field) => { if (typeof state.filters[field] !== "string") state.filters[field] = ""; });
      state.filters.from = Number.isInteger(Number(state.filters.from)) ? Number(state.filters.from) : 1;
      state.filters.to = Number.isInteger(Number(state.filters.to)) ? Number(state.filters.to) : 20;
      if (typeof payload.primary === "string") state.primary = payload.primary;
      if (typeof payload.peer === "string") state.peer = payload.peer;
    } catch {
      try { localStorage.removeItem(STORAGE_KEY); } catch {}
    }
  }

  function setupElements() {
    ["datasetLabel", "datasetKind", "datasetDetail", "resetFilters", "filterMap", "filterSide", "filterRole", "filterType", "filterPhase", "filterPlayer", "mapSubtitle", "mapStage", "mapEmpty", "mapEmptyTitle", "mapEmptyDetail", "utilityDots", "operatorDots", "densityKey", "dotKey", "utilityCount", "operatorCount", "eventCount", "profilePrimary", "profilePeer", "primaryMeta", "peerMeta", "profileMetrics", "profileNote", "timelineChart", "timelineHelp", "roundWindow", "roundStart", "roundEnd", "startLabel", "endLabel", "insightList", "storageStatus", "storageLabel", "openImport", "openSchema", "dataDialog", "dropZone", "importFile", "importHint", "importError", "restoreDemo", "schemaTitle", "toast"].forEach((name) => { els[name] = $(name.replace(/[A-Z]/g, (match) => `-${match.toLowerCase()}`)); });
    els.exportMenu = $("export-menu");
  }

  function populateFilters() {
    const selectData = [
      [els.filterMap, mapNames.map((map) => [map, map])],
      [els.filterSide, [["", "Any side"], ...logic.SIDES.map((value) => [value, logic.label(value)])]],
      [els.filterRole, [["", "Any role"], ...logic.ROLES.map((value) => [value, logic.label(value)])]],
      [els.filterType, [["", "Any event"], ...logic.TYPES.map((value) => [value, logic.label(value)])]],
      [els.filterPhase, [["", "Any phase"], ...logic.PHASES.map((value) => [value, logic.label(value)])]],
    ];
    for (const [select, choices] of selectData) {
      select.replaceChildren(...choices.map(([value, label]) => option(value, label)));
    }
    for (const [field, select] of [["map", els.filterMap], ["side", els.filterSide], ["role", els.filterRole], ["type", els.filterType], ["phase", els.filterPhase]]) select.value = state.filters[field];
    refreshPlayerFilter();
  }

  function refreshPlayerFilter() {
    const previous = state.filters.player;
    const withoutPlayer = logic.filterEvents(state.events, { ...state.filters, player: "", from: null, to: null });
    const players = [...new Set(withoutPlayer.map((event) => event.player))].sort((first, second) => first.localeCompare(second));
    els.filterPlayer.replaceChildren(option("", "Any player"), ...players.map((player) => option(player, player)));
    if (players.includes(previous)) {
      state.filters.player = previous; els.filterPlayer.value = previous;
    } else {
      state.filters.player = ""; els.filterPlayer.value = "";
    }
  }

  function refreshProfilePlayers(viewEvents) {
    const base = logic.filterEvents(state.events, { ...state.filters, player: "", from: null, to: null });
    const allPlayers = [...new Set(base.map((event) => event.player))];
    const ranked = logic.rankedOperatorPlayers(base);
    const players = [...ranked, ...allPlayers.filter((player) => !ranked.includes(player)).sort((first, second) => first.localeCompare(second))];
    if (!players.length) {
      els.profilePrimary.replaceChildren(option("", "No players")); els.profilePeer.replaceChildren(option("", "No players"));
      state.primary = ""; state.peer = ""; return;
    }
    if (!players.includes(state.primary)) state.primary = players[0];
    if (!players.includes(state.peer) || state.peer === state.primary) state.peer = players.find((player) => player !== state.primary) || state.primary;
    const choices = players.map((player) => option(player, player));
    els.profilePrimary.replaceChildren(...choices.map((node) => node.cloneNode(true)));
    els.profilePeer.replaceChildren(...choices.map((node) => node.cloneNode(true)));
    els.profilePrimary.value = state.primary; els.profilePeer.value = state.peer;
  }

  function syncDatasetLabel() {
    els.datasetLabel.classList.toggle("imported", state.source.kind === "imported");
    text(els.datasetKind, state.source.kind === "imported" ? "Imported event data" : "Synthetic demo data");
    const mapCount = new Set(state.events.map((event) => event.map)).size;
    text(els.datasetDetail, `${state.events.length.toLocaleString("en-US")} events · ${mapCount} ${mapCount === 1 ? "map" : "maps"} · ${state.source.kind === "imported" ? state.source.label : "offline"}`);
    els.restoreDemo.hidden = state.source.kind !== "imported";
  }

  function makeMetricRow(labelText, first, second, detail, meter = true) {
    const row = create("div", "metric-row");
    const heading = create("div", "metric-label");
    heading.append(create("span", "", labelText), create("small", "", detail));
    row.append(heading);
    const cells = create("div", "metric-grid");
    [first, second].forEach((profile) => {
      const cell = create("div", "metric-cell");
      const value = create("strong", "metric-value", profile.value);
      if (profile.empty) value.classList.add("is-empty");
      cell.append(value);
      if (profile.meta) cell.append(create("span", "metric-meta", profile.meta));
      if (meter && profile.ratio != null) {
        const bar = create("span", "meter");
        const fill = create("i"); fill.style.width = `${Math.max(0, Math.min(100, profile.ratio * 100))}%`; bar.append(fill); cell.append(bar);
      }
      if (profile.extra) cell.append(profile.extra);
      cells.append(cell);
    });
    row.append(cells); return row;
  }

  function profileValue(value, meta = "") { return { value: logic.percent(value), meta, ratio: value, empty: value == null }; }
  function profileCount(value, meta = "") { return { value: value == null ? "—" : String(value), meta, ratio: null, empty: value == null }; }

  function angleMeter(profile) {
    const visual = create("span", "angle-visual");
    const bar = create("span", "angled-meter");
    const total = profile?.engagements || 0;
    logic.ANGLES.forEach((angle) => { const fill = create("i", `angle-${angle}`); fill.style.width = `${total ? profile.angles[angle] / total * 100 : 0}%`; bar.append(fill); });
    const legend = create("small", "angle-caption", "L  ·  C  ·  R");
    visual.append(bar, legend);
    return visual;
  }
  function trendBars(profile) {
    const chart = create("span", "pick-trend");
    const trend = profile?.trend || [];
    const max = Math.min(Math.max(trend.length, 1), 20);
    trend.slice(-max).forEach((round) => chart.append(create("i", round.picked ? "picked" : "")));
    if (!trend.length) chart.append(create("i"));
    return chart;
  }

  function renderProfiles(viewEvents) {
    refreshProfilePlayers(viewEvents);
    const first = state.primary ? logic.operatorProfile(viewEvents, state.primary) : null;
    const second = state.peer ? logic.operatorProfile(viewEvents, state.peer) : null;
    const meta = (profile) => !profile?.observedRounds ? "No observed rounds" : `${profile.observedRounds} rounds · ${profile.engagements} Operator engagements`;
    text(els.primaryMeta, meta(first)); text(els.peerMeta, meta(second));
    els.profileMetrics.replaceChildren();
    els.profileMetrics.append(
      makeMetricRow("Operator pick rate", profileValue(first?.pickRate, first ? `${first.operatorRounds}/${first.observedRounds}` : ""), profileValue(second?.pickRate, second ? `${second.operatorRounds}/${second.observedRounds}` : ""), "distinct rounds"),
      makeMetricRow("First-blood rate", profileValue(first?.firstBloodRate, first ? `${first.firstBloodRounds}/${first.operatorRounds}` : ""), profileValue(second?.firstBloodRate, second ? `${second.firstBloodRounds}/${second.operatorRounds}` : ""), "Operator rounds"),
      makeMetricRow("Angle tendency", { value: first?.leadingAngles.length ? first.leadingAngles.map(logic.label).join(" /") : "—", meta: first?.engagements ? `${first.engagements}x` : "", ratio: null, empty: !first?.engagements, extra: angleMeter(first) }, { value: second?.leadingAngles.length ? second.leadingAngles.map(logic.label).join(" /") : "—", meta: second?.engagements ? `${second.engagements}x` : "", ratio: null, empty: !second?.engagements, extra: angleMeter(second) }, "most common angle", false),
      makeMetricRow("Aggression index", profileValue(first?.aggressionIndex, first ? `${first.aggressiveEngagements}/${first.engagements}` : ""), profileValue(second?.aggressionIndex, second ? `${second.aggressiveEngagements}/${second.engagements}` : ""), "aggressive Operator engagements"),
      makeMetricRow("Round pick trend", { value: "", meta: "", ratio: null, empty: !first?.trend.length, extra: trendBars(first) }, { value: "", meta: "", ratio: null, empty: !second?.trend.length, extra: trendBars(second) }, "oldest → newest", false)
    );
    text(els.profileNote, viewEvents.length ? "Rates use filtered events, not complete match logs." : "No events match the current filters.");
  }

  function updateTimelineBase() {
    const base = logic.filterEvents(state.events, { ...state.filters, from: null, to: null });
    state.rounds = logic.roundNumbers(base);
    if (!state.rounds.length) state.rounds = logic.roundNumbers(state.events);
    const minRound = state.rounds[0] ?? 1;
    const maxRound = state.rounds.at(-1) ?? minRound;
    let from = Number(state.filters.from); let to = Number(state.filters.to);
    if (!Number.isFinite(from) || !state.rounds.includes(from)) from = minRound;
    if (!Number.isFinite(to) || !state.rounds.includes(to)) to = maxRound;
    if (from > to) [from, to] = [to, from];
    state.filters.from = from; state.filters.to = to;
    const startIndex = state.rounds.indexOf(from); const endIndex = state.rounds.indexOf(to);
    [els.roundStart, els.roundEnd].forEach((input, index) => { input.min = "0"; input.max = String(Math.max(state.rounds.length - 1, 0)); input.disabled = state.rounds.length < 2; input.value = String(index ? endIndex : startIndex); });
    text(els.startLabel, `R${from}`); text(els.endLabel, `R${to}`); text(els.roundWindow, `R${from}–R${to}`);
    text(els.timelineHelp, state.rounds.length < 2 ? "One round in this filtered slice." : "Use the sliders to narrow the round range.");
  }

  function renderTimeline() {
    const base = logic.filterEvents(state.events, { ...state.filters, from: null, to: null });
    const counts = new Map(); base.forEach((event) => counts.set(event.round, (counts.get(event.round) || 0) + 1));
    const max = Math.max(...state.rounds.map((round) => counts.get(round) || 0), 1);
    els.timelineChart.replaceChildren();
    state.rounds.forEach((round) => {
      const bar = create("span", "round-bar"); bar.style.setProperty("--bar-height", `${Math.max(5, (counts.get(round) || 0) / max * 100)}%`); bar.title = `Round ${round}: ${counts.get(round) || 0} events`;
      if (round >= state.filters.from && round <= state.filters.to) bar.classList.add("included");
      if (counts.get(round)) bar.classList.add("has-events");
      els.timelineChart.append(bar);
    });
  }

  function renderMap(viewEvents) {
    const mapEvents = viewEvents.filter((event) => event.map === state.filters.map);
    globalThis.UtilityLensMap.render(state.filters.map, mapEvents, state.mode);
    const utility = mapEvents.filter((event) => event.type !== "operator").length;
    const operator = mapEvents.length - utility;
    text(els.utilityCount, utility); text(els.operatorCount, operator); text(els.eventCount, `${mapEvents.length} ${mapEvents.length === 1 ? "event" : "events"}`);
    text(els.mapSubtitle, `${logic.MAPS[state.filters.map].terrain.toLowerCase()} · ${state.filters.map}`);
    els.dotKey.hidden = state.mode === "heat"; els.densityKey.hidden = state.mode === "dots";
    const empty = !mapEvents.length;
    els.mapEmpty.hidden = !empty;
    if (empty) { text(els.mapEmptyTitle, "No events in this slice"); text(els.mapEmptyDetail, "Adjust a filter or round range to see the map."); }
  }

  function renderInsights(viewEvents) {
    const icons = ["icon-pin", "icon-clock", "icon-target"];
    els.insightList.replaceChildren();
    logic.getInsights(viewEvents).forEach((insight, index) => {
      const item = create("li"); const icon = create("span", "insight-icon"); const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.classList.add("icon"); const use = document.createElementNS("http://www.w3.org/2000/svg", "use"); use.setAttribute("href", `#${icons[index]}`); svg.append(use); icon.append(svg);
      const body = create("div"); body.append(create("h3", "", insight.title), create("p", "", insight.text)); item.append(icon, body); els.insightList.append(item);
    });
  }

  function render() {
    refreshPlayerFilter();
    updateTimelineBase();
    const viewEvents = logic.filterEvents(state.events, state.filters);
    renderMap(viewEvents); renderProfiles(viewEvents); renderTimeline(); renderInsights(viewEvents); syncDatasetLabel(); persist();
  }

  function updateSelectFilter(field, value) {
    state.filters[field] = value;
    if (field !== "player") refreshPlayerFilter();
    render();
  }

  function onRoundInput(which, value) {
    const index = Number(value);
    if (!state.rounds.length) return;
    const round = state.rounds[index];
    if (which === "from") state.filters.from = Math.min(round, state.filters.to);
    else state.filters.to = Math.max(round, state.filters.from);
    render();
  }

  function report() {
    const viewEvents = logic.filterEvents(state.events, state.filters);
    return logic.buildReport({ events: state.events, filters: state.filters, players: [state.primary, state.peer], source: state.source, generatedAt: new Date().toISOString() });
  }

  function exportCurrent(kind) {
    const current = report(); const stamp = new Date().toISOString().slice(0, 10); const base = `utilitylens-${safeFilename(state.filters.map)}-${stamp}`;
    if (kind === "csv") download(`${base}-events.csv`, logic.toCsv(logic.filterEvents(state.events, state.filters)), "text/csv;charset=utf-8");
    if (kind === "json") download(`${base}-report.json`, JSON.stringify(current, null, 2) + "\n", "application/json;charset=utf-8");
    if (kind === "md") download(`${base}-report.md`, logic.toMarkdown(current), "text/markdown;charset=utf-8");
    els.exportMenu.open = false; showToast(`Downloaded ${kind === "csv" ? "filtered events" : "scout report"} as .${kind}.`);
  }

  function openDialog() { els.importError.hidden = true; els.dataDialog.showModal(); }
  function handleImport(file) {
    if (!file) return;
    els.importFile.value = "";
    els.importError.hidden = true;
    if (file.size > logic.MAX_FILE_BYTES) { showImportError("That file is larger than 4 MiB."); return; }
    const extension = file.name.toLowerCase().endsWith(".json") ? "json" : file.name.toLowerCase().endsWith(".csv") ? "csv" : "";
    if (!extension) { showImportError("Choose a .csv or .json file."); return; }
    file.text().then((source) => {
      let events;
      try { events = logic.parseEvents(source, extension); }
      catch (error) { showImportError(error.message); return; }
      state.events = events; state.source = { kind: "imported", label: file.name };
      const maps = [...new Set(events.map((event) => event.map))];
      if (!maps.includes(state.filters.map)) state.filters.map = maps[0] || mapNames[0];
      state.filters.player = ""; state.filters.from = 1; state.filters.to = 999;
      els.dataDialog.close(); populateFilters(); render(); showToast(`Imported ${events.length.toLocaleString("en-US")} events from ${file.name}.`);
    }).catch(() => showImportError("The file could not be read."));
  }
  function showImportError(message) { text(els.importError, message); els.importError.hidden = false; }

  function wireEvents() {
    ["map", "side", "role", "type", "phase", "player"].forEach((field) => els[`filter${field[0].toUpperCase()}${field.slice(1)}`].addEventListener("change", (event) => updateSelectFilter(field, event.target.value)));
    els.resetFilters.addEventListener("click", () => { Object.assign(state.filters, { map: state.filters.map || mapNames[0], side: "", role: "", type: "", phase: "", player: "", from: 1, to: 20 }); populateFilters(); render(); showToast("Filters reset for the current map."); });
    $$("[data-mode]").forEach((button) => button.addEventListener("click", () => { state.mode = button.dataset.mode; $$("[data-mode]").forEach((item) => item.setAttribute("aria-pressed", String(item === button))); renderMap(logic.filterEvents(state.events, state.filters)); }));
    els.profilePrimary.addEventListener("change", (event) => { if (event.target.value !== state.peer) state.primary = event.target.value; else showToast("Choose a different player for the comparison."); render(); });
    els.profilePeer.addEventListener("change", (event) => { if (event.target.value !== state.primary) state.peer = event.target.value; else showToast("Choose a different player for the comparison."); render(); });
    els.roundStart.addEventListener("input", (event) => onRoundInput("from", event.target.value));
    els.roundEnd.addEventListener("input", (event) => onRoundInput("to", event.target.value));
    els.openImport.addEventListener("click", openDialog);
    els.openSchema.addEventListener("click", () => { openDialog(); setTimeout(() => els.schemaTitle.focus(), 30); });
    els.importFile.addEventListener("change", (event) => handleImport(event.target.files[0]));
    ["dragenter", "dragover"].forEach((eventName) => els.dropZone.addEventListener(eventName, (event) => { event.preventDefault(); els.dropZone.classList.add("is-dragging"); }));
    ["dragleave", "drop"].forEach((eventName) => els.dropZone.addEventListener(eventName, (event) => { event.preventDefault(); els.dropZone.classList.remove("is-dragging"); }));
    els.dropZone.addEventListener("drop", (event) => handleImport(event.dataTransfer.files[0]));
    els.restoreDemo.addEventListener("click", () => { state.events = demoEvents; state.source = { kind: "demo", label: "Synthetic demo data" }; state.filters.player = ""; state.filters.from = 1; state.filters.to = 20; populateFilters(); render(); showToast("Restored the synthetic demo dataset."); });
    $$("[data-sample]").forEach((button) => button.addEventListener("click", () => { const format = button.dataset.sample; const contents = format === "csv" ? logic.toCsv(demoEvents) : JSON.stringify({ schemaVersion: 1, label: "Synthetic demo data", events: demoEvents }, null, 2) + "\n"; download(`utilitylens-synthetic-demo.${format}`, contents, format === "csv" ? "text/csv;charset=utf-8" : "application/json;charset=utf-8"); showToast(`Downloaded synthetic demo ${format.toUpperCase()}.`); }));
    $$("[data-export]").forEach((button) => button.addEventListener("click", () => exportCurrent(button.dataset.export)));
  }

  function init() {
    setupElements(); loadPersistence(); populateFilters(); wireEvents(); render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
