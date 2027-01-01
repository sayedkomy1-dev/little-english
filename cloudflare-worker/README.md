# Little English — voice Worker (Workers AI + Gemini)

Cloudflare Worker proxy for the app's voice. Two providers behind one family token:
- **Cloudflare Workers AI (default)** — Deepgram Aura (`@cf/deepgram/aura-2-en`, `@cf/deepgram/aura-1`).
  Runs on the Workers Free plan: 10,000 Neurons a day, no card, no billing. Returns `audio/mpeg`.
- **Google Gemini 3.8 Flash TTS (optional)** — keeps the Google key server-side and returns WAV.

The script needs an `ai` binding named `AI` for the Workers AI provider (speech and translation).
`wrangler.toml` in this folder declares it as `[ai] binding = "AI"`, so `npx wrangler deploy` keeps it.

## Routes (all behind the family token `APP_TOKEN`)
Allowed origins: `https://sayedkomy1-dev.github.io` and the Pages preview `https://little-english-preview.pages.dev` (plus `*.little-english-preview.pages.dev`); everything else gets 403.
- `GET /health` — which providers are wired, the Aura models and the translation model. No secrets.
- `POST /synthesize` — `{text, locale, provider, model, speaker, voice}` -> `audio/mpeg` (Workers AI)
  or `audio/wav` (Google).
- `POST /translate` — `{texts: string[]}` (max 24 texts, 300 characters each, 2,400 total) ->
  `{ok, model, translations: [{text, translation}]}` using Workers AI `@cf/meta/m2m100-1.2b`
  (English -> Arabic). Errors: `quota` 429, `workers_ai_error` 502, `missing_ai_binding` 503.
  Translation and speech share the same free 10,000 Neurons a day.
- `OPTIONS` preflight, `403` for any other origin, `401` without the token.

## Cost and privacy
- Cloudflare Workers Free starts free without a credit card; current Free limit: 100,000 Worker requests/day and 10 ms CPU per request. This is separate from Google's Gemini quota.
- Gemini 3.8 Flash TTS is listed as free of charge on Google's Gemini API Free tier, subject to model-specific rate limits. Free-tier content may be used to improve Google products.
- Only English lesson text is sent to Google. The child's microphone recordings are not sent to this Worker.
- Do not add billing or upgrade to a paid plan for this setup. If Google returns a quota error, wait for the free quota to reset.
- The per-IP request limit is best-effort, not a durable quota system.

## Deploy without PowerShell
1. Sign in to Cloudflare and open Workers & Pages.
2. Choose Create application → Create Worker. Name it little-english-voice, then deploy the starter Worker.
3. Open the Worker and choose Edit code.
4. Open cloudflare-worker/index.js in GitHub. Copy all contents, replace the starter code in the Cloudflare editor, then Deploy.
5. Open Settings → Variables and Secrets → Add. Add these two entries as Secret:
   - GEMINI_API_KEY — paste the key created in Google AI Studio.
   - APP_TOKEN — generate this inside Little English (Parent settings → Sound and display → Generate and copy token). Paste the copied 64-character token here.
6. Save/deploy. Copy the workers.dev URL, for example https://little-english-voice.account.workers.dev.

## Deploy with the API (what was used on 31 Dec 2026)
```
PUT /accounts/<account>/workers/scripts/little-english-voice
  metadata={"main_module":"worker.js","compatibility_date":"2026-12-05",
            "bindings":[{"type":"ai","name":"AI"}]}
  worker.js=@index.js;type=application/javascript+module;filename=worker.js
```
The multipart part name must match `main_module`. Existing secrets are kept across deploys.
A brand-new script also needs `POST .../subdomain {"enabled":true}` before workers.dev answers.

## Connect Little English
1. Open https://sayedkomy1-dev.github.io/little-english/.
2. Open parent settings, then الصوت والعرض.
3. Enable Google Gemini 3.8 Flash TTS.
4. Paste the Worker URL and the same family token.
5. Choose a voice (start with Leda), then save.
6. Use فحص الاتصال. If it succeeds, use تجربة الصوت.

The Google API key is never entered into the website or committed to GitHub. The family token is stored in this browser's local storage and as an encrypted Worker secret. Keep it private. To rotate it, generate a new token in the app and replace APP_TOKEN in Cloudflare.

## Technical details
- POST /synthesize with `{text, locale, provider, model, speaker, voice}`; GET /health.
- `provider` omitted (V0.5 clients) routes to Gemini, so old installs keep their behaviour.
- Models: `@cf/deepgram/aura-2-en` (default), `@cf/deepgram/aura-1`, `gemini-3.8-flash-tts`.
- The Worker accepts Gemini's 24 kHz mono 16-bit raw PCM output and complete WAV output, normalizing either to a browser-ready WAV file.
- Browser audio cache: up to 500 clips, keyed by text, accent, voice, and Worker endpoint. Cached clips can play offline while retained by the browser.
- Browser playback speed is adjusted after generation.
- CORS allows only the Little English origins (GitHub Pages and the family's Pages preview). The Worker also requires the private family token.
