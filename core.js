export const VERSION=1;
export const uid=()=>globalThis.crypto?.randomUUID?.()??`${Date.now()}-${Math.random().toString(36).slice(2)}`;
export const defaults={name:'',locale:'en-US',voice:'',rate:.85,repeats:1,pause:2,meaning:true,pictures:true,pin:'',unit:'all'};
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
export function validate(d){if(!d||d.version!==VERSION||!Array.isArray(d.units)||!Array.isArray(d.items)||d.units.length>1000||d.items.length>20000||!d.settings||!d.progress||typeof d.progress!=='object'||Array.isArray(d.progress))throw Error('ملف غير صالح أو إصدار غير مدعوم');const units=new Set(),ids=new Set();for(const u of d.units){if(!u||!safeId(u.id)||units.has(u.id)||!safeStr(u.name,200)||!u.name.trim())throw Error('بيانات الوحدات غير صالحة');units.add(u.id);}for(const x of d.items){if(!x||!safeId(x.id)||ids.has(x.id)||!units.has(x.unit)||!['words','sentences','reading','grammar'].includes(x.type)||!safeStr(x.text,20000)||!x.text.trim()||!safeStr(x.ar,20000)||!safeStr(x.emoji,100)||!safeStr(x.title,200))throw Error('بيانات الدروس غير صالحة');ids.add(x.id);}const s={...defaults};for(const k of ['name','locale','voice','pin','unit'])if(safeStr(d.settings[k],200))s[k]=d.settings[k];if(!['en-US','en-GB'].includes(s.locale))s.locale=defaults.locale;if(!/^(\d{4,8})?$/.test(s.pin))s.pin='';if(!units.has(s.unit))s.unit='all';for(const [k,min,max] of [['rate',.5,1.2],['repeats',1,5],['pause',0,8]])if(Number.isFinite(d.settings[k]))s[k]=Math.min(max,Math.max(min,k==='rate'?d.settings[k]:Math.round(d.settings[k])));for(const k of ['meaning','pictures'])if(typeof d.settings[k]==='boolean')s[k]=d.settings[k];const progress={};for(const id of ids){const p=Object.hasOwn(d.progress,id)?d.progress[id]:null;if(!p||typeof p!=='object')continue;const out={};for(const skill of ['meaning','listening','spelling','writing']){const q=p[skill];if(q&&Number.isFinite(q.attempts)&&Number.isFinite(q.correct)&&Number.isFinite(q.due)){out[skill]={attempts:Math.max(0,Math.min(100000,Math.floor(q.attempts))),correct:Math.max(0,Math.min(Math.floor(q.attempts),Math.floor(q.correct))),streak:Math.max(0,Math.min(30,Math.floor(q.streak)||0)),due:Math.max(0,q.due)};}}progress[id]=out;}return {version:VERSION,settings:s,units:d.units,items:d.items,progress,stars:Number.isFinite(d.stars)?Math.max(0,Math.floor(d.stars)):0};}
export function record(d,id,skill,ok,now=Date.now()){if(!['meaning','listening','spelling','writing'].includes(skill)||!d.items.some(x=>x.id===id))return;const p=d.progress[id]??={};const q=p[skill]??={attempts:0,correct:0,streak:0,due:0};q.attempts++;if(ok){q.correct++;q.streak++;d.stars++;}else q.streak=0;const days=[0,1,3,7,14,30];q.due=now+(ok?days[Math.min(q.streak,5)]*86400000:600000);return q;}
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
