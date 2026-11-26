const CONFIG_KEY='little-english-chirp-v1';
const CACHE='little-english-chirp-audio-v1';
export const voiceNames=['Aoede','Leda','Kore','Puck','Charon','Zephyr'];
export function validateCloudConfig(c){
 const endpoint=String(c.endpoint||'').trim().replace(/\/+$/,'');const token=String(c.token||'').trim();
 const voice=voiceNames.includes(c.voice)?c.voice:'Leda';
 if(!c.enabled)return {enabled:false,endpoint,token,voice};
 const u=new URL(endpoint);if(u.protocol!=='https:'||!u.hostname.endsWith('.run.app')||u.username||u.password||u.search||u.hash||u.pathname!=='/'||u.port)throw Error('أدخل رابط Cloud Run HTTPS الصحيح فقط.');
 if(!/^[a-f0-9]{64}$/i.test(token))throw Error('أدخل رمز الربط الخاص المكوّن من 64 حرفًا.');
 return {enabled:true,endpoint:u.origin,token,voice};
}
export function cloudConfig(){try{return validateCloudConfig(JSON.parse(localStorage.getItem(CONFIG_KEY)||'{}'));}catch{return {enabled:false,endpoint:'',token:'',voice:'Leda'};}}
export function saveCloudConfig(c){const out=validateCloudConfig(c);localStorage.setItem(CONFIG_KEY,JSON.stringify(out));return out;}
export async function audioKey(text,locale,voice,endpoint){const bytes=new TextEncoder().encode(JSON.stringify([1,endpoint,locale,voice,text]));const hash=await crypto.subtle.digest('SHA-256',bytes);return [...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');}
export async function cloudAudio(text,locale,config,signal){
 const key=await audioKey(text,locale,config.voice,config.endpoint);
 const url=new URL('./__chirp_audio__/'+key,location.href).href;let cache;
 try{cache=await caches.open(CACHE);const hit=await cache.match(url);if(hit)return await hit.blob();}catch{}
 if(signal?.aborted)throw new DOMException('Aborted','AbortError');
 const res=await fetch(config.endpoint+'/synthesize',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+config.token},body:JSON.stringify({text,locale,voice:config.voice}),signal,cache:'no-store',redirect:'error',credentials:'omit'});
 if(!res.ok)throw Error('Cloud voice HTTP '+res.status);
 if(!res.headers.get('content-type')?.startsWith('audio/mpeg'))throw Error('Invalid audio response');
 const blob=await res.blob();if(!blob.size||blob.size>8*1024*1024)throw Error('Invalid audio size');
 try{if(cache){await cache.put(url,new Response(blob,{headers:{'Content-Type':'audio/mpeg'}}));const keys=await cache.keys();if(keys.length>500)await Promise.all(keys.slice(0,keys.length-500).map(k=>cache.delete(k)));}}catch{}
 return blob;
}
