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
| App -> Worker connection test inside the published app (parent panel, فحص الاتصال) | 200, toast "الاتصال ناجح — gemini-3.8-flash-tts" |
| Pressing the word "Cat" in the published app with the Google engine enabled | cloud attempt made, app fell back to the device voice with "تعذر الصوت السحابي؛ تم استخدام صوت الجهاز مؤقتًا." |
| Local audio import + playback (V0.4.4), in the published app | parent panel -> «🎧 صوت» on Cat -> file imported -> cache holds 1 item -> pressing Cat shows badge "Local Audio" with no cloud or device fallback. The imported file was a generated 440 Hz test tone, so this proves the path, not the sound of a word. |
| Batch audio import (V0.4.8), in the published app | Dog.wav -> "تم استيراد 1 من 1 ملفًا" and coverage went 1 -> 2 of 9; Cat.wav again -> "تُرك كما هو (موجود بالفعل): 1"; Zebra.wav -> "لم يطابق أي عنصر (1)". The upload harness prefixes file names with a number, and the matcher handled it. |
| Coverage line after V0.4.6 | Counts audio that exists in the cache, including audio imported before the index existed (showed 1 of 9 while the old code showed 0). |
| Grammar section (V0.5.0), in the published app | parent panel -> القواعد -> pasted 3 examples -> "تمت إضافة 3 عنصر" -> القواعد (3) -> the Grammar tile lists them -> opening one shows the English example, the Arabic explanation and the play controls. Reloading the app afterwards opens normally. |
| Word list from a file (V0.4.9) | imported a 5-line tab-separated .txt into الكلمات: words went 6 -> 9, the two names that already existed were skipped, no error. |
| Data validator with grammar (V0.5.0) | 28/28 tests pass, including two new ones: a grammar item validates, and tab/bullet/numbered bulk lines parse. |
| ZIP import (V0.5.1), in the published app | uploaded a 4-file zip with one entry inside a folder (`sub/Elephant.wav`): the app found 4 audio files, matched the 2 whose words existed, left them alone as already present, and listed `Elephant.wav` and `Zebra.wav` as having no matching word. Nothing was dropped silently. |
| Partial library falls back cleanly | word without local audio (Apple) -> badge "Device Voice"; word with local audio (Cat) -> badge "Local Audio". Same session, same screen. |
| Published assets after V0.4.2 | sw.js serves little-english-shell-v0.4.2, package.json serves 0.4.2, index.html carries the audio-source badge |

## NOT proven, and therefore not claimed
- No Google audio file has been produced for this account yet.
- The app has not yet been played end to end against the Worker in a browser.
- Cached replay without a second API call has not yet been observed in the network panel.
- The audio-source badge has not yet been seen lighting up in a real browser: the test browser kept a
  ten-minute-old copy of app.js from its HTTP cache. The origin serves the new code; the check is pending.
- No phone or tablet test was run.

A green unit-test run is not evidence that the voice works.
