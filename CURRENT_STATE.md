# Current state — 31 December 2026

- Live at https://sayedkomy1-dev.github.io/little-english/ (GitHub Pages, `main`, commit `177047b`).
- Version V0.8.0. 54 tests pass (`npm test`).
- Content packs: export a unit or everything as a ZIP with its audio; import merges without touching progress.
- **The voice works.** Cloudflare Workers AI (Deepgram Aura) is the default engine on the Workers
  Free plan. Verified on the live site: first play shows «Cloudflare AI Voice», the same text
  replays as «Cached Cloud Voice» without spending the allowance again.
- Google Gemini TTS still answers 403 for this account. It stays wired as a non-default option.
- Daily free allowance is counted in characters: Aura 2 = 3,600, Aura = 7,300. When it is spent the
  app continues on the device voice without telling the child anything.
- Imported audio files still take priority over cloud voice, and the ZIP/loose-file/folder importer
  from V0.5.1 is unchanged.
- Diagnostics page added for the parent: version, storage, counts, engine, budget, last errors, and
  a report export with no secrets.
- Learning engine (V0.7): رحلة اليوم sized by the parent, per-skill mastery, an error bank with
  training, a parent dashboard of real numbers, and an exam plan driven by an exam date.
- Labs (V0.8): phonics reference with real example words, listening lab with minimal pairs and a
  replay limit, reading lab with font size, translation toggle and comprehension questions, and
  grammar reorder exercises.
- Exams and printing (V0.9): a question bank of eight types built from the family's content, an exam
  generator with difficulty/units/type options, scored results with explanations, and printable A4
  pages (exam with answer key, worksheet, vocabulary notebook, flashcards, child report).
- Not built yet: V1.0 hardening and the full acceptance pass. See ROADMAP.md.
