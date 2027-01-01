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

// ---------- translation endpoint (V1.1) ----------
import { TRANSLATE_MODEL } from '../cloudflare-worker/index.js';
function translateEnv(run) { return { APP_TOKEN: TOKEN, AI: { run } }; }

test('translate: same token and origin gate as the voice endpoint', async () => {
  const h = createHandler();
  const noToken = await h.fetch(new Request('https://worker.test/translate', { method: 'POST', body: JSON.stringify({ texts: ['cat'] }), headers: { Origin: ORIGIN, 'Content-Type': 'application/json' } }), translateEnv(async () => ({ translated_text: 'قطة' })));
  assert.equal(noToken.status, 401);
  const badOrigin = await h.fetch(new Request('https://worker.test/translate', { method: 'POST', body: JSON.stringify({ texts: ['cat'] }), headers: { Origin: 'https://evil.test', Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' } }), translateEnv(async () => ({ translated_text: 'قطة' })));
  assert.equal(badOrigin.status, 403);
});

test('translate: returns one Arabic line per input, in order, with the model named', async () => {
  const calls = [];
  const h = createHandler();
  const response = await h.fetch(request('/translate', 'POST', { texts: ['cat', 'I have a little cat.'] }), translateEnv(async (model, input) => {
    calls.push({ model, input });
    return { translated_text: input.text === 'cat' ? 'قطة' : 'عندي قطة صغيرة.' };
  }));
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.model, TRANSLATE_MODEL);
  assert.deepEqual(data.translations, [
    { text: 'cat', translation: 'قطة' },
    { text: 'I have a little cat.', translation: 'عندي قطة صغيرة.' },
  ]);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].model, '@cf/meta/m2m100-1.2b');
  assert.deepEqual(calls[0].input, { text: 'cat', source_lang: 'en', target_lang: 'ar' });
});

test('translate: rejects empty, oversized and non-string input before the model runs', async () => {
  let calls = 0;
  const h = createHandler();
  const env = translateEnv(async () => { calls++; return { translated_text: 'x' }; });
  for (const body of [{}, { texts: [] }, { texts: [42] }, { texts: ['   '] }, { texts: ['a'.repeat(301)] }, { texts: Array.from({ length: 25 }, () => 'cat') }]) {
    const response = await h.fetch(request('/translate', 'POST', body), env);
    assert.equal(response.status, 400, JSON.stringify(body).slice(0, 40));
  }
  assert.equal(calls, 0);
});

test('translate: an exhausted allowance or a broken model is reported, never faked', async () => {
  const quota = createHandler();
  const quotaResponse = await quota.fetch(request('/translate', 'POST', { texts: ['cat'] }), translateEnv(async () => { throw Error('429 rate limit: neuron quota exceeded'); }));
  assert.equal(quotaResponse.status, 429);
  assert.equal((await quotaResponse.json()).error, 'quota');

  const broken = createHandler();
  const brokenResponse = await broken.fetch(request('/translate', 'POST', { texts: ['cat'] }), translateEnv(async () => { throw Error('model unavailable'); }));
  assert.equal(brokenResponse.status, 502);

  const noBinding = createHandler();
  const noBindingResponse = await noBinding.fetch(request('/translate', 'POST', { texts: ['cat'] }), { APP_TOKEN: TOKEN });
  assert.equal(noBindingResponse.status, 503);
});

test('health names the translation model and still hides the secrets', async () => {
  const h = createHandler();
  const data = await (await h.fetch(request('/health'), { APP_TOKEN: TOKEN, AI: {} })).json();
  assert.equal(data.translate, TRANSLATE_MODEL);
  assert.equal(JSON.stringify(data).includes('a'.repeat(64)), false);
});

test('the preview Pages origin is allowed, look-alikes and plain http are not', async () => {
  const { isAllowedOrigin } = await import('../cloudflare-worker/index.js');
  assert.equal(isAllowedOrigin('https://sayedkomy1-dev.github.io'), true);
  assert.equal(isAllowedOrigin('https://little-english-preview.pages.dev'), true);
  assert.equal(isAllowedOrigin('https://1a2b3c4d.little-english-preview.pages.dev'), true);
  assert.equal(isAllowedOrigin('https://evil.test'), false);
  assert.equal(isAllowedOrigin('https://little-english-preview.pages.dev.evil.test'), false);
  assert.equal(isAllowedOrigin('http://little-english-preview.pages.dev'), false);
  assert.equal(isAllowedOrigin(''), false);
  const h = createHandler();
  const ok = await h.fetch(new Request('https://worker.test/health', { headers: { Origin: 'https://little-english-preview.pages.dev', Authorization: 'Bearer ' + TOKEN } }), { APP_TOKEN: TOKEN, AI: {} });
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('Access-Control-Allow-Origin'), 'https://little-english-preview.pages.dev');
});
