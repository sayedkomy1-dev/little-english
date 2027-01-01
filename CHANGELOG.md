# Changelog

## V1.1.0 — 2027-01-01

### Added
- **Import a book or a text and turn it into lessons.** Parent panel -> «من كتاب»: paste the text or
  open a `.txt`, Word `.docx` or text-based `.pdf`. The app splits it into sentences and words,
  removes duplicates, orders both from easiest to hardest, and shows everything for review. Each row
  can be edited (word, sentence, Arabic meaning) or unticked. Nothing is written until the parent
  presses حفظ, and the saved items are ordinary items in a normal unit, so the daily journey, the
  error bank and exams pick them up with no change to the data model.
- `analyzeBook`, `bookSentences`, `bookWords`, `wordDifficulty`, `syllables`, `docxText` and `pdfText`
  in `core.js`, with 13 new tests in `tests/book.test.js`.
- A clear message, in Arabic, for a scanned or image-only PDF and for PDFs written one glyph at a
  time: the app says it cannot read the file instead of importing nonsense.
- **Automatic Arabic meanings.** The review screen asks the family's own Worker for a translation of
  every row that has no meaning yet, in batches of eight, with a progress bar, an إيقاف button and a
  resume, and it starts by itself after the analysis. Results land in the «المعنى العربي» box, stay
  editable, and nothing is saved until the parent presses حفظ. Translations are cached on the device
  so a word is only paid for once.
- `POST /translate` on `little-english-voice` (Workers AI `@cf/meta/m2m100-1.2b`, English to Arabic)
  behind the same family token and origin check as the voice endpoint, capped at 24 texts / 2,400
  characters per request. The endpoint reports quota, missing binding and model failures instead of
  returning empty text.
- `translateTexts`, `cachedTranslation`, `rememberTranslations` and `clearTranslations` in
  `providers.js`, with tests in `tests/providers.test.js` and `tests/gemini-worker.test.js`.

### Fixed
- The parent panel's bulk "add content" form and the `.txt`/`.csv` content import called
  `addBulk()`, which did not exist in V1.0.0: submitting the form threw a `ReferenceError` and
  nothing was added. It is implemented now, and it skips duplicates inside the unit instead of
  silently replacing them.

### Changed
- Service-worker cache bumped to `little-english-shell-v1.1.0`.
- The Worker's `/health` now reports the translation model.
- The book importer keeps the pasted text when the parent switches tabs and comes back.

## V1.0.0 — 2026-12-31

### Added
- `SECURITY.md`, `DEPLOYMENT.md` and `BACKUP-RECOVERY.md`: what leaves the device, how to deploy and
  roll back, and how to back up and restore.
- An upgrade test that loads a backup written before V0.7 (no daily log, no error bank, no new
  settings) and proves nothing is lost and the new features work on it.

### Changed
- More space between the instruction line and the scrambled words on a printed reorder question.
- Service-worker cache bumped to `little-english-shell-v1.0.0`.

### Verified live (acceptance, 31 Dec 2026)
- Upgrade: a pre-V0.7 backup restored into the app keeps every item, star and progress record and
  fills the new settings with defaults.
- Offline: with the origin unreachable the app still opens from the service-worker cache.
- Privacy: the only hosts contacted are the Pages origin and the family's own Worker, and only when a
  clip is generated; a repeat spends no network and no characters.
- Print: about 4 mm between a reorder instruction and its words (was about 1 mm).

## V0.9.6 — 2026-12-31

### Fixed
- Answer boxes on printed pages were spread across the whole sheet, so a question sat on the right and
  its answers drifted to the far left. They now stay together as one group under the question with a
  fixed 9mm gap, wrapping to the next line when needed. The sheet stays full A4 width; only the group
  inside the question stays tight.

### Changed
- Service-worker cache bumped to `little-english-shell-v0.9.6`.

## V0.9.5 — 2026-12-31

### Fixed
- Answer boxes on printed pages drew a second border, because the style applied to the inner
  left-to-right wrapper as well as the box. The rule now targets the outer box only.

