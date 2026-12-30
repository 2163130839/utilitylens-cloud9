(function (root, define) {
  const logic = define();
  if (typeof module === "object" && module.exports) module.exports = logic;
  else root.UtilityLens = logic;
})(globalThis, function () {
  "use strict";

  //canvas coordinate space for utility maps
  const MAP_WIDTH = 800;
  const MAP_HEIGHT = 400;
  const MAPS = {
    Harborline: { code: "01", terrain: "COASTAL TRANSFER", zones: [
      { name: "West Pier", x: 170, y: 141, labelX: 170, labelY: 102 },
      { name: "Cargo Yard", x: 207, y: 260, labelX: 190, labelY: 311 },
      { name: "Transfer", x: 378, y: 199, labelX: 383, labelY: 130 },
      { name: "East Gantry", x: 610, y: 162, labelX: 608, labelY: 106 },
      { name: "Dry Dock", x: 578, y: 278, labelX: 608, labelY: 315 },
    ] },
    Foundry: { code: "02", terrain: "INDUSTRIAL WORKS", zones: [
      { name: "Inlet", x: 146, y: 234, labelX: 148, labelY: 282 },
      { name: "Furnace", x: 307, y: 129, labelX: 290, labelY: 88 },
      { name: "Press Floor", x: 396, y: 255, labelX: 396, labelY: 317 },
      { name: "Coolant Run", x: 547, y: 141, labelX: 553, labelY: 99 },
      { name: "Loading Bay", x: 667, y: 252, labelX: 675, labelY: 297 },
    ] },
    Observatory: { code: "03", terrain: "RIDGELINE ARRAY", zones: [
      { name: "Switchback", x: 175, y: 184, labelX: 141, labelY: 125 },
      { name: "Lower Array", x: 251, y: 282, labelX: 249, labelY: 330 },
      { name: "Rotunda", x: 405, y: 181, labelX: 407, labelY: 103 },
      { name: "Relay", x: 573, y: 132, labelX: 579, labelY: 91 },
      { name: "East Ridge", x: 638, y: 247, labelX: 642, labelY: 304 },
    ] },
  };
  const SIDES = ["attack", "defense"];
  const ROLES = ["controller", "duelist", "initiator", "sentinel"];
  const UTILITY_TYPES = ["smoke", "flash", "recon", "trap", "denial"];
  const TYPES = [...UTILITY_TYPES, "operator"];
  const PHASES = ["early", "mid", "late"];
  const ANGLES = ["left", "center", "right"];
  const REQUIRED_COLUMNS = ["map", "round", "side", "player", "role", "type", "second", "x", "y"];
  const COLUMNS = [...REQUIRED_COLUMNS, "team", "angle", "aggressive", "firstBlood"];
  const MAX_EVENTS = 10_000;
  const MAX_FILE_BYTES = 4 * 1024 * 1024;
  const DEMO_PLAYERS = ["Kiteframe", "Sablewick"];
  const label = (value) => value === "denial" ? "Area denial" : value ? value[0].toUpperCase() + value.slice(1) : "";
  const percent = (value) => value == null ? "—" : `${Math.round(value * 100)}%`;
  const fraction = (numerator, denominator) => denominator ? numerator / denominator : null;
  const roundKey = ({ map, round }) => `${map}:${round}`;
  const wordCount = (count, singular, plural = `${singular}s`) => `${count} ${count === 1 ? singular : plural}`;

  function phaseFor(second) {
    if (second < 25) return "early";
    return second < 60 ? "mid" : "late";
  }

  function roundNumbers(events) {
    return [...new Set(events.map((event) => event.round))].sort((first, second) => first - second);
  }

  function filterEvents(events, filters = {}) {
    return events.filter((event) =>
      (!filters.map || event.map === filters.map) &&
      (!filters.side || event.side === filters.side) &&
      (!filters.role || event.role === filters.role) &&
      (!filters.type || event.type === filters.type) &&
      (!filters.phase || phaseFor(event.second) === filters.phase) &&
      (!filters.player || event.player === filters.player) &&
      (filters.from == null || event.round >= filters.from) &&
      (filters.to == null || event.round <= filters.to)
    );
  }

  function summarize(events) {
    const operator = events.reduce((total, event) => total + Number(event.type === "operator"), 0);
    return {
      events: events.length,
      utility: events.length - operator,
      operator,
      rounds: new Set(events.map(roundKey)).size,
      players: new Set(events.map((event) => event.player)).size,
    };
  }

  function roundHistogram(events, rounds, maxBars = 36) {
    const counts = new Map();
    for (const event of events) counts.set(event.round, (counts.get(event.round) || 0) + 1);
    const bars = [];
    const step = Math.max(1, Math.ceil(rounds.length / maxBars));
    for (let start = 0; start < rounds.length; start += step) {
      const bucket = rounds.slice(start, start + step);
      bars.push({
        from: bucket[0], to: bucket.at(-1),
        count: bucket.reduce((total, round) => total + (counts.get(round) || 0), 0),
      });
    }
    return bars;
  }

  function operatorProfile(events, player) {
    const rounds = new Map();
    const teams = new Set();
    const angles = { left: 0, center: 0, right: 0 };
    let engagements = 0;
    let aggressiveEngagements = 0;
    for (const event of events) {
      if (event.player !== player) continue;
      if (event.team) teams.add(event.team);
      const key = roundKey(event);
      if (!rounds.has(key)) rounds.set(key, { map: event.map, round: event.round, picked: false, firstBlood: false });
      if (event.type !== "operator") continue;
      const observation = rounds.get(key);
      observation.picked = true;
      observation.firstBlood ||= event.firstBlood;
      engagements += 1;
      aggressiveEngagements += Number(event.aggressive);
      angles[event.angle] += 1;
    }
    const trend = [...rounds.values()].sort((first, second) =>
      first.map.localeCompare(second.map) || first.round - second.round
    );
    const observedRounds = trend.length;
    const operatorRounds = trend.filter((round) => round.picked).length;
    const firstBloodRounds = trend.filter((round) => round.firstBlood).length;
    const peak = Math.max(...Object.values(angles));
    const leadingAngles = peak ? ANGLES.filter((angle) => angles[angle] === peak) : [];
    return {
      player, team: teams.size === 1 ? [...teams][0] : "", observedRounds, operatorRounds, firstBloodRounds,
      pickRate: fraction(operatorRounds, observedRounds), firstBloodRate: fraction(firstBloodRounds, operatorRounds),
      angles, leadingAngles, engagements, aggressiveEngagements,
      aggressionIndex: fraction(aggressiveEngagements, engagements), trend,
    };
  }

  function rankedOperatorPlayers(events) {
    const roundsByPlayer = new Map();
    for (const event of events) {
      if (event.type !== "operator") continue;
      if (!roundsByPlayer.has(event.player)) roundsByPlayer.set(event.player, new Set());
      roundsByPlayer.get(event.player).add(roundKey(event));
    }
    return [...roundsByPlayer.keys()].sort((first, second) =>
      roundsByPlayer.get(second).size - roundsByPlayer.get(first).size || first.localeCompare(second)
    );
  }

  function nearestZone(event) {
    const positionX = event.x * MAP_WIDTH / 100;
    const positionY = event.y * MAP_HEIGHT / 100;
    let nearest = null;
    let best = Infinity;
    for (const zone of MAPS[event.map].zones) {
      const distance = (positionX - zone.x) ** 2 + (positionY - zone.y) ** 2;
      if (distance < best) {
        best = distance;
        nearest = zone.name;
      }
    }
    return nearest;
  }

  function getInsights(events) {
    const zones = new Map();
    const typePhases = new Map();
    let utility = 0;
    for (const event of events) {
      if (event.type === "operator") continue;
      utility += 1;
      const zone = nearestZone(event);
      const key = `${event.map}:${zone}`;
      if (!zones.has(key)) zones.set(key, { name: zone, map: event.map, count: 0 });
      zones.get(key).count += 1;
      if (!typePhases.has(event.type)) typePhases.set(event.type, { early: 0, mid: 0, late: 0 });
      typePhases.get(event.type)[phaseFor(event.second)] += 1;
    }
    const multipleMaps = new Set(events.map((event) => event.map)).size > 1;
    const rankedZones = [...zones.values()].sort((first, second) => second.count - first.count || first.name.localeCompare(second.name));
    const leader = rankedZones[0];
    const zoneName = leader && (multipleMaps ? `${leader.name} (${leader.map})` : leader.name);
    const tiedZones = leader && rankedZones.filter((zone) => zone.count === leader.count).length;
    const zone = {
      key: "zone", title: "Hottest zone",
      text: !leader ? "No utility placements in this slice."
        : tiedZones > 1 ? `${zoneName} is one of ${tiedZones} zones tied at ${wordCount(leader.count, "placement")} each.`
          : `${zoneName} accounts for ${leader.count} of ${utility} utility placements (${percent(leader.count / utility)}).`,
    };

    const timingPatterns = [];
    for (const [type, counts] of typePhases) {
      const total = counts.early + counts.mid + counts.late;
      if (total < 3) continue;
      const count = Math.max(counts.early, counts.mid, counts.late);
      timingPatterns.push({ type, phases: PHASES.filter((phase) => counts[phase] === count), total, count, share: count / total });
    }
    timingPatterns.sort((first, second) => second.share - first.share || second.total - first.total || first.type.localeCompare(second.type));
    const pattern = timingPatterns[0];
    const timing = {
      key: "timing", title: "Utility timing",
      text: !pattern ? (utility ? "Need at least 3 placements of one utility type to call a timing pattern." : "No utility timings in this slice.")
        : pattern.phases.length > 1 ? `${label(pattern.type)} ties between ${pattern.phases.join(" and ")} at ${pattern.count} of ${pattern.total} placements per phase.`
          : `${label(pattern.type)} is most phase-concentrated: ${pattern.count} of ${pattern.total} placements are ${pattern.phases[0]} (${percent(pattern.share)}).`,
    };

    const operatorPlayers = rankedOperatorPlayers(events);
    const profile = operatorPlayers.length ? operatorProfile(events, operatorPlayers[0]) : null;
    const runnerUp = operatorPlayers.length > 1 ? operatorProfile(events, operatorPlayers[1]) : null;
    const angle = profile?.leadingAngles.length === 1 ? `${label(profile.leadingAngles[0])} is their most common angle.` : "No single favorite angle.";
    const operator = {
      key: "operator", title: "Operator watch",
      text: !profile ? "No Operator engagements in this slice."
        : `${profile.player} ${runnerUp?.operatorRounds === profile.operatorRounds ? "ties for the lead with" : "leads with"} Operator sightings in ${profile.operatorRounds} of ${profile.observedRounds} observed rounds. ${angle}`,
    };
    return [zone, timing, operator];
  }

  function normalizeEvents(rows, firstRowNumber = 1) {
    if (!Array.isArray(rows) || !rows.length) throw new Error("Expected a non-empty array of events.");
    if (rows.length > MAX_EVENTS) throw new Error(`Limit: ${MAX_EVENTS.toLocaleString("en-US")} events per import.`);

    return rows.map((record, index) => {
      const prefix = `Row ${index + firstRowNumber}: `;
      const fail = (message) => { throw new Error(prefix + message); };
      if (!record || typeof record !== "object" || Array.isArray(record)) fail("expected an event object.");
      const empty = (value) => value == null || (typeof value === "string" && !value.trim());
      const choice = (field, choices) => {
        const found = typeof record[field] === "string" && choices.find((value) => value.toLowerCase() === record[field].trim().toLowerCase());
        return found || fail(`${field} must be one of: ${choices.join(", ")}.`);
      };
      const number = (field, minimum, maximum, integer = false) => {
        const raw = record[field];
        const value = typeof raw === "number" || (typeof raw === "string" && /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(raw.trim())) ? Number(raw) : NaN;
        if (!Number.isFinite(value) || value < minimum || value > maximum || (integer && !Number.isInteger(value))) {
          fail(`${field} must be ${integer ? "a whole number" : "a number"} from ${minimum} to ${maximum}.`);
        }
        return value;
      };
      const name = (field, optional = false) => {
        if (optional && empty(record[field])) return "";
        const value = typeof record[field] === "string" ? record[field].trim() : "";
        if (!value || value.length > 60 || /[\u0000-\u001f\u007f]/.test(value) || /^[=+@-]/.test(value)) {
          fail(`${field} must be 1–60 printable characters and not start with =, +, @ or -.`);
        }
        return value;
      };
      const flag = (field) => {
        const raw = typeof record[field] === "string" ? record[field].trim().toLowerCase() : record[field];
        if (raw === true || raw === "true" || raw === 1 || raw === "1") return true;
        if (raw === false || raw === "false" || raw === 0 || raw === "0") return false;
        return fail(`${field} must be true or false (1 or 0 also accepted).`);
      };
      const event = {
        map: choice("map", Object.keys(MAPS)), round: number("round", 1, 999, true), side: choice("side", SIDES),
        player: name("player"), role: choice("role", ROLES), type: choice("type", TYPES),
        second: number("second", 0, 180), x: number("x", 0, 100), y: number("y", 0, 100), team: name("team", true),
      };
      if (event.type === "operator") {
        event.angle = choice("angle", ANGLES);
        event.aggressive = flag("aggressive");
        event.firstBlood = flag("firstBlood");
      } else if (["angle", "aggressive", "firstBlood"].some((column) => !empty(record[column]))) {
        fail("angle, aggressive and firstBlood must be blank for utility events.");
      }
      return event;
    });
  }

  function parseCsv(source) {
    const records = [];
    let cells = [];
    let cell = "";
    let quoted = false;
    let closed = false;
    const pushCell = () => { cells.push(cell); cell = ""; closed = false; };
    const pushRecord = () => {
      pushCell();
      if (cells.length !== 1 || cells[0].trim()) records.push(cells);
      cells = [];
    };
    const fail = (message) => { throw new Error(`CSV row ${records.length + 1}: ${message}`); };
    for (let position = 0; position < source.length; position += 1) {
      const character = source[position];
      if (quoted) {
        if (character !== '"') cell += character;
        else if (source[position + 1] === '"') { cell += '"'; position += 1; }
        else { quoted = false; closed = true; }
      } else if (character === ",") {
        pushCell();
      } else if (character === "\n" || character === "\r") {
        pushRecord();
        if (character === "\r" && source[position + 1] === "\n") position += 1;
      } else if (closed) {
        fail("expected a comma or end of line after a quoted field.");
      } else if (character === '"') {
        if (cell !== "") fail("unexpected quote in an unquoted field.");
        quoted = true;
      } else {
        cell += character;
      }
    }
    if (quoted) fail("unterminated quoted field.");
    if (cells.length || cell.length || closed) pushRecord();
    if (!records.length) throw new Error("CSV is empty.");
    const headers = records.shift().map((value) => value.trim());
    if (new Set(headers).size !== headers.length || headers.some((header) => !header)) throw new Error("CSV headers must be unique and non-empty.");
    const missing = REQUIRED_COLUMNS.filter((column) => !headers.includes(column));
    if (missing.length) throw new Error(`Missing CSV columns: ${missing.join(", ")}.`);
    const events = records.map((record, index) => {
      if (record.length !== headers.length) throw new Error(`CSV row ${index + 2}: expected ${headers.length} fields, found ${record.length}.`);
      return Object.fromEntries(headers.map((header, column) => [header, record[column]]));
    });
    return normalizeEvents(events, 2);
  }

  function parseEvents(source, format) {
    const text = source.replace(/^\uFEFF/, "");
    if (format === "csv") return parseCsv(text);
    if (format !== "json") throw new Error("Choose a .csv or .json event file.");
    let parsed;
    try { parsed = JSON.parse(text); }
    catch { throw new Error("Invalid JSON. Expected an event array or an object with an events array."); }
    return normalizeEvents(Array.isArray(parsed) ? parsed : parsed?.events);
  }

  function toCsv(events) {
    const encode = (value) => {
      const text = String(value ?? "");
      return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
    };
    return [COLUMNS.join(","), ...events.map((event) => COLUMNS.map((field) => encode(event[field])).join(","))].join("\r\n") + "\r\n";
  }

  function buildReport({ events, filters, players, source, generatedAt }) {
    const matching = filterEvents(events, filters);
    return {
      schemaVersion: 1, title: "UtilityLens scout report", generatedAt, source: { ...source }, filters: { ...filters },
      summary: summarize(matching), insights: getInsights(matching),
      profiles: players.filter(Boolean).map((player) => operatorProfile(matching, player)),
    };
  }

  function toMarkdown(report) {
    const escape = (value) => String(value).replace(/[&<>\\`*_{}\[\]|]/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;",
    })[character] || `\\${character}`).replace(/[\r\n]+/g, " ");
    const { filters, summary } = report;
    const scope = (value) => escape(label(value) || "Any");
    const lines = [
      "# UtilityLens scout report", "", `- Source: ${escape(report.source.label)}`,
      `- Generated: ${escape(report.generatedAt)}`,
      `- Map: ${escape(filters.map)} · Rounds: ${filters.from}–${filters.to}`,
      `- Side: ${scope(filters.side)} · Role: ${scope(filters.role)} · Event type: ${scope(filters.type)} · Phase: ${scope(filters.phase)} · Player: ${escape(filters.player || "Any")}`,
      `- ${summary.events} events (${summary.utility} utility, ${summary.operator} Operator) · ${wordCount(summary.rounds, "round")} · ${wordCount(summary.players, "player")}`,
      "", "## Scouting insights", "",
      ...report.insights.map((insight) => `- **${insight.title}:** ${escape(insight.text)}`),
      "", "## Operator profiles", "",
      "| Player | Operator pick rate | First-blood rate | Angles (left / center / right) | Aggression index |",
      "| --- | ---: | ---: | --- | ---: |",
      ...report.profiles.map((profile) => {
        const angles = profile.engagements ? ANGLES.map((angle) => profile.angles[angle]).join(" / ") : "—";
        return `| ${escape(profile.player)} | ${percent(profile.pickRate)} (${profile.operatorRounds}/${profile.observedRounds}) | ${percent(profile.firstBloodRate)} (${profile.firstBloodRounds}/${profile.operatorRounds}) | ${angles} | ${percent(profile.aggressionIndex)} (${profile.aggressiveEngagements}/${profile.engagements}) |`;
      }),
      "", "Rates use only the selected events. Pick rate counts distinct observed player-rounds; first-blood rate counts distinct Operator rounds. Angles and aggression count Operator engagements. A dash means no denominator.", "",
    ];
    return lines.join("\n");
  }

  function generateSampleEvents() {
    let seed = 842051;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const draw = (choices) => choices[Math.floor(random() * choices.length)];
    const skew = () => random() + random() - 1;
    const fixed = (value, places) => Number(value.toFixed(places));
    const roster = [
      { name: DEMO_PLAYERS[0], role: "duelist", utility: ["flash", "denial"], angle: ["left", "left", "left", "left", "center", "right"], pick: 0.71, aggression: 0.77 },
      { name: "Mothwell", role: "controller", utility: ["smoke", "smoke", "denial"], angle: ANGLES, pick: 0.10, aggression: 0.31 },
      { name: "Rooklet", role: "initiator", utility: ["recon", "recon", "flash"], angle: ANGLES, pick: 0, aggression: 0.45 },
      { name: DEMO_PLAYERS[1], role: "sentinel", utility: ["trap", "denial"], angle: ["right", "right", "right", "right", "center", "left"], pick: 0.52, aggression: 0.30 },
      { name: "Flintrow", role: "controller", utility: ["smoke", "smoke", "denial"], angle: ANGLES, pick: 0, aggression: 0.40 },
      { name: "Ternlight", role: "initiator", utility: ["recon", "flash"], angle: ANGLES, pick: 0, aggression: 0.38 },
    ];
    const windows = { smoke: [8, 9, 11, 14, 16, 32], flash: [15, 23, 34, 42, 53, 67], recon: [9, 16, 22, 31, 46], trap: [15, 18, 38, 65, 77], denial: [32, 49, 59, 69, 78] };
    const weights = [[0, 0, 1, 2, 2, 2, 2, 3, 3, 4], [0, 1, 1, 2, 2, 2, 3, 4, 4], [0, 0, 1, 2, 3, 3, 3, 4, 4]];
    const roundTotals = [9, 10, 12, 9, 11, 10, 9, 13, 9, 9, 12, 10, 9, 10, 11, 9, 11, 9, 9, 9];
    const events = [];
    Object.entries(MAPS).forEach(([map, layout], mapIndex) => {
      for (let round = 1; round <= 20; round += 1) {
        const roundEvents = [];
        function createEvent(playerIndex, type) {
          const player = roster[playerIndex];
          const alpha = playerIndex < 3;
          const operator = type === "operator";
          const angle = operator ? draw(player.angle) : "";
          const aggressive = operator && random() < player.aggression;
          const zone = operator && random() < 0.79
            ? layout.zones[angle === "left" ? 0 : angle === "right" ? 3 : 2]
            : layout.zones[draw(weights[mapIndex])];
          return {
            map, round, side: alpha === (round <= 10) ? "attack" : "defense", player: player.name, role: player.role, type,
            second: fixed(operator ? (aggressive ? 9 : 29) + random() * 21 : draw(windows[type]) + random() * 5, 1),
            x: fixed((zone.x + skew() * (operator ? 43 : 72)) * 100 / MAP_WIDTH, 2),
            y: fixed((zone.y + skew() * (operator ? 25 : 45)) * 100 / MAP_HEIGHT, 2),
            team: alpha ? "Brine Assembly" : "Ember Bureau",
            ...(operator ? { angle, aggressive, firstBlood: false } : {}),
          };
        }
        roster.forEach((player, index) => roundEvents.push(createEvent(index, draw(player.utility))));
        roster.forEach((player, index) => {
          if (player.pick && random() < player.pick) roundEvents.push(createEvent(index, "operator"));
        });
        const opener = roundEvents.filter((event) => event.type === "operator")
          .sort((first, second) => first.second - second.second)
          .find((event) => random() < (event.aggressive ? 0.47 : 0.32));
        if (opener) opener.firstBlood = true;
        const target = roundTotals[(round - 1 + mapIndex * 6) % roundTotals.length];
        while (roundEvents.length < target) {
          const index = Math.floor(random() * roster.length);
          roundEvents.push(createEvent(index, draw(roster[index].utility)));
        }
        events.push(...roundEvents.sort((first, second) => first.second - second.second));
      }
    });
    return events;
  }

  return {
    MAPS, MAP_WIDTH, MAP_HEIGHT, SIDES, ROLES, TYPES, PHASES, ANGLES, COLUMNS, MAX_FILE_BYTES, DEMO_PLAYERS,
    label, percent, phaseFor, roundNumbers, filterEvents, summarize, roundHistogram, operatorProfile,
    rankedOperatorPlayers, nearestZone, getInsights, normalizeEvents, parseEvents, toCsv, buildReport, toMarkdown, generateSampleEvents,
  };
});
