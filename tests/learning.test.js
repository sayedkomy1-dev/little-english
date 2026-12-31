import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, recordAnswer, addMinutes, masteryOf, itemMastery, masteryCounts, dailyPlan, dashboardStats, examPlan, dayKey, validate } from '../core.js';

const words = d => d.items.filter(x => x.type === 'words');

test('an answer updates progress, the daily log and the error bank together', () => {
  const d = initial();
  const w = words(d)[0];
  recordAnswer(d, { itemId: w.id, skill: 'meaning', ok: false, ms: 4000, given: 'كلب', expected: 'قطة' });
  assert.equal(d.progress[w.id].meaning.attempts, 1);
  assert.equal(d.progress[w.id].meaning.correct, 0);
  assert.equal(d.errors.length, 1);
  assert.equal(d.errors[0].skill, 'meaning');
  const today = d.daily[dayKey()];
  assert.deepEqual({ a: today.a, c: today.c }, { a: 1, c: 0 });
  recordAnswer(d, { itemId: w.id, skill: 'meaning', ok: true, ms: 2000 });
  assert.equal(d.errors.length, 0, 'a correct answer clears the mistake for that skill');
  assert.equal(d.daily[dayKey()].c, 1);
  assert.equal(d.progress[w.id].meaning.ms, 3000, 'average answer time is kept');
});

test('mastery moves from new to learning to mastered, and back to fading after a slip', () => {
  const d = initial();
  const w = words(d)[0];
  const now = Date.now();
  assert.equal(masteryOf(d, w.id, 'meaning', now), 'new');
  recordAnswer(d, { itemId: w.id, skill: 'meaning', ok: true, at: now });
  assert.equal(masteryOf(d, w.id, 'meaning', now), 'learning');
  for (let i = 0; i < 3; i++) recordAnswer(d, { itemId: w.id, skill: 'meaning', ok: true, at: now });
  assert.equal(masteryOf(d, w.id, 'meaning', now), 'mastered');
  recordAnswer(d, { itemId: w.id, skill: 'meaning', ok: false, at: now });
  assert.equal(masteryOf(d, w.id, 'meaning', now), 'fading');
  assert.equal(masteryOf(d, w.id, 'meaning', now + 40 * 86400000), 'review', 'a mastered item becomes due again later');
});

test('daily plan is sized by minutes, never repeats a word and starts with what is due', () => {
  const d = initial();
  for (let i = 0; i < 60; i++) d.items.push({ id: 'extra' + i, unit: 'demo', type: 'words', text: 'Word' + i, ar: 'كلمة' + i, emoji: '', title: '' });
  const list = words(d);
  const now = Date.now();
  recordAnswer(d, { itemId: list[2].id, skill: 'meaning', ok: false, at: now });
  const short = dailyPlan(d, 5, now);
  const long = dailyPlan(d, 30, now);
  assert.ok(short.steps.length >= 4 && short.steps.length < long.steps.length);
  assert.ok(long.steps.length <= 40);
  assert.equal(new Set(long.steps.map(s => s.id)).size, long.steps.length);
  assert.equal(short.steps[0].id, list[2].id, 'the word answered wrongly comes first');
  for (const s of long.steps) assert.ok(['meaning', 'listen', 'spell', 'dictation'].includes(s.mode));
});

test('mastery counts and dashboard numbers come from real answers only', () => {
  const d = initial();
  const empty = dashboardStats(d);
  assert.equal(empty.accuracyWeek, null);
  assert.equal(empty.counts.new, words(d).length);
  const w = words(d)[0];
  for (const s of ['meaning', 'listening', 'spelling', 'writing']) for (let i = 0; i < 3; i++) recordAnswer(d, { itemId: w.id, skill: s, ok: true });
  addMinutes(d, 300);
  const st = dashboardStats(d);
  assert.equal(st.counts.mastered, 1);
  assert.equal(st.minutesToday, 5);
  assert.equal(st.accuracyWeek, 100);
  assert.equal(st.skills.meaning.accuracy, 100);
  assert.equal(itemMastery(d, w.id), 'mastered');
});