### Changed
- Service-worker cache bumped to `little-english-shell-v0.9.5`.

## V0.9.4 — 2026-12-31

### Fixed
- **The printed exam gave away the answer to «رتّب الجملة»**: the question printed the finished
  sentence above the scrambled words. It now prints the instruction «رتّب الكلمات لتكوين جملة» and the
  scrambled words only; the sentence appears in the answer key on its own page, where it belongs.
- The A4 sheet was invisible on screen (white sheet on a white page), so the printed page looked like
  it used only part of its width. The sheet now sits on a light grey background with a thin border, so
  its edges — and the equal margins — are visible before printing.

### Changed
- Service-worker cache bumped to `little-english-shell-v0.9.4`.

## V0.9.3 — 2026-12-31

### Changed
- On a printed exam the answer boxes now spread across the full width of the sheet instead of bunching
  at the right edge, so the page uses its whole width with equal margins.

### Changed
- Service-worker cache bumped to `little-english-shell-v0.9.3`.

## V0.9.2 — 2026-12-31

### Fixed
- Printed pages were laid out as if the sheet were half width: the question number drifted away from
  its text, scrambled words for «رتّب الجملة» landed at the far edge of the page, and the number could
  appear after the text («Cat .1»). Each question is now one flex row — a fixed number column and one
  text block — and the sheet is a real 210mm A4 page with equal margins, so what you see on screen is
  what prints. Latin text stays isolated inside the block.

### Changed
- Service-worker cache bumped to `little-english-shell-v0.9.2`.

## V0.9.1 — 2026-12-31

### Fixed
- On the printed pages an English sentence inside the Arabic layout lost its full stop to the front
  of the line («.I ____ my cat»). Latin text is now wrapped in an isolated LTR span, checked by looking
  at the printed exam in a browser.

### Changed
- Service-worker cache bumped to `little-english-shell-v0.9.1`.

## V0.9.0 — 2026-12-31

### Added
- **بنك الأسئلة**: eight question types built only from the family's own content — choose the meaning,
  choose the English word, true/false, fill in the blank, reorder the sentence, listen and choose,
  listen and write, and comprehension questions from a reading piece. A type that the content cannot
  support is skipped instead of faked.
- **مولّد الامتحانات** (parent panel → الامتحانات): choose the number of questions, the difficulty
  (new and learning / review and mistakes / everything), the units and the question types, then run
  the exam. Questions are mixed across types, and every answer updates the learning record.
- **Exam results**: score, percentage, and a list of the mistakes with the right answer and the
  explanation.
- **الطباعة**: A4 black-and-white pages with correct RTL and LTR — an exam with its answer key, a
  worksheet, a vocabulary notebook with writing lines, cut-out flashcards, and a child report with
  real numbers. Printing runs from the app through a hidden frame; nothing is uploaded anywhere.

### Changed
- Service-worker cache bumped to `little-english-shell-v0.9.0`.

### Tests
- 60 tests. New: question generation (count, types, answers among options, no duplicates, mixed
  types), difficulty ordering, scoring (right, wrong, unanswered), and the printable pages including
  HTML escaping and the absence of any secret.

## V0.8.1 — 2026-12-31

### Fixed
- The القواعد card in المختبرات opened the grammar list instead of the grammar lab, because the old
  navigation handler matched the word «grammar» first. The lab now has its own action, and the grammar
  list also offers «رتّب الجملة» so the exercise is reachable from both places. Found by opening the
  labs on the live site.

### Changed
- Service-worker cache bumped to `little-english-shell-v0.8.1`.

## V0.8.0 — 2026-12-31

### Added
- **مختبرات (Labs)** — a new tile on the home screen that opens four short labs.
- **مختبر الصوتيات**: short and long vowels, digraphs, blends, silent letters, Magic E, word
  families, syllables and rhymes, each with a real example word you can hear. The app never
  synthesises a phoneme: it plays the example word and shows the sound in slashes, because a speech
  engine reading "/ʃ/" teaches nothing.
- **مختبر الاستماع**: «فرّق بين الصوتين» with fifteen minimal pairs and a parent-set limit on how many
  times the word can be heard before answering, plus «اسمع واختر الصورة» and «اسمع واكتب» built from
  the child's own words.
