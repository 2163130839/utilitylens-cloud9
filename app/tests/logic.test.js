const test = require("node:test");
const assert = require("node:assert/strict");
const logic = require("../logic.js");

const demo = logic.generateSampleEvents();
const allFilters = { map: "", side: "", role: "", type: "", phase: "", player: "", from: 1, to: 20 };

test("synthetic demo has 600 events across three original layouts", () => {
  assert.equal(demo.length, 600);
  assert.deepEqual([...new Set(demo.map((event) => event.map))].sort(), ["Foundry", "Harborline", "Observatory"]);
  assert.equal(new Set(demo.map((event) => event.player)).size, 6);
  assert.ok(demo.some((event) => event.type === "operator"));
  assert.ok(demo.every((event) => event.x >= 0 && event.x <= 100 && event.y >= 0 && event.y <= 100));
});

test("filterEvents applies map, side, role, type, phase, player and round range", () => {
  const result = logic.filterEvents(demo, {
    map: "Harborline", side: "attack", role: "duelist", type: "operator", phase: "early", player: "Kiteframe", from: 3, to: 12,
  });
  assert.ok(result.length > 0);
  assert.ok(result.every((event) => event.map === "Harborline" && event.side === "attack" && event.role === "duelist" && event.type === "operator" && event.player === "Kiteframe" && logic.phaseFor(event.second) === "early" && event.round >= 3 && event.round <= 12));
  assert.equal(logic.filterEvents(demo, { ...allFilters, map: "Foundry", player: "nobody" }).length, 0);
});

test("summarize and round helpers describe the selected slice", () => {
  const slice = logic.filterEvents(demo, { ...allFilters, map: "Foundry", from: 4, to: 9 });
  const summary = logic.summarize(slice);
  assert.equal(summary.events, slice.length);
  assert.equal(summary.utility + summary.operator, summary.events);
  assert.equal(summary.rounds, 6);
  assert.equal(summary.players, 6);
  assert.deepEqual(logic.roundNumbers(slice), [4, 5, 6, 7, 8, 9]);
  assert.equal(logic.roundHistogram(slice, logic.roundNumbers(slice)).length, 6);
});

test("operatorProfile uses distinct observed rounds and Operator engagements", () => {
  const profile = logic.operatorProfile(logic.filterEvents(demo, { ...allFilters, map: "Harborline" }), "Kiteframe");
  assert.equal(profile.observedRounds, 20);
  assert.ok(profile.operatorRounds > 0);
  assert.equal(profile.firstBloodRounds <= profile.operatorRounds, true);
  assert.equal(profile.engagements, profile.angles.left + profile.angles.center + profile.angles.right);
  assert.equal(profile.aggressiveEngagements <= profile.engagements, true);
  assert.ok(profile.pickRate > 0 && profile.pickRate <= 1);
  assert.ok(profile.leadingAngles.includes("left"));
});

test("insights are computed from filtered events", () => {
  const filtered = logic.filterEvents(demo, { ...allFilters, map: "Observatory", type: "smoke" });
  const insights = logic.getInsights(filtered);
  assert.equal(insights.length, 3);
  assert.match(insights[0].text, /Observatory|zone|placements/i);
  assert.match(insights[1].text, /Smoke|timing|phase/i);
  assert.match(logic.getInsights([])[0].text, /No utility/);
});

test("CSV and JSON import normalize valid records and reject unsafe or incomplete input", () => {
  const csv = [
    "map,round,side,player,role,type,second,x,y,team,angle,aggressive,firstBlood",
    "Harborline,2,attack,Scout A,duelist,operator,11,42,55,North,left,true,1",
    "Harborline,2,attack,Scout A,duelist,flash,18,46,51,North,,,",
  ].join("\n");
  const fromCsv = logic.parseEvents(csv, "csv");
  assert.equal(fromCsv.length, 2);
  assert.equal(fromCsv[0].firstBlood, true);
  assert.equal(fromCsv[1].type, "flash");
  const fromJson = logic.parseEvents(JSON.stringify({ events: fromCsv }), "json");
  assert.deepEqual(fromJson, fromCsv);
  assert.throws(() => logic.parseEvents("map,round\nHarborline,1", "csv"), /Missing CSV columns/);
  assert.throws(() => logic.normalizeEvents([{ map: "Harborline", round: 1, side: "attack", player: "=FORMULA", role: "duelist", type: "flash", second: 3, x: 1, y: 1 }]), /not start/);
  assert.throws(() => logic.parseEvents("[]", "json"), /non-empty array/);
});

test("exports preserve the documented schema and report selected rates", () => {
  const filtered = logic.filterEvents(demo, { ...allFilters, map: "Harborline", from: 1, to: 10 });
  const csv = logic.toCsv(filtered);
  assert.match(csv.split("\n")[0], /^map,round,side,player,role,type,second,x,y,team,angle,aggressive,firstBlood/);
  const report = logic.buildReport({
    events: demo, filters: { ...allFilters, map: "Harborline", from: 1, to: 10 }, players: ["Kiteframe", "Sablewick"],
    source: { kind: "demo", label: "Synthetic demo data" }, generatedAt: "2026-12-30T00:00:00.000Z",
  });
  assert.equal(report.summary.events, filtered.length);
  assert.equal(report.profiles.length, 2);
  assert.match(logic.toMarkdown(report), /^# UtilityLens scout report/m);
});
