// Little English voice Worker — v2
// Providers: Cloudflare Workers AI (default) and Google Gemini TTS (optional).
// The family token (APP_TOKEN) and the Google key (GEMINI_API_KEY) live only as Worker secrets.
// The app's own origins. The Pages project is a preview the family uses to try a release before
// it goes to GitHub Pages; its branch aliases (*.little-english-preview.pages.dev) are allowed too.
export const ALLOWED_ORIGINS = ['https://sayedkomy1-dev.github.io', 'https://little-english-preview.pages.dev'];
export const ALLOWED_ORIGIN_SUFFIXES = ['.little-english-preview.pages.dev'];
export function isAllowedOrigin(origin) {
  if (typeof origin !== 'string' || !origin.startsWith('https://')) return false;
  if (ALLOWED_ORIGINS.includes(origin)) return true;
  return ALLOWED_ORIGIN_SUFFIXES.some(suffix => origin.endsWith(suffix) && origin.length > 'https://'.length + suffix.length);
}
export const GEMINI_MODEL = 'gemini-3.8-flash-tts';
const GEMINI_VOICES = new Set(['Zephyr','Puck','Charon','Kore','Fenrir','Leda','Orus','Aoede','Callirrhoe','Autonoe','Enceladus','Iapetus','Umbriel','Algieba','Despina','Erinome','Algenib','Rasalgethi','Laomedeia','Achernar','Alnilam','Schedar','Gacrux','Pulcherrima','Achird','Zubenelgenubi','Vindemiatrix','Sadachbia','Sadaltager','Sulafat']);

// Workers AI text-to-speech models that are available on the Free plan without a card.
// dailyChars is the honest per-day allowance for one family inside the 10,000 free Neurons
// (aura-2-en: 2727.27 Neurons per 1k chars, aura-1: 1363.64 Neurons per 1k chars).
export const AI_MODELS = {
  'aura-2-en': { model: '@cf/deepgram/aura-2-en', neuronsPerKChar: 2727.27, dailyChars: 3600, label: 'Aura 2 English' },
  'aura-1': { model: '@cf/deepgram/aura-1', neuronsPerKChar: 1363.64, dailyChars: 7300, label: 'Aura English' },
};
const AI_SPEAKER = /^[a-z][a-z0-9-]{2,24}$/;

// Translation runs on the same free Workers AI allowance. m2m100 is a dedicated
// English->Arabic translation model, so there is no prompt to drift and no invented content.
export const TRANSLATE_MODEL = '@cf/meta/m2m100-1.2b';
export const TRANSLATE_LIMITS = { items: 24, itemChars: 300, totalChars: 2400 };

function equalSecret(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
function decodeBase64(s) {
  const binary = atob(s), bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}
function ensureWav(audio) {
  if (audio.length >= 44 && String.fromCharCode(...audio.slice(0, 4)) === 'RIFF' && String.fromCharCode(...audio.slice(8, 12)) === 'WAVE') {
    if (audio.length > 12 * 1024 * 1024) throw Error('audio_too_large');
    return audio;
  }
  if (audio.length < 2 || audio.length > 12 * 1024 * 1024 - 44 || audio.length % 2 !== 0) throw Error('invalid_pcm');
  const wav = new Uint8Array(44 + audio.length), view = new DataView(wav.buffer);
  wav.set([82, 73, 70, 70], 0); view.setUint32(4, 36 + audio.length, true);
  wav.set([87, 65, 86, 69, 102, 109, 116, 32], 8); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, 24000, true); view.setUint32(28, 48000, true);
  view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  wav.set([100, 97, 116, 97], 36); view.setUint32(40, audio.length, true);
  wav.set(audio, 44); return wav;
}
function findGeminiAudio(p) {
  if (p?.output_audio?.data) return p.output_audio.data;
  for (const step of p?.steps || []) {
    if (step.type !== 'model_output') continue;
    for (const part of step.content || []) if (part.type === 'audio' && part.data) return part.data;
  }
  return null;
}
function validateBody(b) {
  if (!b || typeof b.text !== 'string') throw Error('النص غير صالح.');
  const text = b.text.trim();
  if (!text || text.length > 4000) throw Error('النص فارغ أو أطول من الحد المسموح.');
  if (!['en-US', 'en-GB'].includes(b.locale)) throw Error('اللهجة غير مدعومة.');
  // Requests from the V0.5 client carry no provider field: keep their behaviour unchanged.
  const provider = b.provider === 'workers-ai' ? 'workers-ai' : 'gemini';
  if (provider === 'gemini') {
    if (!GEMINI_VOICES.has(b.voice)) throw Error('الصوت المختار غير مدعوم.');
    return { text, locale: b.locale, provider, voice: b.voice };
  }
  const model = AI_MODELS[b.model] ? b.model : 'aura-2-en';
  const speaker = String(b.speaker || 'athena').toLowerCase();
  if (!AI_SPEAKER.test(speaker)) throw Error('الصوت المختار غير مدعوم.');
  return { text, locale: b.locale, provider, model, speaker };
}

