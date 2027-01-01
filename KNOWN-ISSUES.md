# Known issues and limits

## 0. Google is no longer the engine the app depends on (V0.6.0)
The app now speaks through Cloudflare Workers AI on the Workers Free plan, so the Google refusal below
no longer blocks anything. Google remains an optional provider in the parent panel.

## 1. Google refuses the TTS request for this account (blocks only the optional Google engine)
`POST /synthesize` reaches Google and gets `403 PERMISSION_DENIED`,
"Permission denied on the service", reason `ACCESS_DENIED` for
`generativelanguage.googleapis.com`. Reproduced on 2026-12-14 with the existing key and a
newly created key, from a server and from inside the AI Studio page, so it is not the
Worker, the client, or the key itself.

State of the account at that moment: Gemini API enabled in project
`gen-lang-client-0504147569`, free tier, no billing attached, no card.
`https://myaccount.google.com/age-verification` shows age verification **not completed**.

Google staff answer for this exact error
(https://discuss.ai.google.dev/t/gemini-api-returns-403-permission-denied-despite-enabled-api-and-valid-project/202144)
points to completing age verification, checking free-tier model availability, or attaching
billing. Billing is excluded by the project owner.

Next step: the owner completes Google age verification, then re-test. If Google still
refuses after that, do not add workarounds; report it.

**Planned move (2026-12-14):** the owner asked for the Google side of this project to run on
sayedkomy1@gmail.com instead of info.welivequran@gmail.com. That switch is not done: signing in
to sayedkomy1@gmail.com stops at the password step (the stored password is rejected by Google,
and the account offers only password or passkey, no SMS or phone prompt). Nothing on the
info.welivequran side has been changed or deleted.

## 2. A second API key exists in the project
`Gemini API Key 2` was created on 2026-12-14 while testing whether the 403 was key-specific.
It is bound to its own service account, which was granted `Service Usage Consumer`. It
costs nothing and is unused. Delete it if only one key should remain.

## 3. Not implemented yet in the app
- No audio library export yet (a ZIP pack export is the next release). The diagnostics page now exists
  under لوحة ولي الأمر → التشخيص.
- The family link token is stored per browser; a new device needs it entered once in the
  parent panel.

Done in V0.4.1: the audio-source badge (Google AI Voice / Cached Google Voice / Device Voice)
and in-flight request deduplication. Done in V0.4.2: network-first navigation, so a new release
no longer stays hidden behind the old service-worker cache.

## 3b. Ten-minute cache window after a deploy
GitHub Pages serves the app's files with a ten-minute HTTP cache, so a browser that loaded the
app just before a deploy keeps the old files for up to ten minutes even after the service
worker updates.

## 3c. The local audio library: what exists and what does not
V0.4.5+ imports many files at once or a whole folder, matches them by name (extension ignored,
number prefixes tolerated), skips what is already there, and reports matched / present / unmatched /
failed. Coverage per unit is shown.
Still missing: a per-item "replace this one" review screen, and export of the audio library. The app
does not record audio itself; the parent records it or the app generates it with cloud voice.
Limits: each audio file up to 8 MB, and the whole archive has to fit in memory, so a very large zip
(many hundreds of MB) is not streamed yet.

## 3d. Grammar is notes, not a lab yet
V0.4.9/V0.5.0 give grammar its own section and content type: one entry per rule example, English
example plus Arabic explanation, audible and word-tappable, all editable from the parent panel.
Missing from the brief's Grammar Lab: exercises (choose the right form, correct the mistake, reorder),
scoring, and a rule-level grouping so several examples sit under one rule title.

## 3e. Free voice allowance is a daily character budget
Workers AI Free allows 10,000 Neurons a day for the whole account. The app therefore budgets about
3,600 characters a day on Aura 2 and about 7,300 on Aura. The counter lives in the browser; a second
device or a cleared browser starts from zero and could exceed the real allowance, in which case the
Worker answers 429 and the app falls back to the device voice. The diagnostics page shows today's count.

## 3f. Book import: what it can and cannot read (V1.1.0)
- Reads pasted text, `.txt`/`.md`, Word `.docx`, and text-based PDFs whose fonts carry a
  `/ToUnicode` map (Word, LibreOffice and Chrome print-to-PDF all do).
- A scanned PDF (pictures of pages) has no text at all: the app says so plainly and asks for the text.
- PDFs written one glyph per text object (`wkhtmltopdf` and some Qt tools) lose their word
  boundaries; the app refuses them rather than importing single letters. Use Word or TXT instead.
- PDFs whose fonts have no `/ToUnicode` map come out garbled; the quality check refuses most of them,
  but a rare one can still reach the review list — the parent sees every row before saving.
- The review list caps at 50/100/200/500 words and 20/40/60/120 sentences (easiest first), and says
  how many were left out.
- Meanings are filled for the ~36 words in the built-in dictionary, and the rest come from
  `/translate` on the family Worker (Workers AI `@cf/meta/m2m100-1.2b`). m2m100 is a small model: it
  is reliable for single words and short sentences and gets long or idiomatic sentences only roughly,
  so the parent is asked to review. Texts longer than 280 characters are left empty on purpose.
- Translation shares the same free Workers AI allowance as the voice. A large book can use it up; when
  that happens the meanings stop filling and the app says so, and the device cache means the same word
  is never paid for twice.
- `/translate` is written and unit-tested but has not run on Cloudflare yet (see TEST-RESULTS.md).

## 4. Family token is not authentication
`APP_TOKEN` gates the Worker for one family's use. CORS alone is not authentication and
the token is not a multi-user auth system.
