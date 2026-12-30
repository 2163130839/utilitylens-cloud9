Build v1 static web app in app/ (no build step, vanilla JS/CSS/HTML, works file:// and GitHub Pages).
Product: UtilityLens — VALORANT Category 1 scouting tool for Cloud9 x JetBrains hackathon.
Features (all working, no placeholders):
- Built-in synthetic sample dataset (labelled synthetic demo data, ~600 utility/operator events across 3 original abstract maps named e.g. Harborline/Foundry/Observatory — NO Riot map names/assets/trademarks in UI except generic "VALORANT scouting" descriptor is OK in subtitle; player/team names fictional)
- Map canvas: original abstract top-down layout drawn with SVG/canvas shapes, utility heatmap density overlay + event dots, toggle heat/dots/both
- Filters: map, side (attack/defense), agent role, utility type, round phase (early/mid/late), player; all update heatmap+stats live
- Operator profiler panel: per-player operator pick rate, first-blood rate, angle tendency (left/right/center), aggression index, sparkline/bar visuals, compare two players side by side
- Round timeline scrubber filtering events by round range
- Import CSV/JSON events (documented schema in UI + sample download), export scout report (download .md/.json) and export filtered CSV
- Insights panel: auto-generated textual tendencies from filtered data (e.g. hottest zone, most predictable utility timing) computed, not hardcoded
- localStorage persistence of imported dataset + filters
Design: light warm off-white background, dark text, coral/teal accents, NO dark navy/blue backgrounds, no purple-blue gradient, dense coach-tool layout, English UI.
Also: app/README.md, LICENSE (MIT) at repo root, AI_SHOWCASE.md honest draft (JetBrains use TODO placeholders clearly marked, Codex-assisted build disclosed), .idea/ minimal project files (modules.xml etc. as evidence scaffold — mark in README that IDE verification pending), node tests in app/tests/ for data/filter/stats logic (pure functions in app/logic.js usable by node --test and browser).
Verify: node --test passes, node --check JS. Report files + test results.
