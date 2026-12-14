# Test results

## Proven by running it (2026-12-14)

| Check | Result |
| --- | --- |
| `npm test` in the repository | 26 tests, 26 pass, 0 fail |
| GitHub Actions on 536a0297 | success |
| GitHub Pages build and deploy on 536a0297 | success |
| Published app loads at https://sayedkomy1-dev.github.io/little-english/ | yes, real UI returned |
| Worker without an Origin header | 403 `origin_not_allowed` |
| Worker with the Pages origin and no token | 401 `unauthorized` |
| Worker `/health` with the Pages origin and the bearer token | 200 `{"ok":true,"model":"gemini-3.8-flash-tts"}` |
| Worker `/synthesize` for the word "Cat" | 502 `google_key` |
| Direct call to `generativelanguage.googleapis.com` with the same key | 403 `PERMISSION_DENIED` / `ACCESS_DENIED` |
| Deployed Worker source vs repository | deployed build now matches 536a0297, including the PCM->WAV fix |

## NOT proven, and therefore not claimed
- No Google audio file has been produced for this account yet.
- The app has not yet been played end to end against the Worker in a browser.
- Cached replay without a second API call has not yet been observed in the network panel.
- No phone or tablet test was run.

A green unit-test run is not evidence that the voice works.
