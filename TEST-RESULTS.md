# Test results — V1.1.0 (1 January 2027)

V1.1.0 is the book-import release. It is built and tested but **not published**: the live site still
serves V1.0.0. Everything below ran on the working tree, on a local preview.

## Automated (`npm test`)
- **86 tests, 86 pass, 0 fail** (65 from V1.0.0, 13 new in `tests/book.test.js`, 5 worker tests for
  `/translate`, 3 client tests for `translateTexts` and the translation cache).
- New tests cover: sentence and word splitting, de-duplication, easiest-first ordering, the caps and
  the counts that are reported back, the built-in dictionary filling known words only, a non-English
  text being refused, abbreviations and decimals staying inside a sentence, capitalisation kept only
  for real names, `wordDifficulty`/`syllables`, `.docx` text out of `word/document.xml` (paragraphs,
  tabs, entities), a zip without `document.xml` being refused, and PDF text extraction from
  compressed content streams, escapes, hex strings and a refused scanned page.

## Real files, outside the unit tests
Run through `core.js` directly:
- `.docx` made by pandoc: read correctly (245 characters, same text).
- `.pdf` printed by LibreOffice from that `.docx` (subset fonts with a `/ToUnicode` CMap): read
  correctly.
- `.pdf` printed by Chrome (`--print-to-pdf`): read correctly.
- `.pdf` made by `wkhtmltopdf`, which writes one glyph per text object: refused with the Arabic
  "text split letter by letter" message. This is the honest failure, not garbage.

## Browser run (local preview, headless Chrome, 1024x900)
Served the working tree on localhost and drove it with Chrome:
1. Parent gate -> new tab «من كتاب» is present next to الدروس.
2. Pasted a 7-line book: 32 distinct words and 9 sentences, easiest first (`a, I, do, in, is, my…`),
   duplicates collapsed (the repeated "I have a little cat." appears once).
3. Unticked one word and one sentence, edited one Arabic meaning, saved: toast «حُفظ 39 عنصرًا في
   الدرس.», a new unit «My Little Cat» was created, and the words list shows all 31 words with the
   edited meaning on the first card.
4. Sentence list shows the 8 kept sentences in the app's normal sentence cards, each with audio.
5. File inputs: `.txt`, `.docx` and LibreOffice `.pdf` all read into the text box; the glyph-split
   PDF showed the Arabic refusal message and kept the previous text in the box.
6. **The V1.0.0 `addBulk` bug is confirmed fixed in the same run**: pasting `Sun = شمس / Moon = قمر /
   Sun = شمس` into the content tab added 1 item and reported 2 duplicates. Before this change the
   same submit threw `ReferenceError: addBulk is not defined` and added nothing.
7. No page errors and no console errors during the whole run.

## Translation (added after Sayed's second message, same V1.1.0 batch)
- Worker unit tests: the `/translate` endpoint shares the token and origin gate, returns one line per
  input in order with the model named, rejects empty/oversized/non-string input before the model runs,
  and answers 429 (quota), 502 (model error) and 503 (no AI binding) with Arabic messages. `/health`
  names the translation model and still hides the secrets.
- Client unit tests: the batch is posted to `<worker>/translate` with the family token; a quota answer
  becomes a `budget` error, a dead network an `offline` error and a malformed body a `server` error;
  the on-device cache is case- and space-insensitive.
- Browser run with the Worker **mocked** (Playwright route interception, real network never touched):
  analysing a 7-line book auto-started translation, filled all 18 rows (2 of them already had a
  meaning from the built-in dictionary), 2 batches of 8, progress bar reached 100%, note read
  «تُرجم 16 من 16 — تمت الترجمة، راجعها قبل الحفظ», and nothing was written to the app: the home unit
  still had its own 6 words. A second run answered 429: the rows stayed, the already-cached meanings
  stayed, the rest stayed empty, and the note gave the quota reason with a retry hint.

## Not tested
- The live site (nothing is published yet) and a real phone.
- Playing a *newly imported* item's cloud voice end to end: it uses the unchanged `Speaker` path, and
  the app fell back to the device voice in the headless browser because no Worker token is configured
  there.
- A large book (a few hundred KB of text): the analysis is linear and capped, but it was not timed on
  a phone.
- **The real translation endpoint.** `/translate` has never run on Cloudflare: deploying the Worker
  needs the Cloudflare API token, which this environment does not hold. The client was proven against
  a mocked endpoint only, so the first real call is the first real test (start with one word).

# Test results — V1.0.0 (31 December 2026)

## Automated (`npm test`, V1.0.0)
- 65 tests, 65 pass, 0 fail.
- New: an upgrade test that loads a backup written before V0.7 and proves nothing is lost and the new
  features work on the migrated data.

## Acceptance, live (commit `6a77cc7`)
Real Chrome session on https://sayedkomy1-dev.github.io/little-english/, 31 Dec 2026.

