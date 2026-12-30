# UtilityLens

UtilityLens is a no-build, vanilla HTML/CSS/JavaScript tactical scouting workspace for the Cloud9 x JetBrains hackathon, Category 1. It studies utility placement and Operator tendencies from round events without requiring a server or third-party runtime.

## Run it

Open [`index.html`](./index.html) directly in a browser (`file://`) or publish the `app/` directory as the root of a GitHub Pages site. There are no package installs, bundlers, fonts, APIs, or network requests. The same `logic.js` module runs in the browser and under Node.

For a local HTTP preview, from the repository root run `python3 -m http.server 8000` and open `http://localhost:8000/app/`. This is optional; it is not a build step.

## Included workflow

- The initial dataset is **Synthetic demo data**: exactly 600 generated utility/operator events across the original abstract layouts Harborline, Foundry, and Observatory. Player and team handles are fictional. The map artwork is authored SVG linework, not a recreation or asset from a commercial game.
- Filters update the map, summary counts, profiler, timeline, and computed insights live. Heat, event dots, or both can be shown on the map. The timeline sliders constrain the round range.
- The profiler calculates distinct-round Operator pick rate and first-blood rate, plus angle tendency and aggression from Operator engagements. The side-by-side trend bars are ordered oldest to newest.
- `Import data` accepts CSV or JSON and validates the schema before replacing the dataset. Imported data and filter selections persist in `localStorage`; use `Event schema & sample files` for the complete field rules and sample downloads.
- `Export` downloads a Markdown scout report, JSON report, or CSV containing only the currently filtered events. Reports include the active scope, generated insights, and selected profiler values.

## Event schema

CSV requires a header row. JSON is either an array of objects or `{ "events": [...] }`. Required fields are `map`, `round`, `side`, `player`, `role`, `type`, `second`, `x`, and `y`. Optional fields are `team`, `angle`, `aggressive`, and `firstBlood`; the latter three are required for `operator` events and must be blank/omitted for utility events.

Valid values and bounds are documented in the in-app schema panel. In brief: maps are `Harborline`, `Foundry`, or `Observatory`; sides are `attack`/`defense`; roles are `controller`, `duelist`, `initiator`, and `sentinel`; types are `smoke`, `flash`, `recon`, `trap`, `denial`, and `operator`; coordinates are 0–100. Events are limited to 10,000 per import and files to 4 MiB.

## Test and check

From the repository root:

```sh
node --test
node --check app/logic.js
node --check app/map.js
node --check app/app.js
```

The tests cover sample data shape, every filter dimension, round helpers, operator statistics, computed insights, CSV/JSON validation, and report exports.

## IDE evidence scaffold

`.idea/` contains a minimal project/module scaffold for opening the static app in a JetBrains IDE. **IDE verification is pending:** the project owner must open this repository in WebStorm (or another eligible JetBrains IDE), verify the files and run the app/tests there, then record the actual tool/version and workflow in `AI_SHOWCASE.md`. The scaffold is not presented as proof that this verification has already happened.

## License

The repository is MIT licensed; see [`../LICENSE`](../LICENSE).
