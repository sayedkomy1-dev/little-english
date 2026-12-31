import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, buildQuestions, scoreExam, printHTML, QUESTION_TYPES, recordAnswer, itemMastery } from '../core.js';

test('a generated exam respects the count, the allowed types and answers its own questions', () => {
  const d = initial();
  const qs = buildQuestions(d, { count: 12 });
  assert.equal(qs.length, 12);
  for (const q of qs) {
    assert.ok(QUESTION_TYPES.includes(q.type));
    assert.ok(typeof q.answer === 'string' && q.answer.length);
    assert.ok(d.items.some(x => x.id === q.itemId), 'every question points at real content');
    if (q.options) assert.ok(q.options.some(o => o === q.answer), 'the answer is one of the options');
  }
  assert.equal(new Set(qs.map(q => q.key)).size, qs.length, 'no duplicated question');
  assert.ok(new Set(qs.map(q => q.type)).size >= 4, 'types are mixed');
});

test('only the requested types are used, and a short request still works', () => {
  const d = initial();
  const qs = buildQuestions(d, { count: 5, types: ['reorder'] });
  assert.ok(qs.length >= 1);
  assert.ok(qs.every(q => q.type === 'reorder'));
  const none = buildQuestions(d, { count: 5, types: ['comprehension'] });
  assert.equal(none.length, 0, 'no questions when the content cannot support the type');
});

test('easy difficulty prefers words the child has not met yet', () => {
  const d = initial();
  const words = d.items.filter(x => x.type === 'words');
  for (let i = 0; i < 3; i++) recordAnswer(d, { itemId: words[0].id, skill: 'meaning', ok: true });
  assert.equal(itemMastery(d, words[0].id), 'learning');
  const qs = buildQuestions(d, { count: 3, difficulty: 'easy', types: ['meaning'] });
  assert.ok(qs.length >= 1);
  assert.notEqual(qs[0].itemId, words[0].id, 'the practised word is not the first easy question');
});

test('scoring counts right, wrong and unanswered answers', () => {
  const qs = [
    { type: 'meaning', itemId: 'a', prompt: 'Cat', options: ['قطة', 'كلب'], answer: 'قطة' },
    { type: 'dictation', itemId: 'b', prompt: '', answer: 'Dog' },
    { type: 'reorder', itemId: 'c', prompt: 'x', answer: 'I love my cat' },
  ];
  const r = scoreExam(qs, ['قطة', 'dog', undefined]);
  assert.equal(r.correct, 2, 'case and spacing are ignored, an unanswered question is wrong');
  assert.equal(r.total, 3);
  assert.equal(r.percent, 67);
  assert.equal(r.detail[2].ok, false);
});

test('printable pages carry the content, an answer key, and no secrets', () => {
  const d = initial();
  d.items[0].text = 'Cat<script>alert(1)</script>';
  for (const kind of ['exam', 'worksheet', 'notebook', 'flashcards', 'report']) {
    const html = printHTML(kind, d, { count: 6 });
    assert.match(html, /<!doctype html>/i);
    assert.match(html, /@page\{size:A4/);
    assert.equal(html.includes('APP_TOKEN'), false);
    assert.equal(html.includes('<script>alert(1)</script>'), false, kind + ' escapes content');
  }
  const exam = printHTML('exam', d, { count: 6 });
  assert.match(exam, /نموذج الإجابة/);
  const notebook = printHTML('notebook', d, {});
  assert.match(notebook, /<table/);
  assert.match(printHTML('flashcards', d, {}), /class="card"/);
  assert.match(printHTML('report', d, {}), /دقة الأسبوع/);
});

test('a printable exam with no content says so instead of printing an empty sheet', () => {
  const d = initial();
  d.items = [];
  const html = printHTML('exam', d, { count: 5 });
  assert.match(html, /لا يوجد محتوى/);
});

test('latin text inside the arabic page is isolated so a full stop stays at the end', async () => {
  const { bidi } = await import('../core.js');
  assert.equal(bidi('I ____ my cat.'), '<span dir="ltr" style="display:inline-block">I ____ my cat.</span>');
  assert.equal(bidi('قطة'), 'قطة');
  assert.equal(bidi('Cat = قطة').includes('dir="ltr"'), false, 'mixed text stays in the page direction');
  const d = initial();
  assert.ok(printHTML('exam', d, { count: 8 }).includes('dir="ltr"'));
});

test('printed questions keep the number in its own column and the text in one block', () => {
  const d = initial();
  const html = printHTML('exam', d, { count: 8, types: ['reorder', 'meaning'] });
  assert.match(html, /<div class="q"><span class="num">1\.<\/span><span class="body">/);
  assert.equal((html.match(/class="num"/g) || []).length, (html.match(/class="body"/g) || []).length);
  assert.match(html, /\.q\{display:flex/, 'questions are a flex row so the number stays at the edge');
  assert.match(html, /body\{[^}]*width:210mm/, 'the sheet is A4 wide on screen too');
  if (html.includes('class="words"')) assert.match(html, /<p class="words"><span>/);
});

test('a printed reorder question never shows the sentence it is asking for', () => {
  const d = initial();
  const qs = buildQuestions(d, { count: 3, types: ['reorder'] });
  assert.ok(qs.length >= 1);
  const target = qs[0].prompt;
  const html = printHTML('exam', d, { count: 3, types: ['reorder'], questions: qs });
  const questionsPart = html.split('نموذج الإجابة')[0];
  assert.equal(questionsPart.includes(escLike(target)), false, 'the answer sentence must not be printed above the scrambled words');
  assert.match(questionsPart, /رتّب الكلمات لتكوين جملة/);
  assert.match(questionsPart, /class="words"/);
  assert.ok(html.includes('نموذج الإجابة'), 'the answer key still exists, on its own page');
});
function escLike(t) {
  return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

test('answer boxes are styled on the outer span only, not on the inner LTR wrapper', async () => {
  const { printHTML } = await import('../core.js');
  const html = printHTML('exam', initial(), { count: 4 });
  assert.match(html, /\.opts>span\{border:1px solid #000/);
  assert.match(html, /\.opts\{[^}]*justify-content:flex-start/, 'answer boxes stay together next to the question');
  assert.equal(/\.opts\{[^}]*space-between/.test(html), false, 'options are not spread across the page');
  assert.equal(/\.opts span\{/.test(html), false, 'a bare descendant selector would draw a second border');
});
