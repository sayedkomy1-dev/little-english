export const VERSION=1;
export const uid=()=>globalThis.crypto?.randomUUID?.()??`${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const defaults={name:'',locale:'en-US',voice:'',rate:.85,repeats:1,pause:2,meaning:true,pictures:true,pin:'',unit:'all',dailyMinutes:10,examDate:'',examUnits:'all',maxListens:2,readingSize:2};
const starter=[['Cat','قطة','🐱'],['Dog','كلب','🐶'],['Apple','تفاحة','🍎'],['Book','كتاب','📚'],['Bird','طائر','🐦'],['School','مدرسة','🏫']];
export const dictionary=Object.fromEntries([...starter,['Car','سيارة','🚗'],['Lion','أسد','🦁'],['Fish','سمكة','🐟'],['Flower','زهرة','🌸'],['Elephant','فيل','🐘'],['Sun','شمس','☀️'],['Moon','قمر','🌙'],['Tree','شجرة','🌳'],['Ball','كرة','⚽'],['Banana','موزة','🍌'],['Milk','حليب','🥛'],['Water','ماء','💧'],['House','منزل','🏠'],['Pen','قلم','🖊️'],['Red','أحمر','🔴'],['Blue','أزرق','🔵'],['Green','أخضر','🟢'],['Rabbit','أرنب','🐰'],['Duck','بطة','🦆'],['Butterfly','فراشة','🦋'],['Orange','برتقالة','🍊'],['Happy','سعيد','😊'],['Run','يجري','🏃'],['Jump','يقفز',''],['Chair','كرسي','🪑'],['Table','طاولة',''],['Pencil','قلم رصاص','✏️'],['Bag','حقيبة','🎒'],['Egg','بيضة','🥚'],['Cow','بقرة','🐄'],['Horse','حصان','🐴'],['Mother','أم',''],['Father','أب','']].map(([w,a,e])=>[w.toLowerCase(),[a,e]]));
export function initial(){return {version:VERSION,settings:{...defaults},units:[{id:'demo',name:'Unit 1 — درس تجريبي'}],items:[...starter.map(([text,ar,emoji],i)=>({id:'w'+i,unit:'demo',type:'words',text,ar,emoji,title:''})),{id:'s1',unit:'demo',type:'sentences',text:'I love my cat.',ar:'أنا أحب قطتي.',emoji:'',title:''},{id:'s2',unit:'demo',type:'sentences',text:'This is my book.',ar:'هذا كتابي.',emoji:'',title:''},{id:'r1',unit:'demo',type:'reading',title:'My little cat',text:'I have a little cat.\nMy cat likes milk.\nI love my cat.',ar:'عندي قطة صغيرة. قطتي تحب الحليب. أنا أحب قطتي.',emoji:''}],progress:{},stars:0};}
export const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const norm=x=>String(x??'').trim().toLowerCase().replace(/\s+/g,' ');
export function parseBulk(text,type,unit){return text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map(line=>line.replace(/^[-*•]\s*/,'').replace(/^\d+[.)\-]\s+/,'')).map(line=>{const [raw,...parts]=line.split(/\s*[=|\t]\s*/);const t=raw.trim();const [ar,emoji]=(Object.hasOwn(dictionary,norm(t))?dictionary[norm(t)]:null)??['',''];return {id:uid(),unit,type,text:t,ar:parts[0]??(type==='words'?ar:''),emoji:parts[1]??(type==='words'?emoji:''),title:''};}).filter(x=>x.text);}
export function sentences(text){return String(text).match(/[^.!?\n]+[.!?]*|[.!?]+/g)?.map(s=>s.trim()).filter(Boolean)??[];}
export function tokens(text){return String(text).match(/[A-Za-z]+(?:['’-][A-Za-z]+)*|\d+|[^\s]/g)??[];}
export function spelling(text){return Array.from(String(text)).filter(c=>/[a-z]/i.test(c)).map(c=>c.toUpperCase());}
export function shuffle(a,rng=Math.random){const b=[...a];for(let i=b.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}
const safeStr=(v,max)=>typeof v==='string'&&v.length<=max;
const safeId=v=>safeStr(v,100)&&/^[a-zA-Z0-9_-]+$/.test(v)&&!['__proto__','constructor','prototype'].includes(v);
export function validate(d){
 if(!d||d.version!==VERSION||!Array.isArray(d.units)||!Array.isArray(d.items)||d.units.length>1000||d.items.length>20000||!d.settings||!d.progress||typeof d.progress!=='object'||Array.isArray(d.progress))throw Error('ملف غير صالح أو إصدار غير مدعوم');
 const units=new Set(),ids=new Set();
 for(const u of d.units){if(!u||!safeId(u.id)||units.has(u.id)||!safeStr(u.name,200)||!u.name.trim())throw Error('بيانات الوحدات غير صالحة');units.add(u.id);}
 for(const x of d.items){if(!x||!safeId(x.id)||ids.has(x.id)||!units.has(x.unit)||!['words','sentences','reading','grammar'].includes(x.type)||!safeStr(x.text,20000)||!x.text.trim()||!safeStr(x.ar,20000)||!safeStr(x.emoji,100)||!safeStr(x.title,200))throw Error('بيانات الدروس غير صالحة');ids.add(x.id);}
 const s={...defaults};
 for(const k of ['name','locale','voice','pin','unit'])if(safeStr(d.settings[k],200))s[k]=d.settings[k];
 if(!['en-US','en-GB'].includes(s.locale))s.locale=defaults.locale;
 if(!/^(\d{4,8})?$/.test(s.pin))s.pin='';
 if(!units.has(s.unit))s.unit='all';
 for(const [k,min,max] of [['rate',.5,1.2],['repeats',1,5],['pause',0,8]])if(Number.isFinite(d.settings[k]))s[k]=Math.min(max,Math.max(min,k==='rate'?d.settings[k]:Math.round(d.settings[k])));
 for(const k of ['meaning','pictures'])if(typeof d.settings[k]==='boolean')s[k]=d.settings[k];
 if(DAILY_MINUTES.includes(d.settings.dailyMinutes))s.dailyMinutes=d.settings.dailyMinutes;
 if(typeof d.settings.examDate==='string'&&(/^\d{4}-\d{2}-\d{2}$/.test(d.settings.examDate)||d.settings.examDate===''))s.examDate=d.settings.examDate;
 if(safeStr(d.settings.examUnits,200)&&(d.settings.examUnits==='all'||units.has(d.settings.examUnits)))s.examUnits=d.settings.examUnits;
 const progress={};
 for(const id of ids){
  const p=Object.hasOwn(d.progress,id)?d.progress[id]:null;
  if(!p||typeof p!=='object')continue;
  const out={};
  for(const skill of SKILLS){
   const q=p[skill];
   if(q&&Number.isFinite(q.attempts)&&Number.isFinite(q.correct)&&Number.isFinite(q.due)){
    out[skill]={attempts:Math.max(0,Math.min(100000,Math.floor(q.attempts))),correct:Math.max(0,Math.min(Math.floor(q.attempts),Math.floor(q.correct))),streak:Math.max(0,Math.min(30,Math.floor(q.streak)||0)),due:Math.max(0,q.due)};
    if(Number.isFinite(q.last))out[skill].last=Math.max(0,q.last);
    if(Number.isFinite(q.lapses))out[skill].lapses=Math.max(0,Math.min(10000,Math.floor(q.lapses)));
    if(Number.isFinite(q.ms))out[skill].ms=Math.max(0,Math.min(600000,Math.floor(q.ms)));
   }
  }
  progress[id]=out;
 }
 const daily={};
 if(d.daily&&typeof d.daily==='object'&&!Array.isArray(d.daily)){
  for(const [day,v] of Object.entries(d.daily)){
   if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!v||typeof v!=='object')continue;
   daily[day]={m:Math.max(0,Math.min(1440,Math.floor(v.m)||0)),a:Math.max(0,Math.min(100000,Math.floor(v.a)||0)),c:Math.max(0,Math.min(100000,Math.floor(v.c)||0))};
  }
  const keep=Object.keys(daily).sort().slice(-90);
  for(const k of Object.keys(daily))if(!keep.includes(k))delete daily[k];
 }
 const errors=[];
 if(Array.isArray(d.errors)){
  for(const e of d.errors.slice(0,500)){
   if(!e||!ids.has(e.itemId)||!SKILLS.includes(e.skill))continue;
   errors.push({itemId:e.itemId,skill:e.skill,at:Math.max(0,Number.isFinite(e.at)?e.at:0),given:safeStr(e.given,200)?e.given:'',expected:safeStr(e.expected,200)?e.expected:''});
  }
 }
 if(d.settings.maxListens>=1&&d.settings.maxListens<=3)s.maxListens=Math.round(d.settings.maxListens);
 if(d.settings.readingSize>=1&&d.settings.readingSize<=3)s.readingSize=Math.round(d.settings.readingSize);
 const items=d.items.map(x=>{
  const out={...x};
  if(Array.isArray(x.qs)){
   const qs=[];
   for(const q of x.qs.slice(0,20)){
    if(!q||!safeStr(q.q,300)||!String(q.q).trim()||!Array.isArray(q.options))continue;
    const options=q.options.filter(o=>safeStr(o,200)&&String(o).trim()).map(o=>String(o).trim()).slice(0,4);
    if(options.length<2)continue;
    const a=Number.isInteger(q.a)?q.a:0;
    qs.push({q:q.q.trim(),options,a:Math.max(0,Math.min(options.length-1,a))});
   }
   out.qs=qs;
  }else delete out.qs;
  return out;
 });
 return {version:VERSION,settings:s,units:d.units,items,progress,stars:Number.isFinite(d.stars)?Math.max(0,Math.floor(d.stars)):0,daily,errors};
}
export const SKILLS=['meaning','listening','spelling','writing'];
export const DAILY_MINUTES=[5,10,15,20,30];
export const MASTERY_DAYS=[0,1,3,7,14,30];
export function record(d,id,skill,ok,now=Date.now()){if(!['meaning','listening','spelling','writing'].includes(skill)||!d.items.some(x=>x.id===id))return;const p=d.progress[id]??={};const q=p[skill]??={attempts:0,correct:0,streak:0,due:0};q.attempts++;if(ok){q.correct++;q.streak++;d.stars++;}else q.streak=0;q.due=now+(ok?MASTERY_DAYS[Math.min(q.streak,5)]*86400000:600000);q.last=now;if(!ok)q.lapses=(q.lapses||0)+1;return q;}
export function isDue(d,id,now=Date.now()){const p=d.progress[id];return !p||['meaning','listening','spelling','writing'].some(k=>!p[k]||p[k].due<=now);}
export function choices(item,items,kind,rng=Math.random){const field=kind==='meaning'?'ar':'text';const target=item[field];if(!target)return [];const pool=[...new Set(items.map(x=>x[field]).filter(x=>x&&norm(x)!==norm(target)))];return shuffle([target,...shuffle(pool,rng).slice(0,3)],rng);}

export function letterName(c,locale){const names={A:"ay",B:"bee",C:"see",D:"dee",E:"ee",F:"eff",G:"gee",H:"aitch",I:"eye",J:"jay",K:"kay",L:"el",M:"em",N:"en",O:"oh",P:"pee",Q:"cue",R:"ar",S:"ess",T:"tee",U:"you",V:"vee",W:"double you",X:"ex",Y:"why",Z:locale==="en-GB"?"zed":"zee"};return names[c]??c;}

export function stripDiacritics(x){return String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
export function nameKey(x){return stripDiacritics(String(x??'').split(/[\\/]/).pop()).toLowerCase().replace(/\.[A-Za-z0-9]{1,5}$/,'').replace(/[_\s]+/g,' ').replace(/^\d+[\s._-]+/,'').trim();}
export function parseCsv(text){
 const rows=[];let row=[],cell='',q=false;
 const s=String(text??'').replace(/^\uFEFF/,'');
 for(let i=0;i<s.length;i++){const c=s[i];
  if(q){if(c==='"'){if(s[i+1]==='"'){cell+='"';i++;}else q=false;}else cell+=c;}
  else if(c==='"')q=true;
  else if(c===','||c===';'){row.push(cell);cell='';}
  else if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;row.push(cell);cell='';if(row.some(x=>x.trim()!==''))rows.push(row);row=[];}
  else cell+=c;}
 row.push(cell);if(row.some(x=>x.trim()!==''))rows.push(row);
 return rows;
}
export function csvToLines(rows){
 if(!rows.length)return '';
 const head=rows[0].map(x=>x.trim().toLowerCase());
 const isHeader=head.some(h=>['word','english','كلمة','الكلمة','sentence','جملة','meaning','الترجمة','arabic'].includes(h));
 const body=isHeader?rows.slice(1):rows;
 return body.map(r=>{const en=String(r[0]??'').trim();const ar=String(r[1]??'').trim();if(!en)return '';return ar?en+' = '+ar:en;}).filter(Boolean).join('\n');
}
export function zipEntries(buffer){
 const u=new Uint8Array(buffer),dv=new DataView(buffer);
 let eocd=-1;
 for(let i=u.length-22;i>=0&&i>u.length-70000;i--){if(dv.getUint32(i,true)===0x06054b50){eocd=i;break;}}
 if(eocd<0)throw Error('ملف ZIP غير صالح');
 const total=dv.getUint16(eocd+10,true),cdOff=dv.getUint32(eocd+16,true);
 let p=cdOff;const out=[];
 for(let n=0;n<total&&p+46<=u.length;n++){
  if(dv.getUint32(p,true)!==0x02014b50)break;
  const method=dv.getUint16(p+10,true),compSize=dv.getUint32(p+20,true),uncompSize=dv.getUint32(p+24,true);
  const nameLen=dv.getUint16(p+28,true),extraLen=dv.getUint16(p+30,true),commentLen=dv.getUint16(p+32,true),localOff=dv.getUint32(p+42,true);
  const name=new TextDecoder().decode(u.subarray(p+46,p+46+nameLen));
  p+=46+nameLen+extraLen+commentLen;
  if(name.endsWith('/'))continue;
  if(dv.getUint32(localOff,true)!==0x04034b50)continue;
  const lNameLen=dv.getUint16(localOff+26,true),lExtraLen=dv.getUint16(localOff+28,true);
  const dataStart=localOff+30+lNameLen+lExtraLen;
  out.push({name,method,compSize,uncompSize,dataStart});
 }
 return out;
}
export async function zipBlob(buffer,entry){
 const u=new Uint8Array(buffer,entry.dataStart,entry.compSize);
 if(entry.method===0)return new Blob([u]);
 if(entry.method!==8)throw Error('ضغط غير مدعوم');
 const stream=new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
 return new Blob([await new Response(stream).arrayBuffer()]);
}

// ---------- content packs (V0.6.1) ----------
export const PACK_FORMAT='little-english-pack';
export const PACK_VERSION=1;
const CRC_TABLE=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
export function crc32(bytes){let c=0xffffffff;for(let i=0;i<bytes.length;i++)c=CRC_TABLE[(c^bytes[i])&0xff]^(c>>>8);return (c^0xffffffff)>>>0;}
// Store-only ZIP writer: small, dependency free, and readable by the app's own reader and by
// any normal unzip tool. Packs are not compressed because the audio is already compressed.
export function zipWrite(files,now=new Date()){
 const enc=new TextEncoder(),parts=[],central=[];
 let offset=0;
 const time=((now.getHours()<<11)|(now.getMinutes()<<5)|Math.floor(now.getSeconds()/2))&0xffff;
 const date=(((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate())&0xffff;
 for(const f of files){
  const name=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data;
  const crc=crc32(data);
  const local=new Uint8Array(30+name.length),lv=new DataView(local.buffer);
  lv.setUint32(0,0x04034b50,true);lv.setUint16(4,20,true);lv.setUint16(6,0x0800,true);lv.setUint16(8,0,true);
  lv.setUint16(10,time,true);lv.setUint16(12,date,true);lv.setUint32(14,crc,true);
  lv.setUint32(18,data.length,true);lv.setUint32(22,data.length,true);lv.setUint16(26,name.length,true);lv.setUint16(28,0,true);
  local.set(name,30);
  parts.push(local,data);
  const cen=new Uint8Array(46+name.length),cv=new DataView(cen.buffer);
  cv.setUint32(0,0x02014b50,true);cv.setUint16(4,20,true);cv.setUint16(6,20,true);cv.setUint16(8,0x0800,true);cv.setUint16(10,0,true);
  cv.setUint16(12,time,true);cv.setUint16(14,date,true);cv.setUint32(16,crc,true);
  cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);
  cv.setUint32(42,offset,true);cen.set(name,46);
  central.push(cen);
  offset+=local.length+data.length;
 }
 const cdStart=offset;
 let cdSize=0;
 for(const c of central){parts.push(c);cdSize+=c.length;}
 const eocd=new Uint8Array(22),ev=new DataView(eocd.buffer);
 ev.setUint32(0,0x06054b50,true);ev.setUint16(8,files.length,true);ev.setUint16(10,files.length,true);
 ev.setUint32(12,cdSize,true);ev.setUint32(16,cdStart,true);
 parts.push(eocd);
 return new Blob(parts,{type:'application/zip'});
}
export function packMeta(data,unitId){
 const units=unitId?data.units.filter(u=>u.id===unitId):data.units;
 const ids=new Set(units.map(u=>u.id));
 const items=data.items.filter(x=>ids.has(x.unit)).map(x=>({id:x.id,unit:x.unit,type:x.type,text:x.text,ar:x.ar,emoji:x.emoji,title:x.title}));
 return {format:PACK_FORMAT,version:PACK_VERSION,createdAt:new Date().toISOString(),app:'Little English',units,items};
}
export function validatePack(raw){
 if(!raw||raw.format!==PACK_FORMAT)throw Error('الملف ليس حزمة دروس من Little English.');
 if(raw.version!==PACK_VERSION)throw Error('إصدار الحزمة غير مدعوم.');
 if(!Array.isArray(raw.units)||!Array.isArray(raw.items)||!raw.units.length)throw Error('الحزمة فارغة أو تالفة.');
 for(const u of raw.units)if(!safeId(u.id)||!safeStr(u.name,200))throw Error('بيانات وحدة داخل الحزمة غير صالحة.');
 const ids=new Set(raw.units.map(u=>u.id));
 for(const x of raw.items)if(!safeId(x.id)||!ids.has(x.unit)||!['words','sentences','reading','grammar'].includes(x.type)||!safeStr(x.text,20000)||!x.text.trim())throw Error('عنصر داخل الحزمة غير صالح.');
 return raw;
}
// Merge a pack into the current data: never deletes, never overwrites progress, skips duplicates.
export function mergePack(d,pack){
 const report={unitsAdded:0,unitsExisting:0,itemsAdded:0,itemsSkipped:0};
 const unitIds=new Set(d.units.map(u=>u.id));
 for(const u of pack.units){
  if(unitIds.has(u.id)){report.unitsExisting++;continue;}
  d.units.push({id:u.id,name:u.name});unitIds.add(u.id);report.unitsAdded++;
 }
 const seen=new Set(d.items.map(x=>norm(x.text)+'|'+x.type+'|'+x.unit));
 const idSet=new Set(d.items.map(x=>x.id));
 for(const x of pack.items){
  const key=norm(x.text)+'|'+x.type+'|'+x.unit;
  if(seen.has(key)||idSet.has(x.id)){report.itemsSkipped++;continue;}
  d.items.push({id:x.id,unit:x.unit,type:x.type,text:x.text,ar:x.ar??'',emoji:x.emoji??'',title:x.title??''});
  seen.add(key);idSet.add(x.id);report.itemsAdded++;
 }
 return report;
}

// ---------- adaptive learning (V0.7) ----------
export function dayKey(now = Date.now()) { return new Date(now).toISOString().slice(0, 10); }
function dayBucket(d, key) { d.daily ??= {}; return (d.daily[key] ??= { m: 0, a: 0, c: 0 }); }

// One answered question: progress, the daily log and the error bank in a single place.
export function recordAnswer(d, { itemId, skill, ok, ms = 0, given = '', expected = '', at = Date.now() } = {}) {
  if (!SKILLS.includes(skill)) return null;
  const q = record(d, itemId, skill, ok, at);
  if (!q) return null;
  if (Number.isFinite(ms) && ms > 0) q.ms = Math.round((q.ms ? (q.ms * (q.attempts - 1) + ms) : ms) / q.attempts);
  const day = dayBucket(d, dayKey(at));
  day.a++;
  if (ok) day.c++;
  d.errors ??= [];
  const key = e => e.itemId === itemId && e.skill === skill;
  d.errors = d.errors.filter(e => !key(e));
  if (!ok) d.errors.unshift({ itemId, skill, at, given: String(given).slice(0, 200), expected: String(expected).slice(0, 200) });
  if (d.errors.length > 500) d.errors.length = 500;
  return q;
}
export function addMinutes(d, seconds, at = Date.now()) {
  if (!Number.isFinite(seconds) || seconds <= 0) return 0;
  const day = dayBucket(d, dayKey(at));
  const add = Math.max(0, Math.round(seconds / 60));
  day.m = Math.min(1440, day.m + add);
  return day.m;
}
// 'new' -> never answered; 'learning' -> answered but not settled;
// 'review' -> due today; 'mastered' -> three correct in a row and not due; 'fading' -> was mastered, slipped.
export function masteryOf(d, itemId, skill, now = Date.now()) {
  const q = d.progress?.[itemId]?.[skill];
  if (!q || !q.attempts) return 'new';
  if (q.streak >= 3 && q.due > now) return 'mastered';
  if (q.due <= now) return 'review';
  if ((q.lapses || 0) > 0 && q.streak < 2) return 'fading';
  return 'learning';
}
export function itemMastery(d, itemId, now = Date.now()) {
  const states = SKILLS.map(s => masteryOf(d, itemId, s, now));
  if (states.every(s => s === 'mastered')) return 'mastered';
  if (states.every(s => s === 'new')) return 'new';
  if (states.includes('fading')) return 'fading';
  if (states.includes('review')) return 'review';
  return 'learning';
}
export function masteryCounts(d, now = Date.now()) {
  const out = { new: 0, learning: 0, review: 0, mastered: 0, fading: 0 };
  for (const x of d.items) if (x.type === 'words') out[itemMastery(d, x.id, now)]++;
  return out;
}
const MODE_FOR_SKILL = { meaning: 'meaning', listening: 'listen', spelling: 'spell', writing: 'dictation' };
function canAsk(item, mode, pool) {
  if (mode === 'meaning') return !!item.ar && choices(item, pool, 'meaning').length >= 2;
  if (mode === 'listen') return choices(item, pool, 'listen').length >= 2;
  if (mode === 'spell') return /^[A-Za-z]{2,24}$/.test(item.text);
  return /^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/.test(item.text);
}
export function nextSkill(d, itemId, now = Date.now()) {
  const order = [...SKILLS].sort((a, b) => {
    const qa = d.progress?.[itemId]?.[a], qb = d.progress?.[itemId]?.[b];
    if (!qa) return -1;
    if (!qb) return 1;
    return qa.due - qb.due;
  });
  return order.find(s => masteryOf(d, itemId, s, now) !== 'mastered') || order[0];
}
// A session the parent sized: review first, then new words, then the weakest skills.
export function dailyPlan(d, minutes = 10, now = Date.now(), rng = Math.random) {
  const pool = d.items.filter(x => x.type === 'words' && (d.settings.unit === 'all' || x.unit === d.settings.unit));
  const perQuestion = 25;
  const target = Math.max(4, Math.min(40, Math.round((minutes * 60) / perQuestion)));
  const due = [], fresh = [], weak = [];
  for (const x of pool) {
    const states = SKILLS.map(s => masteryOf(d, x.id, s, now));
    if (states.every(s => s === 'new')) { fresh.push(x); continue; }
    if (states.some(s => s === 'review' || s === 'fading')) due.push(x);
    else weak.push(x);
  }
  const byWeakness = (a, b) => {
    const score = x => SKILLS.reduce((sum, s) => { const q = d.progress?.[x.id]?.[s]; return sum + (q ? (q.attempts - q.correct) / Math.max(1, q.attempts) : 1); }, 0);
    return score(b) - score(a);
  };
  due.sort(byWeakness); weak.sort(byWeakness);
  const ordered = [...due, ...fresh, ...weak];
  const seen = new Set();
  const steps = [];
  for (const x of ordered) {
    if (steps.length >= target) break;
    if (seen.has(x.id)) continue;
    const skill = nextSkill(d, x.id, now);
    const modes = [MODE_FOR_SKILL[skill], ...Object.values(MODE_FOR_SKILL)];
    const mode = modes.find(m => canAsk(x, m, pool));
    if (!mode) continue;
    seen.add(x.id);
    steps.push({ id: x.id, mode, skill: MODE_FOR_SKILL[skill] === mode ? skill : SKILLS.find(s => MODE_FOR_SKILL[s] === mode) });
  }
  return { steps, seconds: steps.length * perQuestion, target, minutes };
}
export function dashboardStats(d, now = Date.now()) {
  const today = dayKey(now), weekAgo = dayKey(now - 6 * 86400000);
  const days = Object.entries(d.daily || {}).filter(([k]) => k >= weekAgo);
  const minutesToday = d.daily?.[today]?.m || 0;
  const minutesWeek = days.reduce((s, [, v]) => s + v.m, 0);
  const answersWeek = days.reduce((s, [, v]) => s + v.a, 0);
  const correctWeek = days.reduce((s, [, v]) => s + v.c, 0);
  const skills = {};
  for (const s of SKILLS) {
    let attempts = 0, correct = 0;
    for (const x of d.items) { const q = d.progress?.[x.id]?.[s]; if (q) { attempts += q.attempts; correct += q.correct; } }
    skills[s] = { attempts, correct, accuracy: attempts ? Math.round((correct / attempts) * 100) : null };
  }
  const attempted = SKILLS.filter(s => skills[s].attempts >= 3);
  const weakest = attempted.sort((a, b) => skills[a].accuracy - skills[b].accuracy)[0] || null;
  const counts = masteryCounts(d, now);
  const dueNow = d.items.filter(x => x.type === 'words' && isDue(d, x.id, now)).length;
  const mistakes = {};
  for (const e of d.errors || []) mistakes[e.itemId] = (mistakes[e.itemId] || 0) + 1;
  const topMistakes = Object.entries(mistakes).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([itemId, count]) => {
    const item = d.items.find(x => x.id === itemId);
    return item ? { id: itemId, text: item.text, count } : null;
  }).filter(Boolean);
  return { minutesToday, minutesWeek, answersWeek, correctWeek, accuracyWeek: answersWeek ? Math.round((correctWeek / answersWeek) * 100) : null, skills, weakest, counts, dueNow, topMistakes, errorCount: (d.errors || []).length };
}
export function examPlan(d, now = Date.now()) {
  const date = d.settings?.examDate;
  if (!date) return null;
  const target = Date.parse(date + 'T00:00:00');
  if (!Number.isFinite(target)) return null;
  const today = Date.parse(dayKey(now) + 'T00:00:00');
  const days = Math.max(0, Math.round((target - today) / 86400000));
  const unit = d.settings.examUnits || 'all';
  const items = d.items.filter(x => x.type === 'words' && (unit === 'all' || x.unit === unit));
  const mastered = items.filter(x => itemMastery(d, x.id, now) === 'mastered').length;
  const remaining = items.length - mastered;
  const perDay = days > 0 ? Math.ceil(remaining / days) : remaining;
  const todayItems = items.filter(x => itemMastery(d, x.id, now) !== 'mastered').slice(0, Math.max(1, perDay)).map(x => x.text);
  return { date, days, total: items.length, mastered, remaining, perDay, todayItems };
}

// ---------- labs (V0.8) ----------
// Reference material for the phonics lab. The app never synthesises phonemes: it shows the sound
// in slashes and plays a real example word, because a speech engine reading "/ʃ/" is not a lesson.
export const phonics = {
  shortVowels: [
    { label: 'a', ipa: '/æ/', word: 'cat' }, { label: 'e', ipa: '/e/', word: 'bed' },
    { label: 'i', ipa: '/ɪ/', word: 'sit' }, { label: 'o', ipa: '/ɒ/', word: 'hot' },
    { label: 'u', ipa: '/ʌ/', word: 'cup' },
  ],
  longVowels: [
    { label: 'a_e', ipa: '/eɪ/', word: 'cake' }, { label: 'e_e', ipa: '/iː/', word: 'these' },
    { label: 'i_e', ipa: '/aɪ/', word: 'bike' }, { label: 'o_e', ipa: '/əʊ/', word: 'home' },
    { label: 'u_e', ipa: '/juː/', word: 'cube' },
  ],
  digraphs: [
    { label: 'sh', ipa: '/ʃ/', word: 'ship' }, { label: 'ch', ipa: '/tʃ/', word: 'chair' },
    { label: 'th', ipa: '/θ/', word: 'think' }, { label: 'th', ipa: '/ð/', word: 'this' },
    { label: 'ph', ipa: '/f/', word: 'phone' }, { label: 'wh', ipa: '/w/', word: 'when' },
    { label: 'ck', ipa: '/k/', word: 'duck' }, { label: 'ng', ipa: '/ŋ/', word: 'ring' },
  ],
  blends: [
    { label: 'bl', ipa: '', word: 'black' }, { label: 'br', ipa: '', word: 'bread' },
    { label: 'cl', ipa: '', word: 'clock' }, { label: 'cr', ipa: '', word: 'cry' },
    { label: 'dr', ipa: '', word: 'drum' }, { label: 'fl', ipa: '', word: 'flag' },
    { label: 'fr', ipa: '', word: 'frog' }, { label: 'gl', ipa: '', word: 'glass' },
    { label: 'gr', ipa: '', word: 'green' }, { label: 'pl', ipa: '', word: 'plane' },
    { label: 'sk', ipa: '', word: 'skip' }, { label: 'sl', ipa: '', word: 'sleep' },
    { label: 'sm', ipa: '', word: 'smile' }, { label: 'sn', ipa: '', word: 'snake' },
    { label: 'sp', ipa: '', word: 'spoon' }, { label: 'st', ipa: '', word: 'star' },
    { label: 'sw', ipa: '', word: 'swim' }, { label: 'tr', ipa: '', word: 'tree' },
  ],
  silent: [
    { label: 'kn', ipa: '/n/', word: 'knee', silent: 'k' }, { label: 'wr', ipa: '/r/', word: 'write', silent: 'w' },
    { label: 'mb', ipa: '/m/', word: 'lamb', silent: 'b' }, { label: 'gh', ipa: '', word: 'night', silent: 'gh' },
    { label: 'gn', ipa: '/n/', word: 'sign', silent: 'g' }, { label: 'lf', ipa: '/f/', word: 'half', silent: 'l' },
  ],
  magicE: [
    { label: 'cap → cape', word: 'cape' }, { label: 'kit → kite', word: 'kite' },
    { label: 'hop → hope', word: 'hope' }, { label: 'cub → cube', word: 'cube' },
    { label: 'mad → made', word: 'made' },
  ],
  families: [
    { label: '-at', words: ['cat', 'bat', 'hat', 'mat'] }, { label: '-an', words: ['can', 'fan', 'man', 'pan'] },
    { label: '-ig', words: ['big', 'dig', 'pig', 'wig'] }, { label: '-op', words: ['hop', 'mop', 'top', 'stop'] },
    { label: '-ug', words: ['bug', 'hug', 'mug', 'rug'] }, { label: '-ed', words: ['bed', 'red', 'led', 'fed'] },
  ],
  syllables: [
    { word: 'cat', parts: ['cat'] }, { word: 'table', parts: ['ta', 'ble'] },
    { word: 'elephant', parts: ['el', 'e', 'phant'] }, { word: 'computer', parts: ['com', 'pu', 'ter'] },
    { word: 'butterfly', parts: ['but', 'ter', 'fly'] },
  ],
  rhymes: [['cat', 'hat'], ['dog', 'log'], ['sun', 'fun'], ['cake', 'lake'], ['tree', 'three'], ['star', 'car'], ['ball', 'wall'], ['night', 'light']],
};
// Pairs that differ by one sound: the listening lab asks the child to hear the difference.
export const minimalPairs = [
  ['ship', 'sheep'], ['bit', 'beat'], ['cat', 'cut'], ['pen', 'pan'], ['sit', 'seat'],
  ['full', 'fool'], ['live', 'leave'], ['bat', 'bet'], ['hot', 'hat'], ['walk', 'work'],
  ['thin', 'sin'], ['chip', 'ship'], ['mat', 'met'], ['cap', 'cup'], ['sock', 'suck'],
];
export function shufflePairs(rng = Math.random) { return shuffle(minimalPairs, rng); }
export function qsToText(qs) {
  return (qs || []).map(q => [q.q, ...q.options.map((o, i) => (i === q.a ? '*' : '') + o)].join(' | ')).join('\n');
}
export function textToQs(text) {
  const out = [];
  for (const line of String(text || '').split(/\r?\n/)) {
    const cells = line.split('|').map(c => c.trim()).filter(Boolean);
    if (cells.length < 3) continue;
    const q = cells[0], options = cells.slice(1, 5);
    let a = options.findIndex(o => o.startsWith('*'));
    const clean = options.map(o => o.replace(/^\*\s*/, ''));
    if (a < 0) a = 0;
    out.push({ q, options: clean, a });
  }
  return out;
}
export function readingQuestions(item) {
  if (!item || !Array.isArray(item.qs)) return [];
  return item.qs.filter(q => q && safeStr(q.q, 300) && String(q.q).trim() && Array.isArray(q.options) && q.options.length >= 2 && Number.isInteger(q.a) && q.a >= 0 && q.a < q.options.length);
}

// ---------- question bank and exams (V0.9) ----------
// Every question is built from the parent's own content. Nothing is generated by a model and no
// question is invented: if the content cannot support a type, that type is skipped.
export const QUESTION_TYPES = ['meaning', 'english', 'truefalse', 'fill', 'reorder', 'listen', 'dictation', 'comprehension'];
export const QUESTION_LABELS = {
  meaning: 'اختر المعنى', english: 'اختر الكلمة الإنجليزية', truefalse: 'صح أم خطأ',
  fill: 'أكمل الفراغ', reorder: 'رتّب الجملة', listen: 'اسمع واختر', dictation: 'اسمع واكتب', comprehension: 'فهم القطعة',
};
function pickOthers(list, target, n, rng) {
  return shuffle(list.filter(x => x !== target), rng).slice(0, n);
}
export function buildQuestions(d, { count = 10, difficulty = 'all', types = QUESTION_TYPES, units = 'all', rng = Math.random } = {}) {
  const inScope = x => units === 'all' || x.unit === units;
  const words = d.items.filter(x => x.type === 'words' && inScope(x));
  const sentences = d.items.filter(x => x.type === 'sentences' && inScope(x));
  const readings = d.items.filter(x => x.type === 'reading' && inScope(x));
  const meanings = words.filter(w => w.ar);
  const order = x => {
    const m = itemMastery(d, x.id);
    if (difficulty === 'easy') return m === 'new' ? 0 : m === 'learning' ? 1 : 2;
    if (difficulty === 'hard') return m === 'review' || m === 'fading' ? 0 : 1;
    return 0;
  };
  const pool = words.map((x, i) => ({ x, k: order(x) * 1000 + i })).sort((a, b) => a.k - b.k).map(o => o.x);
  const out = [];
  const used = new Set();
  const want = t => types.includes(t);
  const push = q => { if (q && !out.some(o => o.key === q.key)) { out.push(q); } };
  for (const w of pool) {
    if (out.length >= count * 3) break;
    if (used.has(w.id)) continue;
    used.add(w.id);
    if (want('meaning') && meanings.length >= 3 && w.ar) {
      const options = shuffle([w.ar, ...pickOthers(meanings.map(m => m.ar), w.ar, 3, rng)], rng);
      push({ key: 'meaning:' + w.id, type: 'meaning', itemId: w.id, prompt: w.text, options, answer: w.ar, skill: 'meaning', explain: `${w.text} = ${w.ar}` });
    }
    if (want('english') && meanings.length >= 3 && w.ar) {
      const options = shuffle([w.text, ...pickOthers(words.map(m => m.text), w.text, 3, rng)], rng);
      push({ key: 'english:' + w.id, type: 'english', itemId: w.id, prompt: w.ar, options, answer: w.text, skill: 'meaning', explain: `${w.ar} = ${w.text}` });
    }
    if (want('truefalse') && w.ar) {
      const wrong = pickOthers(meanings.map(m => m.ar), w.ar, 1, rng)[0];
      const isTrue = rng() < 0.5 || !wrong;
      const shown = isTrue ? w.ar : wrong;
      push({ key: 'tf:' + w.id, type: 'truefalse', itemId: w.id, prompt: `${w.text} = ${shown}`, options: ['صح', 'خطأ'], answer: isTrue ? 'صح' : 'خطأ', skill: 'meaning', explain: `${w.text} = ${w.ar}` });
    }
    if (want('listen') && words.length >= 3) {
      const options = shuffle([w.text, ...pickOthers(words.map(m => m.text), w.text, 3, rng)], rng);
      push({ key: 'listen:' + w.id, type: 'listen', itemId: w.id, prompt: '', options, answer: w.text, skill: 'listening', explain: w.text });
    }
    if (want('dictation') && /^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/.test(w.text)) {
      push({ key: 'dict:' + w.id, type: 'dictation', itemId: w.id, prompt: '', answer: w.text, skill: 'writing', explain: w.text });
    }
  }
  if (want('fill') && sentences.length && words.length >= 3) {
    for (const s of shuffle(sentences, rng)) {
      const parts = String(s.text).match(/[A-Za-z']+/g) || [];
      const target = parts.filter(w => w.length > 2).sort((a, b) => b.length - a.length)[0];
      if (!target) continue;
      const options = shuffle([target, ...pickOthers(words.map(w => w.text), target, 3, rng).filter(w => w.toLowerCase() !== target.toLowerCase())], rng).slice(0, 4);
      if (options.length < 3) continue;
      const blanked = String(s.text).replace(new RegExp('\\b' + target + '\\b'), '____');
      push({ key: 'fill:' + s.id, type: 'fill', itemId: s.id, prompt: blanked, options, answer: target, skill: 'meaning', explain: s.text });
    }
  }
  if (want('reorder')) {
    for (const s of shuffle([...sentences, ...d.items.filter(x => x.type === 'grammar' && inScope(x))], rng)) {
      const words = String(s.text).match(/[A-Za-z']+/g) || [];
      if (words.length < 3) continue;
      push({ key: 'reorder:' + s.id, type: 'reorder', itemId: s.id, prompt: s.text, words, answer: words.join(' '), skill: 'writing', explain: s.text });
    }
  }
  if (want('comprehension')) {
    for (const r of readings) {
      for (const [qi, q] of readingQuestions(r).entries()) {
        push({ key: 'comp:' + r.id + ':' + qi, type: 'comprehension', itemId: r.id, prompt: q.q, options: q.options, answer: q.options[q.a], skill: 'meaning', explain: q.options[q.a] });
      }
    }
  }
  // Round-robin across question types so an exam never becomes twelve copies of one exercise.
  const byType = new Map();
  for (const q of out) {
    if (!byType.has(q.type)) byType.set(q.type, []);
    byType.get(q.type).push(q);
  }
  const picked = [];
  const buckets = [...byType.values()];
  while (picked.length < count && buckets.some(b => b.length)) {
    for (const b of buckets) {
      if (picked.length >= count) break;
      const next = b.shift();
      if (next) picked.push(next);
    }
  }
  return picked;
}
export function scoreExam(questions, answers) {
  let correct = 0;
  const detail = questions.map((q, i) => {
    const given = answers[i];
    const ok = given !== undefined && norm(given) === norm(q.answer);
    if (ok) correct++;
    return { q, given, ok };
  });
  return { correct, total: questions.length, percent: questions.length ? Math.round((correct / questions.length) * 100) : 0, detail };
}

// ---------- printable pages (V0.9) ----------
// Plain A4 HTML with no scripts and no external files: the browser prints it, the app is untouched.
const PRINT_CSS = `@page{size:A4;margin:14mm}
*{box-sizing:border-box}
html,body{margin:0;padding:0}
body{font-family:"Segoe UI",Tahoma,Arial,sans-serif;color:#000;background:#fff;font-size:12pt;line-height:1.5;
 width:210mm;max-width:100%;margin:0 auto;padding:14mm}