function validateTranslate(b) {
  if (!b || !Array.isArray(b.texts) || !b.texts.length) throw Error('لا توجد نصوص للترجمة.');
  if (b.texts.length > TRANSLATE_LIMITS.items) throw Error('عدد النصوص في الطلب أكبر من الحد المسموح.');
  const texts = [];
  let total = 0;
  for (const value of b.texts) {
    if (typeof value !== 'string') throw Error('نص غير صالح.');
    const text = value.trim();
    if (!text) throw Error('نص فارغ.');
    if (text.length > TRANSLATE_LIMITS.itemChars) throw Error('نص أطول من الحد المسموح للترجمة.');
    total += text.length;
    texts.push(text);
  }
  if (total > TRANSLATE_LIMITS.totalChars) throw Error('الطلب أكبر من الحد المسموح للترجمة.');
  return { texts };
}

export function createHandler({ fetcher = fetch, now = () => Date.now() } = {}) {
  const buckets = new Map();
  return {
    async fetch(request, env) {
      const origin = request.headers.get('Origin') || '';
      const allowedOrigin = isAllowedOrigin(origin);
      const cors = {
        'Access-Control-Allow-Origin': allowedOrigin ? origin : ALLOWED_ORIGINS[0],
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, Content-Type',
        'Access-Control-Max-Age': '86400',
        Vary: 'Origin',
      };
      if (!allowedOrigin) return json({ error: 'origin_not_allowed' }, 403, cors);
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
      const url = new URL(request.url);
      if (!['/health', '/synthesize', '/translate'].includes(url.pathname)) return json({ error: 'not_found' }, 404, cors);
      const expected = env && env.APP_TOKEN;
      const authorization = request.headers.get('Authorization') || '';
      const supplied = authorization.startsWith('Bearer ') ? authorization.slice(7) : '';
      if (!/^[a-f0-9]{64}$/i.test(expected || '') || !equalSecret(supplied, expected)) return json({ error: 'unauthorized' }, 401, cors);

      if (url.pathname === '/health') {
        if (request.method !== 'GET') return json({ error: 'method_not_allowed' }, 405, cors);
        const ai = !!(env && env.AI);
        const gemini = !!(env && env.GEMINI_API_KEY);
        const ready = ai || gemini;
        return json({
          ok: ready,
          providers: { 'workers-ai': ai, gemini },
          default: ai ? 'workers-ai' : gemini ? 'gemini' : null,
          models: Object.fromEntries(Object.entries(AI_MODELS).map(([k, v]) => [k, { label: v.label, dailyChars: v.dailyChars }])),
          translate: ai ? TRANSLATE_MODEL : null,
          geminiModel: GEMINI_MODEL,
          error: ready ? undefined : 'no_provider_configured',
        }, ready ? 200 : 503, cors);
      }
      if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, cors);

      const ip = request.headers.get('CF-Connecting-IP') || 'unknown', time = now(), bucket = buckets.get(ip);
      const ceiling = url.pathname === '/translate' ? 60 : 25;
      if (bucket && time - bucket.start < 60000 && bucket.count >= ceiling) return json({ error: 'rate_limited', message: 'انتظر دقيقة ثم حاول مرة أخرى.' }, 429, cors);
      if (!bucket || time - bucket.start >= 60000) buckets.set(ip, { start: time, count: 1 }); else bucket.count++;

      let parsed;
      try {
        const raw = await request.text();
        if (raw.length > 20000) return json({ error: 'request_too_large' }, 413, cors);
        parsed = JSON.parse(raw);
      } catch (error) {
        return json({ error: 'invalid_request', message: error.message }, 400, cors);
      }

      if (url.pathname === '/translate') {
        let translateBody;
        try {
          translateBody = validateTranslate(parsed);
        } catch (error) {
          return json({ error: 'invalid_request', message: error.message }, 400, cors);
        }
        return translateWorkersAI(translateBody, env, cors);
      }

      let body;
      try {
        body = validateBody(parsed);
      } catch (error) {
        return json({ error: 'invalid_request', message: error.message }, 400, cors);
      }

      if (body.provider === 'workers-ai') return synthesizeWorkersAI(body, env, cors);
      return synthesizeGemini(body, env, fetcher, cors);
    },
  };

  async function synthesizeWorkersAI(body, env, cors) {
    if (!env || !env.AI) return json({ error: 'missing_ai_binding', message: 'مزوّد Cloudflare الصوتي غير مفعّل على هذا الـWorker.' }, 503, cors);
    const config = AI_MODELS[body.model];
    let result;
    try {
      result = await env.AI.run(config.model, { text: body.text, speaker: body.speaker, encoding: 'mp3' });
    } catch (error) {
      const message = String(error && error.message || error);
      if (/neuron|quota|429|limit/i.test(message)) return json({ error: 'quota', message: 'انتهت الحصة المجانية اليومية للصوت. سيُستخدم صوت الجهاز.' }, 429, cors);
      return json({ error: 'workers_ai_error', message: 'تعذر توليد الصوت الآن (' + message.slice(0, 120) + ').' }, 502, cors);
    }
    let audio = null, type = 'audio/mpeg';
    if (result instanceof Response) {
      const headerType = (result.headers.get('content-type') || '').split(';')[0].trim();
      if (headerType) type = headerType;
      if (!result.ok) return json({ error: 'workers_ai_error', message: 'تعذر توليد الصوت الآن (' + result.status + ').' }, 502, cors);
      audio = new Uint8Array(await result.arrayBuffer());
    } else if (result && typeof result.getReader === 'function') {
      // Workers AI returns a ReadableStream for audio models.
      audio = new Uint8Array(await new Response(result).arrayBuffer());
    } else if (result instanceof ArrayBuffer) {
      audio = new Uint8Array(result);
    } else if (result && typeof result.audio === 'string') {
      audio = decodeBase64(result.audio);
      if (result.content_type) type = result.content_type;
    } else if (result && result.audio instanceof ArrayBuffer) {
      audio = new Uint8Array(result.audio);
    }
    if (!audio || !audio.length) return json({ error: 'missing_audio', message: 'لم يرجع مزوّد الصوت ملفًا صوتيًا.' }, 502, cors);
    if (audio.length > 12 * 1024 * 1024) return json({ error: 'audio_too_large', message: 'ملف الصوت أكبر من الحد المسموح.' }, 502, cors);
    return new Response(audio, {
      status: 200,
      headers: { ...cors, 'Content-Type': type, 'Content-Length': String(audio.length), 'Cache-Control': 'no-store', 'X-Audio-Model': body.model, 'X-Audio-Provider': 'workers-ai' },
    });
  }

  async function translateWorkersAI(body, env, cors) {
    if (!env || !env.AI) return json({ error: 'missing_ai_binding', message: 'مزوّد الذكاء الاصطناعي غير مفعّل على هذا الـWorker.' }, 503, cors);
    const translations = [];
    for (const text of body.texts) {
      let result;
      try {
        result = await env.AI.run(TRANSLATE_MODEL, { text, source_lang: 'en', target_lang: 'ar' });
      } catch (error) {
        const message = String(error && error.message || error);
        if (/neuron|quota|429|limit/i.test(message)) return json({ error: 'quota', message: 'انتهت الحصة المجانية اليومية للترجمة. المعاني الفارغة يمكن ترجمتها لاحقًا.' }, 429, cors);
        return json({ error: 'workers_ai_error', message: 'تعذرت الترجمة الآن (' + message.slice(0, 120) + ').' }, 502, cors);
      }
      const value = result && (result.translated_text ?? result.response ?? result.text);
      translations.push({ text, translation: typeof value === 'string' ? value.trim() : '' });
    }
    return json({ ok: true, model: TRANSLATE_MODEL, translations }, 200, cors);
  }

  async function synthesizeGemini(body, env, fetcher, cors) {
    if (!env || !env.GEMINI_API_KEY) return json({ error: 'missing_google_secret', message: 'مسار Google غير مهيّأ.' }, 503, cors);
    const accent = body.locale === 'en-GB' ? 'natural contemporary British English accent' : 'natural General American English accent';
    const style = 'A warm, patient English teacher helping a young learner. Speak clearly and gently, at a moderately slow pace, with crisp and natural pronunciation. Use a ' + accent + '. Read the supplied words exactly; do not add or omit words.';
    const payload = {
      model: GEMINI_MODEL,
      input: [{ type: 'user_input', content: [{ type: 'text', text: body.text, annotations: [{ type: 'speech_metadata', style }] }] }],
      response_format: { type: 'audio' },
      generation_config: { speech_config: [{ voice: body.voice }] },
    };
    let upstream;
    try {
      upstream = await fetcher('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(45000),
      });
    } catch {
      return json({ error: 'google_unreachable', message: 'تعذر الاتصال بخدمة Google. حاول لاحقًا.' }, 503, cors);
    }
    if (!upstream.ok) {
      if (upstream.status === 429) return json({ error: 'google_quota', message: 'وصلنا مؤقتًا إلى حد الاستخدام المجاني من Google. حاول لاحقًا.' }, 429, cors);
      if (upstream.status === 401 || upstream.status === 403) return json({ error: 'google_key', message: 'Google ترفض الطلب لهذا الحساب (403).' }, 502, cors);
      if (upstream.status === 400) return json({ error: 'google_request', message: 'رفضت Google طلب الصوت. تحقق من النص والصوت المختار.' }, 422, cors);
      return json({ error: 'google_error', message: 'حدث خطأ مؤقت في خدمة Google (' + upstream.status + ').' }, 503, cors);
    }
    let result;
    try { result = await upstream.json(); } catch { return json({ error: 'invalid_google_response' }, 502, cors); }
    const encoded = findGeminiAudio(result);
    if (!encoded) return json({ error: 'missing_audio', message: 'لم تُرجع Google ملفًا صوتيًا.' }, 502, cors);
    let audio;
    try { audio = ensureWav(decodeBase64(encoded)); } catch (error) {
      return json({ error: error.message === 'audio_too_large' ? 'audio_too_large' : 'invalid_audio', message: 'بيانات الصوت المستلمة غير صالحة.' }, 502, cors);
    }
    return new Response(audio, {
      status: 200,
      headers: { ...cors, 'Content-Type': 'audio/wav', 'Content-Length': String(audio.length), 'Cache-Control': 'no-store', 'X-Audio-Model': GEMINI_MODEL, 'X-Audio-Provider': 'gemini' },
    });
  }
}

const handler = createHandler();
export default { fetch: (request, env) => handler.fetch(request, env) };
