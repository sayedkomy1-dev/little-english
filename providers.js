// Audio provider layer (Audio Provider Manager).
// One interface for every voice engine the app can use:
//   workers-ai -> Cloudflare Workers AI (Deepgram Aura), free plan, no card
//   gemini     -> Google Gemini TTS through the same Worker (kept as an option)
//   local      -> audio files the parent imported
//   device     -> the browser's speech synthesis
// The file was called gemini.js before V0.6; gemini.js now re-exports this module so older
// imports and tests keep working.

const CONFIG_KEY = 'little-english-voice-config-v2';
const LEGACY_CONFIG_KEY = 'little-english-gemini-v1';
const CACHE_NAME = 'little-english-cloud-audio-v2';
const BUDGET_KEY = 'little-english-tts-budget-v1';
const inFlight = new Map();

// Free Workers AI allowance is 10,000 Neurons per day for the whole account.
// These per-model character budgets are the honest daily share for one family.
export const aiModels = {
  'aura-2-en': { label: 'Aura 2 — أفضل جودة', dailyChars: 3600, speakers: ['athena', 'apollo', 'asteria', 'orpheus', 'hera', 'zeus', 'luna', 'orion', 'selene', 'iris'] },
  'aura-1': { label: 'Aura — حصة أكبر', dailyChars: 7300, speakers: ['asteria', 'orpheus', 'athena', 'hera', 'luna', 'orion', 'zeus', 'perseus'] },
};
export const providers = {
  'workers-ai': { label: 'Cloudflare Workers AI', needsKey: false },
  gemini: { label: 'Google Gemini TTS', needsKey: true },
};
export const voiceNames = ['Zephyr', 'Puck', 'Charon', 'Kore', 'Fenrir', 'Leda', 'Orus', 'Aoede', 'Callirrhoe', 'Autonoe', 'Enceladus', 'Iapetus', 'Umbriel', 'Algieba', 'Despina', 'Erinome', 'Algenib', 'Rasalgethi', 'Laomedeia', 'Achernar', 'Alnilam', 'Schedar', 'Gacrux', 'Pulcherrima', 'Achird', 'Zubenelgenubi', 'Vindemiatrix', 'Sadachbia', 'Sadaltager', 'Sulafat'];
export const voiceLabels = { Zephyr: 'Zephyr — Bright', Puck: 'Puck — Upbeat', Charon: 'Charon — Informative', Kore: 'Kore — Firm', Fenrir: 'Fenrir — Expressive', Leda: 'Leda — Youthful', Orus: 'Orus — Firm', Aoede: 'Aoede — Breezy', Callirrhoe: 'Callirrhoe — Easy-going', Autonoe: 'Autonoe — Bright', Enceladus: 'Enceladus — Breathy', Iapetus: 'Iapetus — Clear', Umbriel: 'Umbriel — Easy-going', Algieba: 'Algieba — Smooth', Despina: 'Despina — Smooth', Erinome: 'Erinome — Clear', Algenib: 'Algenib — Gravelly', Rasalgethi: 'Rasalgethi — Informative', Laomedeia: 'Laomedeia — Upbeat', Achernar: 'Achernar — Soft', Alnilam: 'Alnilam — Firm', Schedar: 'Schedar — Even', Gacrux: 'Gacrux — Mature', Pulcherrima: 'Pulcherrima — Forward', Achird: 'Achird — Friendly', Zubenelgenubi: 'Zubenelgenubi — Casual', Vindemiatrix: 'Vindemiatrix — Gentle', Sadachbia: 'Sadachbia — Lively', Sadaltager: 'Sadaltager — Knowledgeable', Sulafat: 'Sulafat — Warm' };
export const speakerLabels = { athena: 'Athena — بنت، واضح', apollo: 'Apollo — ولد، حيوي', asteria: 'Asteria — بنت، هادي', orpheus: 'Orpheus — ولد، هادي', hera: 'Hera — بنت', zeus: 'Zeus — ولد', luna: 'Luna — بنت', orion: 'Orion — ولد', selene: 'Selene — بنت', iris: 'Iris — بنت', perseus: 'Perseus — ولد' };

export function setAudioSource(source) {
  try { window.dispatchEvent(new CustomEvent('le-audio-source', { detail: source })); } catch {}
}

const AI_SPEAKER = /^[a-z][a-z0-9-]{2,24}$/;

export function validateCloudConfig(c) {
  let endpoint = String(c.endpoint || '').trim();
  while (endpoint.endsWith('/')) endpoint = endpoint.slice(0, -1);
  const token = String(c.token || '').trim();
  const provider = c.provider === 'gemini' ? 'gemini' : 'workers-ai';
  const model = Object.hasOwn(aiModels, c.model) ? c.model : 'aura-2-en';
  const speaker = AI_SPEAKER.test(String(c.speaker || '').toLowerCase()) ? String(c.speaker).toLowerCase() : 'athena';
  const voice = voiceNames.includes(c.voice) ? c.voice : 'Leda';
  if (!c.enabled) return { enabled: false, endpoint, token, provider, model, speaker, voice };
  let u;
  try { u = new URL(endpoint); } catch { throw Error('أدخل رابط Cloudflare Worker الصحيح.'); }
  if (u.protocol !== 'https:' || !u.hostname.endsWith('.workers.dev') || u.username || u.password || u.search || u.hash || u.pathname !== '/' || u.port) throw Error('الرابط يجب أن يكون عنوان Cloudflare Workers HTTPS وينتهي بـ workers.dev.');
  if (!/^[a-f0-9]{64}$/i.test(token)) throw Error('رمز الربط يجب أن يتكون من 64 خانة hex.');
  return { enabled: true, endpoint: u.origin, token, provider, model, speaker, voice };
}

