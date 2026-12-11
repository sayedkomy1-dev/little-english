# Little English — Gemini 3.8 Flash TTS Worker

Cloudflare Worker proxy for Gemini 3.8 Flash TTS. It keeps the Google API key server-side and returns WAV audio to Little English.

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

## Connect Little English
1. Open https://sayedkomy1-dev.github.io/little-english/.
2. Open parent settings, then الصوت والعرض.
3. Enable Google Gemini 3.8 Flash TTS.
4. Paste the Worker URL and the same family token.
5. Choose a voice (start with Leda), then save.
6. Use فحص الاتصال. If it succeeds, use تجربة الصوت.

The Google API key is never entered into the website or committed to GitHub. The family token is stored in this browser's local storage and as an encrypted Worker secret. Keep it private. To rotate it, generate a new token in the app and replace APP_TOKEN in Cloudflare.

## Technical details
- POST /synthesize; GET /health.
- Model: gemini-3.8-flash-tts.
- The Worker accepts Gemini's 24 kHz mono 16-bit raw PCM output and complete WAV output, normalizing either to a browser-ready WAV file.
- Browser audio cache: up to 500 clips, keyed by text, accent, voice, and Worker endpoint. Cached clips can play offline while retained by the browser.
- Browser playback speed is adjusted after generation.
- CORS allows only the Little English GitHub Pages origin. The Worker also requires the private family token.
