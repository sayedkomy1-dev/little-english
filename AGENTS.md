# Notes for any AI agent or developer picking this up

Read `CURRENT_STATE.md`, `ARCHITECTURE.md` and `HANDOVER.md` before changing anything.

## Hard rules from the owner
- Free tiers only. No credit card, no billing, no paid plan, no trial that needs a card.
- Never break working behaviour for a small gain. Keep additions isolated; the child UI stays simple.
- The child's data is the most valuable thing here: never delete or replace it to fix a bug.
- No secrets in the repository, the app, screenshots or reports. The Google key and the family token
  live only as Cloudflare Worker secrets.
- Do not claim a test passed unless it ran. Distinguish "tested on the live site" from "unit tested".
- Do not invent linguistic content. If a word's meaning or pronunciation is unknown, mark it for the
  parent to review instead of guessing.

## Where things live
- Voice: `providers.js` (client), `cloudflare-worker/index.js` (proxy), `audio.js` (playback).
- Content model and validation: `core.js`. Anything new in an item must be added to `validate()`.
- Screens: `app.js`, `render()` map. Parent panel tabs: `settingsView()`.

## How to ship
1. `npm test` must pass.
2. Bump the cache name in `sw.js` (`little-english-shell-vX.Y.Z`) and `package.json`.
3. Commit on `main` with a clear message; Pages deploys from `main`.
4. Open the live site and check the change in a browser before reporting it done.
5. Update `CHANGELOG.md`, `CURRENT_STATE.md` and `TEST-RESULTS.md`.

## Deploying the Worker
`cloudflare-worker/index.js` is deployed to the Worker `little-english-voice`. The script needs an
`ai` binding named `AI` for Workers AI. Secrets `APP_TOKEN` and `GEMINI_API_KEY` are set in
Cloudflare, never in git. Deploy with the Cloudflare API:
`PUT /accounts/<account>/workers/scripts/little-english-voice` with a multipart body:
`metadata={"main_module":"worker.js","compatibility_date":"2026-12-05","bindings":[{"type":"ai","name":"AI"}]}`
and the file part `worker.js=@index.js;type=application/javascript+module;filename=worker.js`.
The part name must match `main_module`. After a deploy, confirm `/health` and a real `/synthesize`.
