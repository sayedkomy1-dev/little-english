import {esc,norm,uid,parseBulk,sentences,tokens,spelling,shuffle,choices,record,isDue,validate,dictionary,letterName,nameKey,parseCsv,csvToLines,zipEntries,zipBlob,zipWrite,packMeta,validatePack,mergePack,recordAnswer,addMinutes,dailyPlan,dashboardStats,examPlan,masteryCounts,itemMastery,SKILLS,DAILY_MINUTES,phonics,shufflePairs,readingQuestions,qsToText,textToQs,buildQuestions,scoreExam,printHTML,QUESTION_TYPES,QUESTION_LABELS,analyzeBook,docxText,pdfText} from './core.js';
import {load,save,storageMode} from './storage.js';
import {Speaker} from './audio.js';
import {cloudConfig,saveCloudConfig,validateCloudConfig,voiceNames,voiceLabels,providers,aiModels,speakerLabels,createFamilyToken,cloudHealth,saveLocalAudio,deleteLocalAudio,hasLocalAudio,getLocalAudio,countLocalAudio,ttsBudget,ttsBudgetReset,cloudCacheCount,localAudioBytes,clearCloudCache,translateTexts,cachedTranslation,rememberTranslations} from './providers.js';
const $=s=>document.querySelector(s), app=$('#app'), E=esc;
const APP_VERSION='1.1.0';
let diagErrors=[], localAudioTarget='', book=null, bookDraft={title:'',text:''}, bookTr={running:false,done:0,total:0,stop:false}, d, page='home', current=null, parentTab='content', parentUnit='', kind='words', editing=null, challenge='', parent=false, game=null, pair=null, order=null, exam=null, examCfg={count:10,difficulty:'all',units:'all',types:QUESTION_TYPES.slice()}, qAnswers={}, toastTimer, recording=null, stream=null, clip=null, recEpoch=0;
const types={words:'الكلمات',sentences:'الجمل',reading:'القراءة',grammar:'القواعد'};
const parentTabs=[['content','الدروس'],['book','من كتاب'],['dashboard','المتابعة'],['exams','الامتحانات'],['voice','الصوت والعرض'],['diag','التشخيص'],['backup','النسخ الاحتياطي']];
function logError(m){diagErrors.unshift({at:new Date().toISOString(),message:String(m)});diagErrors=diagErrors.slice(0,10);}
const speaker=new Speaker({onError:m=>{logError(m);toast(m);},onState:busy=>{document.body.classList.toggle('speaking',busy);if(!busy)highlight(null);}});
function toast(s){const n=$('#toast');n.textContent=s;n.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove('show'),4200);}
async function persist(){try{await save(d);$('#star-count').textContent=d.stars;return true;}catch(e){toast('تعذر الحفظ على الجهاز. صدّر نسخة احتياطية قبل الإغلاق.');return false;}}
function b(label,action,extra='',cls='secondary'){return `<button type="button" class="${cls}" data-action="${action}" ${extra}>${label}</button>`;}
function nav(title,back='home'){return `<div class="navline">${b('← رجوع',back,'','back')}<h1>${title}</h1></div>`;}
function activeItems(type){return d.items.filter(x=>(!type||x.type===type)&&(d.settings.unit==='all'||x.unit===d.settings.unit));}
function unitOptions(selected,all=false){return (all?`<option value="all" ${selected==='all'?'selected':''}>كل الدروس</option>`:'')+d.units.map(u=>`<option value="${E(u.id)}" ${selected===u.id?'selected':''}>${E(u.name)}</option>`).join('');}
function unitPicker(){return `<div class="panel select-line"><label for="unit-filter">الدرس</label><select id="unit-filter">${unitOptions(d.settings.unit,true)}</select></div>`;}
function empty(text='لا توجد أنشطة في هذا الدرس. أضف محتوى من لوحة ولي الأمر.'){return `<div class="panel empty">${E(text)}</div>`;}
function render(){if(!d)return;$('#star-count').textContent=d.stars;const map={home,words:()=>listing('words'),sentences:()=>listing('sentences'),reading:()=>listing('reading'),grammar:()=>listing('grammar'),detail,letters,games,game:gameView,progress,settings:settingsView,labs,phonicsLab,listeningLab,grammarLab,pairGame:pairGameView,orderGame:orderGameView,exam:examView};app.innerHTML=(map[page]??home)();}
function stopRec(){recEpoch++;if(recording&&recording.state!=='inactive')recording.stop();stream?.getTracks().forEach(t=>t.stop());stream=null;recording=null;if($('#recstop'))$('#recstop').disabled=true;if($('#record-area'))$('#record-area').textContent='';if(clip){URL.revokeObjectURL(clip);clip=null;}}
function go(p){speaker.stop();stopRec();if(p!=='settings')parent=false;page=p;render();$('#main').focus({preventScroll:true});window.scrollTo(0,0);}
function home(){const tiles=[['🍎','الكلمات','Words','words'],['💬','الجمل','Sentences','sentences'],['📖','القراءة','Reading','reading'],['📘','القواعد','Grammar','grammar'],['🔤','الحروف','Alphabet','letters'],['🎮','العب وتعلم','Games','games'],['🧠','مراجعة اليوم','Review','review'],['🚀','رحلة اليوم','Daily journey','journey'],['🧪','مختبرات','Labs','labs']];const due=activeItems('words').filter(x=>dueWord(x,activeItems('words'))).length;return `<section class="hero"><div class="hero-copy"><span class="eyebrow english">YOUR LITTLE LEARNING WORLD</span><h1>أهلًا ${E(d.settings.name||'يا بطل')}! 🌈</h1><p>استمع، اقرأ، والعب… خطوة صغيرة كل يوم.</p>${b('ابدأ التعلم','words','','primary')}</div><div class="hero-art" aria-hidden="true">🦊</div></section><div class="section-head"><h2>ماذا نتعلم اليوم؟</h2><small>${due} كلمة للمراجعة</small></div>${unitPicker()}<div class="grid">${tiles.map(([em,ar,en,a],i)=>`<button class="tile c${i}" data-action="${a}"><span class="emoji">${em}</span><strong>${ar}</strong><span class="english">${en}</span></button>`).join('')}</div>`;}
function listing(type){const items=activeItems(type);return nav(types[type])+unitPicker()+(type==='grammar'?`<div class="actions">${b('🧩 رتّب الجملة (مختبر القواعد)','grammarlab','','primary')}</div>`:'')+(!items.length?empty():type==='words'?`<div class="word-grid">${items.map((x,i)=>`<button class="word-card c${i%6}" data-action="open" data-id="${E(x.id)}">${d.settings.pictures&&x.emoji?`<span class="pic">${E(x.emoji)}</span>`:''}<b class="english" lang="en">${E(x.text)}</b>${d.settings.meaning&&x.ar?`<small>${E(x.ar)}</small>`:''}<span class="sound">🔊</span></button>`).join('')}</div>`:items.map(x=>`<button class="sentence-card" data-action="open" data-id="${E(x.id)}"><b class="english" lang="en">${E(type==='reading'?(x.title||x.text.slice(0,65)):x.text)} 🔊</b>${d.settings.meaning&&x.ar&&type==='sentences'?`<span>${E(x.ar)}</span>`:''}</button>`).join(''));}
function controls(){return `<div class="toolbar"><label for="rate">سرعة النطق</label><select id="rate">${[[.5,'🐢 بطيء جدًا'],[.7,'بطيء'],[.85,'هادئ'],[1,'طبيعي'],[1.2,'سريع'],...([.5,.7,.85,1,1.2].includes(d.settings.rate)?[]:[[d.settings.rate,'مخصص '+d.settings.rate+'x']])].map(([v,t])=>`<option value="${v}" ${d.settings.rate===v?'selected':''}>${t}</option>`).join('')}</select><label for="repeats">التكرار</label><select id="repeats">${[1,2,3,4,5].map(v=>`<option ${d.settings.repeats===v?'selected':''}>${v}</option>`).join('')}</select></div>`;}
function audioBtn(label,icon,action){return `<button class="audio-btn ${action==='stop'?'stop':''}" data-action="${action}"><span>${icon}</span>${label}</button>`;}
function renderLine(line,i){let last=0;return [...line.matchAll(/[A-Za-z]+(?:['’-][A-Za-z]+)*|\d+|[^\s]/g)].map((m,j)=>{const prefix=E(line.slice(last,m.index));last=m.index+m[0].length;const t=m[0];return prefix+(/[A-Za-z0-9]/.test(t)?`<button class="token" data-action="token" data-value="${E(t)}" data-highlight="t${i}-${j}">${E(t)}</button>`:E(t));}).join('')+E(line.slice(last));}
function readingExtras(x){
 const qs=readingQuestions(x),size=[1.1,1.3,1.6][(d.settings.readingSize||2)-1];
 const btns=`<div class="toolbar"><span class="muted">حجم الخط</span>${b('أ−','readsize','','chip')}${b('أ+','readsize','','chip')}${b(d.settings.meaning?'إخفاء الترجمة':'إظهار الترجمة','readtrans','','chip')}</div>`;
 const list=qs.map((q,qi)=>{
  const key=x.id+':'+qi,chosen=qAnswers[key];
  return `<div class="panel" style="margin-top:12px"><p><b class="english">${E(q.q)}</b></p><div class="game-options">${q.options.map((o,oi)=>`<button class="option english ${chosen!==undefined&&oi===q.a?'correct':''} ${chosen===oi&&oi!==q.a?'wrong':''}" data-action="answerq" data-value="${qi}:${oi}" ${chosen!==undefined?'disabled':''}>${E(o)}</button>`).join('')}</div>${chosen!==undefined?`<p class="${chosen===q.a?'good':'error'}">${chosen===q.a?'إجابة صحيحة ⭐':'الصواب: '+E(q.options[q.a])}</p>`:''}</div>`;
 }).join('');
 return `<div style="font-size:${size}rem">${btns}</div>${qs.length?`<h3>أسئلة الفهم</h3>${list}`:''}`;
}
function detail(){const x=d.items.find(x=>x.id===current);if(!x)return nav('الدرس')+empty();const list=activeItems(x.type),idx=list.findIndex(z=>z.id===x.id);const lines=x.type==='words'?[]:sentences(x.text);return nav(types[x.type],x.type)+`<div class="panel">${x.type==='words'?`<div class="focus-card">${d.settings.pictures&&x.emoji?`<div class="pic">${E(x.emoji)}</div>`:''}<div lang="en" class="english big-word">${E(x.text)}</div>${d.settings.meaning&&x.ar?`<p class="translation">${E(x.ar)}</p>`:''}<div class="letters">${spelling(x.text).map((c,i)=>`<button class="letter english" data-action="letter" data-value="${c}" data-highlight="l${i}">${c}</button>`).join('')}</div></div>`:`${x.title?`<h2 class="english" lang="en">${E(x.title)}</h2>`:''}<div lang="en" class="english">${lines.map((line,i)=>`<div class="reading-line" data-highlight="s${i}">${renderLine(line,i)}</div>`).join('')}</div>${d.settings.meaning&&x.ar?`<p class="translation">${E(x.ar)}</p>`:''}${x.type==='reading'?readingExtras(x):''}`}${controls()}<div class="audio-controls">${audioBtn(x.type==='words'?'نطق الكلمة':'قراءة كاملة','🔊','say')}${audioBtn(x.type==='words'?'تهجئة الحروف':'كلمة كلمة','🔤',x.type==='words'?'spell':'wordwise')}${audioBtn(x.type==='words'?'نطق • تهجئة • نطق':'جملة جملة','🔁',x.type==='words'?'sequence':'linewise')}${audioBtn('توقف','⏹','stop')}</div><hr><div class="actions">${b('🎙 سجل صوتك','record')}${b('إيقاف التسجيل','recstop','id="recstop" disabled')}</div><div id="record-area" class="muted" aria-live="polite"></div></div><div class="actions">${b('السابق','open',`data-id="${E(list[idx-1]?.id??'')}" ${idx<=0?'disabled':''}`)}<span class="spacer"></span><small>${idx+1} / ${list.length}</small>${b('التالي','open',`data-id="${E(list[idx+1]?.id??'')}" ${idx>=list.length-1?'disabled':''}`,'primary')}</div>`;}
function highlight(key){document.querySelectorAll('.active[data-highlight]').forEach(el=>el.classList.remove('active'));if(key)document.querySelector(`[data-highlight="${CSS.escape(key)}"]`)?.classList.add('active');}
function play(parts,repeat=true){return speaker.play(parts,d.settings,{repeat,onPart:p=>highlight(p?.key),onBoundary:(p,event)=>{if(!p?.key?.startsWith('s')||!p.text)return;const match=[...p.text.matchAll(/[A-Za-z]+(?:['’-][A-Za-z]+)*|\d+|[^\s]/g)].findIndex(m=>event.charIndex>=m.index&&event.charIndex<m.index+m[0].length);if(match>=0)highlight('t'+p.key.slice(1)+'-'+match);}});}
function playDetail(action){const x=d.items.find(x=>x.id===current);if(!x)return;const letters=spelling(x.text).map((text,i)=>({text:letterName(text,d.settings.locale),key:'l'+i,gap:220}));const lines=sentences(x.text).map((text,i)=>({text,key:'s'+i,gap:action==='linewise'?650:120}));let parts;if(action==='spell')parts=letters;else if(action==='sequence')parts=[{text:x.text,gap:350},...letters,{text:x.text}];else if(action==='wordwise')parts=sentences(x.text).flatMap((s,i)=>tokens(s).map((text,j)=>({text,key:`t${i}-${j}`,gap:400})).filter(z=>/[A-Za-z0-9]/.test(z.text)));else parts=x.type==='words'?[{text:x.text}]:lines;play(parts);}
function letters(){return nav('الحروف الإنجليزية')+`<div class="panel"><p>اضغط على الحرف لسماع اسمه. هذا القسم لأسماء الحروف وليس أصواتها.</p>${controls()}<div class="word-grid" dir="ltr">${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((c,i)=>`<button class="word-card c${i%6}" data-action="letter" data-value="${c}" data-highlight="a${i}"><b class="english" style="font-size:42px">${c} ${c.toLowerCase()}</b>🔊</button>`).join('')}</div></div>`;}
const modes=[['listen','🎧','اسمع واختر','listening'],['meaning','🎯','اختر المعنى','meaning'],['spell','🔤','رتّب الحروف','spelling'],['dictation','✏️','الإملاء','writing']];
function labs(){const cards=[['🔤','الصوتيات','Phonics','phonics'],['📖','القراءة','Reading','reading'],['🎧','الاستماع','Listening','listening'],['📘','القواعد','Grammar','grammarlab']];return nav('المختبرات')+`<p class="muted">أربعة مختبرات قصيرة. كل واحد يشتغل بمحتوى درسك، والصوتيات والاستماع فيهم تدريبات جاهزة.</p><div class="grid">${cards.map(([e,t,en,a],i)=>`<button class="tile c${i}" data-action="${a==='reading'?'reading':a}"><span class="emoji">${e}</span><strong>${t}</strong><span class="english">${en}</span></button>`).join('')}</div>`;}
function phonicsChips(list,showIpa=true){return `<div class="word-grid">${list.map(p=>`<button class="word-card" data-action="sayword" data-value="${E(p.word)}"><b class="english">${E(p.label)}</b><small>${showIpa&&p.ipa?E(p.ipa)+' — ':''}${E(p.word)}</small>🔊</button>`).join('')}</div>`;}
function phonicsLab(){
 const sec=(title,body,note='')=>`<div class="panel"><h2>${title}</h2>${note?`<p class="muted">${note}</p>`:''}${body}</div>`;
 let html=nav('مختبر الصوتيات')+`<p class="notice">الفرق المهم: اسم الحرف شيء وصوته شيء آخر. التطبيق ينطق اسم الحرف، ويعرض صوت الحرف مكتوبًا بين / / مع كلمة حقيقية تسمعها — لأنه لا يخترع أصواتًا من الحروف.</p>`;
 html+=sec('أسماء الحروف','<p class="muted">قسم الحروف كامل لأسماء الحروف.</p><div class="actions">'+b('🔤 افتح الحروف','letters')+'</div>');
 html+=sec('الحروف المتحركة القصيرة',phonicsChips(phonics.shortVowels),'مثل a في cat.');
 html+=sec('الحروف المتحركة الطويلة',phonicsChips(phonics.longVowels),'مثل a_e في cake.');
 html+=sec('الحروف المركبة (digraphs)',phonicsChips(phonics.digraphs),'حرفان يعملان صوتًا واحدًا.');
 html+=sec('التجمعات (blends)',phonicsChips(phonics.blends,false),'كل حرف يُسمع، لكنهما يُنطقان متصلين.');
 html+=sec('الحروف الصامتة',phonicsChips(phonics.silent),'الحرف مكتوب ولا يُنطق.');
 html+=sec('Magic E',`<div class="word-grid">${phonics.magicE.map(p=>`<button class="word-card" data-action="sayword" data-value="${E(p.word)}"><b class="english">${E(p.label)}</b><small>${E(p.word)}</small>🔊</button>`).join('')}</div>`,'الـ e في الآخر يطوّل الحرف المتحرك قبله.');
 html+=sec('عائلات الكلمات',phonics.families.map(f=>`<p><b class="english">${E(f.label)}</b> — ${f.words.map(w=>`<button class="token english" data-action="sayword" data-value="${E(w)}">${E(w)}</button>`).join(' ')}</p>`).join(''));
 html+=sec('المقاطع',phonics.syllables.map(x=>`<div class="item-row"><div class="item-info"><b class="english">${E(x.parts.join('·'))}</b><div><small>${x.parts.length} ${x.parts.length===1?'مقطع':'مقاطع'}</small></div></div><button class="audio-btn" data-action="sayword" data-value="${E(x.word)}">🔊</button></div>`).join(''));
 html+=sec('كلمات على نفس القافية',phonics.rhymes.map(([a,c])=>`<p><button class="token english" data-action="sayword" data-value="${E(a)}">${E(a)}</button> — <button class="token english" data-action="sayword" data-value="${E(c)}">${E(c)}</button></p>`).join(''));
 return html;
}
function listeningLab(){
 return nav('مختبر الاستماع')+`<p class="muted">عدد مرات السماح بالاستماع قبل الإجابة: ${d.settings.maxListens} — يُضبط من لوحة ولي الأمر ← المتابعة.</p><div class="panel"><h2>تدريبات جاهزة</h2><div class="grid">${[['🎯','فرّق بين الصوتين','pairgame'],['🖼️','اسمع واختر الصورة','listenpics'],['✏️','اسمع واكتب','listenwrite']].map(([e,t,a],i)=>`<button class="tile c${i}" data-action="${a}"><span class="emoji">${e}</span><strong>${t}</strong></button>`).join('')}</div></div>`;
}
function startPairs(){const list=shufflePairs().slice(0,8);pair={list,i:0,correct:0,answered:false,feedback:'',plays:0};preparePair();go('pairGame');}
function preparePair(){const p=pair.list[pair.i];pair.answered=false;pair.plays=0;pair.feedback='';pair.options=shuffle([p[0],p[1]]);pair.pick=Math.random()<.5?p[0]:p[1];}
function pairGameView(){const p=pair?.list[pair.i];if(!p)return nav('المختبر')+`<div class="panel center"><div style="font-size:70px">🎧</div><h1>خلص التدريب</h1><p>${pair?.correct??0} من ${pair?.list.length??0}</p>${b('العودة','labs','','primary')}</div>`;
 let html=nav('فرّق بين الصوتين','labs')+`<div class="panel center"><small>${pair.i+1} من ${pair.list.length}</small><div class="progressbar"><span style="width:${pair.i/pair.list.length*100}%"></span></div>${b('🔊 استمع'+(pair.plays>=d.settings.maxListens?' (انتهت مرات السماع)':''),'pairplay',pair.plays>=d.settings.maxListens?'disabled':'','primary')}<div class="game-options">${pair.options.map(w=>`<button class="option english" data-action="pairanswer" data-value="${E(w)}" ${pair.answered?'disabled':''}>${E(w)}</button>`).join('')}</div><p role="status" class="${pair.lastOk?'good':'error'}">${E(pair.feedback)}</p>${pair.answered?b('التالي ←','pairnext','','primary'):''}</div>`;
 return html;
}
async function answerPair(word){if(pair.answered)return;const ok=word===pair.pick;pair.answered=true;pair.lastOk=ok;pair.correct+=+ok;pair.feedback=ok?'صح! ⭐':`الكلمة كانت: ${pair.pick}`;addMinutes(d,15);await persist();render();}
function grammarLab(){const items=d.items.filter(x=>['grammar','sentences'].includes(x.type));return nav('مختبر القواعد')+`<p class="muted">رتّب الجملة من كلماتها. يُحسب ضمن مهارة الكتابة.</p>${items.length?`<div class="panel">${items.map(x=>`<div class="item-row"><div class="item-info"><b class="english">${E(x.text)}</b>${x.ar?`<div><small>${E(x.ar)}</small></div>`:''}</div><button class="audio-btn" data-action="orderstart" data-value="${E(x.id)}">رتّب</button></div>`).join('')}</div>`:empty('أضف جملًا أو قواعد من لوحة ولي الأمر أولًا.')}`;}
function startOrder(id){const x=d.items.find(z=>z.id===id);if(!x)return;const words=String(x.text).match(/[A-Za-z']+|[^\sA-Za-z]/g)?.filter(t=>/[A-Za-z]/.test(t))??[];if(words.length<3){toast('هذه الجملة قصيرة للترتيب.');return;}order={id,words:shuffle(words.map((w,i)=>({w,i}))),picked:[],answered:false,feedback:'',startedAt:Date.now()};go('orderGame');}
function orderGameView(){const x=d.items.find(z=>z.id===order?.id);if(!x)return nav('المختبر')+empty();const target=String(x.text).match(/[A-Za-z']+/g)??[];return nav('رتّب الجملة','grammar')+`<div class="panel center"><p class="muted">اضغط الكلمات بالترتيب الصحيح.</p><div class="letters" style="flex-wrap:wrap">${order.picked.map((p,i)=>`<button class="letter english" data-action="orderunpick" data-value="${i}">${E(order.words[p].w)}</button>`).join('')||'<span class="muted">ابدأ بالكلمة الأولى</span>'}</div><div class="letters" style="flex-wrap:wrap;margin-top:14px">${order.words.map((p,i)=>`<button class="letter english" data-action="orderpick" data-value="${i}" ${order.picked.includes(i)||order.answered?'disabled':''}>${E(p.w)}</button>`).join('')}</div><div class="actions">${b('تحقق','ordercheck',order.answered||order.picked.length!==target.length?'disabled':'','primary')}</div><p role="status" class="${order.lastOk?'good':'error'}">${E(order.feedback)}</p>${order.answered?b('جملة أخرى','grammar','','primary'):''}</div>`;}
async function checkOrder(){const x=d.items.find(z=>z.id===order.id);const target=String(x.text).match(/[A-Za-z']+/g)??[];const built=order.picked.map(i=>order.words[i].w);const ok=norm(built.join(' '))===norm(target.join(' '));order.answered=true;order.lastOk=ok;order.feedback=ok?'تمام! ترتيب صحيح ⭐':`الترتيب الصح: ${x.text}`;recordAnswer(d,{itemId:x.id,skill:'writing',ok,ms:Date.now()-(order.startedAt||Date.now()),given:built.join(' '),expected:target.join(' ')});addMinutes(d,20);await persist();render();}
function games(){return nav('العب وتعلم')+unitPicker()+`<div class="grid">${modes.map(([a,e,t],i)=>`<button class="tile c${i}" data-action="startgame" data-value="${a}"><span class="emoji">${e}</span><strong>${t}</strong><span>من كلمات درسك</span></button>`).join('')}</div>`;}
function eligible(x,mode,pool){return mode==='meaning'?!!x.ar&&choices(x,pool,'meaning').length>=2:mode==='listen'?choices(x,pool,'listen').length>=2:mode==='spell'?/^[A-Za-z]{2,24}$/.test(x.text):/^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/.test(x.text);}
function dueWord(x,pool){return modes.some(([mode,,,skill])=>eligible(x,mode,pool)&&(!d.progress[x.id]?.[skill]||d.progress[x.id][skill].due<=Date.now()));}
function startJourney(){
 const plan=dailyPlan(d,d.settings.dailyMinutes);
 if(!plan.steps.length){toast('لا توجد كلمات مناسبة لرحلة اليوم. أضف كلمات أو اختر درسًا آخر.');return;}
 game={questions:plan.steps.map(s=>({id:s.id,mode:s.mode})),pool:activeItems('words').map(x=>x.id),i:0,correct:0,answered:false,selected:[],options:[],feedback:'',journey:true,startedAt:Date.now()};
 prepare();go('game');
}
async function finishJourney(){const seconds=(Date.now()-(game.startedAt||Date.now()))/1000;addMinutes(d,seconds);await persist();game.done=true;render();}
function startGame(mode,review=false){const pool=activeItems('words'),all=pool.filter(x=>!review||dueWord(x,pool)),questions=shuffle(all).map(x=>{let m=mode;if(review){const available=modes.filter(([v,,,skill])=>eligible(x,v,pool)&&(!d.progress[x.id]?.[skill]||d.progress[x.id][skill].due<=Date.now()));m=shuffle(available)[0]?.[0];}return m&&eligible(x,m,pool)?{id:x.id,mode:m}:null;}).filter(Boolean).slice(0,10);if(!questions.length){toast('لا توجد كلمات مناسبة لهذا النشاط. أضف كلمات أو اختر درسًا آخر.');return;}game={questions,pool:pool.map(x=>x.id),i:0,correct:0,answered:false,selected:[],options:[],feedback:'',review};prepare();go('game');}
function prepare(){const q=game.questions[game.i],x=d.items.find(z=>z.id===q?.id);game.answered=false;game.qStart=Date.now();game.selected=[];game.feedback='';if(!x)return;game.options=q.mode==='spell'?shuffle(spelling(x.text).map((c,i)=>({c,i}))):choices(x,d.items.filter(z=>game.pool.includes(z.id)),q.mode==='meaning'?'meaning':'listen');}
function gameView(){const q=game?.questions[game.i],x=d.items.find(z=>z.id===q?.id);if(!q||!x)return nav(game?.journey?'رحلة اليوم':'أحسنت!',game?.journey?'home':'games')+`<div class="panel center"><div style="font-size:75px">${game?.journey?'🌟':'🏆'}</div><h1>${game?.journey?'خلصت رحلة اليوم!':'انتهت الجولة!'}</h1><p>أجبت بشكل صحيح عن ${game?.correct??0} من ${game?.questions.length??0}</p>${game?.journey?`<p class="muted">دقائق اليوم: ${d.daily?.[new Date().toISOString().slice(0,10)]?.m??0}</p>`:''}${b('الرئيسية','home','','primary')}</div>`;let html=nav(modes.find(m=>m[0]===q.mode)[2],'games')+`<div class="panel center"><small>السؤال ${game.i+1} من ${game.questions.length}</small><div class="progressbar"><span style="width:${game.i/game.questions.length*100}%"></span></div>`;if(q.mode==='meaning')html+=`<div class="big-word english">${E(x.text)}</div>`;else if(q.mode==='listen'||q.mode==='dictation')html+=b('🔊 استمع','gameaudio','','primary');else html+=`<div class="pic" style="font-size:60px">${d.settings.pictures?E(x.emoji):''}</div><p>${E(x.ar||'استمع ثم رتّب الحروف')}</p>${b('🔊 استمع','gameaudio')}<div class="letters">${game.selected.map(i=>`<button class="letter" data-action="unletter" data-value="${i}" ${game.answered?'disabled':''}>${E(game.options.find(z=>z.i===i).c)}</button>`).join('')||'<span class="muted">اختر الحروف بالترتيب</span>'}</div>`;if(q.mode==='spell')html+=`<div class="letters">${game.options.map(z=>`<button class="letter" data-action="pickletter" data-value="${z.i}" ${game.selected.includes(z.i)||game.answered?'disabled':''}>${z.c}</button>`).join('')}</div>${b('تحقق','checkspell',game.answered||game.selected.length!==game.options.length?'disabled':'','primary')}`;else if(q.mode==='dictation')html+=`<div class="field" style="margin-top:18px"><label for="dictation">اكتب ما تسمعه</label><input id="dictation" class="english" lang="en" autocomplete="off" autocapitalize="none" spellcheck="false" ${game.answered?'disabled':''}></div>${b('تحقق','checkdict',game.answered?'disabled':'','primary')}`;else html+=`<div class="game-options">${game.options.map(v=>`<button class="option ${q.mode==='listen'?'english':''} ${game.answered&&norm(v)===norm(q.mode==='meaning'?x.ar:x.text)?'correct':''}" data-action="answer" data-value="${E(v)}" ${game.answered?'disabled':''}>${E(v)}</button>`).join('')}</div>`;return html+`<p role="status" class="${game.lastOk?'good':'error'}">${E(game.feedback)}</p>${game.answered?b('التالي ←','nextquestion','','primary'):''}</div>`;}
async function answer(value){if(game.answered)return;const q=game.questions[game.i],x=d.items.find(z=>z.id===q.id),expected=q.mode==='meaning'?x.ar:x.text;const ok=norm(value)===norm(expected);game.answered=true;game.lastOk=ok;game.correct+=+ok;game.feedback=ok?'رائع! إجابة صحيحة ⭐':`محاولة جيدة! الإجابة: ${expected}`;recordAnswer(d,{itemId:x.id,skill:modes.find(m=>m[0]===q.mode)[3],ok,ms:Date.now()-(game.qStart||Date.now()),given:String(value),expected});await persist();if(page==='game')render();}
function progress(){const words=activeItems('words'),attempts=words.reduce((sum,x)=>sum+Object.values(d.progress[x.id]??{}).reduce((a,p)=>a+p.attempts,0),0);return nav('إنجازاتي')+unitPicker()+`<div class="panel"><div class="stats"><div class="stat"><b>${d.stars}</b>النجوم</div><div class="stat"><b>${attempts}</b>محاولة</div><div class="stat"><b>${words.filter(x=>dueWord(x,words)).length}</b>للمراجعة</div></div><hr>${b('🧠 مراجعة اليوم','review','','primary')}</div><div class="panel"><h2>تقدمي في الكلمات</h2><p class="muted">النتائج حسب إجابات التمارين، وليست تقييمًا للنطق.</p>${words.map(x=>`<div class="item-row"><div class="item-info"><b class="english">${E(x.text)}</b><div><small>${modes.map(([,,,skill])=>{const p=d.progress[x.id]?.[skill];return `${{meaning:'معنى',listening:'استماع',spelling:'تهجئة',writing:'كتابة'}[skill]}: ${p?`${p.correct}/${p.attempts}`:'—'}`;}).join(' · ')}</small></div></div></div>`).join('')||'<p>لا توجد كلمات.</p>'}</div>`;}
function field(label,id,value='',type='text',extra=''){return `<div class="field"><label for="${id}">${label}</label><input id="${id}" type="${type}" value="${E(value)}" ${extra}></div>`;}
// ---------- book import (V1.1) ----------
// The parent pastes or opens a book; the app proposes words and sentences, the parent reviews
// and edits them, and only what they keep is written as normal items in a unit. Nothing here
// invents meanings: the small built-in dictionary only fills the words it already knows.
const BOOK_WORD_LIMITS=[50,100,200,500];
const BOOK_SENTENCE_LIMITS=[20,40,60,120];
function bookLevel(score){return score<5?'سهل':score<9?'متوسط':'صعب';}
function bookTabs(){return `<div class="tabs">${parentTabs.map(([v,t])=>b(t,'parenttab',`data-value="${v}" aria-pressed="${parentTab===v}"`,'chip')).join('')}</div>`;}

function bookPanel(){
 let html=nav('لوحة ولي الأمر')+bookTabs();
 if(!book){
  return html+`<div class="panel"><h2>حوّل كتابًا إلى دروس</h2>
  <p class="muted">الصق نص الكتاب أو اختر ملفًا. التطبيق يقسّمه إلى جمل وكلمات، يحذف المكرر، ويرتّب من الأسهل إلى الأصعب. لا يُحفظ شيء قبل أن تراجع القائمة وتضغط حفظ.</p>
  <div class="field"><label for="book-title">اسم الكتاب (اختياري)</label><input id="book-title" maxlength="120" value="${E(bookDraft.title||'')}" placeholder="مثال: My First Reader"></div>
  <div class="field"><label for="book-text">نص الكتاب بالإنجليزية</label><textarea id="book-text" dir="ltr" maxlength="400000" placeholder="Paste the book text here…">${E(bookDraft.text||'')}</textarea></div>
  <div class="fields">
   <div class="field"><label for="book-max-words">عدد الكلمات</label><select id="book-max-words">${BOOK_WORD_LIMITS.map(v=>`<option value="${v}" ${v===200?'selected':''}>${v}</option>`).join('')}</select></div>
   <div class="field"><label for="book-max-sentences">عدد الجمل</label><select id="book-max-sentences">${BOOK_SENTENCE_LIMITS.map(v=>`<option value="${v}" ${v===60?'selected':''}>${v}</option>`).join('')}</select></div>
  </div>
  <div class="actions"><label class="primary" for="book-file" style="cursor:pointer">📄 اختيار ملف</label><input type="file" id="book-file" accept=".txt,.md,.text,.pdf,.docx,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden>${b('تحليل النص','bookanalyze','','primary')}</div>
  <p class="muted" id="book-note" role="status" aria-live="polite"></p>
  <p class="notice">يُقرأ TXT و Word (docx) و PDF النصي. ملف PDF المصوّر (سكانر) أو المصوّر من صفحة ويب لا يُقرأ، وسيخبرك التطبيق بذلك صراحة — انسخ النص والصقه في هذه الحالة.</p></div>`;
 }
 const {words,sentences,stats}=book;
 const summary=[`${stats.uniqueWords} كلمة مختلفة`,`${stats.sentencesFound} جملة`,`${stats.chars} حرفًا`];
 return html+`<div class="panel"><h2>${E(book.title||'كتاب بدون اسم')}</h2>
  <p class="book-stats">${summary.map(t=>`<span>${E(t)}</span>`).join(' • ')}</p>
  <p class="muted">الكلمات مرتّبة من الأسهل إلى الأصعب، والجمل كذلك. عدّل أي كلمة أو معناها، وأزل ما لا تريده. لن يُحفظ إلا ما تحددّه.</p>
  <div class="select-line"><label for="book-unit">إلى أي درس؟</label><select id="book-unit"><option value="__new">➕ درس جديد باسم الكتاب</option>${d.units.map(u=>`<option value="${E(u.id)}">${E(u.name)}</option>`).join('')}</select></div>
  <p class="muted">الصوت يُولَّد تلقائيًا عند أول تشغيل لكل عنصر ويُحفظ على الجهاز، مثل بقية الدروس.</p></div>
  <div class="panel"><h2>المعاني العربية</h2>
   <p class="muted">تُطلب الترجمة من نفس Worker الصوت على Cloudflare (الخطة المجانية، بلا بطاقة). كل معنى يظهر في صفّه ويمكنك تعديله أو مسحه قبل الحفظ.</p>
   <div class="actions">${b('🌐 ترجمة المعاني الفارغة','booktranslate','','primary')}${b('إيقاف الترجمة','booktranslatestop')}</div>
   <div class="progressbar"><span id="book-translate-bar" style="width:0%"></span></div>
   <p class="muted" id="book-translate-note" role="status" aria-live="polite"></p></div>
  ${bookSection('words','الكلمات',words,stats.wordsDropped)}
  ${bookSection('sentences','الجمل',sentences,stats.sentencesSkipped)}
  <div class="panel"><div class="actions">${b('✅ حفظ المحدد في الدرس','booksave','','primary')}${b('إلغاء','bookclear')}</div><p class="muted" id="book-save-note" role="status" aria-live="polite"></p></div>`;
}

function bookSection(kind,title,list,dropped){
 if(!list.length)return `<div class="panel"><h2>${title}</h2><p class="muted">لا يوجد شيء هنا.</p></div>`;
 const rows=list.map((x,i)=>{
  const value=kind==='words'?x.text:x.text;
  const ar=x.ar||'';
  const en=kind==='words'
   ? `<input class="book-en english" dir="ltr" maxlength="20000" value="${E(value)}" aria-label="الكلمة">`
   : `<textarea class="book-en english" rows="2" dir="ltr" maxlength="20000" aria-label="الجملة">${E(value)}</textarea>`;
  return `<div class="book-row" data-kind="${kind}" data-emoji="${E(x.emoji||'')}"><input type="checkbox" class="book-pick" checked aria-label="تضمين">
   ${en}
   <input class="book-ar" maxlength="20000" value="${E(ar)}" placeholder="المعنى العربي (اختياري)" aria-label="المعنى العربي">
   <span class="book-lvl">${bookLevel(x.score)}</span></div>`;
 }).join('');
 return `<div class="panel"><h2>${title} <small>(${list.length})</small></h2>
  <div class="actions">${b('تحديد الكل','bookall',`data-value="${kind}"`,'chip')}${b('إلغاء التحديد','booknone',`data-value="${kind}"`,'chip')}<span class="muted">المحدد: <b class="book-count" data-count="${kind}">${list.length}</b></span></div>
  ${dropped?`<p class="muted">تُرك ${dropped} ${kind==='words'?'كلمة':'جملة'} خارج القائمة (زيادة عن الحد أو مكررة). ارفع الحد من الخطوة الأولى إن أردت المزيد.</p>`:''}
  <div class="book-list">${rows}</div></div>`;
}

async function bookAnalyze(){
 const text=($('#book-text')?.value||'').trim();
 bookDraft.text=text;bookDraft.title=($('#book-title')?.value||'').trim();
 const title=($('#book-title')?.value||'').trim().slice(0,200);
 const note=$('#book-note');
 const maxWords=Number($('#book-max-words')?.value)||200;
 const maxSentences=Number($('#book-max-sentences')?.value)||60;
 if(!text){toast('الصق نص الكتاب أولًا أو اختر ملفًا.');return;}
 const result=analyzeBook(text,{maxWords,maxSentences});
 if(!result.stats.looksEnglish){
  if(note)note.textContent='لم أجد نصًا إنجليزيًا كافيًا في هذا النص. هذا التطبيق لتعليم الإنجليزية، فأدخل نصًا إنجليزيًا.';
  toast('النص ليس إنجليزيًا.');
  return;
 }
 if(!result.words.length&&!result.sentences.length){toast('لم أستخرج كلمات أو جملًا من هذا النص.');return;}
 book={title,words:result.words,sentences:result.sentences,stats:result.stats};
 render();
 translateBookMeanings({auto:true});
}

async function bookFromFile(file){
 const note=$('#book-note');
 const name=String(file.name||'').toLowerCase();
 try{
  if(file.size>20*1024*1024)throw Error('الملف أكبر من 20 ميجابايت.');
  let text;
  if(/\.(docx)$/.test(name))text=await docxText(await file.arrayBuffer());
  else if(/\.(pdf)$/.test(name))text=await pdfText(await file.arrayBuffer());
  else text=await file.text();
  if(!text.trim())throw Error('الملف لا يحتوي نصًا.');
  if($('#book-text'))$('#book-text').value=text;
  bookDraft.text=text;
  if($('#book-title')&&!$('#book-title').value.trim())$('#book-title').value=String(file.name||'').replace(/\.[A-Za-z0-9]{1,5}$/,'').slice(0,120);
  if(note)note.textContent='قُرئ من الملف: '+text.length+' حرفًا. راجع النص ثم اضغط تحليل.';
  toast('تمت قراءة الملف.');
 }catch(err){
  if(note)note.textContent='تعذر قراءة الملف: '+err.message;
  toast('لم أستطع قراءة الملف: '+err.message);
 }
}

function bookUpdateCount(kind){
 const rows=[...document.querySelectorAll(`.book-row[data-kind="${kind}"]`)];
 const picked=rows.filter(r=>r.querySelector('.book-pick').checked).length;
 document.querySelectorAll(`.book-count[data-count="${kind}"]`).forEach(el=>{el.textContent=picked;});
}

// Ask the family Worker to translate the rows that still have no Arabic meaning. Batches, so a
// big book shows progress and can be stopped; whatever arrived stays in the boxes, and a failure
// leaves the empty ones empty with the reason written out.
function bookTranslateNote(text){const el=$('#book-translate-note');if(el)el.textContent=text;}
function bookTranslateBar(done,total){const bar=$('#book-translate-bar');if(bar)bar.style.width=(total?Math.round(done/total*100):0)+'%';}
function bookTranslationRows(){
 return [...document.querySelectorAll('.book-row')].map(row=>({row,en:row.querySelector('.book-en').value.trim(),ar:row.querySelector('.book-ar')}));
}
async function translateBookMeanings({auto=false}={}){
 if(!book||bookTr.running)return;
 const config=cloudConfig();
 if(!config.enabled||!config.token){
  bookTranslateNote('الترجمة تحتاج تفعيل الصوت السحابي أولًا: تبويب «الصوت والعرض» ← رابط Worker ورمز الربط. الكلمات محفوظة كما هي.');
  if(!auto)toast('فعّل الصوت السحابي أولًا من تبويب الصوت والعرض.');
  return;
 }
 const rows=bookTranslationRows().filter(x=>x.en&&!x.ar.value.trim());
 if(!rows.length){bookTranslateNote('كل المعاني مكتوبة بالفعل.');bookTranslateBar(1,1);return;}
 const todo=[];let fromCache=0,tooLong=0;
 for(const item of rows){
  const hit=cachedTranslation(item.en);
  if(hit){item.ar.value=hit;fromCache++;continue;}
  if(item.en.length>280){tooLong++;continue;}
  todo.push(item);
 }
 if(!todo.length){
  bookTranslateNote('لا شيء جديد للترجمة'+(fromCache?' — أُضيفت '+fromCache+' ترجمة محفوظة':'')+(tooLong?' — و'+tooLong+' نصًا طويلًا جدًا للترجمة الآلية، اكتب معناه يدويًا':'')+'.');
  bookTranslateBar(1,1);return;
 }
 bookTr={running:true,done:0,total:todo.length,stop:false};
 bookTranslateBar(0,todo.length);
 bookTranslateNote('جارٍ الترجمة… 0 من '+todo.length);
 let failure=null;
 const BATCH=8;
 for(let i=0;i<todo.length;i+=BATCH){
  if(bookTr.stop)break;
  const slice=todo.slice(i,i+BATCH);
  try{
   const out=await translateTexts(slice.map(x=>x.en),config);
   const saved=[];
   slice.forEach((item,j)=>{const value=out[j]||'';if(value){item.ar.value=value;saved.push([item.en,value]);}});
   rememberTranslations(saved);
   bookTr.done+=slice.length;
  }catch(error){
   if(error&&error.name==='AbortError')break;
   failure=error;break;
  }
  bookTranslateBar(bookTr.done,todo.length);
  bookTranslateNote('جارٍ الترجمة… '+bookTr.done+' من '+todo.length);
 }
 const running=bookTr.running;bookTr.running=false;
 const parts=[];
 if(bookTr.done)parts.push('تُرجم '+bookTr.done+' من '+todo.length);
 if(fromCache)parts.push(fromCache+' من الذاكرة المحلية');
 if(tooLong)parts.push(tooLong+' نصًا طويلًا تُرك فارغًا');
 if(failure)parts.push('توقف: '+failure.message+' — يمكنك الضغط على «ترجمة المعاني الفارغة» لمحاولة الباقي لاحقًا');
 else if(bookTr.stop)parts.push('أوقفت الترجمة — اضغط الزر لمتابعة الباقي');
 else parts.push('تمت الترجمة، راجعها قبل الحفظ');
 bookTranslateBar(bookTr.stop||failure?bookTr.done:1,bookTr.stop||failure?todo.length:1);
 bookTranslateNote(parts.join(' — ')+'.');
 if(failure&&!running)toast(failure.message);
}

async function saveBook(){
 if(!book)return;
 let unit=$('#book-unit')?.value||'__new';
 const existing=new Set(d.items.filter(x=>x.unit===unit).map(x=>norm(x.text)));
 if(unit==='__new'){
  if(d.units.length>=1000){toast('بلغت الحد الأقصى للوحدات.');return;}
  unit=uid();
  d.units.push({id:unit,name:(book.title||'درس من كتاب').slice(0,200)});
  existing.clear();
 }
 let added=0,skipped=0,empty=0;
 for(const row of document.querySelectorAll('.book-row')){
  if(!row.querySelector('.book-pick').checked)continue;
  const text=row.querySelector('.book-en').value.trim();
  const ar=row.querySelector('.book-ar').value.trim();
  if(!text){empty++;continue;}
  if(existing.has(norm(text))){skipped++;continue;}
  if(d.items.length>=20000){toast('بلغت الحد الأقصى للدروس.');break;}
  existing.add(norm(text));
  d.items.push({id:uid(),unit,type:row.dataset.kind==='sentences'?'sentences':'words',text,ar,emoji:row.dataset.emoji||'',title:''});
  added++;
 }
 if(!added){toast('لم يُحفظ شيء: لم تحدد عناصر جديدة.');return;}
 d.settings.unit=unit;
 await commit();
 book=null;bookDraft={title:'',text:''};parentTab='content';parentUnit=unit;kind='words';
 await persist();
 render();
 toast('حُفظ '+added+' عنصرًا في الدرس'+(skipped?'، وتُرك '+skipped+' مكررًا':'')+(empty?'، وتُرك '+empty+' فارغًا':'')+'.');
}

// Add pasted lines to the unit open in the content tab. The bulk form and the txt/csv import
// both come through here; duplicates inside the unit are skipped, never silently replaced.
async function addBulk(text){
 if(!text||!text.trim())return;
 if(!parentUnit||!d.units.some(u=>u.id===parentUnit)){toast('اختر وحدة أولًا.');return;}
 const existing=new Set(d.items.filter(x=>x.unit===parentUnit&&x.type===kind).map(x=>norm(x.text)));
 let added=0,duplicates=0;
 for(const item of parseBulk(text,kind,parentUnit)){
  if(existing.has(norm(item.text))){duplicates++;continue;}
  if(d.items.length>=20000){toast('بلغت الحد الأقصى للدروس.');break;}
  existing.add(norm(item.text));
  d.items.push(item);added++;
 }
 if(!added){toast(duplicates?'كل السطور موجودة بالفعل في هذا الدرس.':'لم أجد سطورًا لإضافتها.');return;}
 await commit();
 toast('أُضيف '+added+' عنصرًا'+(duplicates?' وتُرك '+duplicates+' مكررًا':'')+'.');
}

function settingsView(){if(!parent)return nav('لوحة ولي الأمر')+empty('الدخول مطلوب');let html=nav('لوحة ولي الأمر')+`<div class="tabs">${parentTabs.map(([v,t])=>b(t,'parenttab',`data-value="${v}" aria-pressed="${parentTab===v}"`,'chip')).join('')}</div>`;if(parentTab==='voice'){const s=d.settings,c=cloudConfig();return html+`<form class="panel" id="prefs"><h2>تخصيص التطبيق</h2>${field('اسم الطفل (اختياري)','p-name',s.name,'text','maxlength="80"')}<div class="fields"><div class="field"><label for="p-locale">اللهجة المطلوبة</label><select id="p-locale"><option value="en-US" ${s.locale==='en-US'?'selected':''}>أمريكية</option><option value="en-GB" ${s.locale==='en-GB'?'selected':''}>بريطانية</option></select></div><div class="field"><label for="p-voice">صوت الجهاز الاحتياطي</label><select id="p-voice">${voiceOptions(s.locale,s.voice)}</select></div>${field('السرعة (0.5 – 1.2)','p-rate',s.rate,'number','min="0.5" max="1.2" step="0.05" required')}${field('التكرار (1 – 5)','p-repeat',s.repeats,'number','min="1" max="5" required')}${field('فاصل التكرار بالثواني (0 – 8)','p-pause',s.pause,'number','min="0" max="8" required')}${field('PIN اختياري (4 إلى 8 أرقام)','p-pin',s.pin,'password','pattern="[0-9]{4,8}" autocomplete="new-password"')}</div><label class="field inline"><input id="p-meaning" type="checkbox" ${s.meaning?'checked':''}>عرض الترجمة للطفل</label><label class="field inline"><input id="p-pictures" type="checkbox" ${s.pictures?'checked':''}>عرض الرموز والصور</label><h2>الصوت السحابي</h2><label class="field inline"><input id="p-cloud-enabled" type="checkbox" ${c.enabled?'checked':''}>استخدام الصوت السحابي</label><div class="fields"><div class="field"><label for="p-provider">المزوّد</label><select id="p-provider">${Object.entries(providers).map(([k,v])=>`<option value="${k}" ${c.provider===k?'selected':''}>${E(v.label)}</option>`).join('')}</select></div><div class="field"><label for="p-model">الموديل</label><select id="p-model">${Object.entries(aiModels).map(([k,v])=>`<option value="${k}" ${c.model===k?'selected':''}>${E(v.label)} — ${v.dailyChars} حرف/يوم</option>`).join('')}</select></div><div class="field"><label for="p-speaker">صوت المعلّم</label><select id="p-speaker">${(aiModels[c.model]?.speakers??[]).map(v=>`<option value="${v}" ${c.speaker===v?'selected':''}>${E(speakerLabels[v]||v)}</option>`).join('')}</select></div><div class="field"><label for="p-cloud-voice">صوت Google (اختياري)</label><select id="p-cloud-voice">${voiceNames.map(v=>'<option value="'+v+'" '+(v===c.voice?'selected':'')+'>'+E(voiceLabels[v]||v)+'</option>').join('')}</select></div></div>${field('رابط Cloudflare Worker','p-cloud-url',c.endpoint,'url','autocomplete="off" placeholder="https://...workers.dev"')}${field('رمز الربط الخاص (64 خانة)','p-cloud-token',c.token,'password','autocomplete="off" maxlength="64"')}<div class="actions">${b('🔐 إنشاء رمز ربط ونسخه','generatetoken')}</div><p class="muted" id="tts-budget">${budgetLine()}</p><div class="actions">${b('تصفير عدّاد اليوم','resetbudget')}</div><p class="notice">الصوت الافتراضي من Cloudflare Workers AI (Aura) على الخطة المجانية: بلا بطاقة ولا اشتراك. الحصة المجانية تُحسب بالحروف وتتجدد كل يوم؛ عندما تنتهي يتحول التطبيق تلقائيًا إلى صوت الجهاز دون رسالة خطأ للطفل. كل صوت يُحفظ بعد أول توليد ولا يُطلب مرة أخرى. مسار Google يبقى خيارًا ويُستخدم فقط إذا اخترته. لا نرسل تسجيلات الميكروفون ولا أسماء الأطفال، فقط نص الدرس.</p><div class="actions"><button class="primary" type="submit">حفظ الإعدادات</button>${b('فحص الاتصال','testcloud')}${b('🔊 تجربة الصوت','testvoice')}</div></form><div class="panel"><h2>استيراد المحتوى والأصوات</h2><p class="muted">اختر كل ما لديك مرة واحدة: ملف ZIP للأصوات، أو ملفات صوتية مباشرة، أو ملف TXT/CSV للكلمات، أو مجلدًا كاملًا. اسم كل ملف صوتي يجب أن يطابق نص العنصر (الكلمة أو الجملة) كما كتبته، مثل Cat.mp3 أو He plays football every day.wav — بلا بيانات إضافية. الملفات الموجودة بالفعل تُترك كما هي، ولن يُحذف أي شيء بصمت.</p><div class="actions"><label class="primary" for="import-any" style="cursor:pointer">📥 استيراد ملفات</label><label class="secondary" for="import-dir" style="cursor:pointer">📁 استيراد مجلد</label><input type="file" id="import-any" accept=".zip,.txt,.csv,.tsv,audio/*" multiple hidden><input type="file" id="import-dir" accept=".zip,.txt,.csv,.tsv,audio/*" webkitdirectory multiple hidden></div><p class="muted" id="unit-coverage"></p><div id="bulk-report" class="muted" role="status" aria-live="polite"></div></div>`;}if(parentTab==='book')return bookPanel();if(parentTab==='exams')return nav('لوحة ولي الأمر')+`<div class="tabs">${parentTabs.map(([v,t])=>b(t,'parenttab',`data-value="${v}" aria-pressed="${parentTab===v}"`,'chip')).join('')}</div>`+examsPanel();if(parentTab==='dashboard')return dashboardView();if(parentTab==='diag')return html+`<div class="panel"><h2>تشخيص التطبيق</h2><div id="diag-body" class="muted">جارٍ الجمع…</div><div class="actions">${b('فحص الاتصال بالخادم','testcloud')}${b('⬇ تصدير تقرير التشخيص','diagreport','','primary')}${b('🗑 مسح الكاش الصوتي','clearcache')}</div><p class="notice">التقرير لا يحتوي رمز الربط ولا أي بيانات شخصية، ويمكن إرساله للمساعدة في حل أي مشكلة.</p></div>`;if(parentTab==='backup')return html+`<div class="panel"><h2>بياناتك على هذا الجهاز</h2><p>التخزين: ${E(storageMode())}. لا يوجد خادم أو مزامنة بين الأجهزة في هذه النسخة.</p><p>احفظ نسخة بعد إضافة الدروس. الملف يحتوي على المحتوى والإعدادات والتقدم وPIN إن وجد، دون تشفير؛ لا تشاركه علنًا.</p><div class="actions">${b('⬇ تنزيل نسخة JSON','export','','primary')}${b('⬆ استعادة نسخة','import')}<input type="file" id="import-file" accept=".json,application/json" hidden></div><p class="notice">الاستعادة تستبدل البيانات بعد فحص الملف وتأكيدك. احتفظ بنسخة من البيانات الحالية أولًا.</p></div><div class="panel"><h2>حزم الدروس (ZIP)</h2><p class="muted">الحزمة تنقل وحدة كاملة مع أصواتها إلى جهاز آخر: الوحدات والعناصر والمعاني والأصوات. لا تحتوي أي مفاتيح أو رموز، ولا تلمس تقدم الطفل عند الاستيراد — الدمج يضيف الجديد فقط ويتجاهل المكرر.</p><div class="select-line"><label for="pack-unit">الوحدة</label><select id="pack-unit"><option value="all">كل الدروس</option>${d.units.map(u=>`<option value="${E(u.id)}">${E(u.name)}</option>`).join('')}</select></div><div class="actions">${b('⬇ تصدير حزمة','exportpack','','primary')}${b('⬆ استيراد حزمة','importpack')}<input type="file" id="pack-file" accept=".zip,application/zip" hidden></div></div>`;if(!d.units.some(u=>u.id===parentUnit))parentUnit=d.units[0]?.id??'';const unit=d.units.find(u=>u.id===parentUnit);const items=d.items.filter(x=>x.unit===parentUnit&&x.type===kind);const edit=editing?d.items.find(x=>x.id===editing):null;return html+`<div class="panel"><h2>إدارة الوحدات</h2><form id="newunit" class="select-line"><input id="unit-name" placeholder="مثال: Unit 2 — My family" maxlength="200" required><button class="primary" type="submit">+ وحدة جديدة</button></form>${unit?`<div class="select-line" style="margin-top:14px"><label for="parent-unit">الوحدة الحالية</label><select id="parent-unit">${unitOptions(parentUnit)}</select>${b('تغيير الاسم','renameunit')}${b('حذف الوحدة','deleteunit','','danger')}</div>`:''}</div>${!unit?empty('أنشئ وحدة أولًا.'): `<div class="panel"><h2>المحتوى</h2><div class="tabs">${Object.entries(types).map(([v,t])=>b(t,'kind',`data-value="${v}" aria-pressed="${kind===v}"`,'chip')).join('')}</div>${edit?`<form id="edititem"><h3>تعديل المحتوى</h3>${kind==='reading'?field('عنوان القطعة','edit-title',edit.title,'text','maxlength="200"'):''}<div class="field"><label for="edit-text">النص الإنجليزي</label><textarea id="edit-text" dir="ltr" maxlength="20000" required>${E(edit.text)}</textarea></div><div class="field"><label for="edit-ar">المعنى العربي (اختياري)</label><textarea id="edit-ar" maxlength="20000">${E(edit.ar)}</textarea></div>${kind==='reading'?`<div class="field"><label for="edit-qs">أسئلة الفهم (سطر لكل سؤال)</label><textarea id="edit-qs" dir="ltr" maxlength="4000" placeholder="What does the cat like? | milk | *fish">${E(qsToText(edit.qs))}</textarea><small>الصيغة: السؤال | اختيار1 | اختيار2 | *الاختيار الصحيح (النجمة قبل الصواب).</small></div>`:''}${field('رمز أو Emoji اختياري','edit-emoji',edit.emoji,'text','maxlength="100"')}<div class="actions"><button class="primary" type="submit">حفظ التعديل</button>${b('إلغاء','canceledit')}</div></form>`:kind==='reading'?`<form id="addreading">${field('عنوان القطعة','reading-title','','text','maxlength="200" required')}<div class="field"><label for="reading-text">القطعة الإنجليزية</label><textarea id="reading-text" dir="ltr" maxlength="20000" required placeholder="I have a little cat.\nMy cat likes milk."></textarea></div><div class="field"><label for="reading-ar">الترجمة العربية (اختياري)</label><textarea id="reading-ar" maxlength="20000"></textarea></div><div class="field"><label for="reading-qs">أسئلة الفهم (اختياري، سطر لكل سؤال)</label><textarea id="reading-qs" dir="ltr" maxlength="4000" placeholder="What does the cat like? | milk | *fish"></textarea></div><button class="primary" type="submit">إضافة القطعة</button></form>`:`<form id="bulk"><label for="bulk-text">أضف ${types[kind]} دفعة واحدة — كل سطر عنصر</label><textarea id="bulk-text" dir="auto" maxlength="100000" required placeholder="${kind==='words'?'Cat = قطة = 🐱\nDog = كلب\nApple':'I love my cat. = أنا أحب قطتي.\nThis is my book.'}"></textarea><p class="muted">استخدم = للفصل بين الإنجليزية والمعنى والرمز الاختياري. الكلمات الشائعة قد تحصل على اقتراح تلقائي من القاموس الداخلي الصغير.</p><button class="primary" type="submit">+ إضافة المحتوى</button></form><div class="actions"><label class="secondary" for="bulk-file" style="cursor:pointer">📄 استيراد قائمة من ملف (txt أو csv)</label><input type="file" id="bulk-file" accept=".txt,.csv,text/plain,text/csv" hidden></div>`}<hr><h3>${types[kind]} (${items.length})</h3>${items.map(x=>`<div class="item-row"><div class="item-info"><b class="english">${E(x.title||x.text.slice(0,130))}</b><div class="muted">${E(x.ar.slice(0,100))} ${E(x.emoji)}</div></div>${b('تعديل','edit',`data-id="${E(x.id)}"`)}${b('🎧 صوت','localaudio',`data-id="${E(x.id)}"`)}${b('حذف','delete',`data-id="${E(x.id)}"`,'danger')}</div>`).join('')||'<p class="muted">لا يوجد محتوى بعد.</p>'}<input type="file" id="local-audio-file" accept="audio/*" hidden></div>`}`;}
function printDoc(html){
 const f=document.createElement('iframe');
 f.setAttribute('aria-hidden','true');
 f.style.cssText='position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;';
 document.body.append(f);
 const doc=f.contentDocument||f.contentWindow.document;
 doc.open();doc.write(html);doc.close();
 setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print();}catch(e){toast('تعذر فتح الطباعة: '+e.message);}setTimeout(()=>f.remove(),60000);},350);
}
function startExam(){const qs=buildQuestions(d,examCfg);if(!qs.length){toast('لا يوجد محتوى كافٍ لبناء الامتحان. أضف كلمات وجملًا.');return;}exam={questions:qs,i:0,answers:[],picked:[],startedAt:Date.now(),qStart:Date.now(),done:false};go('exam');}
function examQuestion(){return exam?.questions[exam.i];}
function examView(){
 if(!exam)return nav('الامتحانات')+empty('ابدأ امتحانًا من لوحة ولي الأمر ← الامتحانات.');
 if(exam.done){const r=scoreExam(exam.questions,exam.answers);const wrong=r.detail.filter(x=>!x.ok);
  return nav('نتيجة الامتحان','home')+`<div class="panel center"><div style="font-size:70px">${r.percent>=80?'🏆':r.percent>=50?'👍':'💪'}</div><h1>${r.correct} من ${r.total}</h1><p>النسبة ${r.percent}%</p></div>${wrong.length?`<div class="panel"><h2>الأخطاء</h2>${wrong.map(x=>`<div class="item-row"><div class="item-info"><b>${E(x.q.prompt||x.q.answer)}</b><div><small>إجابتك: ${E(String(x.given??'—'))} — الصواب: ${E(x.q.answer)}${x.q.explain&&x.q.explain!==x.q.answer?' · '+E(x.q.explain):''}</small></div></div></div>`).join('')}</div>`:'<div class="panel"><p class="good">كل الإجابات صحيحة.</p></div>'}<div class="actions">${b('إعادة الامتحان','examagain','','primary')}${b('🖨 طباعة نموذج الإجابة','printexam')}${b('الرئيسية','home')}</div>`;}
 const q=examQuestion();if(!q)return nav('الامتحان')+empty();
 const answered=exam.answers[exam.i]!==undefined;
 const feedback=exam.lastOk===undefined?'':`<p role="status" class="${exam.lastOk?'good':'error'}">${exam.lastOk?'صحيح ⭐':'الصواب: '+E(q.answer)}${q.explain&&q.explain!==q.answer?' — '+E(q.explain):''}</p>`;
 let body='';
 if(q.type==='dictation'){body=`<div class="field"><label for="exam-text">اكتب ما تسمعه</label><input id="exam-text" class="english" dir="ltr" autocomplete="off" ${answered?'disabled':''}></div>`+b('🔊 استمع','examplay','','secondary')+' '+b('تحقق','examcheck',answered?'disabled':'','primary');}
 else if(q.type==='reorder'){body=`<div class="letters" style="flex-wrap:wrap">${exam.picked.map((i,k)=>`<button class="letter english" data-action="examunpick" data-value="${k}">${E(q.words[i])}</button>`).join('')||'<span class="muted">اختر الكلمات بالترتيب</span>'}</div><div class="letters" style="flex-wrap:wrap;margin-top:12px">${q.words.map((w,i)=>`<button class="letter english" data-action="exampick" data-value="${i}" ${exam.picked.includes(i)||answered?'disabled':''}>${E(w)}</button>`).join('')}</div>`+b('تحقق','examcheck',answered||exam.picked.length!==q.words.length?'disabled':'','primary');}
 else {const prompt=q.type==='listen'?'':`<p class="english" style="font-size:1.4rem"><b>${E(q.prompt)}</b></p>`;
  body=`${prompt}${q.type==='listen'?b('🔊 استمع','examplay','','primary'):''}<div class="game-options">${(q.options||[]).map(o=>`<button class="option ${['meaning','english','listen','comprehension'].includes(q.type)?'english':''} ${answered&&norm(o)===norm(q.answer)?'correct':''}" data-action="examanswer" data-value="${E(o)}" ${answered?'disabled':''}>${E(o)}</button>`).join('')}</div>`;}
 return nav(QUESTION_LABELS[q.type]||'الامتحان','home')+`<div class="panel center"><small>${exam.i+1} من ${exam.questions.length}</small><div class="progressbar"><span style="width:${exam.i/exam.questions.length*100}%"></span></div>${body}${feedback}${answered?b('التالي ←','examnext','','primary'):''}</div>`;
}
async function examAnswer(value){
 const q=examQuestion();if(!q||exam.answers[exam.i]!==undefined)return;
 const ok=norm(value)===norm(q.answer);
 exam.answers[exam.i]=String(value);exam.lastOk=ok;
 recordAnswer(d,{itemId:q.itemId,skill:q.skill,ok,ms:Date.now()-(exam.qStart||Date.now()),given:String(value),expected:q.answer});
 addMinutes(d,20);await persist();render();
}
function examsPanel(){
 const typesHtml=QUESTION_TYPES.map(t=>`<label class="field inline"><input type="checkbox" class="exam-type" value="${t}" ${examCfg.types.includes(t)?'checked':''}>${QUESTION_LABELS[t]}</label>`).join('');
 return `<div class="panel"><h2>بنك الأسئلة والامتحانات</h2><p class="muted">الأسئلة تُبنى من محتواك فقط: الكلمات والجمل والقواعد وأسئلة الفهم. لا نولّد سؤالًا من غير محتوى.</p>
 <div class="fields"><div class="field"><label for="exam-count">عدد الأسئلة</label><select id="exam-count">${[5,10,15,20,30].map(n=>`<option value="${n}" ${examCfg.count===n?'selected':''}>${n}</option>`).join('')}</select></div>
 <div class="field"><label for="exam-diff">الصعوبة</label><select id="exam-diff"><option value="all" ${examCfg.difficulty==='all'?'selected':''}>كل المستويات</option><option value="easy" ${examCfg.difficulty==='easy'?'selected':''}>جديد وقيد التعلم</option><option value="hard" ${examCfg.difficulty==='hard'?'selected':''}>للمراجعة والأخطاء</option></select></div>
 <div class="field"><label for="exam-units">الوحدات</label><select id="exam-units"><option value="all">كل الدروس</option>${d.units.map(u=>`<option value="${E(u.id)}" ${examCfg.units===u.id?'selected':''}>${E(u.name)}</option>`).join('')}</select></div></div>
 <div class="fields">${typesHtml}</div>
 <div class="actions"><button class="primary" data-action="examstart">▶ ابدأ الامتحان</button>${b('🖨 امتحان','printexam')}${b('🖨 ورقة عمل','printworksheet')}</div></div>
 <div class="panel"><h2>الطباعة</h2><p class="muted">كل ورقة تُطبع A4 بالأبيض والأسود، والوحدات تُختار من القائمة أعلاه.</p><div class="actions">${b('📓 كراسة كلمات','printnotebook')}${b('🃏 كروت كلمات','printflashcards')}${b('📊 تقرير الطفل','printreport')}</div></div>`;
}
const skillNames={meaning:'المعنى',listening:'الاستماع',spelling:'التهجئة',writing:'الكتابة'};
const masteryNames={new:'جديد',learning:'قيد التعلم',review:'للمراجعة',mastered:'متقن',fading:'معرض للنسيان'};
function dashboardView(){
 const st=dashboardStats(d),ex=examPlan(d),rows=[];
 rows.push(`<div class="stats"><div class="stat"><b>${st.minutesToday}</b>دقيقة اليوم</div><div class="stat"><b>${st.minutesWeek}</b>دقيقة هذا الأسبوع</div><div class="stat"><b>${st.accuracyWeek===null?'—':st.accuracyWeek+'%'}</b>دقة الأسبوع</div><div class="stat"><b>${st.dueNow}</b>للمراجعة الآن</div></div>`);
 rows.push('<h2>مستوى الكلمات</h2><p class="muted">محسوب من إجابات الطفل الفعلية، وليس تقديرًا.</p>');
 rows.push(`<div class="item-row"><div class="item-info"><b>${masteryNames.mastered}</b><div><small>${st.counts.mastered} كلمة</small></div></div></div><div class="item-row"><div class="item-info"><b>${masteryNames.review}</b><div><small>${st.counts.review} كلمة</small></div></div></div><div class="item-row"><div class="item-info"><b>${masteryNames.learning}</b><div><small>${st.counts.learning} كلمة</small></div></div></div><div class="item-row"><div class="item-info"><b>${masteryNames.fading}</b><div><small>${st.counts.fading} كلمة</small></div></div></div><div class="item-row"><div class="item-info"><b>${masteryNames.new}</b><div><small>${st.counts.new} كلمة</small></div></div></div>`);
 rows.push('<h2>المهارات</h2>');
 for(const k of SKILLS){const v=st.skills[k];rows.push(`<div class="item-row"><div class="item-info"><b>${skillNames[k]}</b><div><small>${v.attempts?`${v.correct}/${v.attempts} — دقة ${v.accuracy}%`:'لا محاولات بعد'}</small></div></div></div>`);}
 if(st.weakest)rows.push(`<p class="notice">أضعف مهارة حاليًا: ${skillNames[st.weakest]}. رحلة اليوم تعطيها أولوية تلقائيًا.</p>`);
 rows.push(`<div class="field"><label for="d-listens">مرات السماع قبل الإجابة (مختبر الاستماع)</label><select id="d-listens">${[1,2,3].map(m=>`<option value="${m}" ${d.settings.maxListens===m?'selected':''}>${m}</option>`).join('')}</select></div><div class="field"><label for="d-daily">مدة رحلة اليوم</label><select id="d-daily">${DAILY_MINUTES.map(m=>`<option value="${m}" ${d.settings.dailyMinutes===m?'selected':''}>${m} دقيقة</option>`).join('')}</select></div>`);
 let html=nav('لوحة ولي الأمر')+`<div class="tabs">${parentTabs.map(([v,t])=>b(t,'parenttab',`data-value="${v}" aria-pressed="${parentTab===v}"`,'chip')).join('')}</div>`;
 html+=`<div class="panel"><h2>متابعة التقدم</h2>${rows.join('')}</div>`;
 const unitOpts=`<option value="all" ${d.settings.examUnits==='all'?'selected':''}>كل الدروس</option>`+d.units.map(u=>`<option value="${E(u.id)}" ${d.settings.examUnits===u.id?'selected':''}>${E(u.name)}</option>`).join('');
 html+=`<div class="panel"><h2>خطة الامتحان</h2><form id="exam"><div class="fields"><div class="field"><label for="exam-date">تاريخ الامتحان</label><input id="exam-date" type="date" value="${E(d.settings.examDate)}"></div><div class="field"><label for="exam-unit">الوحدات المطلوبة</label><select id="exam-unit">${unitOpts}</select></div></div><div class="actions"><button class="primary" type="submit">حفظ الخطة</button></div></form>`;
 if(ex)html+=`<p>باقي <b>${ex.days}</b> يوم. المطلوب ${ex.total} كلمة، أتقن منها ${ex.mastered}، والباقي ${ex.remaining}. الهدف اليومي ${ex.perDay} كلمة.</p>${ex.todayItems.length?`<p class="muted">كلمات اليوم: ${ex.todayItems.map(E).join(' · ')}</p>`:'<p class="good">كل كلمات الامتحان متقنة.</p>'}`;
 else html+=`<p class="muted">لم تحدد تاريخ امتحان بعد. حدده لتظهر خطة يومية تتعدل حسب تقدم الطفل.</p>`;
 html+=`</div>`;
 const errs=(d.errors||[]).slice(0,12).map(e=>{const x=d.items.find(z=>z.id===e.itemId);return x?`<div class="item-row"><div class="item-info"><b class="english">${E(x.text)}</b><div><small>${skillNames[e.skill]}${e.given?` — إجابته: ${E(e.given)}`:''}${e.expected?` — الصواب: ${E(e.expected)}`:''}</small></div></div></div>`:'';}).filter(Boolean).join('');
 html+=`<div class="panel"><h2>بنك الأخطاء</h2><p class="muted">${(d.errors||[]).length} خطأ محفوظ. يخرج الخطأ من البنك بعد إجابة صحيحة عليه، ويعود لو تكرر.</p>${errs||'<p>لا أخطاء مسجلة حتى الآن.</p>'}<div class="actions">${b('🎯 تدريب على الأخطاء','trainerrors','','primary')}</div></div>`;
 return html;
}
async function refreshDiag(){
 const el=$('#diag-body');if(!el||!d)return;
 const c=cloudConfig(),bg=ttsBudget(c);
 let reg=null;try{reg=await navigator.serviceWorker?.getRegistration?.();}catch{}
 let est={};try{est=(await navigator.storage?.estimate?.())||{};}catch{}
 const clips=await cloudCacheCount(),localCount=await countLocalAudio(),localBytes=await localAudioBytes();
 const counts={};for(const x of d.items)counts[x.type]=(counts[x.type]||0)+1;
 const rows=[
  ['إصدار التطبيق',APP_VERSION],
  ['الاتصال',navigator.onLine?'متصل بالإنترنت':'دون اتصال'],
  ['Service Worker',reg?(reg.active?'مفعّل':'مسجّل بدون نسخة نشطة'):'غير مسجّل'],
  ['التخزين',storageMode()],
  ['مساحة التخزين',est.quota?Math.round((est.usage||0)/1048576)+' م.ب مستخدمة من '+Math.round(est.quota/1048576)+' م.ب':'غير معروفة على هذا المتصفح'],
  ['الوحدات',String(d.units.length)],
  ['العناصر',Object.entries(counts).map(([k,v])=>types[k]+': '+v).join(' · ')||'0'],
  ['أصوات مستوردة',localCount+' ملف ('+Math.round(localBytes/1024)+' ك.ب)'],
  ['مقاطع صوتية سحابية محفوظة',String(clips)],
  ['المحرك النشط',c.enabled?(c.provider==='gemini'?'Google Gemini TTS — '+c.voice:'Workers AI — '+c.model+' / '+c.speaker):'صوت الجهاز'],
  ['حصة اليوم',bg.limit?bg.used+' من '+bg.limit+' حرف':'—'],
  ['آخر الأخطاء',diagErrors.length?diagErrors.slice(0,3).map(e=>e.message).join(' | '):'لا شيء']
 ];
 el.innerHTML=rows.map(([k,v])=>`<div class="item-row"><div class="item-info"><b>${E(k)}</b><div><small>${E(v)}</small></div></div></div>`).join('');
}
async function exportPack(unitId){
 const meta=packMeta(d,unitId==='all'?'':unitId);
 if(!meta.items.length){toast('لا يوجد محتوى لتصديره في هذا الاختيار.');return;}
 const files=[{name:'pack.json',data:JSON.stringify(meta,null,1)}];
 let audio=0;
 for(const x of meta.items){
  const blob=await getLocalAudio(x.text);
  if(!blob)continue;
  const type=(blob.type||'').toLowerCase();
  const ext=type.includes('wav')?'wav':type.includes('mpeg')||type.includes('mp3')?'mp3':type.includes('ogg')?'ogg':type.includes('webm')?'webm':type.includes('mp4')||type.includes('m4a')?'m4a':'bin';
  files.push({name:'audio/'+nameKey(x.text)+'.'+ext,data:new Uint8Array(await blob.arrayBuffer())});
  audio++;
 }
 const zip=zipWrite(files);
 const url=URL.createObjectURL(zip),a=document.createElement('a');
 const label=unitId==='all'?'all':(d.units.find(u=>u.id===unitId)?.name||'unit').replace(/[^\w\u0600-\u06FF -]/g,'').trim().slice(0,40)||'unit';
 a.href=url;a.download='little-english-pack-'+label+'-'+new Date().toISOString().slice(0,10)+'.zip';a.click();
 setTimeout(()=>URL.revokeObjectURL(url),2000);
 toast('تم تصدير '+meta.items.length+' عنصر و'+audio+' ملف صوتي.');
}
async function importPack(file){
 const buf=await file.arrayBuffer();
 const entries=zipEntries(buf);
 const metaEntry=entries.find(e=>e.name==='pack.json'||e.name.endsWith('/pack.json'));
 if(!metaEntry)throw Error('الحزمة لا تحتوي ملف pack.json');
 const pack=validatePack(JSON.parse(await (await zipBlob(buf,metaEntry)).text()));
 const audioEntries=entries.filter(e=>/^audio\//.test(e.name)&&/\.(mp3|wav|m4a|ogg|aac|opus|webm|flac)$/i.test(e.name));
 if(!confirm('الحزمة فيها '+pack.units.length+' وحدة و'+pack.items.length+' عنصر و'+audioEntries.length+' ملف صوتي.\nسيتم الدمج مع بياناتك الحالية: يضيف الجديد فقط ولا يحذف شيئًا ولا يمس تقدم الطفل. نكمل؟'))return;
 const report=mergePack(d,pack);
 const byKey=new Map();for(const x of d.items){const k=nameKey(x.text);if(k&&!byKey.has(k))byKey.set(k,x);}
 let saved=0,skipped=0;
 for(const e of audioEntries){
  const item=byKey.get(nameKey(e.name));
  if(!item){skipped++;continue;}
  try{const blob=await zipBlob(buf,e);if(!blob.size||blob.size>8*1024*1024){skipped++;continue;}await saveLocalAudio(item.text,blob);saved++;}
  catch{skipped++;}
 }
 await commit();
 toast('تم الاستيراد: '+report.unitsAdded+' وحدة و'+report.itemsAdded+' عنصر و'+saved+' صوت'+(report.itemsSkipped?' — تجاهلنا '+report.itemsSkipped+' مكرر':'')+(skipped?' — '+skipped+' ملف بلا مطابقة':'')+'.');
}
async function exportDiag(){
 const c=cloudConfig(),bg=ttsBudget(c);
 let reg=null;try{reg=await navigator.serviceWorker?.getRegistration?.();}catch{}
 let est={};try{est=(await navigator.storage?.estimate?.())||{};}catch{}
 const report={app:'Little English',version:APP_VERSION,generatedAt:new Date().toISOString(),online:navigator.onLine,serviceWorker:reg?(reg.active?'active':'registered'):'none',storageMode:storageMode(),storage:est,counts:{units:d.units.length,items:d.items.length},audio:{imported:await countLocalAudio(),importedBytes:await localAudioBytes(),cloudClips:await cloudCacheCount()},engine:{enabled:c.enabled,provider:c.provider,model:c.model,speaker:c.speaker,endpointHost:c.endpoint?new URL(c.endpoint).host:''},budget:bg,errors:diagErrors};
 const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='little-english-diagnostics-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
async function refreshCoverage(){const el=$('#unit-coverage');if(!el||!d)return;const items=d.items.filter(x=>x.unit===parentUnit);let n=0;for(const x of items){if(await hasLocalAudio(x.text))n++;}el.textContent='الوحدة الحالية: '+n+' من '+items.length+' عنصرًا لها صوت محلي.';}

async function handleImportFiles(files){
 const audioFiles=[],zips=[],content=[];
 for(const f of files){const n=String(f.name||'').toLowerCase();
  if(n.endsWith('.zip'))zips.push(f);
  else if(/\.(txt|tsv|csv)$/.test(n))content.push(f);
  else if((f.type||'').startsWith('audio/')||/\.(mp3|wav|m4a|ogg|aac|opus|webm|flac)$/.test(n))audioFiles.push(f);
 }
 const byKey=new Map();
 for(const x of d.items){const k=nameKey(x.text);if(k&&!byKey.has(k))byKey.set(k,x);}
 const have=new Map();
 for(const x of d.items){have.set(x.id,await hasLocalAudio(x.text));}
 const out={audioMatched:0,audioSkipped:0,audioUnmatched:[],audioFailed:[],contentAdded:0,contentSkipped:0,zipFiles:0};
 async function put(item,blob,label){
  if(have.get(item.id)){out.audioSkipped++;return;}
  if(!blob||!blob.size)throw Error('ملف فارغ');
  if(blob.size>8*1024*1024)throw Error('أكبر من 8 ميجابايت');
  await saveLocalAudio(item.text,blob);have.set(item.id,true);out.audioMatched++;
 }
 async function one(name,blob){const k=nameKey(name);const item=k?byKey.get(k):null;if(!item){out.audioUnmatched.push(String(name).split('/').pop());return;}try{await put(item,blob,name);}catch(e){out.audioFailed.push(String(name).split('/').pop()+' ('+e.message+')');}}
 for(const f of content){
  try{const text=await f.text();const before=d.items.length;
   if(/\.csv$/i.test(f.name))addBulk(csvToLines(parseCsv(text)));else addBulk(text);
   out.contentAdded+=d.items.length-before;
  }catch(e){toast('ملف '+f.name+': '+e.message);}
 }
 if(out.contentAdded)await commit();
 const batch=[];
 for(const f of audioFiles)batch.push({name:f.name,get:async()=>f});
 for(const z of zips){
  try{
   const buf=await z.arrayBuffer();
   const entries=zipEntries(buf).filter(e=>/\.(mp3|wav|m4a|ogg|aac|opus|webm|flac)$/i.test(e.name));
   out.zipFiles+=entries.length;
   for(const e of entries)batch.push({name:e.name,get:async()=>zipBlob(buf,e)});
  }catch(e){toast('ZIP '+z.name+': '+e.message);}
 }
 for(let i=0;i<batch.length;i++){
  const b=batch[i];
  try{await one(b.name,await b.get());}catch(e){out.audioFailed.push(String(b.name).split('/').pop()+' ('+e.message+')');}
  if(i%8===7){$('#bulk-report').textContent='جارٍ الاستيراد… '+(i+1)+' من '+batch.length;await new Promise(r=>setTimeout(r,0));}
 }
 const items=d.items;let missing=0;const missingSample=[];
 for(const x of items){if(!have.get(x.id)){missing++;if(missingSample.length<8)missingSample.push(x.text.slice(0,40));}}
 out.wordsWithoutAudio=missing;out.wordsWithoutSample=missingSample;
 return out;
}

function renderBulkReport(r,total){
 const el=$('#bulk-report');if(!el)return;
 const L=[];
 L.push('استيراد: '+(r.contentAdded||0)+' عنصر نصي جديد'+(r.contentSkipped?'، '+r.contentSkipped+' مكرر':'')+'.');
 L.push('أصوات مطابقة: '+(r.audioMatched||0)+'، موجودة من قبل: '+(r.audioSkipped||0)+'.');
 if(r.zipFiles)L.push('ملفات صوتية داخل ZIP: '+r.zipFiles+'.');
 if(r.audioUnmatched.length)L.push('ملفات صوت بلا كلمة مطابقة ('+r.audioUnmatched.length+'): '+r.audioUnmatched.slice(0,10).join(', ')+(r.audioUnmatched.length>10?' …':'')+'.');
 if(r.audioFailed.length)L.push('فشل ('+r.audioFailed.length+'): '+r.audioFailed.slice(0,8).join(', ')+'.');
 L.push('عناصر بلا صوت حتى الآن: '+(r.wordsWithoutAudio||0)+(r.wordsWithoutSample&&r.wordsWithoutSample.length?' — مثل: '+r.wordsWithoutSample.join(', '):'')+'.');
 el.textContent=L.join(' ');
 refreshCoverage();
}

function readCloudFields(){return validateCloudConfig({enabled:$('#p-cloud-enabled').checked,endpoint:$('#p-cloud-url').value,token:$('#p-cloud-token').value,provider:$('#p-provider').value,model:$('#p-model').value,speaker:$('#p-speaker').value,voice:$('#p-cloud-voice').value});}
function budgetLine(){const b=ttsBudget(cloudConfig());if(!cloudConfig().enabled)return 'الصوت السحابي غير مفعّل حاليًا — سيُستخدم صوت الجهاز.';if(b.provider==='gemini')return 'مسار Google لا يعرض حصة هنا.';return 'استُخدم اليوم '+b.used+' من '+b.limit+' حرف — المتبقي '+b.remaining+' ('+b.date+').';}
function voiceOptions(locale,selected){const voices=speaker.voices().filter(v=>v.lang.replace('_','-').toLowerCase()===locale.toLowerCase());return '<option value="">تلقائي حسب اللهجة</option>'+voices.map(v=>`<option value="${E(v.voiceURI)}" ${v.voiceURI===selected?'selected':''}>${E(v.name)}${v.localService?' — محلي':''}</option>`).join('');}
function gate(){if(parent){go('settings');return;}const a=6+Math.floor(Math.random()*4),c=3+Math.floor(Math.random()*5);challenge=d.settings.pin||String(a+c);$('#gate-prompt').textContent=d.settings.pin?'أدخل رقم PIN الخاص بولي الأمر.':`ما ناتج ${a} + ${c}؟`;$('#gate-answer').value='';$('#gate-answer').type=d.settings.pin?'password':'text';$('#gate-error').textContent='';$('#gate').showModal();$('#gate-answer').focus();}
function enterGate(){if($('#gate-answer').value.trim().replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c))!==challenge){$('#gate-error').textContent='الإجابة غير صحيحة.';return;}$('#gate').close();parent=true;go('settings');}
$('#gate-submit').addEventListener('click',enterGate);$('#gate-answer').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();enterGate();}});
function exportData(){const blob=new Blob([JSON.stringify(d,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`little-english-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
async function startRec(){if(recording||!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){toast('التسجيل غير متاح الآن؛ استخدم اتصال HTTPS ومتصفحًا يدعم الميكروفون.');return;}speaker.stop();const epoch=++recEpoch;try{const st=await navigator.mediaDevices.getUserMedia({audio:true});if(epoch!==recEpoch||page!=='detail'){st.getTracks().forEach(t=>t.stop());return;}stream=st;const r=new MediaRecorder(st),chunks=[];recording=r;r.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};r.onstop=()=>{st.getTracks().forEach(t=>t.stop());if(epoch!==recEpoch)return;recording=null;stream=null;if(clip)URL.revokeObjectURL(clip);clip=URL.createObjectURL(new Blob(chunks,{type:r.mimeType||'audio/webm'}));const area=$('#record-area');if(area){area.textContent='استمع إلى تسجيلك (مؤقت على هذا الجهاز).';const a=document.createElement('audio');a.controls=true;a.src=clip;area.append(a);$('#recstop').disabled=true;}};r.start();$('#recstop').disabled=false;$('#record-area').textContent='جاري التسجيل…';setTimeout(()=>{if(epoch===recEpoch&&r.state==='recording')r.stop();},60000);}catch{stream?.getTracks().forEach(t=>t.stop());stream=null;recording=null;toast('تعذر فتح الميكروفون. تحقق من الإذن.');}}
async function commit(){await persist();render();}
document.addEventListener('click',async e=>{const el=e.target.closest('[data-action]');if(!el||el.disabled||!d)return;const a=el.dataset.action,v=el.dataset.value,id=el.dataset.id;if(['home','words','sentences','reading','grammar','letters','games','progress'].includes(a)){go(a);return;}if(a==='settings'){gate();return;}if(a==='open'){if(!d.items.some(x=>x.id===id))return;current=id;go('detail');playDetail('say');return;}if(['say','spell','sequence','wordwise','linewise'].includes(a)){playDetail(a);return;}if(a==='letter'||a==='token'){play([{text:a==='letter'?letterName(v,d.settings.locale):v,key:el.dataset.highlight}],false);return;}if(a==='stop'){speaker.stop();return;}if(a==='record'){startRec();return;}if(a==='recstop'){if(recording?.state==='recording')recording.stop();return;}if(a==='review'){startGame('meaning',true);return;}if(a==='journey'){startJourney();return;}if(a==='examstart'){startExam();return;}if(a==='examanswer'){await examAnswer(v);return;}if(a==='examcheck'){const q=examQuestion();if(!q)return;const value=q.type==='reorder'?exam.picked.map(i=>q.words[i]).join(' '):($('#exam-text')?.value??'');if(!String(value).trim()){toast('أجب أولًا.');return;}await examAnswer(value);return;}if(a==='exampick'){if(!exam.answers[exam.i]&&!exam.picked.includes(+v)){exam.picked.push(+v);render();}return;}if(a==='examunpick'){if(!exam.answers[exam.i]){exam.picked.splice(+v,1);render();}return;}if(a==='examnext'){speaker.stop();exam.i++;exam.picked=[];exam.lastOk=undefined;exam.qStart=Date.now();if(exam.i>=exam.questions.length)exam.done=true;render();return;}if(a==='examplay'){const q=examQuestion();if(q)play([{text:q.answer}],false);return;}if(a==='examagain'){startExam();return;}if(a==='printexam'){printDoc(printHTML('exam',d,{count:examCfg.count,difficulty:examCfg.difficulty,types:examCfg.types,units:examCfg.units}));return;}if(a==='printworksheet'){printDoc(printHTML('worksheet',d,{count:examCfg.count,difficulty:examCfg.difficulty,types:examCfg.types,units:examCfg.units}));return;}if(a==='printnotebook'){printDoc(printHTML('notebook',d,{units:examCfg.units}));return;}if(a==='printflashcards'){printDoc(printHTML('flashcards',d,{units:examCfg.units}));return;}if(a==='printreport'){printDoc(printHTML('report',d,{}));return;}if(a==='labs'){go('labs');return;}if(a==='phonics'){go('phonicsLab');return;}if(a==='listening'){go('listeningLab');return;}if(a==='grammarlab'){go('grammarLab');return;}if(a==='sayword'){play([{text:v}],false);return;}if(a==='pairgame'){startPairs();return;}if(a==='pairplay'){if(pair.plays<d.settings.maxListens){pair.plays++;play([{text:pair.pick}],false);render();}return;}if(a==='pairanswer'){await answerPair(v);return;}if(a==='pairnext'){pair.i++;if(pair.i>=pair.list.length){pair=null;go('labs');return;}preparePair();render();return;}if(a==='listenpics'){startGame('listen');return;}if(a==='listenwrite'){startGame('dictation');return;}if(a==='orderstart'){startOrder(v);return;}if(a==='orderpick'){if(!order.answered&&!order.picked.includes(+v)){order.picked.push(+v);render();}return;}if(a==='orderunpick'){order.picked.splice(+v,1);render();return;}if(a==='ordercheck'){await checkOrder();return;}if(a==='readsize'){d.settings.readingSize=((d.settings.readingSize||2)%3)+1;await persist();render();return;}if(a==='readtrans'){d.settings.meaning=!d.settings.meaning;await persist();render();return;}if(a==='answerq'){const x=d.items.find(z=>z.id===current);const parts=v.split(':');const qi=Number(parts[0]),oi=Number(parts[1]);const q=readingQuestions(x)[qi];if(!q||qAnswers[current+':'+qi]!==undefined)return;qAnswers[current+':'+qi]=oi;recordAnswer(d,{itemId:x.id,skill:'meaning',ok:oi===q.a,given:q.options[oi],expected:q.options[q.a]});await persist();render();return;}if(a==='trainerrors'){const list=(d.errors||[]).map(e=>({id:e.itemId,mode:{meaning:'meaning',listening:'listen',spelling:'spell',writing:'dictation'}[e.skill]})).filter(q=>q.id&&d.items.some(x=>x.id===q.id));if(!list.length){toast('لا توجد أخطاء للتدريب عليها.');return;}game={questions:list.slice(0,15),pool:activeItems('words').map(x=>x.id),i:0,correct:0,answered:false,selected:[],options:[],feedback:'',journey:true,startedAt:Date.now()};prepare();go('game');return;}if(a==='startgame'){startGame(v);return;}if(a==='gameaudio'){const x=d.items.find(z=>z.id===game?.questions[game.i]?.id);if(x)play([{text:x.text}],false);return;}if(a==='answer'){await answer(v);return;}if(a==='pickletter'){if(!game.answered&&!game.selected.includes(+v)){game.selected.push(+v);render();}return;}if(a==='unletter'){game.selected=game.selected.filter(i=>i!==+v);render();return;}if(a==='checkspell'){await answer(game.selected.map(i=>game.options.find(z=>z.i===i).c).join(''));return;}if(a==='checkdict'){const text=$('#dictation').value;if(!text.trim()){toast('اكتب إجابتك أولًا.');return;}await answer(text);return;}if(a==='nextquestion'){if(!game.answered)return;speaker.stop();game.i++;if(game.journey&&game.i>=game.questions.length){await finishJourney();return;}prepare();render();return;}if(!parent||page!=='settings')return;if(a==='parenttab'){speaker.stop();parentTab=v;editing=null;render();if(v==='voice')setTimeout(refreshCoverage,0);if(v==='diag')setTimeout(refreshDiag,0);}else if(a==='generatetoken'){const token=createFamilyToken();$('#p-cloud-token').value=token;try{saveCloudConfig({enabled:false,endpoint:$('#p-cloud-url').value,token,voice:$('#p-cloud-voice').value});}catch{}try{await navigator.clipboard.writeText(token);toast('تم إنشاء رمز الربط وحفظه ونسخه. الصقه في Cloudflare باسم APP_TOKEN.');}catch{toast('تم إنشاء الرمز وحفظه؛ انسخه من الحقل يدويًا.');}}else if(a==='resetbudget'){ttsBudgetReset();render();toast('تم تصفير عدّاد اليوم.');}else if(a==='exportpack'){await exportPack($('#pack-unit')?.value||'all');}else if(a==='importpack'){$('#pack-file').click();}else if(a==='diagreport'){await exportDiag();toast('تم تنزيل تقرير التشخيص.');}else if(a==='clearcache'){if(confirm('مسح المقاطع الصوتية المحفوظة؟ ستُولَّد مرة أخرى عند الحاجة، ولن تُحذف دروسك.')){await clearCloudCache();toast('تم مسح الكاش الصوتي.');render();}}else if(a==='testcloud'){try{const result=await cloudHealth(readCloudFields());toast('الاتصال ناجح — '+result.model);}catch(err){toast('فشل فحص الاتصال: '+err.message);}}else if(a==='kind'){kind=v;editing=null;render();}else if(a==='edit'){editing=id;render();}else if(a==='canceledit'){editing=null;render();}else if(a==='localaudio'){localAudioTarget=id;const f=$('#local-audio-file');if(f){f.value='';f.click();}}else if(a==='delete'){if(confirm('حذف هذا المحتوى وتقدمه؟')){d.items=d.items.filter(x=>x.id!==id);delete d.progress[id];editing=null;await commit();}}else if(a==='renameunit'){const unit=d.units.find(x=>x.id===parentUnit),name=prompt('اسم الوحدة الجديد',unit.name)?.trim();if(name&&name.length<=200){unit.name=name;await commit();}}else if(a==='deleteunit'){if(confirm('حذف الوحدة وكل دروسها ونتائجها؟')){for(const x of d.items.filter(x=>x.unit===parentUnit))delete d.progress[x.id];d.items=d.items.filter(x=>x.unit!==parentUnit);d.units=d.units.filter(x=>x.id!==parentUnit);if(d.settings.unit===parentUnit)d.settings.unit='all';parentUnit='';editing=null;await commit();}}else if(a==='export')exportData();else if(a==='import')$('#import-file').click();else if(a==='testvoice'){try{const s={...d.settings,locale:$('#p-locale').value,voice:$('#p-voice').value,rate:Number($('#p-rate').value)||.85,cloud:readCloudFields()};speaker.play([{text:'Hello! Let us learn English together.'},{text:'Cat.',gap:300},{text:'I have a little cat.'}],s);}catch(e){toast(e.message);}}else if(a==='bookanalyze'){await bookAnalyze();}else if(a==='booksave'){bookTr.stop=true;await saveBook();}else if(a==='booktranslate'){await translateBookMeanings();}else if(a==='booktranslatestop'){bookTr.stop=true;bookTranslateNote('جارٍ الإيقاف بعد الدفعة الحالية…');}else if(a==='bookclear'){book=null;bookDraft={title:'',text:''};render();}else if(a==='bookall'||a==='booknone'){document.querySelectorAll(`.book-row[data-kind="${v}"] .book-pick`).forEach(c=>{c.checked=a==='bookall';});bookUpdateCount(v);}});
document.addEventListener('input',e=>{if(!d)return;if(e.target.id==='book-text')bookDraft.text=e.target.value;else if(e.target.id==='book-title')bookDraft.title=e.target.value;});
document.addEventListener('change',async e=>{if(!d)return;const {id,value}=e.target;if(e.target.classList&&e.target.classList.contains('book-pick')){const row=e.target.closest('.book-row');if(row)bookUpdateCount(row.dataset.kind);return;}if(e.target.classList&&e.target.classList.contains('exam-type')){const t=e.target.value;if(e.target.checked){if(!examCfg.types.includes(t))examCfg.types.push(t);}else{examCfg.types=examCfg.types.filter(x=>x!==t);}if(!examCfg.types.length){examCfg.types=[t];e.target.checked=true;toast('لازم نوع سؤال واحد على الأقل.');}return;}if(id==='unit-filter'){d.settings.unit=value;await commit();}else if(id==='rate'||id==='repeats'){speaker.stop();d.settings[id]=Number(value);await persist();}else if(parent&&page==='settings'){if(id==='parent-unit'){parentUnit=value;editing=null;render();}else if(id==='exam-count'){examCfg.count=Number(value);}
 else if(id==='exam-diff'){examCfg.difficulty=value;}
 else if(id==='exam-units'){examCfg.units=value;}
 else if(id==='d-listens'){d.settings.maxListens=Number(value);await commit();toast('مرات السماع: '+value+'.');}else if(id==='d-daily'){d.settings.dailyMinutes=Number(value);await commit();toast('مدة رحلة اليوم: '+value+' دقيقة.');}else if(id==='p-locale')$('#p-voice').innerHTML=voiceOptions(value,'');else if(id==='p-model'){const cur=aiModels[value]?.speakers??[];$('#p-speaker').innerHTML=cur.map(v=>`<option value="${v}">${E(speakerLabels[v]||v)}</option>`).join('');}else if(id==='import-any'||id==='import-dir'){const files=[...(e.target.files||[])];if(!files.length){e.target.value='';return;}toast('جارٍ الاستيراد…');try{const rep=await handleImportFiles(files);renderBulkReport(rep,files.length);toast('انتهى الاستيراد.');}catch(err){toast('فشل الاستيراد: '+err.message);}finally{e.target.value='';}return;}
 else if(id==='book-file'){const f=e.target.files[0];if(!f){e.target.value='';return;}toast('جارٍ قراءة الملف…');try{await bookFromFile(f);}finally{e.target.value='';}return;} else if(id==='local-audio-file'){const f=e.target.files[0];if(!f)return;const item=d.items.find(x=>x.id===localAudioTarget);if(!item){toast('لم يتم اختيار عنصر.');return;}try{if(f.size>8*1024*1024)throw Error('الملف أكبر من 8 ميجابايت');await saveLocalAudio(item.text,f);toast('تم حفظ الصوت المحلي لهذا العنصر.');}catch(err){toast('لم يتم الحفظ: '+err.message);}finally{e.target.value='';}return;}
 else if(id==='pack-file'){const f=e.target.files[0];if(!f)return;try{toast('جارٍ قراءة الحزمة…');await importPack(f);}catch(err){toast('لم تتم الاستيراد: '+err.message);}finally{e.target.value='';}return;}else if(id==='import-file'){const f=e.target.files[0];if(!f)return;try{if(f.size>30*1024*1024)throw Error('الملف كبير جدًا');const next=validate(JSON.parse(await f.text()));if(confirm('استبدال البيانات الحالية بالنسخة المختارة؟')){await save(next);d=next;parentUnit='';editing=null;go('home');toast('تمت الاستعادة.');}}catch(err){toast('لم تتم الاستعادة: '+err.message);}finally{e.target.value='';}}}});
document.addEventListener('submit',async e=>{if(!parent||page!=='settings')return;e.preventDefault();const id=e.target.id;if(id==='exam'){const date=$('#exam-date').value;d.settings.examDate=/^\d{4}-\d{2}-\d{2}$/.test(date)?date:'';d.settings.examUnits=$('#exam-unit').value;await commit();toast(d.settings.examDate?'تم حفظ خطة الامتحان.':'تم إلغاء تاريخ الامتحان.');return;}if(id==='newunit'){const name=$('#unit-name').value.trim();if(!name)return;if(d.units.length>=1000){toast('بلغت الحد الأقصى للوحدات.');return;}parentUnit=uid();d.units.push({id:parentUnit,name});editing=null;}else if(id==='bulk'){addBulk($('#bulk-text').value);}else if(id==='addreading'){const text=$('#reading-text').value.trim(),title=$('#reading-title').value.trim();if(!text||!title)return;if(d.items.length>=20000){toast('بلغت الحد الأقصى للدروس.');return;}d.items.push({id:uid(),unit:parentUnit,type:'reading',title,text,ar:$('#reading-ar').value.trim(),emoji:'',qs:textToQs($('#reading-qs')?.value||'')});}else if(id==='edititem'){const x=d.items.find(x=>x.id===editing),text=$('#edit-text').value.trim();if(!x||!text)return;if(x.text!==text||x.ar!==$('#edit-ar').value.trim())delete d.progress[x.id];Object.assign(x,{text,ar:$('#edit-ar').value.trim(),emoji:$('#edit-emoji').value.trim(),title:$('#edit-title')?.value.trim()??''});if($('#edit-qs'))x.qs=textToQs($('#edit-qs').value);editing=null;}else if(id==='prefs'){try{saveCloudConfig(readCloudFields());}catch(e){toast(e.message);return;}Object.assign(d.settings,{name:$('#p-name').value.trim(),locale:$('#p-locale').value,voice:$('#p-voice').value,rate:Number($('#p-rate').value),repeats:Number($('#p-repeat').value),pause:Number($('#p-pause').value),pin:$('#p-pin').value,meaning:$('#p-meaning').checked,pictures:$('#p-pictures').checked});toast('تم حفظ الإعدادات.');}else return;await commit();});
window.addEventListener('le-audio-source',e=>{const el=document.getElementById('audio-source');if(!el)return;const labels={cloud:'Cloudflare AI Voice',google:'Google AI Voice',cached:'Cached Cloud Voice',local:'Local Audio',device:'Device Voice'};const label=labels[e.detail]||'';el.textContent=label;if(label)el.dataset.source=e.detail;el.hidden=!label;});
function connectivity(){$('#connection').textContent=navigator.onLine?'متصل بالإنترنت':'دون اتصال';}window.addEventListener('online',connectivity);window.addEventListener('offline',connectivity);connectivity();document.addEventListener('visibilitychange',()=>{if(document.hidden){speaker.stop();stopRec();}});window.speechSynthesis?.addEventListener('voiceschanged',()=>{if(page==='settings'&&parentTab==='voice'&&$('#p-voice')){const v=$('#p-voice').value;$('#p-voice').innerHTML=voiceOptions($('#p-locale').value,v||d.settings.voice);}});
try{d=await load();render();if('serviceWorker'in navigator&&location.protocol!=='file:'){navigator.serviceWorker.register('./sw.js').then(reg=>{if(reg.waiting)toast('يتوفر تحديث. أعد فتح التطبيق بعد إغلاق تبويباته.');reg.addEventListener('updatefound',()=>{const w=reg.installing;w?.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)toast('يتوفر تحديث. أعد فتح التطبيق بعد إغلاق تبويباته.');});});}).catch(()=>toast('تعذر تفعيل التشغيل دون إنترنت.'));}}catch(err){app.innerHTML=`<div class="panel"><h1>تعذر فتح بيانات التطبيق</h1><p>${E(err.message)}</p><p>لم يتم استبدال بياناتك. تحقق من مساحة التخزين وأعد المحاولة.</p><button class="primary" onclick="location.reload()">إعادة المحاولة</button></div>`;}
