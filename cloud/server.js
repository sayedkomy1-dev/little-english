import http from 'node:http';
import {timingSafeEqual} from 'node:crypto';
const origin='https://sayedkomy1-dev.github.io';
const secret=process.env.FAMILY_TOKEN||'';
const locales=new Set(['en-US','en-GB']);const voices=new Set(['Aoede','Leda','Kore','Puck','Charon','Zephyr']);
let minute=0,requests=0,day='',chars=0;let accessToken='',expires=0;
export function validateInput(body){if(!body||typeof body.text!=='string'||!body.text.trim()||Buffer.byteLength(body.text)>4000||!locales.has(body.locale)||!voices.has(body.voice))throw Error('Invalid input');return {text:body.text,locale:body.locale,voice:body.voice};}
async function token(){if(accessToken&&Date.now()<expires)return accessToken;const r=await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',{headers:{'Metadata-Flavor':'Google'},signal:AbortSignal.timeout(5000)});if(!r.ok)throw Error('Credential error');const data=await r.json();accessToken=data.access_token;expires=Date.now()+Math.max(0,data.expires_in-60)*1000;return accessToken;}
function auth(value){const a=Buffer.from(value||''),b=Buffer.from('Bearer '+secret);return /^[a-f0-9]{64}$/i.test(secret)&&a.length===b.length&&timingSafeEqual(a,b);}
function json(res,status,error){res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify({error}));}
export function handler({synthesize=async({text,locale,voice})=>{const r=await fetch('https://texttospeech.googleapis.com/v1/text:synthesize',{method:'POST',headers:{Authorization:'Bearer '+await token(),'Content-Type':'application/json'},body:JSON.stringify({input:{text},voice:{languageCode:locale,name:`${locale}-Chirp3-HD-${voice}`},audioConfig:{audioEncoding:'MP3'}}),signal:AbortSignal.timeout(20000)});if(!r.ok){console.error('TTS status',r.status);throw Error('TTS failed');}const data=await r.json();return Buffer.from(data.audioContent,'base64');}}={}){return async(req,res)=>{
 res.setHeader('Cache-Control','no-store');res.setHeader('Vary','Origin');if(req.headers.origin===origin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS');}if(req.headers.origin&&req.headers.origin!==origin)return json(res,403,'origin');
 if(req.url!=='/synthesize')return json(res,404,'not found');if(req.method==='OPTIONS'){res.writeHead(204);return res.end();}if(req.method!=='POST')return json(res,405,'method');if(!auth(req.headers.authorization))return json(res,401,'unauthorized');if(!req.headers['content-type']?.startsWith('application/json'))return json(res,415,'content type');
 let raw='';try{for await(const chunk of req){raw+=chunk;if(Buffer.byteLength(raw)>10000){return json(res,413,'request too large');}}let body;try{body=validateInput(JSON.parse(raw));}catch{return json(res,400,'invalid input');}
 const m=Math.floor(Date.now()/60000),d=new Date().toISOString().slice(0,10);if(m!==minute){minute=m;requests=0;}if(d!==day){day=d;chars=0;}if(requests>=60||chars+body.text.length>50000)return json(res,429,'trial limit');requests++;chars+=body.text.length;
 const audio=await synthesize(body);if(!audio.length||audio.length>8*1024*1024)throw Error('Invalid audio');res.writeHead(200,{'Content-Type':'audio/mpeg','Content-Length':audio.length});res.end(audio);
 }catch{if(!res.headersSent)json(res,502,'synthesis unavailable');else res.end();}
};}
if(process.env.NODE_ENV!=='test')http.createServer(handler()).listen(Number(process.env.PORT||8080),'0.0.0.0');
