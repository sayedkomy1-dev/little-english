# Handover — Little English V1.0.0

## Where it stands (31 Dec 2026)
V1.0.0 is the acceptance release: the app core is finished and frozen for now. Live at
https://sayedkomy1-dev.github.io/little-english/, 65 tests pass, and the four acceptance items ran on
the live site (upgrade from an old backup, offline, privacy, print) with the results written down in
[TEST-RESULTS.md](TEST-RESULTS.md) and [CURRENT_STATE.md](CURRENT_STATE.md).

Read [SECURITY.md](SECURITY.md) first: the only thing that leaves the device is a voice request to
the family's own Worker, and only when a clip has to be generated. `DEPLOYMENT.md` has the deploy and
rollback steps, `BACKUP-RECOVERY.md` the backup and restore steps.

## Next release
**V1.1.0 (book import) is built and waiting for the owner's word.** It adds parent panel -> «من كتاب»:
paste a book or open `.txt`/`.docx`/text-PDF, review the words and sentences, save them as a unit.
78 tests pass and the flow was driven in a headless Chrome on a local preview (see
[TEST-RESULTS.md](TEST-RESULTS.md)). It is **not published**: the live site is still V1.0.0. To ship it,
follow [DEPLOYMENT.md](DEPLOYMENT.md) — commit on `main`, the service-worker cache is already bumped to
`little-english-shell-v1.1.0`, then check the new tab in the parent panel on the live site.
V1.1.0 also fixes the missing `addBulk()` that broke the bulk "add content" form in V1.0.0. The candidate list is in [ROADMAP.md](ROADMAP.md): multiple child profiles, recorded
phonics audio, pronunciation scoring, sync between devices. Do not touch `app.js` or `main` from a
reviewer branch; that rule is in [AGENTS.md](AGENTS.md).

## Previous state (V0.4.0)
The app is live and works with the device voice. The Google path is fully wired:
app -> Cloudflare Worker `little-english-voice` -> Gemini 3.8 Flash TTS, with the API key
held only as a Worker secret and a 64-hex family token gating the Worker. The Worker
answers `/health` correctly and the deployed code matches the repository. The first real
Google request returns 403 because of the state of the Google account, not the code.

## If the Google path is ever wanted
1. Owner completes Google age verification for the account that owns the AI Studio project.
2. Re-run: `POST /synthesize` with `{"text":"Cat","locale":"en-US","voice":"Leda"}` and the
   family token. Expect `audio/wav` with a RIFF header, 24 kHz mono 16-bit.
3. If it still 403s, create a fresh key and update the `GEMINI_API_KEY` secret. If it still
   fails, stop and report; no paid tier, no undocumented routes.
4. In the app: parent panel -> الصوت والعرض -> Worker URL, family token, voice Leda -> save,
   then press تجربة الصوت and listen.
5. Then finish the V0.4 list: audio-source indicator, request queue/dedupe, diagnostics page,
   update banner, audio library export.

## Deploying the Worker
`wrangler deploy` from `cloudflare-worker/`, or the Cloudflare API:
`PUT /accounts/<account>/workers/scripts/little-english-voice` with
`metadata={"main_module":"worker.js","compatibility_date":"2026-12-05"}` and the file part
`worker.js=@index.js;type=application/javascript+module;filename=worker.js`.
The multipart part name must match `main_module` or the API answers 10021.

## Secrets
`GEMINI_API_KEY` and `APP_TOKEN` live only in Cloudflare. The family token is also in the
owner's vault. Never put either in the repository, the app, a screenshot or a report.

## Backup and rollback
Every change is a commit on `main`; GitHub Pages serves `main`, so rollback is
`git revert <sha>`. Worker rollback: redeploy the previous `cloudflare-worker/index.js`
from git history. Child data lives in the browser (IndexedDB/localStorage); the app's JSON
export in the parent panel is the user-side backup.
