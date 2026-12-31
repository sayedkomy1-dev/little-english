import test from 'node:test';
import assert from 'node:assert/strict';
import { zipWrite, zipEntries, zipBlob, crc32, packMeta, validatePack, mergePack, initial } from '../core.js';

test('crc32 matches the standard check value', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
});

test('a written pack reads back through the app ZIP reader', async () => {
  const files = [
    { name: 'pack.json', data: JSON.stringify({ hello: 'world' }) },
    { name: 'audio/Cat.mp3', data: new Uint8Array([1, 2, 3, 4, 5]) },
  ];
  const blob = zipWrite(files);
  const buffer = await blob.arrayBuffer();
  const entries = zipEntries(buffer);
  assert.deepEqual(entries.map(e => e.name), ['pack.json', 'audio/Cat.mp3']);
  const json = await (await zipBlob(buffer, entries[0])).text();
  assert.equal(JSON.parse(json).hello, 'world');
  const audio = new Uint8Array(await (await zipBlob(buffer, entries[1])).arrayBuffer());
  assert.deepEqual([...audio], [1, 2, 3, 4, 5]);
});

test('pack meta carries the unit content and validates', () => {
  const d = initial();
  const pack = packMeta(d, 'demo');
  assert.equal(pack.format, 'little-english-pack');
  assert.equal(pack.version, 1);
  assert.equal(pack.units.length, 1);
  assert.ok(pack.items.length >= 9);
  assert.equal(validatePack(JSON.parse(JSON.stringify(pack))).items.length, pack.items.length);
});

test('invalid packs are rejected before touching the data', () => {
  assert.throws(() => validatePack({ format: 'other', version: 1, units: [], items: [] }));
  assert.throws(() => validatePack({ format: 'little-english-pack', version: 9, units: [], items: [] }));
  assert.throws(() => validatePack({ format: 'little-english-pack', version: 1, units: [], items: [] }));
  assert.throws(() => validatePack({ format: 'little-english-pack', version: 1, units: [{ id: 'u1', name: 'Unit' }], items: [{ id: 'x', unit: 'u2', type: 'words', text: 'Cat' }] }));
});

test('merging a pack adds only what is new and never removes progress', () => {
  const d = initial();
  d.progress.cat = { meaning: { attempts: 3, correct: 3, streak: 3, due: 1 } };
  const pack = {
    format: 'little-english-pack', version: 1,
    units: [{ id: 'demo', name: 'Unit 1 — درس تجريبي' }, { id: 'u2', name: 'Unit 2' }],
    items: [
      { id: 'w0', unit: 'demo', type: 'words', text: 'Cat' },
      { id: 'n1', unit: 'u2', type: 'words', text: 'Cat' },
      { id: 'n2', unit: 'u2', type: 'words', text: 'Elephant', ar: 'فيل' },
    ],
  };
  const report = mergePack(d, pack);
  assert.equal(report.unitsAdded, 1);
  assert.equal(report.unitsExisting, 1);
  assert.equal(report.itemsAdded, 2);
  assert.equal(report.itemsSkipped, 1);
  assert.ok(d.progress.cat.meaning.attempts === 3);
  assert.equal(d.items.filter(x => x.text === 'Elephant').length, 1);
});
