# AI showcase — UtilityLens (honest draft)

> **Draft status:** this file is intentionally incomplete until the project owner records the real JetBrains workflow and links the final demo. Do not treat the TODO fields as completed claims.

## What was built

UtilityLens is a static scouting workspace for Category 1. It ships a clearly-labelled synthetic dataset, original abstract map layouts, utility density/dot overlays, live filters, round scrubbing, computed tendencies, side-by-side Operator profiling, local import persistence, and Markdown/JSON/CSV exports. It has no build step and runs from `file://` or GitHub Pages.

## AI-assisted workflow

- **Codex assistance:** OpenAI Codex CLI assisted with implementation of the vanilla HTML, CSS, JavaScript logic, SVG/canvas visualization, validation, documentation, and Node test suite. The generated code was reviewed and tested in this repository.
- **Human decisions:** The product scope, Category 1 direction, synthetic-data requirement, original abstract-map constraint, visual direction, schema, and final acceptance checks were specified and reviewed by the project owner.
- **No unsupported claims:** No claim is made here that an AI assistant used GRID, JetBrains AI, Junie, or JetBrains Air.

## JetBrains workflow — TODO (must be completed by the project owner)

- **TODO — IDE and version:** Open the repository in `[JetBrains IDE + exact version]`.
- **TODO — meaningful use:** Record the real work performed in the IDE, for example: `[navigation / refactor / inspection / run configuration / debugging detail]`.
- **TODO — verification:** Run `[exact command or IDE run configuration]` from the JetBrains IDE and record the result: `[pass/fail and date]`.
- **TODO — evidence:** Add a public screenshot, short clip, or commit/link that honestly demonstrates the workflow: `[URL or repository path]`.
- **TODO — author statement:** Replace this list with the owner’s first-person account before submission. `.idea/` is only a scaffold until that happens.

## Verification currently performed by Codex

- `node --test` — expected to pass in a Node 20+ runtime.
- `node --check app/logic.js`, `node --check app/map.js`, and `node --check app/app.js` — syntax checks.
- Browser smoke verification — TODO: open the final published or local build in a browser and record the date, browser version, and URL.

## Submission links — TODO

- **Public repository:** <https://github.com/2163130839/utilitylens-cloud9>
- **Live demo:** <https://2163130839.github.io/utilitylens-cloud9/app/>
- **TODO — under-three-minute demo video:** `[public video URL]`
- **TODO — final methodology write-up:** `[submission URL or path]`
