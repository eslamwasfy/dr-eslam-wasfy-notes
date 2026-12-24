/* اللغات: the lesson player for every language course.
   Content lives in lang/<code>/course.json and lang/<code>/<lesson>.json; this file knows no language.
   Audio is lang/<code>/audio/<lesson>-<sentence>.mp3, and the phone's own voice reads when a file is missing.
   Progress stays in this browser only. */
window.LX=(()=>{
const E=()=>window.EWZ,$=s=>document.querySelector(s),V=()=>$('#view'),N=n=>Number(n).toLocaleString('ar-EG',{useGrouping:false});
const esc=s=>E().esc(s),md=s=>E().md(s),toast=s=>E().toast(s);
const COURSES=['en','de'];
/* progress */
const KEY='ewz-lang-v1';let P={};try{P=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
const sv=()=>{try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}};
const st=c=>{const x=P[c]=P[c]||{};for(const k of['done','step','srs','write','test'])x[k]=x[k]||{};x.days=x.days||[];return x};
const today=(d=new Date())=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const plus=n=>{const d=new Date();d.setDate(d.getDate()+n);return today(d)};
const touch=c=>{const s=st(c),t=today();if(!s.days.includes(t)){s.days.push(t);s.days=s.days.slice(-400)}sv()};
const streak=c=>{const s=new Set(st(c).days);let n=0;for(let i=s.has(today())?0:-1;s.has(plus(i));i--)n++;return n};
/* loading */
const J={};const get=u=>J[u]=J[u]||fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.json()}).catch(e=>{delete J[u];throw e});
const NAME={en:['الإنجليزي','🇺🇸'],de:['الألماني','🇩🇪']};
const course=c=>get('lang/'+c+'/course.json').then(x=>{x.title=x.title||(NAME[c]||[c])[0];x.flag=x.flag||(NAME[c]||['','🌍'])[1];return x});
const lessonsOf=C=>C.levels.flatMap(l=>l.units.flatMap(u=>u.lessons.map(x=>({...x,level:l.id,unit:u.title}))));
async function lesson(c,id){const m=lessonsOf(await course(c)).find(x=>x.id===id);if(!m||!m.file)return null;const x=await get('lang/'+c+'/'+m.file);for(const s of x.sentences)s._k=x.id+'-'+s.id;x.rules=x.rules||[];x.words=x.words||[];x.dialogue=x.dialogue||[];x.games=x.games||[];return{...x,meta:m}}
/* a sentence named by its audio key (<lesson>-<sentence>) or by its id alone, wherever it was taught */
async function find(c,ref){const l=lessonsOf(await course(c)).filter(x=>x.file),own=l.filter(x=>ref.startsWith(x.id+'-')).sort((a,b)=>b.id.length-a.id.length);
  for(const m of own.length?own:l){const x=await lesson(c,m.id).catch(()=>null),s=x&&x.sentences.find(y=>y._k===ref||y.id===ref);if(s)return{x,s}}return null}
/* sentences a lesson borrows from others */
async function borrow(c,x){const refs=[...x.dialogue.map(d=>d.ref),...x.rules.flatMap(r=>[r.from,...(r.more||[])]),...x.games.map(g=>g.ref)].filter(i=>i&&!x.sentences.some(s=>s.id===i));x.ext=[];for(const i of new Set(refs)){const f=await find(c,i);if(f)x.ext.push(f.s)}x.dialogue=x.dialogue.filter(d=>by(x,d.ref));return x}
const by=(x,id)=>x.sentences.find(s=>s.id===id)||(x.ext||[]).find(s=>s.id===id);
/* sound */
let tok=0,au=null;const BL={};
const file=(c,k)=>BL[c+k]=BL[c+k]||fetch('lang/'+c+'/audio/'+k+'.mp3').then(r=>r.ok?r.blob():null).then(b=>b&&URL.createObjectURL(b)).catch(()=>{delete BL[c+k];return null});
const stop=()=>{tok++;if(au){au.pause();au=null}try{speechSynthesis.cancel()}catch(e){}if(rec){try{rec.abort()}catch(e){}rec=null}document.querySelectorAll('.lx .on-air').forEach(x=>x.classList.remove('on-air'))};
const synth=(text,tts,rate)=>new Promise(ok=>{try{const u=new SpeechSynthesisUtterance(text),vs=speechSynthesis.getVoices(),n=x=>x.lang.replace('_','-').toLowerCase(),v=vs.find(x=>n(x)===tts.toLowerCase())||vs.find(x=>n(x).startsWith(tts.slice(0,2)));
  if(!('speechSynthesis'in window)||(vs.length&&!v)){toast('مفيش صوت للغة دي على الجهاز');return ok()}
  if(v)u.voice=v;u.lang=tts;u.rate=rate;u.onend=u.onerror=ok;speechSynthesis.speak(u);setTimeout(ok,2500+text.length*150/rate)}catch(e){ok()}});
/* resolves true when the whole line was heard, false when something else took over */
async function speak(c,key,text,tts,slow){stop();const me=tok,rate=slow?.68:1,u=await file(c,key);if(me!==tok)return false;
  if(u){const a=au=new Audio(u);a.preservesPitch=true;a.playbackRate=rate;const ok=await new Promise(r=>{a.onended=()=>r(1);a.onpause=()=>r(1);a.onerror=()=>r(0);a.play().catch(()=>r(0))});if(me!==tok)return false;if(ok)return true}
  await synth(text,tts,slow?.6:.92);return me===tok}