h1{font-size:20pt;margin:0 0 4mm}
h2{font-size:14pt;margin:6mm 0 2mm}
.meta{font-size:9pt;color:#333;margin-bottom:6mm}
.q{display:flex;align-items:flex-start;gap:3mm;width:100%;margin:0 0 4mm;page-break-inside:avoid}
.q .num{flex:0 0 8mm;font-weight:700}
.q .body{flex:1 1 auto;min-width:0}
.opts{display:flex;gap:9mm;flex-wrap:wrap;margin-top:1.5mm;justify-content:flex-start}
.opts>span{border:1px solid #000;border-radius:3mm;padding:1mm 3mm;min-width:20mm;text-align:center}
.words{text-align:right;margin:3.5mm 0 1mm}
.words span{direction:ltr;display:inline-block}
table{width:100%;border-collapse:collapse;font-size:11pt}
th,td{border:1px solid #000;padding:1.5mm 2mm;text-align:right}
.ltr th,.ltr td{text-align:left}
.ltr{direction:ltr;text-align:left}
.cards{display:grid;grid-template-columns:1fr 1fr;gap:4mm}
.card{border:1px dashed #000;border-radius:3mm;padding:3mm;height:38mm;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center}
.card b{font-size:16pt}
.card small{font-size:10pt}
.key{margin-top:6mm;page-break-before:always}
.answer{font-size:11pt}
.note{font-size:9pt;color:#333;margin-top:6mm}
@media screen{html{background:#e6e6e6}body{margin:8mm auto;box-shadow:0 0 0 1px #bbb}}
@media print{body{width:auto;padding:0;margin:0}}`;

// Latin text inside an Arabic page must be isolated, or a trailing full stop jumps to the front.
export function bidi(text) {
  const t = String(text ?? '');
  if (/[\u0600-\u06FF]/.test(t) || !/[A-Za-z]/.test(t)) return esc(t);
  return '<span dir="ltr" style="display:inline-block">' + esc(t) + '</span>';
}
export function printHTML(kind, d, opts = {}) {
  const title = { exam: 'امتحان', worksheet: 'ورقة عمل', notebook: 'كراسة كلمات', flashcards: 'كروت كلمات', report: 'تقرير الطفل' }[kind] || 'ورقة';
  const name = d.settings?.name || '';
  const date = dayKey();
  const esc2 = esc;
  const head = (extra = '') => `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc2(title)} — Little English</title><style>${PRINT_CSS}</style></head><body><h1>${esc2(title)} — Little English</h1><p class="meta">${name ? 'الاسم: ' + esc2(name) + ' · ' : ''}التاريخ: ${date}${extra}</p>`;
  const foot = `<p class="note">Little English — ورقة مولّدة من محتوى الأسرة. تُطبع بالأبيض والأسود.</p></body></html>`;
  if (kind === 'exam' || kind === 'worksheet') {
    const qs = opts.questions || buildQuestions(d, { count: opts.count || 10, difficulty: opts.difficulty || 'all', types: opts.types || QUESTION_TYPES, units: opts.units || 'all' });
    if (!qs.length) return head() + '<p>لا يوجد محتوى كافٍ لبناء هذه الورقة. أضف كلمات وجملًا أولًا.</p>' + foot;
    const body = qs.map((q, i) => {
      const prompt = q.type === 'listen' || q.type === 'dictation' ? '(يُقرأ للطفل)' : q.type === 'reorder' ? 'رتّب الكلمات لتكوين جملة' : bidi(q.prompt);
      const options = q.options ? `<div class="opts">${q.options.map(o => `<span>${bidi(o)}</span>`).join('')}</div>` : (q.type === 'reorder' ? `<p class="words"><span>${esc2(shuffle(q.words).join(' / '))}</span></p><p class="answer">..............................................</p>` : '<p class="answer">..............................................</p>');
      return `<div class="q"><span class="num">${i + 1}.</span><span class="body">${prompt}${options}</span></div>`;
    }).join('');
    const key = qs.map((q, i) => `<div class="q"><span class="num">${i + 1}.</span><span class="body">${bidi(q.answer)}${q.explain && q.explain !== q.answer ? ` <span class="answer">— ${bidi(q.explain)}</span>` : ''}</span></div>`).join('');
    return head() + `<h2>الأسئلة</h2>${body}<div class="key"><h2>نموذج الإجابة</h2>${key}</div>` + foot;
  }
  if (kind === 'notebook') {
    const unit = opts.units && opts.units !== 'all' ? opts.units : 'all';
    const words = d.items.filter(x => x.type === 'words' && (unit === 'all' || x.unit === unit));
    if (!words.length) return head() + '<p>لا توجد كلمات في هذا الاختيار.</p>' + foot;
    const rows = words.map(w => `<tr><td class="ltr"><b>${esc2(w.text)}</b></td><td>${esc2(w.ar || '')}</td><td>${esc2(w.emoji || '')}</td><td></td><td></td></tr>`).join('');
    return head() + `<table class="ltr"><thead><tr><th>English</th><th>المعنى</th><th>رمز</th><th>أكتبها مرة</th><th>أكتبها مرة</th></tr></thead><tbody>${rows}</tbody></table>` + foot;
  }
  if (kind === 'flashcards') {
    const unit = opts.units && opts.units !== 'all' ? opts.units : 'all';
    const words = d.items.filter(x => x.type === 'words' && (unit === 'all' || x.unit === unit));
    if (!words.length) return head() + '<p>لا توجد كلمات في هذا الاختيار.</p>' + foot;
    return head(' · اقطع على الخطوط') + `<div class="cards">${words.map(w => `<div class="card"><b class="ltr">${esc2(w.text)}</b><small>${esc2(w.ar || '')} ${esc2(w.emoji || '')}</small></div>`).join('')}</div>` + foot;
  }
  if (kind === 'report') {
    const st = dashboardStats(d), ex = examPlan(d);
    const skillRows = SKILLS.map(k => `<tr><td>${esc2({ meaning: 'المعنى', listening: 'الاستماع', spelling: 'التهجئة', writing: 'الكتابة' }[k])}</td><td>${st.skills[k].attempts ? `${st.skills[k].correct} / ${st.skills[k].attempts}` : '—'}</td><td>${st.skills[k].accuracy === null ? '—' : st.skills[k].accuracy + '%'}</td></tr>`).join('');
    const mistakes = st.topMistakes.length ? st.topMistakes.map(m => `<li class="ltr">${esc2(m.text)} — ${m.count}</li>`).join('') : '<li>لا أخطاء مسجلة</li>';
    return head() + `<h2>ملخص</h2><table><tbody><tr><td>النجوم</td><td>${d.stars}</td></tr><tr><td>دقائق هذا الأسبوع</td><td>${st.minutesWeek}</td></tr><tr><td>دقة الأسبوع</td><td>${st.accuracyWeek === null ? '—' : st.accuracyWeek + '%'}</td></tr><tr><td>كلمات متقنة</td><td>${st.counts.mastered}</td></tr><tr><td>كلمات تحتاج مراجعة</td><td>${st.counts.review + st.counts.fading}</td></tr><tr><td>جديدة</td><td>${st.counts.new}</td></tr></tbody></table><h2>المهارات</h2><table><thead><tr><th>المهارة</th><th>الصحيح</th><th>الدقة</th></tr></thead><tbody>${skillRows}</tbody></table><h2>أكثر الأخطاء</h2><ul>${mistakes}</ul>${ex ? `<h2>خطة الامتحان</h2><p>باقي ${ex.days} يوم · المطلوب ${ex.total} كلمة · المتقن ${ex.mastered} · الهدف اليومي ${ex.perDay}</p>` : ''}` + foot;
  }
  return head() + '<p>نوع الورقة غير معروف.</p>' + foot;
}

// ---------- book import (V1.1) ----------
// A parent pastes a book's text (or opens a .txt/.docx/text-based .pdf) and gets words and
// sentences back, de-duplicated and ordered from easiest to hardest. Nothing here saves
// anything: the parent reviews and edits the list in the parent panel, and the app only writes
// the items they keep. Pure functions plus TextDecoder/DecompressionStream, so the same code
// runs in the browser and in the Node tests.

// A small frequency list (the most common English words). Used only to sort by difficulty:
// a short, frequent word is easier than a long, rare one. It is not a dictionary.
const FREQUENT = new Set(`a about after again all also am an and any are as ask at back be because been before big book boy but by call can car cat come could day did do dog down each eat find first for friend from get girl give go good had has have he help her here him his home house how i if in into is it its just know like little look love make man many me milk more most mother my name new no not now of on one only or other our out over play please put read red run said same say school see she should so some song sun take than that the their them then there these they thing think this to too tree two up us use very want was water way we well were what when where which who why will with woman word work would write yes you your`.split(/\s+/));

export function syllables(word){
 const w=String(word??'').toLowerCase().replace(/[^a-z]/g,'');
 if(!w)return 0;
 if(w.length<=3)return 1;
 const trimmed=w.replace(/(?:[^laeiouy]es|[^laeiouy]e)$/,'').replace(/ed$/,'');
 const groups=trimmed.match(/[aeiouy]{1,2}/g);
 return Math.max(1,groups?groups.length:1);
}

// Rough difficulty of one word: length + syllables + a penalty for words outside the frequent
// list, with a small discount for very short words. Lower is easier. Only used for ordering.
export function wordDifficulty(word){
 const key=String(word??'').toLowerCase().replace(/[^a-z' -]/g,'');
 const letters=key.replace(/[^a-z]/g,'');
 if(!letters)return 0;
 const syl=syllables(letters);
 let score=letters.length*0.7+syl*1.5+(FREQUENT.has(letters)?0:3.5);
 if(letters.length<=3)score-=1.2;
 if(letters.length>=9)score+=1;
 return Math.round(score*100)/100;
}

const ABBREVIATIONS=/^(mr|mrs|ms|dr|prof|st|sr|jr|vs|etc|e\.g|i\.e|no|fig|mt|ave|rd|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)$/i;

// Split a text into sentences, keeping "Mr.", "Dr.", initials and decimals together, and
// treating every line break as a boundary (book lines and headings are usually one idea each).
export function bookSentences(text){
 const src=String(text??'').replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ');
 const out=[];
 for(const raw of src.split('\n')){
  const line=raw.trim();
  if(!line)continue;
  let start=0;
  for(let i=0;i<line.length;i++){
   const c=line[i];
   if(c!=='.'&&c!=='!'&&c!=='?'&&c!=='…')continue;
   let j=i;
   while(j+1<line.length&&'.!?…"\'”’)'.includes(line[j+1]))j++;
   const rest=line.slice(j+1);
   if(rest&&!/^\s/.test(rest)){i=j;continue;}           // "3.5" or "a.m." style: not a boundary
   const before=line.slice(start,j+1);
   const last=(before.match(/([A-Za-z.]+)\.?$/)||['',''])[1];
   if(c==='.'&&(ABBREVIATIONS.test(last.replace(/\.$/,''))||/^[A-Z]$/.test(last.replace(/\.$/,'')))){i=j;continue;}
   out.push(before.trim());
   start=j+1;i=j;
  }
  const tail=line.slice(start).trim();
  if(tail)out.push(tail);
 }
 return out.filter(s=>/[A-Za-z]/.test(s));
}

const wordKey=w=>String(w??'').toLowerCase().replace(/^[-'’]+|[-'’]+$/g,'').replace(/\s+/g,' ').trim();
const sentenceKey=s=>norm(s).replace(/[.!?…"'\u2019\u201d]+$/,'').replace(/\s+/g,' ').trim();

// Every distinct word in the text, with how often it appears and the form to show.
// A word only ever seen at the start of a sentence is shown in lower case ("The" -> "the");
// a word that is capitalised in the middle of a sentence is kept as written ("Smith").
export function bookWords(text){
 const src=String(text??'');
 const map=new Map();
 for(const m of src.matchAll(/[A-Za-z][A-Za-z'’-]*/g)){
  const raw=m[0].replace(/^[-'’]+|[-'’]+$/g,'');
  const key=wordKey(raw);
  if(!key||key.length>32)continue;
  if(key.length===1&&key!=='a'&&key!=='i')continue;
  if(ABBREVIATIONS.test(key))continue;
  const before=src.slice(0,m.index).replace(/\s+$/,'');
  const midSentence=before!==''&&!/[.!?…\n"'“‘(\[-]$/.test(before);
  const lower=raw[0]===raw[0].toLowerCase();
  const cur=map.get(key);
  if(cur){cur.count++;if(lower)cur.lower=true;if(midSentence&&!lower)cur.midCap=true;}
  else map.set(key,{key,count:1,lower,midCap:midSentence&&!lower,form:raw});
 }
 return [...map.values()].map(x=>({text:x.key==='i'?'I':(x.lower||!x.midCap?x.key:x.form),key:x.key,count:x.count}));
}

// The whole job: words and sentences, de-duplicated, ordered easiest first, capped.
// stats carries what the parent is shown (how much was read, how much was skipped and why).
export function analyzeBook(text,{maxWords=200,maxSentences=60}={}){
 const src=String(text??'').replace(/\r\n?/g,'\n');
 const arabic=(src.match(/[\u0600-\u06FF]/g)||[]).length;
 const latin=(src.match(/[A-Za-z]/g)||[]).length;
 const looksEnglish=latin>=20&&latin>=arabic;
 const stats={chars:src.length,latin,arabic,looksEnglish,uniqueWords:0,words:0,wordsDropped:0,sentencesFound:0,sentences:0,sentencesSkipped:0};
 if(!looksEnglish)return {words:[],sentences:[],stats};

 const all=bookWords(src);
 stats.uniqueWords=all.length;
 const words=all
  .map(w=>{const [ar,emoji]=Object.hasOwn(dictionary,w.key)?dictionary[w.key]:['',''];return {text:w.text,key:w.key,count:w.count,ar:ar??'',emoji:emoji??'',score:wordDifficulty(w.key)};})
  .sort((a,b)=>a.score-b.score||a.key.localeCompare(b.key));
 stats.words=Math.min(words.length,maxWords);
 stats.wordsDropped=Math.max(0,words.length-stats.words);

 const seen=new Set();
 const sentences=[];
 for(const s of bookSentences(src)){
  const key=sentenceKey(s);
  if(!key||seen.has(key))continue;
  const tokens=s.match(/[A-Za-z][A-Za-z'’-]*/g)||[];
  if(tokens.length<2||tokens.length>30)continue;
  seen.add(key);
  const avg=tokens.reduce((sum,t)=>sum+wordDifficulty(t),0)/tokens.length;
  sentences.push({text:s.trim(),key,words:tokens.length,score:Math.round((tokens.length+avg)*100)/100});
 }
 stats.sentencesFound=sentences.length;
 sentences.sort((a,b)=>a.score-b.score||a.text.length-b.text.length);
 stats.sentences=Math.min(sentences.length,maxSentences);
 stats.sentencesSkipped=Math.max(0,sentences.length-stats.sentences);
 return {words:words.slice(0,maxWords),sentences:sentences.slice(0,maxSentences),stats};
}

const ENTITIES={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&nbsp;':' '};
function decodeEntities(s){
 return String(s).replace(/&[a-z]+;|&#\d+;|&#x[0-9a-f]+;/gi,e=>{
  if(ENTITIES[e.toLowerCase()])return ENTITIES[e.toLowerCase()];
  const dec=/^&#(\d+);$/.exec(e),hex=/^&#x([0-9a-f]+);$/i.exec(e);
  const code=dec?Number(dec[1]):hex?parseInt(hex[1],16):NaN;
  return Number.isFinite(code)&&code>0&&code<0x110000?String.fromCodePoint(code):'';
 });
}

// Word .docx is a ZIP; the text lives in word/document.xml. The app's own ZIP reader is enough.
export async function docxText(input){
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input);
 const buffer=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
 let entries;
 try{entries=zipEntries(buffer);}catch{throw Error('ملف Word غير صالح.');}
 const entry=entries.find(e=>e.name==='word/document.xml');
 if(!entry)throw Error('هذا الملف ليس مستند Word صالحًا.');
 const xml=await (await zipBlob(buffer,entry)).text();
 const text=xml
  .replace(/<w:tab\b[^>]*\/>/g,'\t')
  .replace(/<w:(br|cr)\b[^>]*\/>/g,'\n')
  .replace(/<\/w:p>/g,'\n')
  .replace(/<[^>]+>/g,'');
 return decodeEntities(text).replace(/\t/g,' ').split('\n').map(l=>l.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n');
}

// A PDF font can map its own byte codes to letters through a /ToUnicode CMap. Real-world
// PDFs (Word, LibreOffice, Chrome) nearly always do, so the codes must be translated or the
// text comes out as gibberish. These helpers read that CMap.
function utf16be(hex){
 let out='';
 for(let i=0;i+3<hex.length+1;i+=4){
  const unit=parseInt(hex.slice(i,i+4).padEnd(4,'0'),16);
  if(unit)out+=String.fromCharCode(unit);
 }
 return out;
}
function parseCMap(src){
 const map=new Map();
 let codeLen=0;
 const put=(hex,value)=>{const key=hex.toLowerCase();if(!codeLen)codeLen=key.length;map.set(key,value);};
 for(const block of src.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)){
  for(const pair of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g))put(pair[1],utf16be(pair[2]));
 }
 for(const block of src.matchAll(/beginbfrange([\s\S]*?)endbfrange/g)){
  for(const row of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*(?:<([0-9a-fA-F]+)>|\[([^\]]*)\])/g)){
   const width=row[1].length,lo=parseInt(row[1],16),hi=parseInt(row[2],16);
   if(!Number.isFinite(lo)||!Number.isFinite(hi)||hi<lo||hi-lo>65535)continue;
   if(row[3]){
    const base=parseInt(row[3],16);
    for(let code=lo;code<=hi;code++)put((code).toString(16).padStart(width,'0'),utf16be((base+code-lo).toString(16).padStart(row[3].length,'0')));
   }else if(row[4]){
    const items=[...row[4].matchAll(/<([0-9a-fA-F]+)>/g)].map(x=>x[1]);
    items.forEach((hex,i)=>{if(lo+i<=hi)put((lo+i).toString(16).padStart(width,'0'),utf16be(hex));});
   }
  }
 }
 return {map,codeLen:Math.max(1,Math.round((codeLen||2)/2))};   // bytes per code, not hex digits
}
function bytesOfString(token){
 if(token[0]==='<')return [...token.slice(1,-1).replace(/[^0-9a-f]/gi,'').matchAll(/[0-9a-f]{2}/gi)].map(x=>parseInt(x[0],16));
 const body=token.slice(1,-1),out=[];
 for(let i=0;i<body.length;i++){
  const c=body[i];
  if(c!=='\\'){out.push(c.charCodeAt(0)&0xff);continue;}
  const n=body[++i];
  if(n===undefined)break;
  if(n==='n'||n==='r')out.push(10);else if(n==='t')out.push(9);else if(n==='b'||n==='f')out.push(32);
  else if(n==='('||n===')'||n==='\\')out.push(n.charCodeAt(0));
  else if(n>='0'&&n<='7'){let oct=n;while(oct.length<3&&body[i+1]>='0'&&body[i+1]<='7')oct+=body[++i];out.push(parseInt(oct,8)&0xff);}
  else if(n!=='\n')out.push(n.charCodeAt(0)&0xff);
 }
 return out;
}
function pdfString(token){return String.fromCharCode(...bytesOfString(token));}
function decodeToken(token,cmap){
 if(!cmap)return pdfString(token);
 const bytes=bytesOfString(token),width=cmap.codeLen||1;
 let out='';
 for(let i=0;i+width<=bytes.length;i+=width){
  const key=bytes.slice(i,i+width).map(b=>b.toString(16).padStart(2,'0')).join('');
  out+=cmap.map.get(key)??'';
 }
 return out;
}
function pdfContentText(src,fonts,cmaps){
 let out='',cmap=null;
 const re=/(\/([^\s/<>\[\]()]+)\s+[\d.-]+\s+Tf)|(\[[^\]]*\]\s*TJ)|(\((?:\\[\s\S]|[^\\()])*\)\s*(?:Tj|'|"))|(<[0-9A-Fa-f\s]+>\s*Tj)|(\bTd\b|\bTD\b|\bT\*)|(\bET\b)/g;
 let m;
 while((m=re.exec(src))){
  if(m[1]){const num=fonts.get(m[2]);cmap=num?cmaps.get(num)??null:null;}
  else if(m[3]){for(const part of m[3].match(/\((?:\\[\s\S]|[^\\()])*\)|<[0-9A-Fa-f\s]+>/g)||[])out+=decodeToken(part,cmap);}
  else if(m[4]){const str=m[4].match(/\((?:\\[\s\S]|[^\\()])*\)/);if(str)out+=decodeToken(str[0],cmap)+' ';}
  else if(m[5]){out+=decodeToken(m[5].match(/<[^>]*>/)[0],cmap)+' ';}
  else if(m[6])out+=' ';
  else if(m[7])out+='\n';
 }
 return out;
}
async function inflate(bytes){
 try{
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
 }catch{return null;}
}

// Text out of a text-based PDF: read the objects, translate each font's byte codes through its
// /ToUnicode CMap, then walk the content streams for text operators. A scanned PDF has no text
// operators, so it fails here with a plain explanation instead of pretending it worked.
export async function pdfText(input){
 const bytes=input instanceof Uint8Array?input:new Uint8Array(input);
 if(bytes.byteLength>40*1024*1024)throw Error('ملف PDF أكبر من 40 ميجابايت. جرّب نسخة أصغر أو انسخ النص.');
 const head=new TextDecoder('latin1').decode(bytes.subarray(0,1024));
 if(!head.includes('%PDF'))throw Error('هذا الملف ليس PDF صالحًا.');
 let latin='';
 for(let i=0;i<bytes.length;i+=65536)latin+=String.fromCharCode.apply(null,bytes.subarray(i,i+65536));

 const objects=[];
 const objRe=/(\d+)\s+0\s+obj\b/g;
 let m;
 while((m=objRe.exec(latin))){
  const dictStart=objRe.lastIndex;
  const endObj=latin.indexOf('endobj',dictStart);
  const stop=endObj<0?latin.length:endObj;
  const streamAt=/stream\r?\n/.exec(latin.slice(dictStart,stop));
  let data=null,dictEnd=stop;
  if(streamAt){
   const dataStart=dictStart+streamAt.index+streamAt[0].length;
   dictEnd=dictStart+streamAt.index;
   const dataEnd=latin.indexOf('endstream',dataStart);
   if(dataEnd>0){let trimmed=dataEnd;while(trimmed>dataStart&&(bytes[trimmed-1]===10||bytes[trimmed-1]===13))trimmed--;data=bytes.subarray(dataStart,trimmed);}
  }
  objects.push({num:+m[1],dict:latin.slice(dictStart,dictEnd),data});
 }
 const byNum=new Map(objects.map(o=>[o.num,o]));
 const decoded=new Map();
 async function streamText(obj){
  if(!obj||!obj.data)return null;
  if(decoded.has(obj.num))return decoded.get(obj.num);
  let text=null;
  if(obj.data[0]===0x78){const out=await inflate(obj.data);if(out)text=new TextDecoder('latin1').decode(out);}
  if(text===null)text=new TextDecoder('latin1').decode(obj.data);
  decoded.set(obj.num,text);
  return text;
 }

 const cmaps=new Map();
 for(const obj of objects){
  const ref=/\/ToUnicode\s+(\d+)\s+0\s+R/.exec(obj.dict);
  if(!ref)continue;
  const target=byNum.get(+ref[1]);
  const cmapSource=await streamText(target);
  if(!cmapSource)continue;
  const parsed=parseCMap(cmapSource);
  if(parsed.map.size)cmaps.set(obj.num,parsed);
 }
 // Font resource names ("/F1") -> font object. The /Font dictionary is often an indirect
 // reference, so resolve one level before reading the name/object pairs.
 const fontPairs=text=>[...text.matchAll(/\/([^\s/<>\[\]()]+)\s+(\d+)\s+0\s+R/g)].map(pair=>[pair[1],+pair[2]]);
 const fonts=new Map();
 for(const obj of objects){
  for(const block of obj.dict.matchAll(/\/Font\s*<<([\s\S]*?)>>/g))for(const [name,num] of fontPairs(block[1]))fonts.set(name,num);
  for(const ref of obj.dict.matchAll(/\/Font\s+(\d+)\s+0\s+R/g)){
   const target=byNum.get(+ref[1]);
   if(target)for(const [name,num] of fontPairs(target.dict))fonts.set(name,num);
  }
 }

 let text='';
 for(const obj of objects){
  const content=await streamText(obj);
  if(!content||!/(^|[^A-Za-z])BT\b/.test(content))continue;
  if(content.includes('beginbfchar')||content.includes('beginbfrange'))continue;
  text+=pdfContentText(content,fonts,cmaps)+'\n';
 }
 // A PDF often splits one printed line into several text objects ("Mr." / "Smith has a dog.").
 // Re-join the ones that clearly continue the same line.
 const cleaned=text
  .replace(/[ \t]+/g,' ')
  .replace(/ ?\n ?/g,'\n')
  .replace(/\n{3,}/g,'\n\n')
  .replace(/(\b(?:Mr|Mrs|Ms|Dr|Prof|St|Sr|Jr)\.)\s*\n/g,'$1 ')
  .replace(/,\n/g,', ')
  .trim();
 const letters=(cleaned.match(/[A-Za-z]/g)||[]).length;
 const junk=(cleaned.match(/[^\x20-\x7E\n\t]/g)||[]).length;
 const tokens=cleaned.split(/\s+/).filter(Boolean);
 const singles=tokens.filter(t=>t.length===1&&/[A-Za-z]/.test(t)).length;
 if(letters<40||junk>cleaned.length*0.3){
  throw Error('هذا الملف يبدو PDF مصوّرًا (سكانر) أو بخطوط لا يمكن قراءتها، ولا يحتوي نصًا صالحًا. انسخ النص والصقه، أو استخدم نسخة نصية من الملف.');
 }
 // Some producers write one glyph per text object, which loses the word boundaries. Refuse it
 // rather than hand the parent a page of single letters.
 if(tokens.length>20&&singles/tokens.length>0.5){
  throw Error('نص هذا الملف مقسّم حرفًا حرفًا، ولا يمكن قراءته بشكل موثوق. استخدم نسخة Word أو TXT من الملف، أو انسخ النص والصقه.');
 }
 return cleaned;
}