- **مختبر القراءة**: font size control, show/hide translation, and comprehension questions on a
  reading piece. Questions are added by the parent in one line each: `question | option | option |
  *correct`.
- **مختبر القواعد**: reorder-the-sentence exercises built from the grammar and sentence content,
  scored and recorded under the writing skill.
- Reading questions and the new settings (listening replays, reading size) are validated: malformed
  questions are dropped, options are capped at four, and a wrong answer index is corrected.

### Changed
- Service-worker cache bumped to `little-english-shell-v0.8.0`.

### Tests
- 54 tests. New: the phonics reference data, minimal pairs, question filtering, the parent editor
  format round-trip, and validation of the new fields.

## V0.7.1 — 2026-12-31

### Fixed
- The parent panel's المتابعة tab threw «tabs is not defined» and left the previous tab on screen:
  the tab list was a local variable inside the settings view and the new dashboard view could not
  see it. It is now one module-level list used by both. Found by opening the tab on the live site,
  which the tests could not catch.

### Changed
- Service-worker cache bumped to `little-english-shell-v0.7.1`.

## V0.7.0 — 2026-12-31

### Added
- **رحلة اليوم (Daily journey).** A guided session sized by the parent (5, 10, 15, 20 or 30 minutes):
  it starts with what is due, then new words, then the weakest ones, and it rotates the four skills
  so the same word is not always asked the same way. At the end it records the minutes spent.
- **Adaptive learning.** Every answer now records the skill, the time it took, whether it was right,
  and the date. Mastery per word and per skill is computed from that: جديد، قيد التعلم، للمراجعة،
  متقن، معرض للنسيان. Review dates stretch with each correct answer and reset after a mistake.
- **بنك الأخطاء (error bank).** Every mistake is stored with the skill, the child's answer and the
  right answer. A mistake leaves the bank when the child answers that item correctly, and returns if
  it happens again. «تدريب على الأخطاء» runs a session made only of those items.
- **لوحة المتابعة (parent dashboard).** Minutes today and this week, weekly accuracy, how many words
  are in each mastery state, accuracy per skill, the weakest skill, the most frequent mistakes, and
  how many items are due now. Every number is computed from real answers; nothing is estimated.
- **خطة الامتحان (exam plan).** The parent enters an exam date and the units it covers; the app
  shows the days left, what is mastered, the daily target and today's words. The plan follows the
  child's actual progress instead of a fixed schedule.

### Changed
- `record()` is now called through `recordAnswer()`, which updates progress, the daily log and the
  error bank in one place.
- The data validator accepts and cleans the new fields (daily minutes, exam date and units, the daily
  log capped at 90 days, the error bank capped at 500 entries). Old backups still load.
- Service-worker cache bumped to `little-english-shell-v0.7.0`.

### Tests
- 49 tests. New: the answer pipeline, mastery transitions, the daily plan (size, order, no repeats),
  the dashboard numbers, the exam plan, and validation of the new fields including bad input.

## V0.6.1 — 2026-12-31

### Added
- **Content packs.** لوحة ولي الأمر → النسخ الاحتياطي can now export one unit or every lesson as a
  single ZIP: units, words, meanings, emoji, reading texts, grammar entries and the imported audio
  files, with a `pack.json` index. Import merges a pack from another device: it adds what is missing,
  skips duplicates by text and type, and never deletes content or resets the child's progress.
- A dependency-free ZIP writer in `core.js` (store-only, CRC32), matching the reader added in V0.5.1.
- The pack holds no tokens, keys or personal data.

### Tests
- 43 tests. New: CRC32 check value, a written ZIP read back through the app's own reader, pack
  validation, and merge rules (add new, skip duplicates, keep progress).

### Notes
- Cloud-generated clips are not packed; they regenerate on the other device and are cached there.

## V0.6.0 — 2026-12-31

