import test from 'node:test';
import assert from 'node:assert/strict';
import { createHandler, GEMINI_MODEL } from '../cloudflare-worker/index.js';
const ORIGIN = 'https://sayedkomy1-dev.github.io', TOKEN = 'a'.repeat(64);
const geminiEnv = { APP_TOKEN: TOKEN, GEMINI_API_KEY: 'test-key' };
function wavBase64() { const b = new Uint8Array(48), v = new DataView(b.buffer); b.set([82,73,70,70],0); v.setUint32(4,40,true); b.set([87,65,86,69,102,109,116,32],8); v.setUint32(16,16,true); v.setUint16(20,1,true); v.setUint16(22,1,true); v.setUint32(24,24000,true); v.setUint32(28,48000,true); v.setUint16(32,2,true); v.setUint16(34,16,true); b.set([100,97,116,97],36); v.setUint32(40,4,true); b.set([0,0,1,0],44); let s=''; for (const x of b) s+=String.fromCharCode(x); return btoa(s); }
function pcmBase64() { let s=''; for (const x of [0,0,1,0]) s+=String.fromCharCode(x); return btoa(s); }
function request(path, method = 'GET', body = null, headers = {}) { return new Request('https://little-english.user.workers.dev' + path, { method, body: body === null ? undefined : JSON.stringify(body), headers: { Origin: ORIGIN, Authorization: 'Bearer ' + TOKEN, ...(body === null ? {} : { 'Content-Type': 'application/json' }), ...headers } }); }

test('health requires the private token and reports providers without exposing secrets', async () => {
  const h = createHandler();
  const bad = await h.fetch(new Request('https://worker.test/health', { headers: { Origin: ORIGIN } }), geminiEnv);
  assert.equal(bad.status, 401);
  const good = await h.fetch(request('/health'), geminiEnv);
  assert.equal(good.status, 200);
  const data = await good.json();
  assert.equal(data.ok, true);
  assert.deepEqual(data.providers, { 'workers-ai': false, gemini: true });
  assert.equal(data.default, 'gemini');
  assert.equal(data.geminiModel, GEMINI_MODEL);
  assert.equal(JSON.stringify(data).includes('test-key'), false);
});

test('health prefers Workers AI when the AI binding exists', async () => {
  const h = createHandler();
  const data = await (await h.fetch(request('/health'), { APP_TOKEN: TOKEN, AI: {} })).json();
  assert.deepEqual(data.providers, { 'workers-ai': true, gemini: false });
  assert.equal(data.default, 'workers-ai');
  assert.equal(data.models['aura-2-en'].dailyChars, 3600);
});

test('rejects foreign origins and handles preflight', async () => {
  const h = createHandler();
  assert.equal((await h.fetch(new Request('https://worker.test/health', { headers: { Origin: 'https://evil.test' } }), geminiEnv)).status, 403);
  assert.equal((await h.fetch(new Request('https://worker.test/synthesize', { method: 'OPTIONS', headers: { Origin: ORIGIN } }), geminiEnv)).status, 204);
});

test('validates text, locale and Gemini voice before calling Google', async () => {
  let calls = 0;
  const h = createHandler({ fetcher: async () => { calls++; return new Response('{}'); } });
  for (const body of [{ text: '', locale: 'en-US', voice: 'Leda' }, { text: 'Cat', locale: 'ar', voice: 'Leda' }, { text: 'Cat', locale: 'en-US', voice: 'unknown' }]) {
    assert.equal((await h.fetch(request('/synthesize', 'POST', body), geminiEnv)).status, 400);
  }
  assert.equal(calls, 0);
});

