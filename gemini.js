const CONFIG_KEY='little-english-gemini-v1', CACHE_NAME='little-english-gemini-audio-v1';
const inFlight=new Map();
export function setAudioSource(source){try{window.dispatchEvent(new CustomEvent('le-audio-source',{detail:source}));}catch{}}
export const voiceNames=['Zephyr','Puck','Charon','Kore','Fenrir','Leda','Orus','Aoede','Callirrhoe','Autonoe','Enceladus','Iapetus','Umbriel','Algieba','Despina','Erinome','Algenib','Rasalgethi','Laomedeia','Achernar','Alnilam','Schedar','Gacrux','Pulcherrima','Achird','Zubenelgenubi','Vindemiatrix','Sadachbia','Sadaltager','Sulafat'];
export const voiceLabels={Zephyr:'Zephyr — Bright',Puck:'Puck — Upbeat',Charon:'Charon — Informative',Kore:'Kore — Firm',Fenrir:'Fenrir — Expressive',Leda:'Leda — Youthful',Orus:'Orus — Firm',Aoede:'Aoede — Breezy',Callirrhoe:'Callirrhoe — Easy-going',Autonoe:'Autonoe — Bright',Enceladus:'Enceladus — Breathy',Iapetus:'Iapetus — Clear',Umbriel:'Umbriel — Easy-going',Algieba:'Algieba — Smooth',Despina:'Despina — Smooth',Erinome:'Erinome — Clear',Algenib:'Algenib — Gravelly',Rasalgethi:'Rasalgethi — Informative',Laomedeia:'Laomedeia — Upbeat',Achernar:'Achernar — Soft',Alnilam:'Alnilam — Firm',Schedar:'Schedar — Even',Gacrux:'Gacrux — Mature',Pulcherrima:'Pulcherrima — Forward',Achird:'Achird — Friendly',Zubenelgenubi:'Zubenelgenubi — Casual',Vindemiatrix:'Vindemiatrix — Gentle',Sadachbia:'Sadachbia — Lively',Sadaltager:'Sadaltager — Knowledgeable',Sulafat:'Sulafat — Warm'};
export function validateCloudConfig(c){
 let endpoint=String(c.endpoint||'').trim();while(endpoint.endsWith('/'))endpoint=endpoint.slice(0,-1);const token=String(c.token||'').trim(),voice=voiceNames.includes(c.voice)?c.voice:'Leda';
 if(!c.enabled)return {enabled:false,endpoint,token,voice};
 let u;try{u=new URL(endpoint);}catch{throw Error('أدخل رابط Cloudflare Worker الصحيح.');}
 if(u.protocol!=='https:'||!u.hostname.endsWith('.workers.dev')||u.username||u.password||u.search||u.hash||u.pathname!=='/'||u.port)throw Error('الرابط يجب أن يكون عنوان Cloudflare Workers HTTPS وينتهي بـ workers.dev.');
 if(!/^[a-f0-9]{64}$/i.test(token))throw Error('رمز الربط يجب أن يتكون من 64 خانة hex.');
 return {enabled:true,endpoint:u.origin,token,voice};
}
export function cloudConfig(){try{return validateCloudConfig(JSON.parse(localStorage.getItem(CONFIG_KEY)||'{}'));}catch{return {enabled:false,endpoint:'',token:'',voice:'Leda'};}}
export function saveCloudConfig(c){const out=validateCloudConfig(c);localStorage.setItem(CONFIG_KEY,JSON.stringify(out));return out;}
export function createFamilyToken(){const bytes=new Uint8Array(32);crypto.getRandomValues(bytes);return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');}
const LOCAL_CACHE='little-english-local-audio-v1';
export async function localKey(text){const bytes=new TextEncoder().encode('local:'+normLocal(text));const hash=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');}
function normLocal(t){return String(t||'').trim().toLowerCase().replace(/\s+/g,' ');}
export async function getLocalAudio(text){try{const c=await caches.open(LOCAL_CACHE);const r=await c.match('./local/'+await localKey(text));return r?await r.blob():null;}catch{return null;}}
export async function hasLocalAudio(text){return !!(await getLocalAudio(text));}
const LOCAL_INDEX='little-english-local-index-v1';
function localIndex(){try{return new Set(JSON.parse(localStorage.getItem(LOCAL_INDEX)||'[]'));}catch{return new Set();}}
function saveLocalIndex(set){try{localStorage.setItem(LOCAL_INDEX,JSON.stringify([...set]));}catch{}}
export function localTexts(){return [...localIndex()];}
export async function saveLocalAudio(text,blob){const c=await caches.open(LOCAL_CACHE);await c.put('./local/'+await localKey(text),new Response(blob,{headers:{'Content-Type':blob.type||'audio/mpeg'}}));const idx=localIndex();idx.add(normLocal(text));saveLocalIndex(idx);return true;}
export async function deleteLocalAudio(text){const c=await caches.open(LOCAL_CACHE);await c.delete('./local/'+await localKey(text));const idx=localIndex();idx.delete(normLocal(text));saveLocalIndex(idx);return true;}
export async function countLocalAudio(){try{const c=await caches.open(LOCAL_CACHE);return (await c.keys()).length;}catch{return 0;}}
export async function audioKey(text,locale,voice,endpoint){const bytes=new TextEncoder().encode(JSON.stringify([2,'gemini-3.8-flash-tts',endpoint,locale,voice,text]));const hash=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');}
async function authorizedFetch(url,config,options={}){return fetch(url,{...options,headers:{...(options.headers||{}),Authorization:'Bearer '+config.token},credentials:'omit',cache:'no-store',redirect:'error'});}
export async function cloudHealth(config){const c=validateCloudConfig({...config,enabled:true});const response=await authorizedFetch(c.endpoint+'/health',c,{method:'GET'});const data=await response.json().catch(()=>({}));if(!response.ok||data.ok!==true)throw Error(data.message||data.error||('Worker HTTP '+response.status));return data;}
export async function cloudAudio(text,locale,config,signal){
 const pending=await audioKey(text,locale,(config.voice||'Leda'),(String(config.endpoint||'').replace(/\/+$/,'')));
 if(inFlight.has(pending))return inFlight.get(pending);
 const task=(async()=>{try{return await cloudAudioOnce(text,locale,config,signal);}finally{inFlight.delete(pending);}})();
 inFlight.set(pending,task);
 return task;
}
async function cloudAudioOnce(text,locale,config,signal){
 const c=validateCloudConfig({...config,enabled:true}),key=await audioKey(text,locale,c.voice,c.endpoint),cacheUrl=new URL('./__gemini_audio__/'+key,location.href).href;let cache;
 try{cache=await caches.open(CACHE_NAME);const cached=await cache.match(cacheUrl);if(cached){setAudioSource('cached');return await cached.blob();}}catch{}
 if(signal&&signal.aborted)throw new DOMException('Aborted','AbortError');
 const response=await authorizedFetch(c.endpoint+'/synthesize',c,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,locale,voice:c.voice}),signal});
 if(!response.ok){const data=await response.json().catch(()=>({}));throw Error(data.message||data.error||('Gemini TTS HTTP '+response.status));}
 const type=(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();if(type!=='audio/wav')throw Error('الخادم لم يُرجع ملف WAV صالحًا.');
 const blob=await response.blob();if(!blob.size||blob.size>12*1024*1024)throw Error('حجم الملف الصوتي غير صالح.');
 try{if(cache){await cache.put(cacheUrl,new Response(blob,{headers:{'Content-Type':'audio/wav'}}));const keys=await cache.keys();if(keys.length>500)await Promise.all(keys.slice(0,keys.length-500).map(k=>cache.delete(k)));}}catch{}
 setAudioSource('google');
 return blob;
}