**1. Upgrade keeps the child's data.** A pre-V0.7 backup shape was written into the app's own
IndexedDB store and the page reloaded. After the reload: `stars: 12`, the two items and the unit were
there, the name «سيد» was kept, and `progress.w0.meaning` still read attempts 4, correct 3, streak 2,
due 1767225600000. The new settings filled with defaults (`dailyMinutes: 10`, `examDate: ""`,
`daily: {}`, `errors: []`) and the header showed 12 stars. Nothing was dropped.

**2. Offline.** The service worker cache `little-english-shell-v1.0.0` holds all 13 shell files
(`./`, `index.html`, `style.css`, `app.js`, `core.js`, `audio.js`, `providers.js`, `gemini.js`,
`storage.js`, `manifest.webmanifest`, three icons). Test: a fresh Chrome profile loaded the app once,
then the web server was killed so every request to the origin was refused, and the page was reloaded.
The service worker served the app from its cache and the full home screen rendered — «أهلًا يا بطل»,
«ابدأ التعلم», every tile, the star counter, no error page. Saved voice clips live in Cache Storage
and imported audio in IndexedDB, so they play offline too; only new voice generation needs the
network, and it falls back to the device voice when it fails. Not covered: a real airplane-mode run on
the child's phone.

**3. Privacy.** Resource timings for the whole session listed exactly two hosts: the Pages origin and
`little-english-voice.sayedkomy1.workers.dev` (the family's own Worker). Generating one clip («Cat»)
added the Worker host and returned a 3,744-byte MP3; repeating the same text made **0 network
requests** and left the daily counter at 71 of 3,600. No analytics, no webfonts, no third-party
script, no CDN.

**4. Print.** On a generated worksheet the instruction line ends 236 px and the scrambled words start
252 px from the top of the sheet: a 15 px (about 4 mm) gap, up from about 1 mm. The words sit on
their own line, the answer line below them, and the sheet stays full A4 width.

**5. Question mix.** A ten-question sheet built from ordinary content (10 words with meanings,
5 sentences, one reading passage, one grammar item) came out as meaning 2, English 2, true/false 2,
listening 1, dictation 1, fill 1, reorder 1 — seven types, the same shape over five runs. A type is
skipped only when the content cannot support it (a word with no meaning cannot make a meaning
question), never because the generator prefers another type. The all-reorder worksheet used above was
an explicit `types: ['reorder']` request, not the default.

**Note on emoji.** Emoji render in colour on a real Chrome (checked on the live home screen). The
squares seen in one offline screenshot came from the test machine, which has no emoji font installed
at all; the app writes the emoji as plain characters.

## Earlier rounds (`npm test`, Node 22)
- 64 tests, 64 pass, 0 fail.
- V0.6.1 adds: the CRC32 check value, a written ZIP read back through the app's own reader, pack
  validation, and merge rules (add new, skip duplicates, keep progress).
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

## Content packs, live (commit `b45e9be`)
- Opened the parent panel on the live site, النسخ الاحتياطي tab: the pack panel renders with the unit
  picker and both buttons.
- Pressed تصدير حزمة: the app reported «تم تصدير 12 عنصر و0 ملف صوتي» — the ZIP was built in the
  browser with no error. (Zero audio files because this test browser's audio cache had just been
  cleared; the pack code path for audio is covered by the unit tests and is the same writer.)
- Import was not exercised in the browser (it needs a pack file chosen from disk); the merge rules
  and the reader are covered by tests.

## A note on the ten-minute cache
After a deploy, the browser can keep serving the previous `app.js` for up to ten minutes
(GitHub Pages sends a ten-minute HTTP cache) even though the service worker is network-first. That
is what happened during this test round; a hard refresh or waiting out the window shows the new
build. Documented in KNOWN-ISSUES 3b.

## Learning engine, live (commit `3433d83`)
Checked in a real Chrome session on the live site:
1. Home shows the new «رحلة اليوم» tile; pressing it started a 6-question session (the demo unit only
   has six words, so the 10-minute plan used all of them).
2. Question 1 was dictation; a wrong answer («xyz» for «Cat») showed the right answer and the app moved
   to question 2 of 6.
3. لوحة ولي الأمر → المتابعة opened the new dashboard: minutes today and this week, weekly accuracy,
   6 items due, mastery counts (5 جديد، 1 معرض للنسيان — the word answered wrongly), and accuracy per
   skill (الكتابة 0/1, the rest «لا محاولات بعد»). No invented numbers.
4. Entered an exam date five days out: the plan read «باقي 5 يوم. المطلوب 6 كلمة، أتقن منها 0، والباقي 6.
   الهدف اليومي 2 كلمة. كلمات اليوم: Cat · Dog».
5. The error bank showed «1 خطأ محفوظ» with the word and the child's answer.

Found and fixed during this check: the المتابعة tab threw «tabs is not defined» (V0.7.1). The unit
tests could not catch it because it is a view-scope mistake; the live check did.

## Labs, live (commits `58ef548`, `e9d5de4`)
Checked in a real Chrome session on the live site:
1. المختبرات opens with four cards; مختبر الصوتيات renders 92 playable chips (vowels, digraphs,
   blends, silent letters, Magic E, word families, syllables, rhymes) with no console errors.
2. مختبر الاستماع → «فرّق بين الصوتين»: the drill showed «1 من 8» with the pair sheep/ship. Pressing
   استمع twice disabled the button with «انتهت مرات السماع» (the parent's limit is two). Answering
   showed «الكلمة كانت: ship» and a next button.
3. مختبر القواعد: the sentence «I love my cat.» was scrambled; picking I, love, my, cat and pressing
   تحقق gave «تمام! ترتيب صحيح ⭐» with a «جملة أخرى» button.

Found and fixed during this round: the القواعد card in the labs opened the grammar list instead of the
lab (V0.8.1), and the labs' grammar route now also appears on the grammar list.

Not exercised in the browser: the reading lab's font buttons, translation toggle and comprehension
questions (the demo reading piece has no questions), and the parent question editor. Their parsing and
validation are covered by unit tests; the UI paths are simple render toggles.

## Exams and printing, live (commits `ad572d6`, `94952c4`)
Checked in a real Chrome session on the live site:
1. لوحة ولي الأمر → الامتحانات shows the generator: question count, difficulty, units, and the eight
   question types, all pre-selected.
2. «ابدأ الامتحان» ran a ten-question exam: choose-the-meaning, choose-the-English, true/false,
   listen-and-choose, listen-and-write, fill in the blank and reorder, mixed rather than blocked by type.
3. Finishing showed «نتيجة الامتحان — 7 من 10 — النسبة 70%» with each mistake, the child's answer and
   the right answer plus the explanation («Dog — إجابتك: كتاب — الصواب: كلب · Dog = كلب»).
4. «طباعة نموذج الإجابة» produced an A4 page in a hidden frame: the questions with boxed options and
   blanks, then «نموذج الإجابة» on a new page. The screenshot of that page is in the report to main.

Found and fixed while looking at the printed page (three rounds, each re-checked on screen):
- V0.9.1: English sentences inside the Arabic layout lost their full stop to the start of the line.
  Latin text is now isolated as LTR.
- V0.9.2: the number sat away from its question, the scrambled words of «رتّب الجملة» landed at the far
  edge of the sheet, and the number could print after the text («Cat .1»). Each question is now one
  flex row: a fixed 8mm number column and a single text block, on a real 210mm A4 sheet with equal
  margins (measured in the browser: sheet 794px wide, centred, 14mm padding).
- V0.9.3: the answer boxes now spread across the full sheet width instead of bunching at the right.
- V0.9.4: the printed «رتّب الجملة» question printed the finished sentence above the scrambled words —
  the answer, on the child's paper. It now prints the instruction «رتّب الكلمات لتكوين جملة» only; the
  sentence lives in the answer key on its own page. The sheet was also invisible on screen (white on
  white), so it now sits on a light grey page with a thin border, and the equal margins are visible.
- V0.9.5: answer boxes drew two borders because the style hit the inner LTR wrapper too.
- V0.9.6: spreading the boxes across the sheet pushed a question's answers to the far side of the page.
  They now stay together under the question with a fixed 9mm gap and wrap when needed; the sheet stays
  full A4 width.

Measured on the live page after the fixes: sheet 794 CSS px (210 mm), padding 52.9 px per side (14 mm),
content 688 px = sheet minus both margins, centred. Full-page screenshots of the exam (with its answer
key), a close-up of question 7, the vocabulary notebook and the flashcards were sent to main.

## Translation (added after Sayed's second message, same V1.1.0 batch)
- Worker unit tests: the `/translate` endpoint shares the token and origin gate, returns one line per
  input in order with the model named, rejects empty/oversized/non-string input before the model runs,
  and answers 429 (quota), 502 (model error) and 503 (no AI binding) with Arabic messages. `/health`
  names the translation model and still hides the secrets.
- Client unit tests: the batch is posted to `<worker>/translate` with the family token; a quota answer
  becomes a `budget` error, a dead network an `offline` error and a malformed body a `server` error;
  the on-device cache is case- and space-insensitive.
- Browser run with the Worker **mocked** (Playwright route interception, real network never touched):
  analysing a 7-line book auto-started translation, filled all 18 rows (2 of them already had a
  meaning from the built-in dictionary), 2 batches of 8, progress bar reached 100%, note read
  «تُرجم 16 من 16 — تمت الترجمة، راجعها قبل الحفظ», and nothing was written to the app: the home unit
  still had its own 6 words. A second run answered 429: the rows stayed, the already-cached meanings
  stayed, the rest stayed empty, and the note gave the quota reason with a retry hint.

## Not tested here
- A physical Android/iOS device. The design is unchanged and the previous device checks still apply,
  but the new voice was verified in a desktop Chrome session only.
- Audio quality by ear. The owner judges that; the recordings were checked for validity and
  intelligibility (a speech-to-text pass on the same platform returned the exact words).