test('V0.5 requests without a provider keep using Gemini', async () => {
  let sent;
  const h = createHandler({ fetcher: async (url, options) => { sent = JSON.parse(options.body); return new Response(JSON.stringify({ output_audio: { data: pcmBase64() } }), { status: 200, headers: { 'Content-Type': 'application/json' } }); } });
  const r = await h.fetch(request('/synthesize', 'POST', { text: 'Cat', locale: 'en-US', voice: 'Leda' }), geminiEnv);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'audio/wav');
  assert.equal(sent.model, GEMINI_MODEL);
});

test('Workers AI path streams MP3 audio back to the app', async () => {
  const mp3 = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 0]);
  let called = null;
  const env = { APP_TOKEN: TOKEN, AI: { run: async (model, input) => { called = { model, input }; return new Response(mp3, { headers: { 'content-type': 'audio/mpeg' } }); } } };
  const h = createHandler();
  const r = await h.fetch(request('/synthesize', 'POST', { text: 'Elephant', locale: 'en-US', provider: 'workers-ai', model: 'aura-2-en', speaker: 'athena' }), env);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'audio/mpeg');
  assert.equal(r.headers.get('x-audio-provider'), 'workers-ai');
  assert.equal(called.model, '@cf/deepgram/aura-2-en');
  assert.equal(called.input.text, 'Elephant');
  assert.equal(called.input.speaker, 'athena');
  assert.equal(new Uint8Array(await r.arrayBuffer()).length, mp3.length);
});

test('Workers AI path reads a ReadableStream result (the real binding shape)', async () => {
  const mp3 = new Uint8Array([1, 2, 3, 4, 5]);
  const env = { APP_TOKEN: TOKEN, AI: { run: async () => new ReadableStream({ start(c) { c.enqueue(mp3); c.close(); } }) } };
  const r = await createHandler().fetch(request('/synthesize', 'POST', { text: 'Cat', locale: 'en-US', provider: 'workers-ai' }), env);
  assert.equal(r.status, 200);
  assert.equal(new Uint8Array(await r.arrayBuffer()).length, 5);
});

test('Workers AI failures are reported clearly and quota maps to 429', async () => {
  const noBinding = await createHandler().fetch(request('/synthesize', 'POST', { text: 'Cat', locale: 'en-US', provider: 'workers-ai' }), { APP_TOKEN: TOKEN });
  assert.equal(noBinding.status, 503);
  const quota = { APP_TOKEN: TOKEN, AI: { run: async () => { throw new Error('4006: you have used up your daily free allocation of 10,000 neurons'); } } };
  const r = await createHandler().fetch(request('/synthesize', 'POST', { text: 'Cat', locale: 'en-US', provider: 'workers-ai' }), quota);
  assert.equal(r.status, 429);
  assert.equal((await r.json()).error, 'quota');
});

test('calls Gemini 3.8 TTS and returns a valid WAV response', async () => {
  let sent;
  const h = createHandler({ fetcher: async (url, options) => { assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/interactions'); sent = JSON.parse(options.body); return new Response(JSON.stringify({ steps: [{ type: 'model_output', content: [{ type: 'audio', data: wavBase64() }] }] }), { status: 200, headers: { 'Content-Type': 'application/json' } }); } });
  const r = await h.fetch(request('/synthesize', 'POST', { text: 'Cat', locale: 'en-US', provider: 'gemini', voice: 'Leda' }), geminiEnv);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'audio/wav');
  assert.equal(sent.generation_config.speech_config[0].voice, 'Leda');
  const audio = new Uint8Array(await r.arrayBuffer());
  assert.equal(audio.length, 48);
  assert.equal(new DataView(audio.buffer).getUint32(24, true), 24000);
});

test('maps Google free-quota response to a clear 429', async () => {
  const h = createHandler({ fetcher: async () => new Response('{}', { status: 429 }) });
  const r = await h.fetch(request('/synthesize', 'POST', { text: 'Cat', locale: 'en-US', provider: 'gemini', voice: 'Leda' }), geminiEnv);
  assert.equal(r.status, 429);
  assert.match((await r.json()).message, /الاستخدام المجاني/);
});
