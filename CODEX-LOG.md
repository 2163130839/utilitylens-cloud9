# Codex log
- v1 build: casa gpt-6.3-astra max via ~/workspace/tools/codex-apikeycasa.sh, exit=0, tokens 216,176, log codex-run-v1.log, prompt CODEX-PROMPT-v1.md.
- Verification (assistant): node --test tests/logic.test.js 7/7 pass; node --check app/logic/map OK; Playwright file:// screenshot screenshots/v1-home.png visually checked (light UI, heatmap+profiler render).

- v2 deploy-prep: casa gpt-6.3-astra max, exit=0, tokens 42,390, log codex-run-v2.log (root redirect/README/draft URLs/.gitignore; app unchanged). Screenshots added v1-filtered-foundry-smoke.png + v1-insights-export.png (Playwright file://, visually checked). JetBrains check 2026-12-30: no JetBrains IDE/Junie/Air on this VM (which idea/webstorm/pycharm empty, /opt none) — real IDE session still owner TODO, .idea scaffold gitignored, not claimed.
