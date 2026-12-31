import test from 'node:test';
import assert from 'node:assert/strict';
import { phonics, minimalPairs, shufflePairs, readingQuestions, initial, validate } from '../core.js';

test('phonics reference covers every section the lab shows, each with a real example word', () => {
  for (const key of ['shortVowels', 'longVowels', 'digraphs', 'blends', 'silent', 'magicE', 'families', 'syllables', 'rhymes']) {
    assert.ok(Array.isArray(phonics[key]) && phonics[key].length, 'missing section ' + key);
  }
  for (const group of ['shortVowels', 'longVowels', 'digraphs', 'blends', 'silent']) {
    for (const e of phonics[group]) {
      assert.ok(e.label && e.word, group + ' entry needs a label and a word');
      assert.match(e.word, /^[a-z]+$/, group + ' example must be a plain lowercase word');
    }
  }
  for (const f of phonics.families) assert.ok(f.words.length >= 3);
  for (const s of phonics.syllables) assert.equal(s.parts.join(''), s.word, 'syllable parts rebuild the word');
});

test('minimal pairs are two different words and shuffle keeps them intact', () => {
  for (const [a, b] of minimalPairs) {
    assert.ok(a && b && a !== b);
    assert.match(a, /^[a-z]+$/);
    assert.match(b, /^[a-z]+$/);
  }
  const shuffled = shufflePairs();
  assert.equal(shuffled.length, minimalPairs.length);
  assert.deepEqual(shuffled.map(p => p.join('/')).sort(), minimalPairs.map(p => p.join('/')).sort());
});

test('reading questions drop malformed entries and keep good ones', () => {
  const item = { qs: [
    { q: 'What does the cat like?', options: ['milk', 'fish'], a: 1 },
    { q: 'Bad answer index', options: ['a', 'b'], a: 9 },
    { q: 'Too few options', options: ['a'], a: 0 },
    { q: '', options: ['a', 'b'], a: 0 },
  ] };
  const qs = readingQuestions(item);
  assert.equal(qs.length, 1);
  assert.equal(qs[0].options[qs[0].a], 'fish');
  assert.deepEqual(readingQuestions({}), []);
});

test('validation keeps clean questions, caps options and fixes a bad answer index', () => {
  const d = initial();
  const r = d.items.find(x => x.type === 'reading');
  r.qs = [
    { q: 'Who has a cat?', options: ['Tom', 'Sara', 'Ali', 'Nour', 'Extra'], a: 7 },
    { q: 'bad', options: ['only'] },
    { q: 'Where?', options: ['home', 'school'], a: 0 },
  ];
  const clean = validate(JSON.parse(JSON.stringify(d)));
  const qs = clean.items.find(x => x.type === 'reading').qs;
  assert.equal(qs.length, 2);
  assert.equal(qs[0].options.length, 4, 'options are capped at four');
  assert.equal(qs[0].a, 3, 'a bad index falls back inside the option list');
  assert.equal(clean.settings.maxListens, 2);
  assert.equal(clean.settings.readingSize, 2);
  const broken = JSON.parse(JSON.stringify(d));
  broken.settings.maxListens = 9;
  broken.settings.readingSize = 0;
  const fixed = validate(broken);
  assert.equal(fixed.settings.maxListens, 2);
  assert.equal(fixed.settings.readingSize, 2);
});

test('question text round-trips through the parent editor format', async () => {
  const { qsToText, textToQs } = await import('../core.js');
  const qs = [
    { q: 'What does the cat like?', options: ['milk', 'fish'], a: 1 },
    { q: 'Who has a dog?', options: ['Tom', 'Sara', 'Ali'], a: 0 },
  ];
  const text = qsToText(qs);
  assert.match(text, /\*fish/);
  assert.deepEqual(textToQs(text), qs);
  assert.deepEqual(textToQs('too short line\nq | a | *b'), [{ q: 'q', options: ['a', 'b'], a: 1 }]);
});
