# Roadmap

The owner's written brief (14 Dec 2026) sets the order below. V0.5 and V0.6 are shipped;
the rest is planned work, kept here so a future agent can pick it up without the chat history.

| Release | Scope | Status |
| --- | --- | --- |
| V0.4 | Audio engine stability, provider manager groundwork | Done |
| V0.5 | Audio libraries, offline behaviour, backup | Done |
| V0.6 | Working cloud voice (Workers AI), daily budget, diagnostics, provider manager | **Done 31 Dec 2026** |
| V0.6.1 | Content packs: export/import a unit with its audio as one ZIP | Done 31 Dec 2026 |
| V0.7 | Adaptive learning, daily learning journey, error bank, parent progress dashboard, exam-prep plan | **Done 31 Dec 2026** |
| V0.8 | Phonics lab, reading lab, listening lab, grammar exercises | **Done 31 Dec 2026** |
| V0.9 | Question bank, exam generator, printable worksheets and reports | **Done 31 Dec 2026** |
| V1.0 | Hardening, full acceptance pass, docs freeze | **Done 31 Dec 2026** |
| V1.1 | Book import: text, Word and text-PDF to words and sentences | **Built 1 Jan 2027, awaiting the owner's word to publish** |

## V0.6.1 — content packs
- Export one unit (or everything) as a ZIP: units, items, meanings, emoji, audio files, pack version,
  and a checksum per file. No tokens or keys inside the pack.
- Import a pack with merge or replace, preview before applying, never delete the child's progress.
- The ZIP reader and writer already exist in `core.js`; only the pack format and UI are missing.

## V0.7 — adaptive learning
- Per-skill mastery (listening, meaning, spelling, writing) using attempts, correct answers,
  answer time and last review; a child-friendly spaced repetition.
- Daily journey: the parent picks 5/10/15/20/30 minutes, the app builds a session from due items.
- Error bank: every mistake is recorded with its type and returns until mastery is proven.
- Parent dashboard: minutes learned, words learned vs mastered, weakest skill, most frequent
  mistakes, and a review plan for tomorrow. Only real numbers, never invented percentages.
- Exam-prep plan from an exam date and the units to cover, adjusted as the child progresses.

## V0.8 — labs
- Phonics lab: letter names vs letter sounds, short and long vowels, CVC words, digraphs, blends,
  silent letters, magic E, word families, syllables, rhyming.
- Reading lab: sentence-by-sentence and word-by-word playback (exists), translation toggle,
  font size, comprehension questions, story ordering.
- Listening lab: hear-and-pick the picture/word, hear-and-write, minimal pairs, limited replays.
- Grammar lab: exercises (choose the form, fix the mistake, reorder), scoring, rules grouping.

## V0.9 — exams and paper
- Question bank: multiple choice, true/false, fill in, match, reorder, correct the mistake,
  listen and write, comprehension, dictation.
- Exam generator from units, question types, count, difficulty and the child's weak items.
- Printable A4 worksheets, flashcards, answer keys and reports, black and white friendly, RTL and LTR.

## V1.0 — acceptance
- Regression pass over every feature, browser tests, update path from V0.1 → V1.0 with data intact,
  and a frozen documentation set.

## What remains after V1.0 (honest list)
- **A real device test.** The offline and upgrade proofs ran in desktop Chrome. A child's phone in
  airplane mode is still the last mile.
- **No automated browser suite.** `tests/browser_smoke.py` is optional and needs Playwright installed;
  the 65 unit tests plus the manual acceptance pass are what backs this release.
- **Google Gemini TTS** answers 403 for the owner's account. It stays a non-default option.
- **GitHub 2FA** has to be on for the account before 27 Jan 2027.
- **Not built:** multiple child profiles, recorded phonics audio, pronunciation scoring, sync.
