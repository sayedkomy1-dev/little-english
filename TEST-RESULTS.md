# Test results — V0.6.0 (31 December 2026)

## Automated (`npm test`, Node 22)
- 38 tests, 38 pass, 0 fail.
- New in this release: Workers AI returns a ReadableStream from the binding and the Worker turns it
  into `audio/mpeg`; a missing `AI` binding answers 503; a spent daily allowance answers 429 with
  `error: quota`; requests from the V0.5 client (no `provider` field) still route to Gemini;
  provider config defaults and fallbacks; the daily character budget and its reset.

## Live, on https://sayedkomy1-dev.github.io/little-english/
Checked in a real Chrome session on 31 Dec 2026, after the Pages build for commit `a9c3cf8`:
1. The app opens with the new code (the التشخيص tab exists).
2. لوحة ولي الأمر → الصوت والعرض shows the provider, model and teacher-voice pickers.
3. Saved with provider = Cloudflare Workers AI, model = Aura 2, voice = Athena.
4. «تجربة الصوت»: the footer badge read **Cloudflare AI Voice**; the daily counter went from 0 to 61
   characters (the three phrases of the test).
5. Pressed «تجربة الصوت» again: badge read **Cached Cloud Voice**, the counter stayed at 61 — the
   same clips were served from the cache, no new request, no allowance spent.
6. Opened a word card: audio played; the imported clip for that word won over cloud voice as designed
   (badge «Local Audio»).

## Worker, live (same commit)
- `GET /health` with the family token: `ok: true`, `providers: {"workers-ai": true, "gemini": true}`,
  `default: "workers-ai"`, and both model budgets.
- `POST /synthesize` with `provider: "workers-ai"`: `200`, `content-type: audio/mpeg`,
  `x-audio-provider: workers-ai`, valid MP3 (ffprobe: 2.06 s for "Elephant. I have a little cat.").
- `POST /synthesize` with `provider: "gemini"`: reaches Google and returns the account's 403 through a
  clear message; the app is unaffected because Gemini is not the default.
- Wrong token → 401; foreign `Origin` → 403; unknown path → 404.

## Not tested here
- A physical Android/iOS device. The design is unchanged and the previous device checks still apply,
  but the new voice was verified in a desktop Chrome session only.
- Audio quality by ear. The owner judges that; the recordings were checked for validity and
  intelligibility (a speech-to-text pass on the same platform returned the exact words).
