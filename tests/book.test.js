import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { analyzeBook, bookSentences, bookWords, docxText, pdfText, wordDifficulty, syllables, zipWrite } from '../core.js';

const BOOK = `My Little Cat

I have a little cat. My cat likes milk!
Do you have a cat? Mr. Smith has a dog.
The dog runs fast. The cat sleeps in the sun.
I have a little cat.`;

test('book import: sentences and words are split, de-duplicated and counted', () => {
  const r = analyzeBook(BOOK);
  assert.equal(r.stats.looksEnglish, true);
  assert.ok(r.stats.sentencesFound >= 6);
  const texts = r.sentences.map(s => s.text.toLowerCase());
  assert.equal(texts.filter(t => t === 'i have a little cat.').length, 1);
  const keys = r.words.map(w => w.key);
  assert.equal(new Set(keys).size, keys.length);
  assert.ok(keys.includes('cat'));
  assert.ok(!keys.includes('mr'), 'abbreviations are not learning words');
  assert.ok(!keys.includes('my') || r.words.find(w => w.key === 'my').text === 'my');
});

test('book import: words and sentences come out easiest first', () => {
  const r = analyzeBook(BOOK);
  const scores = r.words.map(w => w.score);
  assert.deepEqual(scores, [...scores].sort((a, b) => a - b));
  const sScores = r.sentences.map(s => s.score);
  assert.deepEqual(sScores, [...sScores].sort((a, b) => a - b));
  assert.ok(r.words[0].score < r.words[r.words.length - 1].score);
});

test('book import: caps are reported, not silently applied', () => {
  const many = Array.from({ length: 40 }, (_, i) => `Sentence number ${i} has some words in it.`).join('\n');
  const r = analyzeBook(many, { maxWords: 5, maxSentences: 3 });
  assert.equal(r.words.length, 5);
  assert.equal(r.sentences.length, 3);
  assert.ok(r.stats.wordsDropped > 0);
  assert.ok(r.stats.sentencesSkipped > 0);
});

test('book import: known words get the built-in meaning, unknown ones are left empty', () => {
  const r = analyzeBook('The cat sits. The zorblax waits.');
  const cat = r.words.find(w => w.key === 'cat');
  const unknown = r.words.find(w => w.key === 'zorblax');
  assert.equal(cat.ar, 'قطة');
  assert.equal(unknown.ar, '');
});

test('book import: a non-English text is reported instead of half-parsed', () => {
  const r = analyzeBook('هذا كتاب عربي بالكامل. لا توجد كلمات إنجليزية هنا.');
  assert.equal(r.stats.looksEnglish, false);
  assert.equal(r.words.length, 0);
  assert.equal(r.sentences.length, 0);
});

test('book import: sentence splitter keeps abbreviations, initials and decimals', () => {
  const s = bookSentences('Mr. Smith paid 3.5 pounds. Dr. Jones agreed!\nA new line. I saw J. K. Rowling.');
  assert.ok(s.includes('Mr. Smith paid 3.5 pounds.'));
  assert.ok(s.includes('Dr. Jones agreed!'));
  assert.ok(s.includes('A new line.'));
  assert.ok(s.includes('I saw J. K. Rowling.'));
});

test('book import: capitalisation is only kept when the word is a real name', () => {
  const w = bookWords('The cat sat. The dog ran. I met Smith in London. The end.');
  const byKey = Object.fromEntries(w.map(x => [x.key, x.text]));
  assert.equal(byKey.the, 'the');
  assert.equal(byKey.smith, 'Smith');
  assert.equal(byKey.london, 'London');
  assert.equal(byKey.i, 'I');
});

test('book import: difficulty grows with length and syllables', () => {
  assert.ok(wordDifficulty('cat') < wordDifficulty('elephant'));
  assert.equal(syllables('cat'), 1);
  assert.equal(syllables('elephant'), 3);
  assert.equal(syllables('cake'), 1);
});

test('docx: paragraphs, entities and tabs are read out of word/document.xml', async () => {
  const xml = '<?xml version="1.0"?><w:document><w:body>'
    + '<w:p><w:r><w:t>My Little Cat</w:t></w:r></w:p>'
    + '<w:p><w:r><w:t>I have a cat &amp; a dog.</w:t></w:r><w:r><w:tab/><w:t>Next bit</w:t></w:r></w:p>'
    + '<w:p><w:r><w:t>He said &quot;hi&quot;.</w:t></w:r></w:p>'
    + '</w:body></w:document>';
  const blob = zipWrite([{ name: 'word/document.xml', data: xml }, { name: '[Content_Types].xml', data: '<Types/>' }]);
  const text = await docxText(await blob.arrayBuffer());
  assert.equal(text, 'My Little Cat\nI have a cat & a dog. Next bit\nHe said "hi".');
});

test('docx: a zip without document.xml is refused with a clear message', async () => {
  const blob = zipWrite([{ name: 'other.txt', data: 'hello' }]);
  const buffer = await blob.arrayBuffer();
  await assert.rejects(() => docxText(buffer), /Word/);
});

function exact(buffer) { return new Uint8Array(buffer).buffer; }
function buildPdf(content, { compress = false } = {}) {
  const body = compress ? zlib.deflateSync(Buffer.from(content, 'latin1')) : Buffer.from(content, 'latin1');
  const head = Buffer.from(`%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\n2 0 obj<</Length ${body.length}${compress ? '/Filter/FlateDecode' : ''}>>stream\n`, 'latin1');
  const tail = Buffer.from('\nendstream\nendobj\ntrailer<</Root 1 0 R>>\n%%EOF', 'latin1');
  return Buffer.concat([head, body, tail]);
}

const CONTENT = 'BT /F1 12 Tf 72 720 Td (My Little Cat.) Tj 0 -18 Td [(I have a ) -200 (little cat.)] TJ ET\n'
  + 'BT /F1 12 Tf 72 680 Td (The dog runs fast.) Tj ET';

test('pdf: text is read from a compressed content stream', async () => {
  const text = await pdfText(exact(buildPdf(CONTENT, { compress: true })));
  assert.match(text, /My Little Cat\./);
  assert.match(text, /I have a little cat\./);
  assert.match(text, /The dog runs fast\./);
  const plain = await pdfText(exact(buildPdf(CONTENT)));
  assert.match(plain, /My Little Cat\./);
});

test('pdf: a scanned file is refused instead of returning nonsense', async () => {
  const scanned = buildPdf('0 0 100 100 re f', { compress: true });
  await assert.rejects(() => pdfText(exact(scanned)), /سكانر|PDF/);
});

test('pdf: escapes and hex strings decode', async () => {
  const content = 'BT (He said \\(hi\\) and left\\223, then walked home slowly past the river) Tj <48656C6C6F207468657265> Tj ET';
  const text = await pdfText(exact(buildPdf(content)));
  assert.match(text, /He said \(hi\)/);
  assert.match(text, /Hello/);
});
