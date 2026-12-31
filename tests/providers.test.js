import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
globalThis.crypto ||= webcrypto;
const store = new Map();
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k),
};
import { validateCloudConfig, createFamilyToken, audioKey, voiceNames, aiModels, ttsBudget, ttsSpend, ttsBudgetReset, canAfford } from '../providers.js';

const base = { enabled: true, endpoint: 'https://little-english.user.workers.dev/', token: 'a'.repeat(64) };

test('config defaults to Workers AI Aura 2 with the Athena voice', () => {
  assert.deepEqual(validateCloudConfig(base), {
    enabled: true, endpoint: 'https://little-english.user.workers.dev', token: 'a'.repeat(64),
    provider: 'workers-ai', model: 'aura-2-en', speaker: 'athena', voice: 'Leda',
  });
});

test('config rejects insecure endpoints and short tokens', () => {
  for (const endpoint of ['http://little-english.user.workers.dev', 'https://workers.dev.evil.test', 'https://little-english.user.workers.dev/path', 'https://little-english.user.workers.dev/?x=1']) {
    assert.throws(() => validateCloudConfig({ ...base, endpoint }));
  }
  assert.throws(() => validateCloudConfig({ ...base, token: 'short' }));
});

test('unknown model and speaker fall back instead of breaking the app', () => {
  const c = validateCloudConfig({ ...base, model: 'nope', speaker: 'BAD SPEAKER', provider: 'other' });
  assert.equal(c.model, 'aura-2-en');
  assert.equal(c.speaker, 'athena');
  assert.equal(c.provider, 'workers-ai');
  assert.equal(validateCloudConfig({ ...base, provider: 'gemini', voice: 'Kore' }).voice, 'Kore');
});

test('family token is random 64-character hexadecimal and voices are allowlisted', () => {
  const a = createFamilyToken(), b = createFamilyToken();
  assert.match(a, /^[a-f0-9]{64}$/);
  assert.notEqual(a, b);
  assert.equal(voiceNames.length, 30);
  assert.ok(voiceNames.includes('Leda'));
});

test('audio cache key changes with text, provider, model, speaker and endpoint', async () => {
  const c = validateCloudConfig(base);
  const key = await audioKey('Cat', c);
  assert.equal(key, await audioKey('Cat', c));
  assert.notEqual(key, await audioKey('Dog', c));
  assert.notEqual(key, await audioKey('Cat', { ...c, model: 'aura-1' }));
  assert.notEqual(key, await audioKey('Cat', { ...c, speaker: 'apollo' }));
  assert.notEqual(key, await audioKey('Cat', { ...c, provider: 'gemini' }));
  assert.notEqual(key, await audioKey('Cat', { ...c, endpoint: 'https://other.user.workers.dev' }));
});

test('daily budget counts characters, stops at the model limit and resets', () => {
  ttsBudgetReset();
  const c = validateCloudConfig(base);
  const start = ttsBudget(c);
  assert.equal(start.used, 0);
  assert.equal(start.limit, aiModels['aura-2-en'].dailyChars);
  ttsSpend(1000);
  assert.equal(ttsBudget(c).used, 1000);
  assert.equal(canAfford(2600, c), true);
  assert.equal(canAfford(2601, c), false);
  const big = validateCloudConfig({ ...base, model: 'aura-1' });
  assert.equal(ttsBudget(big).limit, aiModels['aura-1'].dailyChars);
  assert.equal(ttsBudgetReset().used, 0);
});
