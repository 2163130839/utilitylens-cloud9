# AI showcase — UtilityLens (honest draft)

> **Status:** JetBrains workflow recorded 2026-12-30 (see below). Demo video link still TODO.

## What was built

UtilityLens is a static scouting workspace for Category 1. It ships a clearly-labelled synthetic dataset, original abstract map layouts, utility density/dot overlays, live filters, round scrubbing, computed tendencies, side-by-side Operator profiling, local import persistence, and Markdown/JSON/CSV exports. It has no build step and runs from `file://` or GitHub Pages.

## AI-assisted workflow

- **Codex assistance:** OpenAI Codex CLI assisted with implementation of the vanilla HTML, CSS, JavaScript logic, SVG/canvas visualization, validation, documentation, and Node test suite. The generated code was reviewed and tested in this repository.
- **Human decisions:** The product scope, Category 1 direction, synthetic-data requirement, original abstract-map constraint, visual direction, schema, and final acceptance checks were specified and reviewed by the project owner.
- **No unsupported claims:** No claim is made here that an AI assistant used GRID, JetBrains AI, Junie, or JetBrains Air.

## JetBrains workflow

- **IDE and version:** IntelliJ IDEA 2025.3 (build IU-253.28294.334), Linux, installed and run on the project owner's VM on 2026-12-30. The free tier was used; no Junie, JetBrains Air, or JetBrains AI claim is made.
- **Meaningful use:** The repository was opened as the `utilitylens` project in the IDE (project tree, `app/logic.js` editor with 8 inspection warnings shown), a code comment documenting the canvas coordinate space was added in the editor, and headless inspections were run with `bin/inspect.sh` against `.idea/inspectionProfiles/Project_Default.xml` (98 problems, mostly spelling of project-specific names; summary in `docs/jetbrains-inspection-summary.txt`).
- **Verification:** In the IDE's integrated terminal: `node --test app/tests/logic.test.js` — 7 tests, 7 pass, 0 fail (2026-12-30).
- **Evidence:** `screenshots/jetbrains-ide.png` (IDE window with project tree, `logic.js`, and the terminal test result) and the committed `.idea/` project files (personal `workspace.xml` excluded per JetBrains' own `.idea/.gitignore`).

## Verification currently performed by Codex

- `node --test` — expected to pass in a Node 20+ runtime.
- `node --check app/logic.js`, `node --check app/map.js`, and `node --check app/app.js` — syntax checks.
- Browser smoke verification — TODO: open the final published or local build in a browser and record the date, browser version, and URL.

## Submission links — TODO

- **Public repository:** <https://github.com/2163130839/utilitylens-cloud9>
- **Live demo:** <https://2163130839.github.io/utilitylens-cloud9/app/>
- **TODO — under-three-minute demo video:** `[public video URL]`
- **TODO — final methodology write-up:** `[submission URL or path]`
