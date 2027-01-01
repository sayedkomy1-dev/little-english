# Current state — 1 January 2027

- Live at https://sayedkomy1-dev.github.io/little-english/ (GitHub Pages, `main`) is still **V1.0.0**.
- Version **V1.1.0** (book import + automatic meanings) is built, tested on a local preview and **not published yet** — the
  owner has not given the word. 78 tests pass (`npm test`).
- The V1.0 acceptance pass ran on the live site on 31 Dec 2026. What it proved and what it did not
  is in [TEST-RESULTS.md](TEST-RESULTS.md); the short version is below.

## Acceptance (V1.0.0)

1. **Upgrade from an old version keeps the child's data.** A backup written before V0.7 (no daily
   log, no error bank, no new settings, progress with only attempts/correct/streak/due) was put back
   into the app's own storage on the live site and the page was reloaded. Everything survived: the
   two items, the unit, the name, the 12 stars, and the word's progress (attempts 4, correct 3,
   streak 2, due date kept). The new settings filled themselves with defaults (daily minutes 10, no
   exam date, empty daily log, empty error bank) and the star counter showed 12.
2. **Offline.** The service worker precaches the whole app shell (13 files). With the web server
   killed so every request to the origin was refused, the app still opened from the cache and rendered
   the full home screen with no error page. Saved voice clips and imported audio live on the device;
   only new voice generation needs the network, and it falls back to the device voice when it fails.
3. **Privacy.** In a live session the only hosts the app contacted were the Pages origin and the
   family's own Worker `little-english-voice.sayedkomy1.workers.dev`. The Worker is contacted only
   when a clip is generated: replaying the same text made **0 network requests** and spent **0**
   characters of the daily allowance. No analytics, no fonts, no CDN, no third-party host.
4. **Print.** A reorder question now leaves about 4 mm between the instruction line and the scrambled
   words (it was about 1 mm), and the answer boxes stay grouped under their question on a full A4
   sheet.

Still open: a real airplane-mode test on the child's own phone, and the Chrome ten-minute cache after
a deploy (wait it out or hard-refresh).

## Features

- **Book import (V1.1, not published yet).** Parent panel -> «من كتاب»: paste a book's text or open
  `.txt`, `.docx` or a text-based `.pdf`. The app splits it into sentences and words, drops
  duplicates, orders both easiest-first, and shows every row for review (word, sentence, Arabic
  meaning) before anything is saved. Saving writes ordinary items into a normal unit, so رحلة اليوم,
  the error bank and exams use them with no change. Audio is the existing pipeline: generated on
  first play, cached per clip. Scanned/image PDFs and PDFs written one glyph at a time are refused
  with a plain Arabic message instead of importing garbage. Arabic meanings are filled automatically
  from the family's Worker (`/translate`, Workers AI m2m100) in batches with a progress bar, stop and
  resume; they stay editable and are only saved with the rest of the list. If the Worker is down or
  the allowance is spent, the words stay and the meanings stay empty with the reason written out.

- **Voice.** Cloudflare Workers AI (Deepgram Aura) on the Workers Free plan, no card. Default
  `aura-2-en` with the Athena teacher voice; `aura-1` is the larger daily share for big libraries.
  The allowance is counted in characters (Aura 2 = 3,600 a day, Aura = 7,300) and shown in the parent
  panel; when it is spent the app continues on the device voice without telling the child. A clip
  already generated is never generated again. Google Gemini TTS stays wired as a non-default option;
  Google still answers 403 for this account.
- **Content packs (V0.6.1).** Export a unit or everything as a ZIP with its audio; import merges
  without touching progress.
- **Diagnostics.** Version, storage, counts, engine, budget, last errors, and a report export with no
  secrets.
- **Learning engine (V0.7).** رحلة اليوم sized by the parent, per-skill mastery, an error bank with
  training, a parent dashboard of real numbers, and an exam plan driven by an exam date.
- **Labs (V0.8).** Phonics reference with real example words, listening lab with minimal pairs and a
  replay limit, reading lab with font size, translation toggle and comprehension questions, grammar
  reorder exercises.
- **Exams and printing (V0.9).** Eight question types built from the family's content, an exam
  generator with difficulty/units/type options, scored results with explanations, and printable A4
  pages (exam with answer key, worksheet, vocabulary notebook, flashcards, child report).

## Docs
`SECURITY.md` (what leaves the device), `DEPLOYMENT.md` (deploy and roll back), `BACKUP-RECOVERY.md`
(back up and restore the child's data) are new in V1.0.0 and are the reference for the three things a
parent needs. `HANDOVER.md` is the entry point for the next agent.

## Not built yet
Multiple child profiles, recorded phonics audio, pronunciation scoring, sync between devices. See
[ROADMAP.md](ROADMAP.md).
