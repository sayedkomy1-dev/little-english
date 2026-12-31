# Architecture

Little English is a static PWA on GitHub Pages with one optional Cloudflare Worker for cloud voice.
No server, no database, no account, no analytics.

## Files
- `index.html` — shell, header, gate dialog, toast region.
- `app.js` — every screen and the event handling (`render()` picks a view by `page`).
- `core.js` — data model, validation, bulk parsing, CSV, ZIP reading, spaced repetition helpers.
- `storage.js` — IndexedDB with a localStorage fallback; `validate()` runs on every load.
- `providers.js` — **Audio Provider Manager**: Workers AI, Gemini, imported audio, device voice,
  the audio cache, the daily character budget, and the family-token config.
- `gemini.js` — compatibility re-export of `providers.js`.
- `audio.js` — `Speaker`: plays a sequence of parts through the provider layer, honours rate,
  repeats and gaps, cancels cleanly, and falls back to the device voice.
- `sw.js` — service worker: network-first for the shell and assets, cache as the offline copy.
- `cloudflare-worker/index.js` — the voice proxy (Workers AI and Gemini) behind a family token.
- `tests/` — Node tests (`npm test`), plus an optional Playwright browser smoke test.

## Voice flow
1. `Speaker.play(parts, settings)` asks `getLocalAudio(text)` first: an audio file the parent
   imported always wins.
2. Otherwise, if cloud voice is enabled, `cloudAudio()` checks the cache, then the daily budget,
   then calls `POST /synthesize` with `{text, locale, provider, model, speaker, voice}`.
3. The Worker checks the `Authorization: Bearer <family token>` header and the `Origin`, then calls
   Workers AI (`@cf/deepgram/aura-2-en` or `aura-1`) or Gemini, and returns `audio/mpeg` or `audio/wav`.
4. The clip is cached forever under a key made of provider, model, speaker, voice, endpoint and text.
5. If the budget is spent or the provider fails, playback falls back to the device voice. A budget
   stop is silent; other failures show one short notice and are logged on the diagnostics page.

## Data model
`{version, settings, units[], items[], progress{}, stars}`. Item types: `words`, `sentences`,
`reading`, `grammar`. Progress is per item and per skill (`meaning`, `listening`, `spelling`,
`writing`) with `attempts`, `correct`, `streak`, `due`.

## Rules that keep it safe
- No secret ever reaches the browser or the repository: the Google key and the family token live
  as Worker secrets. The family token is stored per browser in localStorage.
- `validate()` rejects anything unexpected before it is written; a bad file cannot wipe the app.
- The service worker never clears caches it does not own, and the cache name carries the version.
