import test from 'node:test';import assert from 'node:assert/strict';import {initial,parseBulk,validate,spelling,sentences,tokens,record,isDue,choices,esc,letterName,nameKey,parseCsv,csvToLines,zipEntries,zipBlob} from '../core.js';
test('initial valid',()=>assert.equal(validate(initial()).items.length,9));
test('bulk, dictionary and explicit meaning',()=>{const x=parseBulk('Cat\nDog = كلب صغير = 🐕\nUnknown\n__proto__','words','demo');assert.equal(x.length,4);assert.equal(x[0].ar,'قطة');assert.equal(x[1].emoji,'🐕');assert.equal(x[2].ar,'');assert.equal(x[3].ar,'');});
test('bulk sentences no dictionary',()=>assert.equal(parseBulk('Cat','sentences','demo')[0].ar,''));
test('spelling and tokenization',()=>{assert.deepEqual(spelling('Fish'),['F','I','S','H']);assert.deepEqual(tokens("It's a cat."),["It's",'a','cat','.']);assert.deepEqual(sentences('Hello!\nI am here.'),['Hello!','I am here.']);});
test('letter names by accent',()=>{assert.equal(letterName('A','en-US'),'ay');assert.equal(letterName('Z','en-GB'),'zed');});
test('progress tracks skills independently',()=>{const d=initial();record(d,'w0','meaning',true,1000);assert.equal(d.stars,1);assert.equal(d.progress.w0.meaning.due,86401000);assert.equal(isDue(d,'w0',1000),true);record(d,'w0','meaning',false,1000);assert.equal(d.progress.w0.meaning.streak,0);assert.equal(d.progress.w0.meaning.due,601000);});
test('choices unique, includes answer',()=>{const d=initial();const x=d.items[0];const c=choices(x,d.items.filter(i=>i.type==='words'),'meaning');assert.equal(c.length,4);assert.equal(new Set(c).size,4);assert.ok(c.includes(x.ar));});
test('invalid version, orphan, duplicate and prototype IDs rejected',()=>{const d=initial();assert.throws(()=>validate({...d,version:99}));assert.throws(()=>validate({...d,items:[{...d.items[0],unit:'missing'}]}));assert.throws(()=>validate({...d,items:[d.items[0],d.items[0]]}));assert.throws(()=>validate({...d,items:[{...d.items[0],id:'__proto__'}]}));});
test('backup roundtrip and clamping',()=>{const d=initial();record(d,'w0','writing',true);d.settings.rate=10;const x=validate(JSON.parse(JSON.stringify(d)));assert.equal(x.settings.rate,1.2);assert.equal(x.progress.w0.writing.correct,1);});
test('escapes user HTML',()=>assert.equal(esc('<img onerror="x">'),'&lt;img onerror=&quot;x&quot;&gt;'));
test('grammar items are valid content',()=>{const d=initial();const u=d.units[0].id;d.items.push({id:'g1',unit:u,type:'grammar',text:'He plays football every day.',ar:'المضارع البسيط',emoji:'',title:''});const x=validate(JSON.parse(JSON.stringify(d)));assert.equal(x.items.filter(i=>i.type==='grammar').length,1);});
test('bulk paste accepts tabs, bullets and numbering',()=>{const x=parseBulk('Cat\tقطة\n1. Dog\tكلب\n- Bird\tطائر','words','demo');assert.equal(x.length,3);assert.equal(x[0].text,'Cat');assert.equal(x[0].ar,'قطة');assert.equal(x[1].text,'Dog');assert.equal(x[2].text,'Bird');});

test('audio file names match content regardless of case, diacritics and numbering',()=>{
 assert.equal(nameKey('Cat.mp3'),'cat');
 assert.equal(nameKey('01 - Cat.WAV'),'cat');
 assert.equal(nameKey('Café.mp3'),'cafe');
 assert.equal(nameKey('He plays football every day.wav'),'he plays football every day');
 assert.equal(nameKey('sub/folder/Dog.ogg'),'dog');
});
test('csv becomes bulk lines, with or without a header',()=>{
 const withHead=parseCsv('Word,Meaning\nCat,قطة\nDog,كلب\n');
 assert.equal(csvToLines(withHead),'Cat = قطة\nDog = كلب');
 const noHead=parseCsv('Cat,قطة\n"Hello, world",مرحبا\n');
 assert.equal(csvToLines(noHead),'Cat = قطة\nHello, world = مرحبا');
 assert.equal(csvToLines(parseCsv('Cat\nDog\n')),'Cat\nDog');
});
test('zip reader finds entries and extracts stored data',async()=>{
 const enc=new TextEncoder(),name=enc.encode('Cat.wav'),data=enc.encode('RIFFfake');
 const lh=new Uint8Array(30+name.length+data.length),dv=new DataView(lh.buffer);
 dv.setUint32(0,0x04034b50,true);dv.setUint16(8,0,true);dv.setUint32(18,data.length,true);dv.setUint32(22,data.length,true);dv.setUint16(26,name.length,true);
 lh.set(name,30);lh.set(data,30+name.length);
 const cd=new Uint8Array(46+name.length),cv=new DataView(cd.buffer);
 cv.setUint32(0,0x02014b50,true);cv.setUint16(10,0,true);cv.setUint32(20,data.length,true);cv.setUint32(24,data.length,true);cv.setUint16(28,name.length,true);cv.setUint32(42,0,true);
 cd.set(name,46);
 const eo=new Uint8Array(22),ev=new DataView(eo.buffer);
 ev.setUint32(0,0x06054b50,true);ev.setUint16(8,1,true);ev.setUint16(10,1,true);ev.setUint32(12,cd.length,true);ev.setUint32(16,lh.length,true);
 const zip=new Uint8Array(lh.length+cd.length+eo.length);zip.set(lh,0);zip.set(cd,lh.length);zip.set(eo,lh.length+cd.length);
 const entries=zipEntries(zip.buffer);
 assert.equal(entries.length,1);assert.equal(entries[0].name,'Cat.wav');
 const blob=await zipBlob(zip.buffer,entries[0]);
 assert.equal(await blob.text(),'RIFFfake');
});