export function cloudConfig() {
  for (const key of [CONFIG_KEY, LEGACY_CONFIG_KEY]) {
    try {
      const raw = JSON.parse(localStorage.getItem(key) || '{}');
      if (Object.keys(raw).length) return validateCloudConfig(raw);
    } catch {}
  }
  return { enabled: false, endpoint: '', token: '', provider: 'workers-ai', model: 'aura-2-en', speaker: 'athena', voice: 'Leda' };
}
export function saveCloudConfig(c) {
  const out = validateCloudConfig(c);
  localStorage.setItem(CONFIG_KEY, JSON.stringify(out));
  return out;
}
export function createFamilyToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

// ---------- daily character budget ----------
function today() { return new Date().toISOString().slice(0, 10); }
function readBudget() {
  try {
    const b = JSON.parse(localStorage.getItem(BUDGET_KEY) || '{}');
    if (b && b.date === today() && Number.isFinite(b.chars)) return { date: b.date, chars: b.chars };
  } catch {}
  return { date: today(), chars: 0 };
}
export function ttsBudget(config = cloudConfig()) {
  const limit = config.provider === 'gemini' ? 0 : (aiModels[config.model]?.dailyChars ?? aiModels['aura-2-en'].dailyChars);
  const { date, chars } = readBudget();
  return { date, used: chars, limit, remaining: limit ? Math.max(0, limit - chars) : 0, provider: config.provider, model: config.model };
}
export function ttsSpend(chars) {
  const b = readBudget();
  b.chars += Math.max(0, Math.floor(chars));
  try { localStorage.setItem(BUDGET_KEY, JSON.stringify(b)); } catch {}
  return b;
}
export function ttsBudgetReset() {
  try { localStorage.removeItem(BUDGET_KEY); } catch {}
  return ttsBudget();
}
export function canAfford(chars, config = cloudConfig()) {
  if (config.provider === 'gemini') return true;
  return ttsBudget(config).remaining >= chars;
}

// ---------- imported audio files ----------
const LOCAL_CACHE = 'little-english-local-audio-v1';
export async function localKey(text) {
  const bytes = new TextEncoder().encode('local:' + normLocal(text));
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
}
function normLocal(t) { return String(t || '').trim().toLowerCase().replace(/\s+/g, ' '); }
export async function getLocalAudio(text) {
  try { const c = await caches.open(LOCAL_CACHE); const r = await c.match('./local/' + await localKey(text)); return r ? await r.blob() : null; } catch { return null; }
}
export async function hasLocalAudio(text) { return !!(await getLocalAudio(text)); }
const LOCAL_INDEX = 'little-english-local-index-v1';
function localIndex() { try { return new Set(JSON.parse(localStorage.getItem(LOCAL_INDEX) || '[]')); } catch { return new Set(); } }
function saveLocalIndex(set) { try { localStorage.setItem(LOCAL_INDEX, JSON.stringify([...set])); } catch {} }
export function localTexts() { return [...localIndex()]; }
export async function saveLocalAudio(text, blob) {
  const c = await caches.open(LOCAL_CACHE);
  await c.put('./local/' + await localKey(text), new Response(blob, { headers: { 'Content-Type': blob.type || 'audio/mpeg' } }));
  const idx = localIndex(); idx.add(normLocal(text)); saveLocalIndex(idx); return true;
}
export async function deleteLocalAudio(text) {
  const c = await caches.open(LOCAL_CACHE);
  await c.delete('./local/' + await localKey(text));
  const idx = localIndex(); idx.delete(normLocal(text)); saveLocalIndex(idx); return true;
}
export async function countLocalAudio() { try { const c = await caches.open(LOCAL_CACHE); return (await c.keys()).length; } catch { return 0; } }
export async function localAudioBytes() {
  try {
    const c = await caches.open(LOCAL_CACHE);
    let total = 0;
    for (const req of await c.keys()) { const r = await c.match(req); if (r) total += (await r.blob()).size; }
    return total;
  } catch { return 0; }
}

// ---------- cloud voice ----------
export async function audioKey(text, config) {
  const bytes = new TextEncoder().encode(JSON.stringify([3, config.provider, config.model, config.speaker, config.voice, config.endpoint, String(text).trim().toLowerCase()]));
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
}
function authorizedFetch(url, config, options = {}) {
  return fetch(url, { ...options, headers: { ...(options.headers || {}), Authorization: 'Bearer ' + config.token }, credentials: 'omit', cache: 'no-store', redirect: 'error' });
}
export async function cloudHealth(config) {
  const c = validateCloudConfig({ ...config, enabled: true });
  const response = await authorizedFetch(c.endpoint + '/health', c, { method: 'GET' });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok !== true) throw Error(data.message || data.error || ('Worker HTTP ' + response.status));
  return data;
}
function budgetError() { const e = Error('انتهت حصة الصوت المجانية لهذا اليوم.'); e.code = 'budget'; return e; }