/* pictures and small parts */
const I=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC={spk:I('<path d="M4 9v6h4l6 5V4L8 9z"/><path d="M17.5 8.5a5 5 0 0 1 0 7M20 6a9 9 0 0 1 0 12"/>'),slow:I('<path d="M4 17a7 7 0 0 1 14 0z"/><path d="M18 15c2 0 3-1 3-3s-2-2-3-1M6 17v2M15 17v2"/>'),mic:I('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),ok:I('<path d="M5 12l5 5 9-10"/>'),x:I('<path d="M6 6l12 12M18 6L6 18"/>'),eye:I('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>')};
const fr=(t,k='')=>`<span class="lt-t ${k}" dir="ltr" lang="${L?L.lang:'en'}">${esc(t)}</span>`;
const sp=(key,text,slow=1)=>`<span class="spk"><button class="sb" data-a="say" data-k="${esc(key)}" data-t="${esc(text)}" aria-label="اسمع: ${esc(text)}">${IC.spk}</button>${slow?`<button class="sb sl" data-a="slow" data-k="${esc(key)}" data-t="${esc(text)}" aria-label="اسمع ببطء">${IC.slow}</button>`:''}</span>`;
const sent=(s,k,o={})=>`<div class="snt" data-row="${esc(k)}">${s.icon?`<span class="pic" aria-hidden="true">${esc(s.icon)}</span>`:''}<div class="stx">${fr(s.text)}<span class="sy">${esc(s.say)}</span><span class="ar">${esc(s.ar)}</span>${s.note?`<span class="nt2">${md(s.note)}</span>`:''}</div>${sp(k,s.text)}</div>`;
let L=null,C=null,c='en',GAME=null;
const sid=(l,s)=>s._k,S=id=>by(L,id);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const html=(h,keep)=>{V().innerHTML=`<div class="lx" dir="rtl" lang="ar">${h}</div>`;if(!keep)scrollTo(0,0)};
const crumbs=(...a)=>`<div class="crumb"><a href="#home">الرئيسية</a>${a.map(([h,t])=>` ‹ <a href="#${h}">${esc(t)}</a>`).join('')}</div>`;
/* listening to the learner: compare what the browser heard with the target, word by word */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;let rec=null;
const NUMS={0:'zero',1:'one',2:'two',3:'three',4:'four',5:'five',6:'six',7:'seven',8:'eight',9:'nine',10:'ten',20:'twenty'};
const words=t=>t.toLowerCase().replace(/[’`]/g,"'").replace(/\b(can't|cannot)\b/g,'can not').replace(/n't\b/g,' not').replace(/'m\b/g,' am').replace(/'re\b/g,' are').replace(/'ll\b/g,' will').replace(/'d\b/g,' would').replace(/\b(it|he|she|that|what|who|where|there)'s\b/g,'$1 is').replace(/\bgonna\b/g,'going to').replace(/[^\p{L}\p{N}' ]+/gu,' ').split(/\s+/).filter(Boolean).map(w=>L&&L.lang==='en'&&NUMS[w]||w);
function compare(target,heard){const a=words(target),b=words(heard),m=a.map(()=>Array(b.length+1).fill(0));m.push(Array(b.length+1).fill(0));
  for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)m[i][j]=a[i]===b[j]?1+m[i+1][j+1]:Math.max(m[i+1][j],m[i][j+1]);
  const hit=[];let i=0,j=0;while(i<a.length&&j<b.length)if(a[i]===b[j]){hit[i]=1;i++;j++}else if(m[i+1][j]>=m[i][j+1])i++;else j++;
  return{score:a.length?m[0][0]/a.length:0,out:a.map((w,k)=>({w,ok:!!hit[k]}))}}
function hear(target,tts,done){stop();if(!SR)return done(null,'المتصفح ده مابيسمعش. قولها بصوت عالي ودوس «قلتها».');const r=rec=new SR();let got=false;r.lang=tts;r.interimResults=false;r.maxAlternatives=4;
  r.onresult=e=>{got=true;const best=[...e.results[0]].map(x=>compare(target,x.transcript)).sort((a,b)=>b.score-a.score)[0];done(best)};
  r.onerror=e=>{if(got||e.error==='aborted'){got=true;return}got=true;done(null,/not-allowed|service/.test(e.error)?'المايك مقفول. افتحه من إعدادات المتصفح، أو قولها ودوس «قلتها».':e.error==='network'?'التعرف على الصوت محتاج نت. قولها ودوس «قلتها».':'ماسمعتش حاجة. قرّب وقولها تاني.')};
  r.onend=()=>{if(rec===r)rec=null;if(!got){got=true;done(null,'ماسمعتش حاجة. قرّب وقولها تاني.')}};
  try{r.start()}catch(e){got=true;done(null,'المايك مش جاهز. جرّب تاني.')}}
const micBox=(text,again)=>`<div class="mic"><button class="mb" data-a="mic" data-t="${esc(text)}">${IC.mic}<span>${again||'دوس واتكلم'}</span></button><button class="btn alt said" data-a="said">قلتها بصوت عالي</button><div class="heard" role="status"></div></div>`;
/* ---------- pages ---------- */
async function pick(){const have=[];for(const k of COURSES)try{have.push([k,await course(k)])}catch(e){}
  if(!/^#lx$/.test(location.hash))return;
  html(crumbs()+`<h1>اللغات</h1><p class="muted">اختار اللغة. كل واحدة ليها طريقها، وتقدمك فيها محفوظ على الجهاز ده.</p><div class="flags">${have.map(([k,x])=>{const l=lessonsOf(x).filter(y=>y.file),d=l.filter(y=>st(k).done[y.id]).length;return`<a class="flag" href="#lx-${k}"><span class="pic" aria-hidden="true">${esc(x.flag)}</span><b>${esc(x.title)}</b><small>${N(d)} من ${N(l.length)} درس</small></a>`}).join('')}</div>`)}
const due=k=>Object.entries(st(k).srs).filter(([,x])=>x.d<=today());
function courseHome(){
  const s=st(c),all=lessonsOf(C),ready=all.filter(x=>x.file),nx=ready.find(x=>!s.done[x.id])||null,d=ready.filter(x=>s.done[x.id]).length,q=due(c).length,sk=streak(c);
  const lv=C.levels.map((l,li)=>{const a=l.units.flatMap(u=>u.lessons),w=a.filter(x=>x.file).length,dn=a.filter(x=>s.done[x.id]).length;
    const body=`<p class="goal">${md(l.goal)}</p>`+l.units.map(u=>`<h3 class="ut"><span aria-hidden="true">${esc(u.icon||'')}</span> ${esc(u.title)}</h3><div class="path">${u.lessons.map((x,i)=>{const ok=s.done[x.id],cur=nx&&nx.id===x.id;
      const inn=`<span class="nd">${x.icon&&x.file?esc(x.icon):I('<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>')}${ok?`<i>${IC.ok}</i>`:''}</span><span class="nl"><b dir="auto">${esc(x.title)}</b><small>${esc(x.ar||x.can_do||'')}</small></span>`;
      return x.file?`<a class="node p${i%4} ${ok?'ok':''} ${cur?'cur':''}" href="#lx-${c}-${x.id}">${inn}</a>`:`<div class="node p${i%4} soon">${inn}</div>`}).join('')}</div>`).join('')+
      `<div class="gate"><b>علامة النهاية</b><p>${md(l.end_test||'')}</p>${w?`<a class="btn alt" href="#lx-${c}-test-${l.id}"><span>${s.test[l.id]?`اختبار المستوى: آخر نتيجة ${N(s.test[l.id])}٪`:'اختبار المستوى'}<small>عارف الكلام ده؟ ابدأ بيه وشوف نفسك</small></span></a>`:'<small class="muted">دروسه لسه بتتكتب</small>'}</div>`;
    return`<details class="lvl" ${nx?(nx.level===l.id?'open':''):(li===0?'open':'')}><summary><span class="ln">${N(li+1)}</span><span class="nl"><b>${esc(l.title.replace(/^المستوى [٠-٩\d]+:\s*/,''))}</b><small>${w?`خلصت ${N(dn)} من ${N(a.length)}`:`${N(a.length)} ${a.length>10?'درس':'دروس'}، بتتجهز`}</small></span><span class="chev"></span></summary><div class="lb">${body}</div></details>`}).join('');
  html(crumbs(['lx','اللغات'])+`<div class="hero-l"><span class="pic" aria-hidden="true">${esc(C.flag)}</span><div><h1>${esc(C.title)}</h1><p>${N(d)} من ${N(ready.length)} درس جاهز${sk?` · ${sk===1?'أول يوم ليك':N(sk)+' أيام ورا بعض'}`:''}</p><div class="bar"><i style="width:${ready.length?d/ready.length*100:0}%"></i></div></div></div>
  ${nx?`<a class="btn big" href="#lx-${c}-${nx.id}"><span>${s.step[nx.id]?'كمّل':d?'الدرس الجاي':'ابدأ أول درس'}: <bdi>${esc(nx.title)}</bdi><small>${esc(nx.ar||nx.can_do||'')}</small></span></a>`:`<p class="note new">خلصت كل الدروس الجاهزة. راجع جملك لحد ما الجديد ينزل.</p>`}
  <div class="tiles"><a class="tl ${q?'hot':''}" href="#lx-${c}-rev"><span aria-hidden="true">🧠</span><b>مراجعة النهارده</b><small>${q?`${N(q)} ${q>10?'جملة':'جمل'} مستنياك`:'مفيش حاجة دلوقتي'}</small></a>${C.phrases?`<a class="tl" href="#lx-${c}-say"><span aria-hidden="true">💬</span><b>جمل جاهزة للناس</b><small>إنقاذ، تعارف، مريض</small></a>`:''}<a class="tl" href="#lx-${c}-rules"><span aria-hidden="true">🗺️</span><b>كل القواعد</b><small>كل قاعدة وجملتها</small></a></div>
  <h2 class="sec">الطريق من أوله لآخره</h2>${lv}${C.sources?`<h2 class="sec">مصادر من برّه</h2>${C.sources.filter(x=>/^https:\/\//.test(x.url)).map(x=>`<a class="lnk" href="${esc(x.url)}" target="_blank" rel="noopener"><b dir="ltr">${esc(x.title)}</b><br><small>${esc(x.sub)}</small></a>`).join('')}`:''}`)}
async function rulesPage(){const l=lessonsOf(C),done=l.filter(x=>x.file),R=await Promise.all(done.map(x=>lesson(c,x.id).then(y=>borrow(c,y)).catch(()=>null)));if(!/-rules$/.test(location.hash))return;L={lang:C.lang};
  html(crumbs(['lx','اللغات'],['lx-'+c,C.title])+`<h1>كل القواعد</h1><p class="muted">كل قاعدة هنا طلعت من جملة إنت سمعتها. افتح القاعدة تلاقي ليه اتقالت كده.</p>`+R.filter(Boolean).map(x=>x.rules.map(r=>{const f=by(x,r.from);return`<details class="rl"><summary><span class="nl"><b>${md(r.title)}</b>${f?`<small dir="ltr">${esc(f.text)}</small>`:''}</span><span class="chev"></span></summary><div class="lb">${ruleBody(x,r)}<a class="btn alt" href="#lx-${c}-${x.id}">افتح الدرس</a></div></details>`}).join('')).join('')+
  `<h2 class="sec">اللي جاي</h2><ul class="next">${l.filter(x=>!x.file&&x.rule).map(x=>`<li><bdi>${esc(x.rule)}</bdi> <small dir="auto">${esc(x.title)}</small></li>`).join('')}</ul>`)}
async function sayPage(){const p=await get('lang/'+c+'/'+C.phrases);if(!/-say$/.test(location.hash))return;L={lang:C.lang,tts:C.tts};
  html(crumbs(['lx','اللغات'],['lx-'+c,C.title])+`<h1>جمل جاهزة للناس</h1><p class="muted">الجمل دي بتمشّي أي محادثة مهما كان مستواك. خد تلاتة في اليوم، وابدأ بجمل الإنقاذ.</p><button class="btn alt hidet" data-a="hide">اخفي الجمل واختبر نفسك</button>`+p.groups.map((g,i)=>`<details class="rl" ${i?'':'open'}><summary><span class="gi" aria-hidden="true">${esc(g.icon||'💬')}</span><span class="nl"><b>${esc(g.title)}</b></span><span class="chev"></span></summary><div class="lb">${g.sentences.map(s=>sent(s,s.id)).join('')}</div></details>`).join(''))}
/* ---------- a lesson ---------- */
const ruleBody=(x,r)=>{const f=by(x,r.from);return`${f?`<div class="from">${sent(f,sid(x,f))}</div>`:''}<h4>ليه اتقالت كده؟</h4><p>${md(r.why)}</p>${r.pattern?`<div class="pat" dir="ltr">${String(r.pattern).split('\n').map(y=>`<div>${esc(y)}</div>`).join('')}</div>`:''}${(r.not||[]).length?`<h4>وليه مش كده؟</h4>${r.not.map(n=>`<div class="no"><span class="nx">${IC.x}</span><div><bdi class="wr">${esc(n.wrong)}</bdi><p>${md(n.why)}</p></div></div>`).join('')}`:''}${(r.more||[]).length?`<h4>نفس القاعدة في جمل تانية</h4>${r.more.map(i=>by(x,i)).filter(Boolean).map(s=>sent(s,sid(x,s))).join('')}`:''}`};
const STEPS={intro:'البداية',words:'الكلمات',sents:'الجمل',talk:'المحادثة',rule:'القاعدة',games:'الألعاب',write:'الكتابة',end:'مهمتك'};
let step='intro',list=[];
async function openLesson(id){L=null;const x=await lesson(c,id).then(y=>y&&borrow(c,y)).catch(()=>null);if(!location.hash.endsWith('-'+id))return;if(!x){html(crumbs(['lx','اللغات'],['lx-'+c,C.title])+'<div class="empty"><p>الدرس ده لسه بيتجهز، أو محتاج نت أول مرة.</p></div>');return}
  L=x;st(c).last=id;sv();
  list=['intro','words','sents','talk','rule','games','write','end'].filter(k=>k==='words'?L.words.length:k==='talk'?L.dialogue.length:k==='rule'?L.rules.length:k==='write'?L.writing:true);
  step=list.includes(st(c).step[id])?st(c).step[id]:'intro';GAME=null;draw();
  for(const s of[...L.sentences,...L.ext])file(c,s._k)}
const nav=(t,off)=>{const i=list.indexOf(step);return`<div class="lnav">${i?`<button class="btn alt" data-a="prev">رجوع</button>`:''}<button class="btn" data-a="next" ${off?'disabled':''}>${t}</button></div>`};
const go=k=>{stop();PARTY.stop();step=k;GAME=null;if(k!=='end')st(c).step[L.id]=k;sv();draw()};
const nextT=()=>'التالي: '+STEPS[list[list.indexOf(step)+1]];
function draw(){
  const top=crumbs(['lx','اللغات'],['lx-'+c,C.title])+`<div class="stp" role="group" aria-label="أجزاء الدرس">${list.map((k,i)=>`<button data-a="step" data-s="${k}" class="${k===step?'on':''} ${i<list.indexOf(step)?'ok':''}" ${k===step?'aria-current="step"':''} aria-label="${STEPS[k]}"></button>`).join('')}</div><div class="lh"><b>${STEPS[step]}</b><small dir="auto">${esc(L.title)}</small></div>`;
  const F={
  intro(){return`<div class="card0"><span class="hugepic" aria-hidden="true">${esc(L.icon||'📘')}</span><h1 dir="auto">${esc(L.title)}</h1><p class="arb">${esc(L.ar||L.meta.ar||'')}</p><p class="goal"><b>في آخر الدرس هتقدر:</b> ${md(L.goal)}</p></div>${(L.review||[]).length?'<div id="lx-old"></div>':''}<details class="det"><summary>إزاي أقرا النطق العربي؟</summary><div><p><b>پ</b> يعني P، زي «پيتزا». و<b>ڤ</b> يعني V، زي «ڤيلا». و<b>ج</b> جيم مصرية، و<b>چ</b> معطّشة. الكتابة العربي بتقرّبك، بس السماعة هي المرجع.</p></div></details>${nav(nextT())}`},
  words(){return`<p class="muted">دوس على الصورة تسمع الكلمة، وقولها وراها.</p><div class="wg">${L.words.map((w,i)=>`<button class="wd ${/^(der|die|das)$/.test(w.gender||'')?'g-'+w.gender:''}" data-a="say" data-k="${esc(L.id)}-w${i+1}" data-t="${esc((w.gender&&!w.text.startsWith(w.gender+' ')?w.gender+' ':'')+w.text)}"><span class="pic" aria-hidden="true">${esc(w.icon||'🔤')}</span>${fr((w.gender&&!w.text.startsWith(w.gender+' ')?w.gender+' ':'')+w.text)}<span class="sy">${esc(w.say)}</span><span class="ar">${esc(w.ar)}</span></button>`).join('')}</div>${L.words.some(w=>w.gender)?'<p class="gl"><span class="g-der">der</span><span class="g-die">die</span><span class="g-das">das</span></p>':''}${nav(nextT())}`},
  sents(){return`<p class="muted">اسمع الجملة، وقولها بصوت عالي. احفظها كتلة واحدة زي ما هي.</p><div class="two"><button class="btn alt" data-a="all">${IC.spk} اسمع الكل</button><button class="btn alt" data-a="hide">اخفي الجمل واختبر نفسك</button></div>${L.sentences.map(s=>sent(s,sid(L,s))).join('')}${nav(nextT())}`},
  talk(){const who=[...new Set(L.dialogue.map(d=>d.who))];return`<div id="lx-chat"><div class="bubs">${L.dialogue.map((d,i)=>{const s=S(d.ref);return`<div class="bub b${who.indexOf(d.who)%2}" data-row="${esc(sid(L,s))}" data-i="${i}"><small dir="ltr">${esc(d.who)}</small>${fr(s.text)}<span class="sy">${esc(s.say)}</span><span class="ar">${esc(s.ar)}</span>${sp(sid(L,s),s.text,0)}</div>`}).join('')}</div><button class="btn alt" data-a="dlg">${IC.spk} شغّل المحادثة كلها</button><div class="rp"><h3>دورك تتكلم</h3><p class="muted">${who.length>1?'اختار شخصية. التاني يكلمك بصوته، وإنت ترد. مفيش حد سامعك غير التليفون.':'قولها كلها جملة جملة من المعنى العربي، ومن غير ما تبص لو تقدر.'}</p><div class="two">${who.map(w=>`<button class="btn" data-a="play" data-w="${esc(w)}"><span>${who.length>1?`أنا <bdi>${esc(w)}</bdi>`:'ابدأ'}</span></button>`).join('')}</div></div></div>${nav(nextT())}`},
  rule(){return L.rules.map(r=>`<section class="rul"><h2>${md(r.title)}</h2>${ruleBody(L,r)}</section>`).join('')+nav(nextT())},
  games(){return`<div id="lx-gm"></div>`},
  write(){const w=L.writing,k=L.id;return`<div class="rul"><h2>المطلوب</h2><p>${md(w.task)}</p></div><h3 class="ut">الخانات بالترتيب</h3><ol class="wst">${w.steps.map((x,i)=>`<li><b>${md(x)}</b>${w.starters&&w.starters[i]?`<button class="chipb" data-a="ins" data-t="${esc(w.starters[i])}" dir="ltr">${esc(w.starters[i])}</button>`:''}</li>`).join('')}</ol><p class="muted">دوس على أي بداية جاهزة تنزل في الورقة، وكمّل عليها.</p><textarea id="lxw" dir="ltr" lang="${L.lang}" rows="8" aria-label="اكتب هنا" spellcheck="true">${esc(st(c).write[k]||'')}</textarea><p class="muted" id="lx-wc" role="status"></p><button class="btn alt" data-a="model">وريني نموذج أقارن بيه</button><div id="lx-mdl"></div>${nav(nextT())}`},
  end(){return`<div class="card0"><span class="hugepic" aria-hidden="true">🎯</span><h1>مهمتك النهارده</h1><p class="goal">${md(L.mission||'قول جملتين من الدرس بصوت عالي مرتين، مرة دلوقتي ومرة قبل النوم.')}</p></div><div class="rul"><h2>الجمل اللي خدتها معاك</h2><p>${N(L.sentences.length)} جمل دخلوا المراجعة. هيرجعولك بكرة، وبعدين كل فترة أطول، لحد ما يثبتوا.</p></div><div class="lnav"><button class="btn alt" data-a="prev">رجوع</button><button class="btn" data-a="fin">خلصت الدرس</button></div>`}};
  html(top+F[step]());
  if(step==='games')startGames();
  if(step==='intro'&&(L.review||[]).length)oldOnes();
  if(step==='write'){const t=$('#lxw'),f=()=>{const n=t.value.split(/\s+/).filter(Boolean).length;$('#lx-wc').textContent=n?N(n)+' كلمة، ومحفوظة على الجهاز':''};f();t.oninput=()=>{st(c).write[L.id]=t.value;sv();f()}}
  const on=$('.stp .on');if(on)on.scrollIntoView({block:'nearest',inline:'center'})}
async function oldOnes(){const me=L,out=[];for(const k of L.review){const f=await find(c,k);if(f)out.push([f.s._k,f.s])}
  const o=$('#lx-old');if(L!==me||!o||!out.length)return;o.innerHTML=`<h3 class="ut">فاكر دول؟ قولهم قبل ما تكشف</h3>${out.map(([k,s])=>`<div class="hid1">${sent(s,k)}<button class="btn alt" data-a="open1">${IC.eye} اكشف</button></div>`).join('')}`}
/* role play: the other side speaks, the learner answers from the Arabic meaning */
function rolePlay(who){const D=L.dialogue,box=$('#lx-chat');let i=0,log='';
  const turn=async()=>{if(i>=D.length){box.innerHTML=`<div class="bubs">${log}</div><div class="card0"><h2>قلتها كلها بصوتك</h2><p>كل مرة هتبقى أسهل${new Set(D.map(d=>d.who)).size>1?'. جرّب الدور التاني':''}.</p></div><button class="btn alt" data-a="step" data-s="talk">محادثة تاني</button>`;PARTY.go(1,'Well done');return}
    const d=D[i],s=S(d.ref),k=sid(L,s),b=x=>`<div class="bub ${d.who===who?'b1':'b0'}"><small dir="ltr">${esc(d.who)}</small>${x}</div>`,full=b(fr(s.text)+`<span class="ar">${esc(s.ar)}</span>`);
    if(d.who!==who){box.innerHTML=`<div class="bubs">${log}${full}</div>`;box.lastChild.lastChild.scrollIntoView({block:'center'});log+=full;const ok=await speak(c,k,s.text,L.tts);if(!ok||!document.body.contains(box))return;i++;turn();return}
    box.innerHTML=`<div class="bubs">${log}${b(`<b>دورك</b><span class="ar">${esc(s.ar)}</span><div class="peek" hidden>${fr(s.text)}<span class="sy">${esc(s.say)}</span></div>`)}</div><div class="turn"><button class="btn alt" data-a="peek">${IC.eye} ساعدني بالجملة</button>${micBox(s.text)}</div>`;
    box.onsaid=()=>{log+=full;i++;turn()};$('.turn').scrollIntoView({block:'center'})};turn()}
/* ---------- games ---------- */
function autoGames(x){const g=[],w=shuffle(x.words||[]).slice(0,5),se=x.sentences,ty=t=>x.games.some(y=>y.type===t),own=[...(x.games||[])];
  if(w.length>2&&!ty('match'))g.push({type:'match',pairs:w.map(y=>[y.text,y.icon||y.ar,y.ar])});
  if(!ty('listen'))for(const s of shuffle(se).slice(0,2)){const o=shuffle([s,...shuffle(se.filter(y=>y.ar!==s.ar)).slice(0,2)]);g.push({type:'listen',ref:s.id,options:o.map(y=>y.ar),answer:o.indexOf(s)})}
  const a=own.slice(0,Math.ceil(own.length/2)),b=own.slice(a.length),ord=ty('order')?[]:shuffle(se.filter(s=>{const n=s.text.split(/\s+/).length;return n>3&&n<9})).slice(0,2).map(s=>({type:'order',ref:s.id}));
  const spk=ty('speak')?[]:shuffle(se.filter(s=>s.text.split(/\s+/).length>2)).slice(0,2).map(s=>({type:'speak',ref:s.id}));
  return[...g.slice(0,2),...a,...ord.slice(0,1),...g.slice(2),...b,...ord.slice(1),...spk]}
const YES=['برافو عليك','صح كده','الله ينوّر','ممتاز','حلو أوي'],NOPE=['ولا يهمك، هترجعلك تاني','قريبة، شوف السبب','الغلط هنا مجاني'];const pk=a=>a[Math.random()*a.length|0];
function startGames(){GAME={q:autoGames(L).map(g=>({...g,L,first:1})),n:0,ok:0,tot:0,end:()=>go(list[list.indexOf('games')+1])};GAME.tot=GAME.q.length;play()}
function play(){const G=GAME,m=$('#lx-gm');if(!m)return;if(!G.q.length){const p=Math.round(G.ok/G.tot*100);G.p=p;if(G.done)return G.done(p);m.innerHTML=`<div class="card0"><span class="hugepic" aria-hidden="true">${p>=80?'🏆':'💪'}</span><h1>${N(G.ok)} من ${N(G.tot)}</h1><p>صح من أول مرة${p>=80?'. شغل عالي.':'. واللي غلطت فيه رجعت حليته.'}</p></div><div class="lnav"><button class="btn alt" data-a="again">العب تاني</button><button class="btn" data-a="next">${nextT()}</button></div>`;PARTY.go(p>=80?2:1,'');scrollTo(0,0);return}
  const g=G.q[0],x=g.L,s=g.ref&&by(x,g.ref);L=x;G.lock=0;G.g=g;G.s=s;
  const H={match:'وصّل الكلمة بصورتها',listen:'اسمع واختار المعنى',order:'رتّب الجملة',choose:'اختار الصح',fill:'كمّل الناقص',speak:'قولها بصوتك'};
  const opts=(o,ltr)=>`<div class="ops">${o.map((y,i)=>`<button class="op" data-a="ans" data-i="${i}"><bdi ${ltr?`lang="${L.lang}"`:''}>${esc(y)}</bdi></button>`).join('')}</div>`;
  const B={choose:()=>`<p class="gq">${md(g.q)}</p>${opts(g.options)}`,fill:()=>`<p class="gq big" dir="ltr">${esc(g.text).replace(/_{2,}/g,'<u class="gap2" aria-label="فراغ"></u>')}</p>${opts(g.options,1)}`,
    listen:()=>`<div class="gl2">${sp(sid(x,s),s.text)}</div>${opts(g.options)}`,
    order:()=>{const w=s.text.split(/\s+/);G.w=w;G.p2=[];let o=shuffle(w.map((_,i)=>i));if(o.every((v,i)=>v===i))o.reverse();return`<p class="gq">${s.icon?esc(s.icon)+' ':''}${esc(s.ar)}</p><div class="slot" dir="ltr" id="lx-slot"></div><div class="tray" dir="ltr">${o.map(i=>`<button class="tk" data-a="tk" data-i="${i}">${esc(w[i])}</button>`).join('')}</div>`},
    match:()=>{G.sel=null;G.left=g.pairs.length;G.miss=0;const c2=(a,k)=>`<div class="mc">${shuffle(a.map((t,i)=>[t,i])).map(([t,i])=>`<button class="mt ${k&&!/[\p{L}]/u.test(t[1])?'em':''}" data-a="mt" data-k="${k}" data-i="${i}" ${k?`aria-label="${esc(t[2]||t[1])}"`:'dir="ltr"'}>${esc(t[k])}</button>`).join('')}</div>`;return`<div class="mw">${c2(g.pairs,0)}${c2(g.pairs,1)}</div>`},
    speak:()=>`<p class="gq">${s.icon?esc(s.icon)+' ':''}${esc(s.ar)}</p>${sent(s,sid(x,s))}${micBox(s.text)}`};
  m.innerHTML=`<div class="gbar"><i style="width:${G.ok/G.tot*100}%"></i></div><h2 class="gh">${H[g.type]||''}</h2>${(B[g.type]||(()=>''))()}<div id="lx-gf" role="status"></div>`;
  if(!B[g.type]){G.q.shift();return play()}
  scrollTo(0,0);if(g.type==='listen')speak(c,sid(x,s),s.text,L.tts);
  m.onsaid=()=>verdict(true,'')}
function verdict(ok,why,show){const G=GAME;if(G.lock)return;G.lock=1;const g=G.q.shift();if(ok&&g.first)G.ok++;if(!ok){if(G.exam)G.bad=(G.bad||0)+1;else G.q.push({...g,first:0})}
  if(ok&&PARTY.on())try{const A=verdict.A=verdict.A||new(window.AudioContext||window.webkitAudioContext)();PARTY.sound(A,1)}catch(e){}
  $('#lx-gf').innerHTML=`<div class="vd ${ok?'ok':'bad'}"><b>${ok?pk(YES):pk(NOPE)}</b>${show?fr(show):''}${why?`<p>${md(why)}</p>`:''}<button class="btn" data-a="gnext">${G.q.length?'كمّل':'النتيجة'}</button></div>`;
  $('#lx-gf').scrollIntoView({block:'nearest',behavior:'smooth'});const b=$('#lx-gf .btn');if(b)b.focus({preventScroll:true})}
/* level test: hand-written questions from all its lessons */
async function test(lv){const l=C.levels.find(x=>x.id===lv);if(!l)return courseHome();const xs=(await Promise.all(l.units.flatMap(u=>u.lessons).filter(x=>x.file).map(x=>lesson(c,x.id).catch(()=>null)))).filter(Boolean);if(!location.hash.endsWith('-test-'+lv))return;if(!xs.length)return courseHome();
  const head=crumbs(['lx','اللغات'],['lx-'+c,C.title])+`<h1>اختبار ${esc(l.title.split(':')[0])}</h1>`;L=xs[0];const from=shuffle(xs.flatMap(x=>x.games.filter(g=>g.type==='choose'||g.type==='fill').map(g=>({...g,L:x})))).slice(0,14),li=shuffle(xs).slice(0,4).map(x=>({...autoGames({...x,games:[]}).find(g=>g.type==='listen'),L:x}));
  html(head+'<div id="lx-gm"></div>');const q=shuffle([...from,...li]).map(g=>({...g,first:1}));
  GAME={q,ok:0,tot:q.length,exam:1,done(p){st(c).test[lv]=Math.max(p,st(c).test[lv]||0);touch(c);const pass=p>=80;$('#lx-gm').innerHTML=`<div class="card0"><span class="hugepic" aria-hidden="true">${pass?'🏆':'📍'}</span><h1>${N(p)}٪</h1><p>${pass?'المستوى ده بتاعك. لو في درس حاسس إنه ضعيف ارجعله، غير كده كمّل.':'كده عرفت مكانك بالظبط. امشي الدروس بالترتيب والرقم ده هيطلع.'}</p></div><div class="lnav"><button class="btn alt" data-a="retest">اختبار تاني</button><a class="btn" href="#lx-${c}">رجوع للطريق</a></div>`;PARTY.go(pass?3:1,'');scrollTo(0,0)}};play()}
/* spaced review: a sentence comes back after 1, 3, 7, 16, 35, 90 days */
const GAP=[1,3,7,16,35,90];
async function review(){const s=st(c);let q=shuffle(due(c)).sort((a,b)=>a[1].d<b[1].d?-1:1).slice(0,15).map(x=>x[0]);const tot=q.length,head=crumbs(['lx','اللغات'],['lx-'+c,C.title])+'<h1>مراجعة النهارده</h1>';let n=0;
  const one=async()=>{stop();if(!q.length){html(head+`<div class="empty"><p>${tot?`خلصت ${N(n)} ${n>10?'جملة':'جمل'}. ${due(c).length?'فاضل غيرهم، تاخد دفعة كمان؟':'كده المراجعة خلصت النهارده.'}`:'مفيش جمل للمراجعة دلوقتي. كل درس تخلصه جمله بترجعلك هنا في ميعادها.'}</p></div><div class="lnav">${due(c).length?'<button class="btn alt" data-a="rmore">دفعة كمان</button>':''}<a class="btn" href="#lx-${c}">رجوع للطريق</a></div>`);if(tot){touch(c);PARTY.go(1,'')}return}
    const k=q[0],f=await find(c,k),x=f&&f.x,z=f&&f.s;if(!/-rev$/.test(location.hash))return;if(!z){delete s.srs[k];sv();q.shift();return one()}L=x;
    html(head+`<div class="gbar"><i style="width:${n/tot*100}%"></i></div><div class="card0"><span class="hugepic" aria-hidden="true">${esc(z.icon||'💬')}</span><h2>${esc(z.ar)}</h2><p class="muted">قولها بصوت عالي، وبعدين اكشف.</p></div><div id="lx-rv"><button class="btn" data-a="rshow">${IC.eye} اكشف الجملة</button></div>`);
    V().firstChild.rv={show(){$('#lx-rv').innerHTML=sent(z,k)+`<div class="lnav"><button class="btn alt" data-a="rno">لسه</button><button class="btn" data-a="ryes">عرفتها</button></div>`;speak(c,k,z.text,L.tts)},ans(ok){const r=s.srs[k]||{b:0};if(ok){r.b=Math.min(r.b+1,GAP.length-1);r.d=plus(GAP[r.b]);n++;q.shift()}else{r.b=0;r.d=today();q.push(q.shift())}s.srs[k]=r;sv();one()}}};one()}
/* ---------- clicks ---------- */
const running=async(rows,btn)=>{const me={};running.me=me;for(const [k,t] of rows){if(running.me!==me)return;const go1=speak(c,k,t,L.tts);const e=document.querySelector(`.lx [data-row="${CSS.escape(k)}"]`);if(e){e.classList.add('on-air');e.scrollIntoView({block:'center',behavior:'smooth'})}const ok=await go1;if(e)e.classList.remove('on-air');if(!ok)return;await new Promise(r=>setTimeout(r,350))}};
const hint=()=>{const b=$('.lx .heard');return b};
document.addEventListener('click',async e=>{const b=e.target.closest&&e.target.closest('.lx [data-a]');if(!b||b.disabled)return;const d=b.dataset,G=GAME;
  switch(d.a){
  case'say':case'slow':{running.me=null;const p=speak(c,d.k,d.t,L&&L.tts||C.tts,d.a==='slow');b.classList.add('on-air');await p;b.classList.remove('on-air');break}
  case'next':go(list[list.indexOf(step)+1]);break;
  case'prev':go(list[list.indexOf(step)-1]);break;
  case'step':go(d.s);break;
  case'all':running(L.sentences.map(s=>[sid(L,s),s.text]));break;
  case'dlg':running(L.dialogue.map(x=>[sid(L,S(x.ref)),S(x.ref).text]));break;
  case'hide':{const h=b.closest('.lx').classList.toggle('quiz');b.textContent=h?'اكشف الجمل تاني':'اخفي الجمل واختبر نفسك';break}
  case'open1':b.parentNode.classList.remove('hid1');b.remove();break;
  case'play':running.me=null;rolePlay(d.w);break;
  case'peek':{const p=[...document.querySelectorAll('.lx .peek')].pop();p.hidden=false;const s=[...L.sentences,...L.ext].find(x=>x.text===p.querySelector('.lt-t').textContent);if(s)speak(c,sid(L,s),s.text,L.tts);break}
  case'mic':{const h=hint(),box=b.closest('#lx-chat,#lx-gm'),sp1=b.querySelector('span');b.classList.add('live');sp1.textContent='سامعك، اتكلم';h.textContent='';
    hear(d.t,L.tts,(r,err)=>{if(!document.body.contains(b))return;b.classList.remove('live');sp1.textContent='قولها تاني';if(!r){h.textContent=err;return}
      const ok=r.score>=.7;h.innerHTML=`<div class="hw" dir="ltr">${r.out.map(x=>`<span class="${x.ok?'ok':'bad'}">${esc(x.w)}</span>`).join(' ')}</div><p>${ok?'فهمتك تمام.':'اللي بالأحمر ماوصلش واضح. اسمعها وجرّب، أو كمّل عادي.'}</p>`;
      const n=b.parentNode.querySelector('.said');n.textContent='كمّل';n.classList.toggle('alt',!ok)});break}
  case'said':{stop();const x=b.closest('#lx-chat,#lx-gm');if(x&&x.onsaid)x.onsaid();break}
  case'ans':{if(G.lock)return;const i=+d.i,g=G.g,ok=i===g.answer;document.querySelectorAll('.lx .op').forEach((o,j)=>{o.disabled=true;if(j===g.answer)o.classList.add('ok');else if(j===i)o.classList.add('bad')});
    const u=$('.lx .gap2');if(u)u.textContent=g.options[g.answer];verdict(ok,g.why||'',g.type==='listen'?G.s.text:'');break}
  case'tk':{if(G.lock)return;const s=$('#lx-slot'),t=$('.lx .tray');b.parentNode===s?t.append(b):s.append(b);
    if(!t.children.length){const got=[...s.children].map(x=>x.textContent).join(' '),ok=got===G.w.join(' ');s.classList.add(ok?'ok':'bad');verdict(ok,'',ok?'':G.w.join(' '));speak(c,sid(G.g.L,G.s),G.s.text,L.tts)}break}
  case'mt':{if(G.lock||b.classList.contains('ok'))return;const o=G.sel;if(!o||o.dataset.k===d.k){if(o)o.classList.remove('sel');G.sel=b;b.classList.add('sel');if(d.k==='0'){const n=(G.g.L.words||[]).findIndex(w=>w.text===b.textContent);if(n>=0)speak(c,G.g.L.id+'-w'+(n+1),b.textContent,L.tts)}return}
    G.sel=null;o.classList.remove('sel');if(o.dataset.i===d.i){o.classList.add('ok');b.classList.add('ok');if(!--G.left)verdict(G.miss<2,G.miss<2?'':'وصّلتهم كلهم في الآخر. هيرجعولك مرة كمان.')}else{G.miss++;for(const z of[o,b]){z.classList.add('no2');setTimeout(()=>z.classList.remove('no2'),500)}}break}
  case'gnext':stop();PARTY.stop();play();break;
  case'again':startGames();break;
  case'retest':test(location.hash.split('-').pop());break;
  case'ins':{const t=$('#lxw');t.value+=(t.value&&!/\s$/.test(t.value)?'\n':'')+d.t+' ';t.focus();t.dispatchEvent(new Event('input'));break}
  case'model':{const w=L.writing;$('#lx-mdl').innerHTML=`<div class="rul"><h2>النموذج</h2><div class="mod" dir="ltr" lang="${L.lang}">${esc(w.model)}</div>${sp(L.id+'-model',w.model)}<p>${esc(w.model_ar||'')}</p><h4>راجع ورقتك بنفسك</h4><ul class="chk">${w.steps.map((x,i)=>`<li><label><input type="checkbox" id="ck${i}"> ${md(x)}</label></li>`).join('')}</ul></div>`;b.remove();break}
  case'fin':{const s=st(c),had=s.done[L.id];s.done[L.id]={t:Date.now()};delete s.step[L.id];for(const z of L.sentences){const k=sid(L,z);if(!s.srs[k])s.srs[k]={b:0,d:plus(1)}}touch(c);const w='خلصت '+(L.ar||L.title);location.hash='lx-'+c;setTimeout(()=>PARTY.go(had?2:3,'Bravo',w),250);break}
  case'rshow':b.closest('.lx').rv.show();break;case'ryes':b.closest('.lx').rv.ans(1);break;case'rno':b.closest('.lx').rv.ans(0);break;
  case'rmore':review();break}
});
addEventListener('hashchange',()=>{running.me=null;stop();GAME=null});
/* ---------- route ---------- */
async function show(){const h=location.hash.slice(1),p=h.split('-');if(p.length===1)return pick();c=p[1];const r=p.slice(2).join('-');
  html('<p class="muted">جارٍ التحميل…</p>');
  try{C=await course(c)}catch(e){html(crumbs(['lx','اللغات'])+'<div class="empty"><p>الكورس ده لسه بيتجهز، أو محتاج نت أول مرة.</p></div>');return}
  if(location.hash.slice(1)!==h)return;L=null;
  try{if(!r)courseHome();else if(r==='rules')await rulesPage();else if(r==='rev')await review();else if(r==='say'&&C.phrases)await sayPage();else if(p[2]==='test')await test(p.slice(3).join('-'));else await openLesson(r)}
  catch(e){console.error(e);html(crumbs(['lx','اللغات'],['lx-'+c,C.title])+'<div class="empty"><p>حصلت مشكلة في التحميل. ارجع وافتحها تاني.</p></div>')}}
const parent=h=>{const p=h.split('-');return p.length>2?'lx-'+p[1]:p.length>1?'lx':'home'};
return{show,parent,compare}})();