### Added
- **A working cloud voice without a card.** The app now speaks through Cloudflare Workers AI
  (Deepgram Aura) on the Workers Free plan: 10,000 Neurons a day, no billing, no credit card.
  Verified end to end on the live site: the badge reads «Cloudflare AI Voice», and the same clip
  replays from the cache as «Cached Cloud Voice» without spending the free allowance again.
- `providers.js` is the Audio Provider Manager the brief asks for: Workers AI, Google Gemini,
  imported audio files, and the device voice behind one interface. `gemini.js` re-exports it so
  older imports and tests keep working.
- Daily character budget: the app counts the characters it sends each day (Aura 2: 3,600,
  Aura: 7,300), stops before the free allowance runs out, and drops to the device voice with no
  error shown to the child.
- Parent panel → الصوت والعرض now offers the provider, the model, and the teacher voice
  (Athena is the default; Apollo, Asteria, Orpheus and others are one tap away).
- Parent panel → التشخيص: version, connection, service worker, storage mode and estimate, unit and
  item counts, imported audio and cached clip counts, the active engine, today's budget, the last
  errors, and an export of a report that contains no token and no personal data.
- Audio cache keys now include provider, model, speaker and endpoint, so switching voices never
  plays the wrong recording.

### Changed
- The Worker serves both providers behind the same family token. Requests that carry no provider
  (V0.5 clients) keep going to Gemini, so nothing that worked before changed behaviour.
- Service-worker cache bumped to `little-english-shell-v0.6.0`.

### Tests
- 38 tests. New: the Workers AI stream path, the missing-binding and quota answers, provider
  config defaults and fallbacks, and the daily budget.

### Not done yet
- Google Gemini TTS still answers 403 for this account; it stays as an option, not the default.
- Content packs (V0.6 in the roadmap) are next.

## V0.5.1 — 2026-12-14

### Added
- One import panel for everything he has: a ZIP of audio, loose audio files, a TXT/TSV list, a CSV with a
  word column and an optional translation column, or a whole folder — all in one selection.
- ZIP support in the app itself, no library: stored and deflate entries, flat or inside folders, matched
  by the file's own name. Entries are processed in small batches so a large archive does not freeze the page.
- Matching ignores case, diacritics, numbering and folder paths (`sub/Café 01.mp3` finds `Cafe`).
- The report never drops anything silently: new text items, matched audio, already-present audio,
  audio files with no matching word (listed), failures (listed), and how many items still have no audio.

### Tests
- 31 tests, including file-name matching, CSV with and without a header, and a ZIP reader round-trip.

### Changed
- Service-worker cache bumped to `little-english-shell-v0.5.1`.

## V0.5.0 — 2026-12-14

### Fixed
- Adding a grammar item made the app refuse to open with "بيانات الدروس غير صالحة": the data validator
  still had the old list of allowed content types. Grammar is now a valid type. Found by adding grammar
  content in the published app and reloading it.
- Service-worker cache bumped to `little-english-shell-v0.5.0`.

## V0.4.9 — 2026-12-14

### Added
- «القواعد» Grammar is now its own section in the app and its own content type in the parent panel:
  one entry per rule example, the English example on top and the Arabic explanation under it, audible
  and word-tappable like any other item. The parent adds and edits them with the same bulk editor, so
  no code change is needed for new grammar content.
- Import a word list from a file: `📄 استيراد قائمة من ملف` takes a .txt or .csv and adds it to the
  current unit and type, with the same duplicate check as pasting.
- Bulk paste accepts tab-separated lines (straight from a spreadsheet), `=` or `|`, and ignores
  leading bullets and numbering (`- Cat`, `1. Cat`).

### Notes
- This pulls the first slice of the brief's V0.6 import work forward, because the owner supplies his
  own content and the paste/file path is the step he hits first. Grammar exercises are not built yet.
- Service-worker cache bumped to `little-english-shell-v0.4.9`.

## V0.4.8 — 2026-12-14

### Changed
- Batch import tolerates the number prefixes that downloads and exporters add: `01 Cat.mp3`, `2-Cat.mp3`
  and `Cat 3.mp3` all match the word `Cat`.
- Service-worker cache bumped to `little-english-shell-v0.4.8`.