test('exam plan turns a date into a daily target', () => {
  const d = initial();
  assert.equal(examPlan(d), null);
  d.settings.examDate = new Date(Date.now() + 4 * 86400000).toISOString().slice(0, 10);
  const plan = examPlan(d);
  assert.equal(plan.days, 4);
  assert.equal(plan.total, words(d).length);
  assert.equal(plan.perDay, Math.ceil(plan.remaining / 4));
  assert.ok(plan.todayItems.length >= 1);
});

test('the new fields survive validation and bad values are cleaned', () => {
  const d = initial();
  recordAnswer(d, { itemId: words(d)[0].id, skill: 'meaning', ok: false, given: 'x', expected: 'y' });
  addMinutes(d, 120);
  d.settings.dailyMinutes = 15;
  d.settings.examDate = '2027-02-01';
  const clean = validate(JSON.parse(JSON.stringify(d)));
  assert.equal(clean.settings.dailyMinutes, 15);
  assert.equal(clean.settings.examDate, '2027-02-01');
  assert.equal(clean.errors.length, 1);
  assert.equal(clean.daily[dayKey()].m, 2);
  const broken = JSON.parse(JSON.stringify(d));
  broken.settings.dailyMinutes = 7;
  broken.settings.examDate = '01/02/2027';
  broken.errors = [{ itemId: 'ghost', skill: 'meaning' }];
  const fixed = validate(broken);
  assert.equal(fixed.settings.dailyMinutes, 10);
  assert.equal(fixed.settings.examDate, '');
  assert.equal(fixed.errors.length, 0);
  assert.equal(masteryCounts(fixed).new, words(fixed).length - 1, 'the answered word is no longer new');
});

test('a V0.5-era backup upgrades without losing anything', async () => {
  const { validate } = await import('../core.js');
  // Exactly the shape the app wrote before V0.7: no daily log, no error bank, no new settings,
  // and progress entries with only attempts/correct/streak/due.
  const old = {
    version: 1,
    settings: { name: 'سيد', locale: 'en-US', voice: '', rate: 0.85, repeats: 1, pause: 2, meaning: true, pictures: true, pin: '', unit: 'all' },
    units: [{ id: 'demo', name: 'Unit 1 — درس تجريبي' }],
    items: [
      { id: 'w0', unit: 'demo', type: 'words', text: 'Cat', ar: 'قطة', emoji: '🐱', title: '' },
      { id: 'r1', unit: 'demo', type: 'reading', title: 'My cat', text: 'I have a cat.', ar: 'عندي قطة', emoji: '' },
    ],
    progress: { w0: { meaning: { attempts: 4, correct: 3, streak: 2, due: 1767225600000 } } },
    stars: 12,
  };
  const clean = validate(old);
  assert.equal(clean.items.length, 2);
  assert.equal(clean.items[0].text, 'Cat');
  assert.equal(clean.items[0].ar, 'قطة');
  assert.equal(clean.progress.w0.meaning.attempts, 4);
  assert.equal(clean.progress.w0.meaning.correct, 3);
  assert.equal(clean.progress.w0.meaning.due, 1767225600000);
  assert.equal(clean.stars, 12);
  assert.equal(clean.settings.dailyMinutes, 10, 'new settings get their defaults');
  assert.equal(clean.settings.examDate, '');
  assert.deepEqual(clean.daily, {});
  assert.deepEqual(clean.errors, []);
  // and the new features work on the migrated data
  const { dashboardStats, dailyPlan, examPlan } = await import('../core.js');
  assert.equal(dashboardStats(clean).counts.new, 0, 'the word already has progress, so it is not new');
  assert.equal(dashboardStats(clean).counts.review, 1, 'its review date is in the past, so it is due');
  assert.ok(dailyPlan(clean, 10).steps.length >= 1);
  assert.equal(examPlan(clean), null);
});
