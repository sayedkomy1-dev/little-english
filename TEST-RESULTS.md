# Test results — V0.9.6 (31 December 2026)

## Automated (`npm test`, Node 22)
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

## Not tested here
- A physical Android/iOS device. The design is unchanged and the previous device checks still apply,
  but the new voice was verified in a desktop Chrome session only.
- Audio quality by ear. The owner judges that; the recordings were checked for validity and
  intelligibility (a speech-to-text pass on the same platform returned the exact words).