## V0.4.7 — 2026-12-14

### Fixed
- Batch import threw `localTexts is not defined` on the first file, because V0.4.6 removed the index but
  left a reference behind. Found by importing a file in the published app, not by the tests.
- Service-worker cache bumped to `little-english-shell-v0.4.7`.

## V0.4.6 — 2026-12-14

### Fixed
- Coverage and the "already has audio" check now look at the audio cache itself instead of a separate
  index, so audio imported by V0.4.4 (before the index existed) is counted and is not imported twice.
- Service-worker cache bumped to `little-english-shell-v0.4.6`.

## V0.4.5 — 2026-12-14

### Added
- Batch audio import in the parent panel: choose many files at once, or a whole folder. Each file is
  matched to content by its name (extension ignored, case and spacing normalised), so `Cat.mp3` and
  `I have a little cat.wav` work with no metadata at all. The panel reports how many matched, how many
  were left alone because audio already existed, which names matched nothing, and which failed.
- A coverage line for the current unit: how many of its items already have local audio.

### Changed
- Service-worker cache bumped to `little-english-shell-v0.4.5`.

## V0.4.4 — 2026-12-14

### Added
- Local audio library: in the parent panel, each content row has a «🎧 صوت» button that imports an
  audio file for that word or sentence. It is stored in the browser cache and played before any cloud
  or device voice, so the parent can drop in high-quality recordings or audio generated elsewhere and
  the child hears that instead of the device voice. Offline works.
- The audio-source badge gained `Local Audio` for that path.

### Why
Google's TTS is wired but refused for this account, so the app needs a better engine that works now.
A local library is the part of that which needs no account, no card and no network.

### Changed
- Service-worker cache bumped to `little-english-shell-v0.4.4`.

## V0.4.3 — 2026-12-14

### Fixed
- The service worker now fetches same-origin assets from the network first and only falls back to the
  cache when offline, updating the cache on the way. Cache-first meant a release could keep serving the
  previous app.js even after the shell HTML had updated.
- Cache bumped to `little-english-shell-v0.4.3`.

## V0.4.2 — 2026-12-14

### Fixed
- Navigation is now network-first: a page load asks the network for `index.html` and only falls back to the
  cached copy when offline. Before, the shell was cache-first, so a new release could keep serving the old
  HTML from the previous cache.
- Service-worker cache bumped to `little-english-shell-v0.4.2`.

## V0.4.1 — 2026-12-14

### Added
- Audio-source indicator: a small badge in the footer shows `Google AI Voice`, `Cached Google Voice`
  or `Device Voice`, so it is visible which engine actually produced the sound.
- Request deduplication: two presses for the same text while a request is in flight now share one
  Worker call instead of sending two.

### Changed
- Service-worker cache bumped to `little-english-shell-v0.4.1` so these files reach existing users.

## V0.4.0 — 2026-12-14

Not "Google AI Voice Stable". The Google path is wired and configured but currently
refused by Google for this account; see KNOWN-ISSUES.md.

### Changed
- Cloud request timeout raised from 25 s to 60 s in `audio.js`, so the app no longer
  cancels a request the Worker is still completing (the Worker waits up to 45 s on Google).
- Service worker cache renamed to `little-english-shell-v0.4.0`, and it now calls
  `skipWaiting()` on install so an update replaces the old shell instead of waiting for
  every tab to close.
- `package.json` version 0.3.0 -> 0.4.0.

### Deployed outside this repository
- Cloudflare Worker `little-english-voice` redeployed from commit 536a0297 on
  2026-12-14T11:37:42Z. It previously ran the Dec 5 build, which lacked the
  PCM -> WAV normalisation.
- Worker secrets `GEMINI_API_KEY` and `APP_TOKEN` created (values never stored in the
  repository, the app bundle or any report).

## V0.3.0 — Gemini Voice
- Gemini 3.8 Flash TTS through a Cloudflare Worker, with PCM/WAV normalisation and tests.

## V0.2.0
- Google Chirp 3 HD path (legacy; requires Cloud billing, not used).

## V0.1.0
- First PWA release.