export async function cloudAudio(text, locale, config, signal) {
  const c = validateCloudConfig({ ...config, enabled: true });
  const key = await audioKey(text, c);
  if (inFlight.has(key)) return inFlight.get(key);
  const task = (async () => { try { return await cloudAudioOnce(text, locale, c, key, signal); } finally { inFlight.delete(key); } })();
  inFlight.set(key, task);
  return task;
}

async function cloudAudioOnce(text, locale, c, key, signal) {
  const cacheUrl = new URL('./__cloud_audio__/' + key, location.href).href;
  let cache;
  try {
    cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(cacheUrl);
    if (cached) { setAudioSource('cached'); return await cached.blob(); }
  } catch {}
  if (signal && signal.aborted) throw new DOMException('Aborted', 'AbortError');
  if (c.provider !== 'gemini' && !canAfford(text.length, c)) throw budgetError();
  const body = { text, locale, provider: c.provider, model: c.model, speaker: c.speaker, voice: c.voice };
  const response = await authorizedFetch(c.endpoint + '/synthesize', c, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const error = Error(data.message || data.error || ('Voice HTTP ' + response.status));
    if (data.error === 'quota' || response.status === 429) error.code = 'budget';
    throw error;
  }
  const type = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (type !== 'audio/wav' && type !== 'audio/mpeg' && type !== 'audio/mp3') throw Error('الخادم لم يُرجع ملف صوت صالح.');
  const blob = await response.blob();
  if (!blob.size || blob.size > 12 * 1024 * 1024) throw Error('حجم الملف الصوتي غير صالح.');
  if (c.provider !== 'gemini') ttsSpend(text.length);
  try {
    if (cache) {
      await cache.put(cacheUrl, new Response(blob, { headers: { 'Content-Type': type } }));
      const keys = await cache.keys();
      if (keys.length > 500) await Promise.all(keys.slice(0, keys.length - 500).map(k => cache.delete(k)));
    }
  } catch {}
  setAudioSource(c.provider === 'gemini' ? 'google' : 'cloud');
  return blob;
}

// ---------- translation (book import, V1.1) ----------
// English -> Arabic through the same family Worker and the same free Workers AI allowance.
// Translations are cached on the device so a word is only paid for once.
const TRANSLATE_CACHE = 'little-english-translations-v1';
const TRANSLATE_MAX = 4000;
function translateStore() {
  try {
    const raw = JSON.parse(localStorage.getItem(TRANSLATE_CACHE) || '{}');
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  } catch { return {}; }
}
export function cachedTranslation(text) {
  const key = String(text || '').trim().toLowerCase();
  return key ? (translateStore()[key] || '') : '';
}
export function rememberTranslations(pairs) {
  try {
    const store = translateStore();
    for (const [text, value] of pairs || []) {
      const key = String(text || '').trim().toLowerCase();
      const translation = String(value || '').trim();
      if (key && translation) store[key] = translation;
    }
    const keys = Object.keys(store);
    if (keys.length > TRANSLATE_MAX) for (const key of keys.slice(0, keys.length - TRANSLATE_MAX)) delete store[key];
    localStorage.setItem(TRANSLATE_CACHE, JSON.stringify(store));
  } catch {}
}
export function clearTranslations() {
  try { localStorage.removeItem(TRANSLATE_CACHE); return true; } catch { return false; }
}

export async function translateTexts(texts, config = cloudConfig(), { signal } = {}) {
  const list = (texts || []).map(t => String(t || '').trim()).filter(Boolean);
  if (!list.length) return [];
  const c = validateCloudConfig({ ...config, enabled: true });
  let response;
  try {
    response = await fetch(c.endpoint + '/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + c.token },
      credentials: 'omit', cache: 'no-store', redirect: 'error',
      body: JSON.stringify({ texts: list }), signal,
    });
  } catch (error) {
    if (error && error.name === 'AbortError') throw error;
    const offline = Error('تعذر الوصول إلى الـWorker. تحقق من الاتصال ثم أعد المحاولة.');
    offline.code = 'offline';
    throw offline;
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = Error(data.message || data.error || ('تعذرت الترجمة (HTTP ' + response.status + ').'));
    error.code = data.error === 'quota' || response.status === 429 ? 'budget' : 'server';
    throw error;
  }
  if (!Array.isArray(data.translations)) {
    const error = Error('الخادم لم يُرجع ترجمة صالحة.');
    error.code = 'server';
    throw error;
  }
  return data.translations.map(item => String(item && item.translation || '').trim());
}

export async function cloudCacheCount() { try { const c = await caches.open(CACHE_NAME); return (await c.keys()).length; } catch { return 0; } }
export async function clearCloudCache() { try { await caches.delete(CACHE_NAME); return true; } catch { return false; } }
