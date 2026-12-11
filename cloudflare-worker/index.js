const ALLOWED_ORIGIN='https://sayedkomy1-dev.github.io';
export const MODEL='gemini-3.8-flash-tts';
const VOICES=new Set(['Zephyr','Puck','Charon','Kore','Fenrir','Leda','Orus','Aoede','Callirrhoe','Autonoe','Enceladus','Iapetus','Umbriel','Algieba','Despina','Erinome','Algenib','Rasalgethi','Laomedeia','Achernar','Alnilam','Schedar','Gacrux','Pulcherrima','Achird','Zubenelgenubi','Vindemiatrix','Sadachbia','Sadaltager','Sulafat']);
function equalSecret(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0;}
function json(data,status,headers){return new Response(JSON.stringify(data),{status,headers:{...headers,'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});}
function decodeBase64(s){const binary=atob(s),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return bytes;}
function ensureWav(audio){
 if(audio.length>=44&&String.fromCharCode(...audio.slice(0,4))==='RIFF'&&String.fromCharCode(...audio.slice(8,12))==='WAVE'){
  if(audio.length>12*1024*1024)throw Error('audio_too_large');
  return audio;
 }
 if(audio.length<2||audio.length>12*1024*1024-44||audio.length%2!==0)throw Error('invalid_pcm');
 const wav=new Uint8Array(44+audio.length),view=new DataView(wav.buffer);
 wav.set([82,73,70,70],0);view.setUint32(4,36+audio.length,true);
 wav.set([87,65,86,69,102,109,116,32],8);view.setUint32(16,16,true);
 view.setUint16(20,1,true);view.setUint16(22,1,true);
 view.setUint32(24,24000,true);view.setUint32(28,48000,true);
 view.setUint16(32,2,true);view.setUint16(34,16,true);
 wav.set([100,97,116,97],36);view.setUint32(40,audio.length,true);
 wav.set(audio,44);return wav;
}
function findAudio(p){if(p?.output_audio?.data)return p.output_audio.data;for(const step of p?.steps||[]){if(step.type!=='model_output')continue;for(const part of step.content||[])if(part.type==='audio'&&part.data)return part.data;}return null;}
function validateBody(b){if(!b||typeof b.text!=='string')throw Error('النص غير صالح.');const text=b.text.trim();if(!text||text.length>4000)throw Error('النص فارغ أو أطول من الحد المسموح.');if(!['en-US','en-GB'].includes(b.locale))throw Error('اللهجة غير مدعومة.');if(!VOICES.has(b.voice))throw Error('الصوت المختار غير مدعوم.');return {text,locale:b.locale,voice:b.voice};}
export function createHandler({fetcher=fetch,now=()=>Date.now()}={}){
 const buckets=new Map();
 return {async fetch(request,env){
  const origin=request.headers.get('Origin')||'',cors={'Access-Control-Allow-Origin':ALLOWED_ORIGIN,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Max-Age':'86400','Vary':'Origin'};
  if(origin!==ALLOWED_ORIGIN)return json({error:'origin_not_allowed'},403,cors);
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  const url=new URL(request.url);if(!['/health','/synthesize'].includes(url.pathname))return json({error:'not_found'},404,cors);
  const expected=env&&env.APP_TOKEN,authorization=request.headers.get('Authorization')||'',supplied=authorization.startsWith('Bearer ')?authorization.slice(7):'';
  if(!/^[a-f0-9]{64}$/i.test(expected||'')||!equalSecret(supplied,expected))return json({error:'unauthorized'},401,cors);
  if(url.pathname==='/health'){if(request.method!=='GET')return json({error:'method_not_allowed'},405,cors);const ready=!!(env&&env.GEMINI_API_KEY);return json({ok:ready,model:MODEL,error:ready?undefined:'missing_google_secret'},ready?200:503,cors);}
  if(request.method!=='POST')return json({error:'method_not_allowed'},405,cors);
  if(!env||!env.GEMINI_API_KEY)return json({error:'missing_google_secret'},503,cors);
  const ip=request.headers.get('CF-Connecting-IP')||'unknown',time=now(),bucket=buckets.get(ip);
  if(bucket&&time-bucket.start<60000&&bucket.count>=25)return json({error:'rate_limited',message:'انتظر دقيقة ثم حاول مرة أخرى.'},429,cors);
  if(!bucket||time-bucket.start>=60000)buckets.set(ip,{start:time,count:1});else bucket.count++;
  let body;try{const raw=await request.text();if(raw.length>10000)return json({error:'request_too_large'},413,cors);body=validateBody(JSON.parse(raw));}catch(error){return json({error:'invalid_request',message:error.message},400,cors);}
  const accent=body.locale==='en-GB'?'natural contemporary British English accent':'natural General American English accent';
  const style='A warm, patient English teacher helping a young learner. Speak clearly and gently, at a moderately slow pace, with crisp and natural pronunciation. Use a '+accent+'. Read the supplied words exactly; do not add or omit words.';
  const payload={model:MODEL,input:[{type:'user_input',content:[{type:'text',text:body.text,annotations:[{type:'speech_metadata',style}]}]}],response_format:{type:'audio'},generation_config:{speech_config:[{voice:body.voice}]}};
  let upstream;try{upstream=await fetcher('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},body:JSON.stringify(payload),signal:AbortSignal.timeout(45000)});}catch{return json({error:'google_unreachable',message:'تعذر الاتصال بخدمة Google. حاول لاحقًا.'},503,cors);}
  if(!upstream.ok){if(upstream.status===429)return json({error:'google_quota',message:'وصلنا مؤقتًا إلى حد الاستخدام المجاني من Google. حاول لاحقًا.'},429,cors);if(upstream.status===401||upstream.status===403)return json({error:'google_key',message:'تحقق من مفتاح Gemini وصلاحياته.'},502,cors);if(upstream.status===400)return json({error:'google_request',message:'رفضت Google طلب الصوت. تحقق من النص والصوت المختار.'},422,cors);return json({error:'google_error',message:'حدث خطأ مؤقت في خدمة Google ('+upstream.status+').' },503,cors);}
  let result;try{result=await upstream.json();}catch{return json({error:'invalid_google_response'},502,cors);}
  const encoded=findAudio(result);if(!encoded)return json({error:'missing_audio',message:'لم تُرجع Google ملفًا صوتيًا.'},502,cors);
  let audio;try{audio=ensureWav(decodeBase64(encoded));}catch(error){return json({error:error.message==='audio_too_large'?'audio_too_large':'invalid_audio',message:'بيانات الصوت المستلمة غير صالحة.'},502,cors);}
  return new Response(audio,{status:200,headers:{...cors,'Content-Type':'audio/wav','Content-Length':String(audio.length),'Cache-Control':'no-store','X-Audio-Model':MODEL}});
 }};
}
const handler=createHandler();
export default {fetch:(request,env)=>handler.fetch(request,env)};
