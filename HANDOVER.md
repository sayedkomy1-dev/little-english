# Handover — Little English V0.4.0

## Where it stands
The app is live and works with the device voice. The Google path is fully wired:
app -> Cloudflare Worker `little-english-voice` -> Gemini 3.8 Flash TTS, with the API key
held only as a Worker secret and a 64-hex family token gating the Worker. The Worker
answers `/health` correctly and the deployed code matches the repository. The first real
Google request returns 403 because of the state of the Google account, not the code.

## What to do next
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
