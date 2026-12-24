/* المقامات القرآنية: lessons, voice recordings, the sheikh's notes and backups.
   Audio and notes live only in this browser (IndexedDB). Nothing here is uploaded: this repo is public. */
window.MQ=(()=>{
const E=()=>window.EWZ,$=s=>document.querySelector(s),N=n=>Number(n).toLocaleString('ar-EG',{useGrouping:false});
const esc=s=>E().esc(s),md=s=>E().md(s),toast=s=>E().toast(s);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
let C=null,db=null,IT={},urls=[];
/* storage */
const rq=r=>new Promise((a,b)=>{r.onsuccess=()=>a(r.result);r.onerror=()=>b(r.error)});
const txd=t=>new Promise((a,b)=>{t.oncomplete=()=>a();t.onerror=t.onabort=()=>b(t.error||new Error('tx'))});
async function boot(){
  if(!C)C=await(await fetch('content/maqamat.json')).json();
  if(db)return;
  const o=indexedDB.open('ewz-maqamat',1);
  o.onupgradeneeded=()=>{o.result.createObjectStore('items',{keyPath:'id'});o.result.createObjectStore('blobs')};
  db=await rq(o);
  for(const x of await rq(db.transaction('items').objectStore('items').getAll()))IT[x.id]=x;
  if(!IT.meta){await put({id:'meta',type:'meta',t:Date.now()});
    for(const n of C.seed)if(!IT[n.id])await put({id:n.id,type:'note',mq:'bayati',text:n.ar,t:Date.UTC(2026,9,12),hits:[Date.UTC(2026,9,12)],u:1})}
  await migrate();
}
async function migrate(){for(const x of Object.values(IT)){if(/^s[1-5]$/.test(x.unit||''))await put({...x,unit:'tin',u:x.u||0});if(/^ok-s[1-5]$/.test(x.id))await del(x.id)}}
async function put(x,blob){if(!x.u||x.u!==1)x.u=Date.now();const t=db.transaction(['items','blobs'],'readwrite');
  t.objectStore('items').put(x);if(blob)t.objectStore('blobs').put(blob,x.id);await txd(t);IT[x.id]=x;
  if(blob&&navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}
async function del(id){const t=db.transaction(['items','blobs'],'readwrite');t.objectStore('items').delete(id);t.objectStore('blobs').delete(id);await txd(t);delete IT[id]}
const blobOf=id=>rq(db.transaction('blobs').objectStore('blobs').get(id));
const all=(type,f)=>Object.values(IT).filter(x=>x.type===type&&(!f||f(x)));
/* helpers */
const M=id=>C.maqamat.find(m=>m.id===id);
const units=mq=>[...M(mq).steps.map(s=>({...s,built:1})),...all('lesson',l=>l.mq===mq).sort((a,b)=>a.t-b.t).map(l=>({...l,ar:l.title}))];
const unit=(mq,u)=>units(mq).find(x=>x.id===u);
const recs=f=>all('rec',f).sort((a,b)=>b.t-a.t);
const refs=u=>all('ref',r=>r.unit===u).sort((a,b)=>a.t-b.t);
const open=mq=>all('note',n=>n.mq===mq&&!n.done).sort((a,b)=>b.hits.length-a.hits.length||b.t-a.t);
const day=t=>new Date(t).toLocaleDateString('ar-EG-u-ca-gregory',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const dshort=t=>new Date(t).toLocaleDateString('ar-EG-u-ca-gregory',{day:'numeric',month:'long',year:'numeric'});
const clock=t=>new Date(t).toLocaleTimeString('ar-EG',{hour:'numeric',minute:'2-digit'});
const iso=t=>{const d=new Date(t);return new Date(t-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const mmss=s=>N(Math.floor(s/60))+':'+N(Math.floor(s%60)).padStart(2,'٠');
const times=n=>n===1?'مرة واحدة':n===2?'مرتين':N(n)+(n<=10?' مرات':' مرة');
const cn=(n,a,b,c,d)=>n===1?a:n===2?b:N(n)+' '+(n<=10&&n>0?c:d);
const nrec=n=>n?cn(n,'تسجيل واحد','تسجيلين','تسجيلات','تسجيل'):'لسه مفيش تسجيلات';
const EXT={'audio/mp4':'m4a','audio/x-m4a':'m4a','audio/m4a':'m4a','audio/aac':'aac','audio/webm':'webm','audio/ogg':'ogg','audio/opus':'opus','audio/mpeg':'mp3','audio/wav':'wav','audio/x-wav':'wav','video/mp4':'mp4','video/webm':'webm'};
const ext=(b,name)=>EXT[(b.type||'').split(';')[0]]||((/\.([a-z0-9]{2,4})$/i.exec(name||'')||[])[1])||'m4a';
const clean=s=>String(s).replace(/–/g,'-').replace(/[^\p{L}\p{N} ._-]+/gu,' ').replace(/\s+/g,' ').trim();
const fname=(x,b)=>{const u=unit(x.mq,x.unit);return clean(`${M(x.mq).ar} ${u?(u.range||u.ar):''} ${iso(x.t)}${x.type==='rec'?' '+new Date(x.t).toTimeString().slice(0,5).replace(':','-'):' الشيخ'}`)+'.'+ext(b,x.name)};
/* a phone recorder's name often carries its date: Voice_261010_020300 */
function fileTime(f){const m=/(?:^|\D)(?:20)?(\d\d)(\d\d)(\d\d)[_\- ](\d\d)(\d\d)/.exec(f.name||'');
  if(m){const d=new Date(2000+ +m[1],m[2]-1,+m[3],+m[4],+m[5]);if(+m[2]<=12&&+m[3]<=31&&d<=Date.now()+864e5&&d>new Date(2020,0))return+d}
  return f.lastModified&&f.lastModified<=Date.now()?f.lastModified:Date.now()}
const I={mic:'<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',play:'<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>',share:'<svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.6l6.8-4M8.6 13.4l6.8 4"/></svg>',note:'<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',bin:'<svg viewBox="0 0 24 24"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/></svg>',plus:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',dl:'<svg viewBox="0 0 24 24"><path d="M12 3v12M7 10l5 5 5-5M5 20h14"/></svg>'};
const CHEV='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
const row=(i,href,title,sub,ok)=>`<a class="nrow ${ok?'rd':''}" href="${href}"><span class="nn">${N(i)}</span><span class="nt"><b>${md(title)}</b><small>${esc(sub)}</small></span><span class="nc">${CHEV}</span></a>`;
/* route map: a simple drawing of where the voice goes, read from the right */
function map(pts){const W=340,H=170,y=l=>132-l*15,n=pts.length,w=(W-56)/n;let x=W-14,d=`M${x} ${y(0)}`,lab='',prev=0;
  pts.forEach(([a,pk,en],i)=>{const x0=x,x1=x-w;d+=` C${x0-w*.18} ${y(prev)} ${x0-w*.28} ${y(pk)} ${x0-w*.5} ${y(pk)} S${x1+w*.2} ${y(en)} ${x1} ${y(en)}`;
    lab+=`<circle cx="${x1}" cy="${y(en)}" r="4.5" fill="var(--acc)"/><text x="${(x0+x1)/2}" y="160" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor">${a}</text>`;prev=en;x=x1});
  return`<figure class="mqmap"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="رسم توضيحي لحركة الصوت"><rect x="0" y="${y(0)-7}" width="${W}" height="14" fill="var(--ok)" opacity=".2"/><text x="6" y="${y(0)+5}" font-size="12" fill="var(--ok)" text-anchor="end">البيت</text><path d="M0 ${y(7)}H${W}" stroke="var(--mute)" stroke-dasharray="4 5" opacity=".6"/><text x="6" y="${y(7)-5}" font-size="12" fill="var(--mute)" text-anchor="end">الجواب</text><path d="${d}" fill="none" stroke="var(--br)" stroke-width="3.5" stroke-linecap="round"/>${lab}</svg><figcaption class="figc">اقرا الرسم من اليمين. ده توضيح للفكرة، مش قياس لصوت حد. النقطة هي مكان الوقف.</figcaption></figure>`}
/* players */
function player(host,b,opt={}){const v=/^video/.test(b.type),u=URL.createObjectURL(b);urls.push(u);
  const a=document.createElement(v?'video':'audio');a.controls=true;a.src=u;a.preload='metadata';if(v)a.playsInline=true;
  a.addEventListener('loadedmetadata',()=>{if(a.duration===Infinity){a.currentTime=1e7;a.addEventListener('timeupdate',()=>{a.currentTime=0},{once:true})}},{once:true});
  a.addEventListener('play',()=>{document.querySelectorAll('.mq audio,.mq video').forEach(o=>{if(o!==a)o.pause()})});
  a.addEventListener('error',()=>{if(!host.querySelector('.err'))host.insertAdjacentHTML('beforeend','<p class="err muted">الملف ده مش بيشتغل في المتصفح. ابعته تاني بصيغة m4a أو mp3.</p>')});
  if(opt.end)a.addEventListener('ended',()=>opt.end(a));host.replaceChildren(a);if(opt.go)a.play().catch(()=>{});return a}
async function hydrate(root){for(const h of root.querySelectorAll('[data-ref]')){const r=IT[h.dataset.ref],b=await blobOf(r.id);if(!b){h.innerHTML='<p class="muted">الملف مش موجود على الجهاز ده.</p>';continue}
    const a=player(h,b,{end:async a=>{r.plays=(r.plays||0)+1;await put(r);const c=root.querySelector(`[data-pl="${r.id}"]`);if(c)c.textContent='سمعته '+times(r.plays);if(a.dataset.loop){a.currentTime=0;a.play().catch(()=>{})}}});
    const t=root.querySelector(`[data-tools="${r.id}"]`);if(t){t.querySelector('.lp').onclick=e=>{const on=!a.dataset.loop;on?a.dataset.loop=1:delete a.dataset.loop;e.currentTarget.setAttribute('aria-pressed',on)};
      t.querySelector('.bk5').onclick=()=>{a.currentTime=Math.max(0,a.currentTime-5);a.play().catch(()=>{})};
      const ab=t.querySelector('.ab');let A=null,B=null;ab.onclick=()=>{if(A===null){A=a.currentTime;ab.textContent='دوس في آخر الحتة'}else if(B===null){if(a.currentTime<=A+.3){toast('سيبه يشتغل شوية وبعدين دوس');return}B=a.currentTime;ab.textContent='وقّف تكرار الحتة';a.currentTime=A;a.play().catch(()=>{})}else{A=B=null;ab.textContent='كرّر حتة'}ab.setAttribute('aria-pressed',A!==null)};
      a.addEventListener('timeupdate',()=>{if(B!==null&&a.currentTime>=B)a.currentTime=A});
      t.querySelector('.sl').onclick=e=>{const on=a.playbackRate===1;a.playbackRate=on?.75:1;e.currentTarget.setAttribute('aria-pressed',on)}}}
  for(const h of root.querySelectorAll('[data-now]')){const b=await blobOf(h.dataset.now);if(b)player(h,b)}}
/* note + recording cards */
const noteLi=n=>`<li class="mqn ${n.done?'done':''}"><div><b>${esc(n.text)}</b><small>${n.done?'اتصلحت يوم '+dshort(n.done):'الشيخ قالها '+times(n.hits.length)}</small>${n.audio?`<div class="nau"><button class="mqb" data-act="play" data-id="${n.id}">${I.play}اسمع تعليق الشيخ</button></div>`:''}</div><button class="mqb ${n.done?'':'ok'}" data-act="${n.done?'reopen':'fix'}" data-id="${n.id}">${n.done?'رجّعها':'✓ اتصلحت'}</button></li>`;
/* pronunciation corrections: the word, what he said, what is right, and the sheikh's voice */
const bare=t=>String(t).replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED﴿﴾]/g,'').replace(/[أإآٱ]/g,'ا').replace(/\s+/g,' ').trim();
const words=f=>all('word',w=>!f||f(w)).sort((a,b)=>b.hits.length-a.hits.length||b.t-a.t);
const wOpen=(mq,u)=>words(w=>!w.done&&(!u||!w.unit||(w.unit===u&&w.mq===mq)));
const nword=n=>cn(n,'كلمة واحدة','كلمتين','كلمات','كلمة');
const wCard=w=>{const u=w.unit&&unit(w.mq,w.unit);return`<article class="mqr mqword ${w.done?'done':''}" id="r-${w.id}"><b class="mqwd">${esc(w.word)}</b><small>${[u?u.ar:'في أي سورة',w.done?'اتقنتها يوم '+dshort(w.done):'اتصلحت لك '+times(w.hits.length)].map(esc).join(' · ')}</small>
  ${w.bad?`<p class="wl bad"><span>كنت بتقولها</span>${esc(w.bad)}</p>`:''}<p class="wl good"><span>الصح</span>${esc(w.good)}</p>
  ${w.audio?`<div class="mqp"><button class="mqb" data-act="play" data-id="${w.id}">${I.play}اسمع الشيخ</button></div>`:''}
  <div class="mqa"><button class="mqb ${w.done?'':'ok'}" data-act="${w.done?'reopen':'fix'}" data-id="${w.id}">${w.done?'رجّعها للتدريب':'✓ اتقنتها'}</button>${w.done?'':`<button class="mqb" data-act="again" data-id="${w.id}">غلطت فيها تاني</button>`}<button class="mqb" data-act="word" data-id="${w.id}">عدّل</button><button class="mqb" data-act="del" data-id="${w.id}" aria-label="امسح الكلمة">${I.bin}</button></div></article>`};
function vWords(){const o=words(w=>!w.done),d=words(w=>w.done);wrap([HOME],`<div class="thead"><h1>تصليحات النطق</h1><div class="sub">الكلمات اللي الشيخ صلّحها لك، والأكتر تكرارًا فوق</div></div>
  <button class="btn" data-act="word">${I.plus}أضف كلمة</button>${o.length>1?`<button class="btn alt gap" data-act="drill">راجع ${nword(o.length)}</button>`:''}
  ${o.map(wCard).join('')||`<div class="empty"><p>${d.length?'مفيش كلمات مفتوحة، ما شاء الله.':'أول ما الشيخ يصلّح لك كلمة، سجّلها هنا، وهتطلع لك قبل كل تسجيل.'}</p></div>`}
  ${d.length?`<details class="det"><summary>كلمات اتقنتها (${N(d.length)})</summary>${d.map(wCard).join('')}</details>`:''}`)}
function wordSheet(o){const w=o.w||{},mq=w.mq||o.mq||'bayati',cu=w.id?(w.unit||''):(o.unit||'');
  const s=sheet(`<h2>${w.id?'عدّل الكلمة':'كلمة الشيخ صلّحها'}</h2><form class="mqform"><label>الكلمة<input name="word" required value="${esc(w.word||'')}" placeholder="اكتبها زي ما هي في المصحف"></label>
  <label>كنت بتقولها إزاي؟<input name="bad" value="${esc(w.bad||'')}" placeholder="مثلًا: بفخّم الحرف"></label><label>الصح إيه؟<textarea name="good" rows="2" required placeholder="مثلًا: أرقّقه، وما أطوّلش المد">${esc(w.good||'')}</textarea></label>
  <label>السورة<select name="unit"><option value="">في أي سورة</option>${C.maqamat.flatMap(m=>units(m.id).map(u=>`<option value="${m.id}|${u.id}" ${u.id===cu&&m.id===mq?'selected':''}>${esc(u.ar)} (${esc(m.ar)})</option>`)).join('')}</select></label>
  <label>صوت الشيخ وهو بيصلّحها${w.audio?' (موجود، اختار ملف لو عايز تغيّره)':' (لو عندك)'}<input type="file" name="file" accept="audio/*,video/*,.m4a,.opus,.ogg,.mp3"></label><p class="ferr" role="alert"></p><button class="btn">احفظ</button><button type="button" class="btn alt gap x">إلغاء</button></form>`);
  const f=s.querySelector('form'),g=n=>f.elements[n].value.trim();s.querySelector('.x').onclick=shut;
  f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('.btn'),er=s.querySelector('.ferr');if(!g('word')||!g('good')){er.textContent='اكتب الكلمة والصح.';return}b.disabled=true;
    try{const now=Date.now(),[m,u]=g('unit')?g('unit').split('|'):[mq,''],file=f.elements.file.files[0]||null;
      const old=w.id?IT[w.id]:words(x=>bare(x.word)===bare(g('word'))&&(x.unit||'')===u)[0];
      const n={...(old||{id:'w'+uid(),type:'word',t:now,hits:[]}),u:0,mq:m,unit:u,word:old&&!w.id&&bare(g('word'))===g('word')?old.word:g('word'),bad:g('bad')||(old&&!w.id?old.bad:''),good:g('good')};
      if(!w.id){n.hits=[...n.hits,now];delete n.done}if(file)n.audio=1;await put(n,file);shut();toast(old&&!w.id?'الكلمة دي عندك، زوّدت عليها مرة':'اتحفظت');view()}
    catch(x){console.error(x);b.disabled=false;er.textContent=x&&x.name==='QuotaExceededError'?'المساحة على الجهاز خلصت. خد نسخة احتياطية وامسح تسجيلات قديمة.':'ما اتحفظش. جرّب تاني.'}}}
function drill(){const q=wOpen();let i=0;const step=async()=>{if(i>=q.length){shut();toast('خلصت المراجعة');view();return}const w=q[i],b=w.audio?await blobOf(w.id):null;
    const s=sheet(`<h2>كلمة ${N(i+1)} من ${N(q.length)}</h2><p class="mqwd big">${esc(w.word)}</p><p class="muted">قولها بصوتك الأول، وبعدين شوف الصح.</p><div class="ans" hidden>${w.bad?`<p class="wl bad"><span>كنت بتقولها</span>${esc(w.bad)}</p>`:''}<p class="wl good"><span>الصح</span>${esc(w.good)}</p><div class="mqp au"></div></div><button class="btn sh">ورّيني الصح</button><div class="two" hidden><button class="btn yes">قلتها صح</button><button class="btn alt no">لسه</button></div><button class="btn alt gap x">كفاية كده</button>`);
    const $s=c=>s.querySelector(c);$s('.x').onclick=()=>{shut();view()};$s('.sh').onclick=()=>{$s('.ans').hidden=false;$s('.two').hidden=false;$s('.sh').hidden=true;if(b)player($s('.au'),b)};
    const nx=ok=>async()=>{const n={...IT[w.id],u:0,streak:ok?(w.streak||0)+1:0};if(n.streak>=3){n.done=Date.now();n.streak=0;toast('قلتها صح ٣ مراجعات، نقلتها لـ«اتقنتها»')}await put(n);i++;step()};$s('.yes').onclick=nx(1);$s('.no').onclick=nx(0)};step()}
const warnW=(mq,u)=>{const o=wOpen(mq,u);return`<section class="mqw wds"><h2>كلمات خد بالك من نطقها</h2>${o.length?`<ul>${o.slice(0,4).map(w=>`<li class="mqn"><div><b>${esc(w.word)}</b><small>${esc(w.good)}</small></div>${w.audio?`<div class="nau"><button class="mqb" data-act="play" data-id="${w.id}" aria-label="اسمع الشيخ">${I.play}</button></div>`:''}</li>`).join('')}</ul>`:'<p class="muted">لسه مفيش كلمات للسورة دي.</p>'}<div class="mqa"><button class="mqb" data-act="word" data-mq="${mq}" data-unit="${u}">${I.plus}أضف كلمة</button>${words().length?'<a class="mqb" href="#mq-n">كل الكلمات</a>':''}</div></section>`};
const warn=mq=>{const o=open(mq);return o.length?`<section class="mqw"><h2>خلّي بالك</h2><p class="muted">ملاحظات الشيخ اللي لسه مفتوحة، والأكتر تكرارًا فوق.</p><ul>${o.slice(0,2).map(noteLi).join('')}</ul>${o.length>2?`<details><summary>${cn(o.length-2,'وملاحظة كمان','وملاحظتين كمان','ملاحظات كمان','ملاحظة كمان')}</summary><ul>${o.slice(2).map(noteLi).join('')}</ul></details>`:''}</section>`:''};
function recCard(r,where){const ns=all('note',n=>(n.recs||[]).includes(r.id));
  return`<article class="mqr" id="r-${r.id}"><header><b>${day(r.t)}</b><small>${clock(r.t)}${r.dur?' · المدة '+mmss(r.dur):''}${where?' · '+esc(where):''}</small></header>
  <div class="mqp"><button class="mqb" data-act="play" data-id="${r.id}">${I.play}اسمع</button></div>
  ${ns.length?`<p class="mqc"><b>الشيخ قال:</b> ${ns.map(n=>(n.done?'✓ ':'')+esc(n.text)).join('، ')}</p>`:''}
  <div class="mqa"><button class="mqb" data-act="share" data-id="${r.id}">${I.share}ابعته</button><button class="mqb" data-act="comment" data-id="${r.id}">${I.note}تعليق الشيخ</button><button class="mqb" data-act="del" data-id="${r.id}" aria-label="امسح التسجيل">${I.bin}</button></div></article>`}
const wrap=(crumb,h)=>{urls.forEach(u=>URL.revokeObjectURL(u));urls=[];const v=$('#view');v.innerHTML=`<div class="mq" dir="rtl" lang="ar"><div class="crumb"><a href="#home">الرئيسية</a>${crumb.map(([h,t])=>` ‹ <a href="${h}">${esc(t)}</a>`).join('')}</div>${h}</div>`;const r=v.firstChild;r.addEventListener('click',act);hydrate(r);scrollTo(0,0);return r};
const HOME=['#mq','المقامات القرآنية'];
/* views */
async function vHome(){const inb=await inbox(),rs=recs(),days=new Set(rs.map(r=>iso(r.t))).size,fixed=all('note',n=>n.done).length;
  const last=rs[0]&&unit(rs[0].mq,rs[0].unit)?rs[0]:null,next=units('bayati').find(u=>u.built&&!IT['ok-'+u.id])||units('bayati')[0];
  const go=last?[`#mq-u-${last.mq}-${last.unit}`,'كمّل من آخر تدريب',unit(last.mq,last.unit).ar]:[`#mq-u-bayati-${next.id}`,'ابدأ من هنا',next.ar];
  wrap([],`<div class="nhead"><span class="nhi">${E().ICONS.maqam}</span><div><h1>المقامات القرآنية</h1><div class="sub">دروس الشيخ، وتسجيلاتك، وملاحظاته عليك</div></div></div>
  ${inb.length?`<a class="cont" href="#mq-in"><span class="ci">${CHEV}</span><span><b>وصلك ${cn(inb.length,'ملف جديد','ملفين جداد','ملفات جديدة','ملف جديد')}</b><small>دوس علشان تحطه في مكانه</small></span></a>`:''}
  <a class="cont" href="${go[0]}"><span class="ci">${CHEV}</span><span><b>${go[1]}</b><small>${esc(go[2])}</small></span></a>
  <div class="stats"><a class="stat" href="#mq-log"><b>${N(rs.length)}</b><span>تسجيلاتي</span></a><div class="stat"><b>${N(days)}</b><span>أيام تدريب</span></div><div class="stat"><b>${N(fixed)}</b><span>ملاحظات اتصلحت</span></div></div>
  <h2 class="sec2">المقامات</h2><div class="nlist">${C.maqamat.map((m,i)=>{const u=units(m.id).length,k=recs(r=>r.mq===m.id).length;return row(i+1,'#mq-m-'+m.id,m.ar,u?cn(u,'درس واحد','درسين','دروس','درس')+' · '+nrec(k):'فاضي لحد ما الشيخ يبدأه معاك')}).join('')}</div>
  <h2 class="sec2">الأرشيف</h2><div class="nlist">${row(1,'#mq-log','تطوري: كل تسجيلاتي بالتاريخ',nrec(rs.length))}${row(2,'#mq-n','تصليحات النطق',wOpen().length?nword(wOpen().length)+' محتاجة تدريب':words().length?'كل الكلمات اتقنتها':'سجّل أول كلمة صلّحها الشيخ')}${row(3,'#mq-b','تمرين النفَس',breaths().length?'أحسن رقم: '+sec(Math.max(...breaths().map(x=>x.best))):'دقيقتين قبل ما تسجّل')}${row(4,'#mq-bak','النسخة الاحتياطية',IT.meta.bak?'آخر نسخة: '+dshort(IT.meta.bak):'لسه ما أخدتش نسخة')}</div>
  <p class="priv">تسجيلاتك محفوظة على الجهاز ده بس، ومش بتترفع على النت.</p>`)}
function vMaqam(mq){const m=M(mq);if(!m)return vHome();const us=units(mq),st=us.filter(u=>u.built),ls=us.filter(u=>!u.built);
  const sub=u=>[u.range,refs(u.id).length?cn(refs(u.id).length,'فيديو واحد للشيخ','فيديوهين للشيخ','فيديوهات للشيخ','فيديو للشيخ'):'',nrec(recs(r=>r.unit===u.id).length)].filter(Boolean).join(' · ');
  const dn=all('note',n=>n.mq===mq&&n.done);
  wrap([HOME],`<div class="nhead"><span class="nhi">${E().ICONS.maqam}</span><div><h1>مقام ${esc(m.ar)}</h1></div></div>
  ${st.length?`<h2 class="sec2">السور</h2><div class="nlist">${st.map((u,i)=>row(i+1,`#mq-u-${mq}-${u.id}`,u.ar,sub(u),IT['ok-'+u.id])).join('')}</div>`:''}
  <h2 class="sec2">سور ودروس ضفتها</h2>${ls.length?`<div class="nlist">${ls.map((u,i)=>row(i+1,`#mq-u-${mq}-${u.id}`,u.ar,sub(u),IT['ok-'+u.id])).join('')}</div>`:'<p class="muted">لما الشيخ يبدأ سورة جديدة، ضيفها هنا مرة واحدة، وكل فيديوهاتها وتسجيلاتك ليها هتبقى جواها.</p>'}
  <button class="btn" data-act="add" data-kind="ref" data-new="1" data-mq="${mq}">${I.plus}أضف سورة جديدة</button>
  ${m.videos?`<h2 class="sec2">شرح تاني من النت</h2><p class="muted">أنا اخترتهم من عناوينهم، وما سمعتهمش. اسأل شيخك قبل ما تقلّد منهم.</p><div class="mqv">${m.videos.map(v=>`<div class="mqr"><b>${esc(v.ar)}</b><div class="yt"><button class="mqb" data-act="yt" data-id="${v.id}">${I.play}شغّله هنا</button><a class="mqb" href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener">افتحه في يوتيوب</a></div></div>`).join('')}</div>${m.links.map(l=>`<a class="lnk" href="${l.url}" target="_blank" rel="noopener">${esc(l.ar)}</a>`).join('')}`:''}
  ${warn(mq)}${dn.length?`<details class="det"><summary>ملاحظات اتصلحت (${N(dn.length)})</summary><ul class="mqd">${dn.map(noteLi).join('')}</ul></details>`:''}
  <button class="btn alt" data-act="add" data-kind="note" data-mq="${mq}">${I.note}سجّل ملاحظة قالها الشيخ</button>`)}
function vUnit(mq,id){const u=M(mq)&&unit(mq,id);if(!u)return M(mq)?vMaqam(mq):vHome();const rs=recs(r=>r.unit===id),rf=refs(id),us=units(mq),nx=us[us.findIndex(x=>x.id===id)+1],ok=IT['ok-'+id];
  const f=rs[rs.length-1],l=rs[0];
  wrap([HOME,['#mq-m-'+mq,M(mq).ar]],`<div class="thead"><h1>${md(u.ar)}</h1>${u.range?`<div class="sub">${esc(u.range)}</div>`:''}</div>
  ${warn(mq)}
  ${warnW(mq,id)}
  ${u.built?'':(u.text?`<div class="card"><h3>شرح الشيخ</h3>${u.text.split(/\n+/).map(x=>`<p>${md(x)}</p>`).join('')}</div>`:'')}
  <h2 class="sec">١. فيديوهات الشيخ</h2>
  ${rf.map(r=>`<div class="mqr"><b>${esc(r.name||'تسجيل الشيخ')}</b><small data-pl="${r.id}">${r.plays?'سمعته '+times(r.plays):'لسه ما سمعتوش للآخر'}</small><div class="mqp" data-ref="${r.id}"></div><div class="mqa" data-tools="${r.id}"><button class="mqb bk5">ارجع ٥ ثواني</button><button class="mqb ab" aria-pressed="false">كرّر حتة</button><button class="mqb sl" aria-pressed="false">أبطأ</button><button class="mqb lp" aria-pressed="false">كرّره كله</button><button class="mqb" data-act="del" data-id="${r.id}" aria-label="امسح تسجيل الشيخ">${I.bin}</button></div></div>`).join('')||'<p class="muted">لسه مفيش فيديوهات. الـ screen recording من الموبايل بيشتغل هنا عادي.</p>'}
  <button class="btn alt" data-act="add" data-kind="ref" data-mq="${mq}" data-unit="${id}">${I.plus}أضف فيديوهات الشيخ</button>
  <h2 class="sec">٢. سجّل صوتك</h2>
  ${breaths().some(b=>iso(b.t)===iso(Date.now()))?'<p class="muted">✓ عملت تمرين النفَس النهارده.</p>':'<a class="mqb wide warm" href="#mq-b">سخّن نفَسك الأول (دقيقتين)</a>'}
  <button class="btn rec" data-act="rec" data-mq="${mq}" data-unit="${id}">${I.mic}ابدأ التسجيل</button>
  <p class="muted">سجّل آية، وقّف مؤقتًا واتدرب على اللي بعدها، وكمّل. السورة كلها هتطلع تسجيل واحد.</p>
  <button class="mqb wide" data-act="add" data-kind="rec" data-mq="${mq}" data-unit="${id}">${I.plus}ارفع تسجيلاتي القديمة من الموبايل</button>
  ${rs.length>1?`<h2 class="sec">اسمع الفرق</h2><div class="mqcmp"><div class="mqr"><b>أول تسجيل</b><small>${dshort(f.t)}</small><div data-now="${f.id}"></div></div><div class="mqr"><b>آخر تسجيل</b><small>${dshort(l.t)}</small><div data-now="${l.id}"></div></div></div>`:''}
  <h2 class="sec">٣. تسجيلاتي</h2>${rs.map(r=>recCard(r)).join('')||'<p class="muted">أول تسجيل ليك هيظهر هنا بتاريخه.</p>'}
  ${u.ayat||u.parts?`<h2 class="sec">٤. الآيات والشرح</h2>`:''}
  ${u.ayat?`<div class="ayat">${u.ayat.map(x=>`<p>${esc(x)}</p>`).join('')}</div>`:''}${u.map?map(u.map):''}
  ${(u.parts||[]).map((x,i)=>`<details class="acc"><summary><span class="an">${N(i+1)}</span><span class="at"><b>${esc(x.ar)}</b><small>${esc(x.range)}</small></span><span class="chev"></span></summary><div class="ab">${x.blocks.map(E().block).join('')}</div></details>`).join('')}
  <button class="btn rdone ${ok?'on':'alt'}" data-act="ok" data-id="${id}">${ok?'✓ الشيخ راضي عن السورة دي':'علّم إن الشيخ راضي عن السورة دي'}</button>
  ${nx?`<a class="btn alt gap" href="#mq-u-${mq}-${nx.id}">الدرس اللي بعده: ${md(nx.ar)}</a>`:''}
  ${u.built?'':`<button class="mqb wide" data-act="del" data-id="${id}">${I.bin}امسح الدرس كله</button>`}`)}
function vLog(){let d='';const rs=recs();wrap([HOME],`<div class="thead"><h1>تطوري</h1><div class="sub">${nrec(rs.length)}، من الأحدث للأقدم</div></div>${rs.map(r=>{const m=new Date(r.t).toLocaleDateString('ar-EG-u-ca-gregory',{month:'long',year:'numeric'}),hd=m!==d?`<h2 class="sec">${m}</h2>`:'';d=m;const u=unit(r.mq,r.unit);return hd+recCard(r,M(r.mq).ar+(u?'، '+(u.range||u.ar):''))}).join('')||'<div class="empty"><p>لسه مفيش تسجيلات. افتح أول درس في البياتي وسجّل.</p></div>'}`)}
async function vIn(){const L=await inbox();wrap([HOME],`<div class="thead"><h1>وصل جديد</h1><div class="sub">حدد كل حاجة مكانها فين</div></div>${L.map((x,i)=>`<div class="mqr"><b>${esc(x.text||x.name)}</b><div class="mqp" data-in="${i}"></div><div class="mqa">${x.text?'':`<button class="mqb" data-act="in" data-kind="ref" data-i="${i}">درس من الشيخ</button><button class="mqb" data-act="in" data-kind="rec" data-i="${i}">تسجيل بصوتي</button>`}<button class="mqb" data-act="in" data-kind="note" data-i="${i}">تعليق الشيخ عليّ</button><button class="mqb" data-act="indel" data-i="${i}" aria-label="امسح">${I.bin}</button></div></div>`).join('')||'<div class="empty"><p>مفيش حاجة مستنية.</p></div>'}`);
  L.forEach((x,i)=>{if(x.blob)player($(`[data-in="${i}"]`),x.blob)})}
function vBak(){const n=recs().length;wrap([HOME],`<div class="thead"><h1>النسخة الاحتياطية</h1></div><div class="card"><p>تسجيلاتك وملاحظات الشيخ محفوظة على الجهاز ده بس. لو مسحت بيانات المتصفح أو غيّرت الموبايل هتضيع، إلا لو معاك نسخة.</p><p>الزرار ده بينزّل ملف واحد فيه كل حاجة، والتسجيلات جواه مترتبة في فولدرات باسم المقام والتاريخ. ارفعه على Google Drive بتاعك.</p></div>
  <button class="btn gap" data-act="bak">${I.dl}نزّل نسخة (${nrec(n)})</button><button class="btn alt gap" data-act="res">رجّع من نسخة</button><input type="file" id="mqf" accept=".zip,application/zip" hidden>`)}
/* sheets */
const sheet=h=>{$('#panel').innerHTML=`<div class="mq" dir="rtl" lang="ar">${h}</div>`;$('#sheet').hidden=false;return $('#panel').firstChild};
const shut=()=>{$('#sheet').hidden=true;$('#panel').innerHTML=''};
const view=()=>{const y=scrollY;return show().then(()=>scrollTo(0,y))};
function addSheet(o){const k=o.kind,ttl={ref:'درس أو تسجيل من الشيخ',rec:'تسجيل بصوتي',note:'ملاحظة من الشيخ'}[k],mq=o.mq||'bayati';
  const s=sheet(`<h2>${ttl}</h2><form class="mqform">
  ${k==='note'&&!o.blob?'':(o.blob?'':`<label>الملفات (تقدر تختار كذا ملف مرة واحدة)<input type="file" name="file" ${k==='note'?'':'multiple'} accept="audio/*,video/*,.m4a,.opus,.ogg,.mp3" ${k==='rec'?'required':''}></label>`)}
  ${o.unit||o.rec?'':`<label>المقام<select name="mq">${C.maqamat.map(m=>`<option value="${m.id}" ${m.id===mq?'selected':''}>${esc(m.ar)}</option>`).join('')}</select></label>`}
  ${o.unit||k==='note'?'':`<label>الدرس<select name="unit"></select></label><div class="newl"><label>اسم السورة أو الدرس<input name="title" placeholder="مثلًا: سورة الضحى"></label><label>الآيات<input name="range" placeholder="سيبها فاضية لو السورة كلها"></label><label>الشيخ شرح إيه؟<textarea name="text" rows="3"></textarea></label></div>`}
  ${k==='rec'?`<label>تاريخ التسجيل<input type="date" name="date" value="${iso(o.t||Date.now())}" max="${iso(Date.now())}"></label>`:''}
  ${k==='note'?`<div class="oldn"></div><label>أو اكتب ملاحظة جديدة<textarea name="note" rows="3">${esc(o.text||'')}</textarea></label><div class="mqa">${C.chips.map(c=>`<button type="button" class="mqb chip2">${esc(c)}</button>`).join('')}</div>`:''}
  <p class="ferr" role="alert"></p><button class="btn">احفظ</button><button type="button" class="btn alt gap x">إلغاء</button></form>`);
  const f=s.querySelector('form'),g=n=>f.elements[n],cur=()=>o.mq&&!g('mq')?o.mq:g('mq').value;
  const fill=()=>{if(g('unit')){const us=units(cur());g('unit').innerHTML=(k==='ref'||!us.length?'<option value="">سورة أو درس جديد</option>':'')+us.map(u=>`<option value="${u.id}">${esc(u.ar)}</option>`).join('');tog()}
    const on=s.querySelector('.oldn');if(on){const L=open(cur());on.innerHTML=L.length?`<p class="muted">لو قال حاجة من دي تاني، علّم عليها:</p>`+L.map(n=>`<label class="ck"><input type="checkbox" value="${n.id}">${esc(n.text)}</label>`).join(''):''}};
  const tog=()=>{const n=s.querySelector('.newl');if(n)n.hidden=!!g('unit').value};
  if(g('mq'))g('mq').onchange=fill;if(g('unit'))g('unit').onchange=tog;fill();if(o.fresh&&g('unit')){g('unit').value='';tog()}
  if(g('file'))g('file').onchange=()=>{const x=g('file').files;if(x.length&&g('date')){g('date').value=iso(fileTime(x[0]));g('date').parentNode.hidden=x.length>1}};
  s.querySelectorAll('.chip2').forEach(b=>b.onclick=()=>{const n=g('note');n.value=(n.value.trim()?n.value.trim()+'، ':'')+b.textContent});
  s.querySelector('.x').onclick=shut;
  f.onsubmit=async e=>{e.preventDefault();const er=s.querySelector('.ferr'),b=f.querySelector('.btn');b.disabled=true;
    try{const file=o.blob||(g('file')&&g('file').files[0])||null,m=cur(),now=Date.now();
      if(k==='note'){const ck=[...s.querySelectorAll('.ck input:checked')].map(x=>x.value),tx=g('note').value.trim();
        if(!ck.length&&!tx){er.textContent='اختار ملاحظة أو اكتب واحدة.';b.disabled=false;return}
        for(const id of ck){const n={...IT[id]};n.u=0;n.hits=[...n.hits,now];if(o.rec)n.recs=[...(n.recs||[]),o.rec];await put(n)}
        if(tx)await put({id:'n'+uid(),type:'note',mq:m,text:tx,t:now,hits:[now],recs:o.rec?[o.rec]:[],audio:file?1:0},file);
        else if(file){const n={...IT[ck[0]],audio:1,u:0};await put(n,file)}
      }else{let u=o.unit||g('unit').value;
        if(!u){const ti=g('title').value.trim();if(!ti){er.textContent='اكتب اسم للدرس.';b.disabled=false;g('title').focus();return}
          u='x'+uid();await put({id:u,type:'lesson',mq:m,title:ti,range:g('range').value.trim(),text:g('text').value.trim(),t:now});o.nu=[m,u]}
        else if(!file){er.textContent='اختار الملف الأول.';b.disabled=false;return}
        const many=o.blob?[o.blob]:[...g('file').files];let i=0;
        for(const fl of many){const src=fl.name||o.name||'',nm=clean(src.replace(/\.[a-z0-9]+$/i,''));if(many.length>1)b.textContent=`بيحفظ ${N(++i)} من ${N(many.length)}`;
          if(k==='ref'){const c=refs(u).length+1;await put({id:'f'+uid(),type:'ref',mq:m,unit:u,name:'فيديو '+N(c)+(nm&&!/\d{6}|record/i.test(nm)?': '+nm:''),t:Math.max(Date.now(),...refs(u).map(x=>x.t+1))},fl)}
          else{let t=fl.lastModified||src?fileTime({name:src,lastModified:fl.lastModified}):now;if(many.length===1&&iso(t)!==g('date').value){const q=g('date').value.split('-');t=+new Date(+q[0],q[1]-1,+q[2],12)}
            await put({id:'r'+uid(),type:'rec',mq:m,unit:u,name:nm,t},fl)}}}
      if(o.done)await o.done();shut();toast('اتحفظ في مكانه');if(o.nu)location.hash='mq-u-'+o.nu.join('-');else view();
    }catch(x){console.error(x);b.disabled=false;er.textContent=x&&x.name==='QuotaExceededError'?'المساحة على الجهاز خلصت. خد نسخة احتياطية وامسح تسجيلات قديمة.':'ما اتحفظش. جرّب تاني.'}}}
/* recording */
let R=null;
/* breath warm-up: three calm breaths in, then a long steady «سسس» out; the best of the three is kept */
const breaths=()=>all('breath').sort((a,b)=>a.t-b.t);
const sec=v=>{const n=Math.round(v);return cn(n,'ثانية واحدة','ثانيتين','ثواني','ثانية')};
function bDays(){const d={};for(const b of breaths()){const k=iso(b.t);if(!d[k]||b.best>d[k].v)d[k]={t:b.t,v:b.best}}return Object.values(d)}
function bChart(D){const L=D.slice(-14),mx=Math.max(...L.map(x=>x.v)),bi=L.findIndex(x=>x.v===mx),sd=t=>new Date(t).toLocaleDateString('ar-EG-u-ca-gregory',{day:'numeric',month:'numeric'});
  return`<div class="card bch"><h3>أطول زفير كل يوم، بالثانية</h3><p class="bsel" aria-live="polite">${dshort(L[L.length-1].t)}: ${sec(L[L.length-1].v)}</p><div class="bars">${L.map((x,i)=>`<button data-act="bday" data-tx="${dshort(x.t)}: ${sec(x.v)}" aria-label="${dshort(x.t)}: ${sec(x.v)}" aria-pressed="${i===L.length-1}"><em>${i===L.length-1||i===bi?N(Math.round(x.v)):''}</em><i style="height:${Math.max(3,x.v/mx*120)}px"></i></button>`).join('')}</div><div class="bax"><span>${sd(L[0].t)}</span><span>${sd(L[L.length-1].t)}</span></div><p class="figc">الأقدم على اليمين. دوس على أي يوم تشوف رقمه.</p>
  <details><summary>الأرقام كلها</summary><table class="btb"><tr><th>اليوم</th><th>أطول زفير</th></tr>${[...D].reverse().map(x=>`<tr><td>${dshort(x.t)}</td><td>${sec(x.v)}</td></tr>`).join('')}</table></details></div>`}
function vBreath(){const D=bDays(),bs=D.length?Math.max(...D.map(x=>x.v)):0,td=D.length&&iso(D[D.length-1].t)===iso(Date.now())?D[D.length-1]:null;
  wrap([HOME],`<div class="thead"><h1>تمرين النفَس</h1><div class="sub">دقيقتين قبل ما تسجّل</div></div>
  <button class="btn" data-act="breath">${td?'اعمله تاني':'ابدأ التمرين'}</button>
  ${D.length?`<div class="stats gap"><div class="stat"><b>${td?N(Math.round(td.v)):'—'}</b><span>النهارده بالثانية</span></div><div class="stat"><b>${N(Math.round(bs))}</b><span>أحسن رقم</span></div><div class="stat"><b>${N(D.length)}</b><span>أيام تمرين</span></div></div>`:''}
  ${D.length>1?bChart(D):''}
  <div class="card"><h3>إزاي؟</h3><ol><li>اقعد مفرود، وكتافك مرتاحة.</li><li>شهيق هادي من الأنف ٤ ثواني، وبطنك هي اللي تطلع، مش كتافك.</li><li>زفير بصوت «سسس» ضعيف وثابت، زي بالونة بتفضى بالراحة.</li><li>وقّف لما الصوت يبدأ يتهز، مش لما نفَسك يخلص خالص.</li></ol>
  <h3>ليه «سسس»؟</h3><p>لأنها بتطلّع الهوا بالراحة من غير ما الحنجرة تشتغل، فبتتدرب على حاجة واحدة: إن النفَس يطلع ثابت. وده اللي محتاجه في آخر الآية الطويلة.</p>
  <h3>خلّي بالك</h3><p>الثبات أهم من الرقم، والرقم طبيعي يطلع وينزل من يوم ليوم. لو دوخت، وقّف وارجع لنفَسك العادي. ومواضع الوقف والتنفس في الآية نفسها على كلام الشيخ.</p></div>`)}
async function breathe(){const s=sheet(`<div class="recon br"><h2></h2><div class="bc"><i></i><b role="timer"></b></div><p class="muted"></p><button class="btn go" hidden></button><button class="btn alt gap x">إلغاء</button></div>`),q=c=>s.querySelector(c),live=()=>s.isConnected&&!$('#sheet').hidden;
  let wl=null;try{wl=await navigator.wakeLock.request('screen')}catch(e){}
  const say=(h,p,b)=>{q('h2').textContent=h;q('p').textContent=p;q('.go').hidden=!b;q('.go').textContent=b||''};
  const run=(max,show)=>new Promise(a=>{const t=Date.now();let end=0;q('.go').onclick=()=>end=1;const iv=setInterval(()=>{const e=(Date.now()-t)/1000;if(!live()){clearInterval(iv);a(-1);return}q('.bc b').textContent=show(e);if(end||(max&&e>=max)){clearInterval(iv);a(e)}},100)});
  const ball=(k,d)=>{const i=q('.bc i');i.style.transition=`transform ${d}s ${d>4?'linear':'ease-in-out'}`;i.style.transform=`scale(${k})`};
  q('.x').onclick=()=>{shut()};const v=[];
  try{for(let k=1;k<=3;k++){
    ball(.45,.6);say(`استعد، المرة ${N(k)} من ٣`,'كتافك مرتاحة، وخد نفَس عادي.','');if(await run(k===1?3:8,e=>N(Math.max(1,Math.ceil((k===1?3:8)-e))))<0)return;
    ball(1,4);say('شهيق هادي','من الأنف، وبطنك تطلع لقدام.','');if(await run(4,e=>N(Math.max(1,Math.ceil(4-e))))<0)return;
    ball(.45,25);say('زفير: سسس','خليه ضعيف وثابت. دوس لما يبدأ يتهز.','خلصت');const e=await run(0,e=>N(Math.floor(e)));if(e<0)return;if(e>=2)v.push(Math.round(e*10)/10)}
    if(!v.length){shut();toast('الزفير كان قصير قوي، جرّب تاني');return}
    const old=breaths(),pb=old.length?Math.max(...old.map(x=>x.best)):0,best=Math.max(...v);await put({id:'b'+uid(),type:'breath',t:Date.now(),v,best});
    shut();toast(pb&&Math.round(best)>Math.round(pb)?'رقم جديد: '+sec(best):'اتسجل: '+sec(best));view()}
  catch(x){console.error(x);shut();toast('ما اتحفظش، جرّب تاني')}finally{if(wl)wl.release().catch(()=>{})}}
function gate(mq,u){const o=open(mq),ws=wOpen(mq,u).slice(0,6);if(!o.length&&!ws.length)return startRec(mq,u);
  const s=sheet(`<h2>قبل ما تسجّل، خلّي بالك</h2><ol class="mqgate">${o.map((n,i)=>`<li class="${i?'':'top1'}"><b>${esc(n.text)}</b>${n.hits.length>1?`<small>الشيخ قالها ${times(n.hits.length)}</small>`:''}</li>`).join('')}</ol>${ws.length?`<h3>كلمات النطق</h3><ul class="gw">${ws.map(w=>`<li><b>${esc(w.word)}</b><span>${esc(w.good)}</span></li>`).join('')}</ul>`:''}<button class="btn rec go">${I.mic}تمام، ابدأ التسجيل</button><button class="btn alt gap x">لسه</button>`);
  s.querySelector('.x').onclick=shut;s.querySelector('.go').onclick=()=>startRec(mq,u)}
async function startRec(mq,u){
  if(R)return;R={};
  try{const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    const mt=['audio/mp4;codecs=mp4a.40.2','audio/webm;codecs=opus','audio/mp4','audio/ogg'].find(x=>MediaRecorder.isTypeSupported(x));
    const mr=new MediaRecorder(st,{...(mt?{mimeType:mt}:{}),audioBitsPerSecond:96000}),ch=[];
    R={mr,st,t:Date.now(),keep:true};const me=R;
    const s=sheet(`<div class="recon"><h2>بيسجّل دلوقتي</h2><div class="rt" role="timer">٠:٠٠</div><div class="lv"><i></i></div><p class="muted">اقرا براحتك، والموبايل على بعد شبرين منك.</p><button class="btn alt pz">وقّف مؤقتًا</button><button class="btn stop gap">خلصت، احفظ التسجيل</button><button class="btn alt gap x">إلغاء من غير حفظ</button></div>`);
    let wl=null;try{wl=await navigator.wakeLock.request('screen')}catch(e){}
    let ac,an,buf;try{ac=new AudioContext();ac.resume().catch(()=>{});an=ac.createAnalyser();an.fftSize=1024;ac.createMediaStreamSource(st).connect(an);buf=new Uint8Array(1024)}catch(e){}
    let run=0,mark=Date.now(),paused=false;const len=()=>run+(paused?0:Date.now()-mark);
    const iv=setInterval(()=>{const a=s.querySelector('.rt');if(a)a.textContent=mmss(len()/1000);if(an){an.getByteTimeDomainData(buf);let m=0;for(const x of buf)m=Math.max(m,Math.abs(x-128));const i=s.querySelector('.lv i');if(i)i.style.width=Math.min(100,m*1.4)+'%'}},120);
    mr.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
    mr.onstop=async()=>{clearInterval(iv);if(!paused){run=len();paused=true}st.getTracks().forEach(x=>x.stop());if(ac)ac.close();if(wl)wl.release().catch(()=>{});const dur=len()/1000;R=null;shut();
      if(!me.keep)return;const b=new Blob(ch,{type:(mr.mimeType||mt||'audio/webm').split(';')[0]});
      if(!b.size||dur<1){toast('التسجيل قصير قوي، جرّب تاني');return}
      try{await put({id:'r'+uid(),type:'rec',mq,unit:u,t:me.t,dur},b);toast('التسجيل اتحفظ بتاريخ النهارده');if(location.hash===`#mq-u-${mq}-${u}`)await view();const c=recs(r=>r.unit===u)[0],el=c&&document.getElementById('r-'+c.id);if(el)el.scrollIntoView({block:'center'})}
      catch(e){sheet(`<h2>التسجيل ما اتحفظش</h2><p>غالبًا المساحة خلصت. نزّله دلوقتي علشان ما يضيعش.</p><button class="btn dl">نزّل التسجيل</button>`).querySelector('.dl').onclick=()=>down(b,'تسجيل '+iso(me.t)+'.'+ext(b))}};
    s.querySelector('.pz').onclick=e=>{const q=e.currentTarget;if(paused){mr.resume();mark=Date.now();paused=false}else{run=len();mr.pause();paused=true}
      q.textContent=paused?'كمّل التسجيل':'وقّف مؤقتًا';s.querySelector('h2').textContent=paused?'واقف مؤقتًا، اتدرب براحتك':'بيسجّل دلوقتي'};
    s.querySelector('.stop').onclick=()=>mr.state!=='inactive'&&mr.stop();
    s.querySelector('.x').onclick=()=>{me.keep=false;mr.stop()};
    mr.start(1000);me.t=mark=Date.now();
  }catch(e){R=null;const no=e&&e.name==='NotAllowedError';sheet(`<h2>المايك مش شغال</h2><p>${no?'المتصفح مش مسموح له يستخدم المايك. افتح إعدادات الموقع من علامة القفل جنب العنوان، واسمح بالميكروفون، وجرّب تاني.':'ما قدرتش أوصل للمايك. اتأكد إن مفيش برنامج تاني بيستخدمه.'}</p><button class="btn x">تمام</button>`).querySelector('.x').onclick=shut}}
/* sharing and files */
function down(b,n){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),6e4)}
async function share(id){const x=IT[id],b=await blobOf(id),n=fname(x,b),f=new File([b],n,{type:b.type.split(';')[0]});
  if(navigator.canShare&&navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:n.replace(/\.\w+$/,''),text:n.replace(/\.\w+$/,'')});return}catch(e){if(e.name==='AbortError')return}}
  down(b,n);toast('نزل على جهازك، ابعته من هناك')}
/* backup: a plain zip with no compression, so the audio opens on any computer */
const CT=(()=>{const t=new Uint32Array(256);for(let i=0;i<256;i++){let c=i;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[i]=c>>>0}return t})();
const crc=u=>{let c=~0;for(let i=0;i<u.length;i++)c=CT[(c^u[i])&255]^(c>>>8);return~c>>>0};
async function backup(){let tot=0;for(const x of Object.values(IT)){const b=await blobOf(x.id);if(b)tot+=b.size}if(tot>3.9e9)throw Error('big');
  const te=new TextEncoder(),parts=[],cen=[];let off=0,cs=0,k=0;
  const add=async(name,blob)=>{const u=new Uint8Array(await blob.arrayBuffer()),n=te.encode(name),c=crc(u),mk=(z)=>{const h=new DataView(new ArrayBuffer(z?46:30));let o=0;const w=(v,s)=>{s===4?h.setUint32(o,v,true):h.setUint16(o,v,true);o+=s};
      w(z?0x02014b50:0x04034b50,4);if(z)w(20,2);w(20,2);w(0x800,2);w(0,2);w(0,2);w(0x21,2);w(c,4);w(u.length,4);w(u.length,4);w(n.length,2);w(0,2);if(z){w(0,2);w(0,2);w(0,2);w(0,4);w(off,4)}return h.buffer};
    const ce=mk(1);parts.push(mk(0),n,blob);cen.push(ce,n);cs+=46+n.length;off+=30+n.length+u.length;k++};
  const files={};for(const x of Object.values(IT)){const b=await blobOf(x.id);if(!b)continue;const base=x.type==='note'?'تعليق الشيخ '+iso(x.t)+'.'+ext(b):x.type==='word'?clean('نطق '+bare(x.word))+'.'+ext(b):fname(x,b);const p=`${M(x.mq).ar}/${x.type==='rec'?'تسجيلاتي':'الشيخ'}/${base.replace(/(\.\w+)$/,' '+x.id.slice(-4)+'$1')}`;files[x.id]={p,type:b.type};await add(p,b)}
  await add('data.json',new Blob([JSON.stringify({v:1,items:Object.values(IT),files})]));
  const e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,k,true);e.setUint16(10,k,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
  return new Blob([...parts,...cen,e.buffer],{type:'application/zip'})}
async function restore(file){const td=new TextDecoder(),F={},rd=async(o,n)=>new DataView(await file.slice(o,o+n).arrayBuffer());
  const tl=Math.min(file.size,65557),tv=await rd(file.size-tl,tl);let e=tl-22;while(e>=0&&tv.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('zip');
  const v=await rd(tv.getUint32(e+16,true),tv.getUint32(e+12,true));let o=0;
  for(let i=tv.getUint16(e+10,true);i>0;i--){if(v.getUint32(o,true)!==0x02014b50||v.getUint16(o+10,true)!==0)throw Error('zip');const sz=v.getUint32(o+24,true),nl=v.getUint16(o+28,true),xl=v.getUint16(o+30,true),cl=v.getUint16(o+32,true),lo=v.getUint32(o+42,true),h=await rd(lo,30),s=lo+30+h.getUint16(26,true)+h.getUint16(28,true);F[td.decode(new Uint8Array(v.buffer,o,46+nl).slice(46))]=[s,s+sz];o+=46+nl+xl+cl}
  const d=JSON.parse(await file.slice(...F['data.json']).text());let n=0;
  for(const x of d.items){if(x.type==='meta')continue;const h=IT[x.id];if(h&&(h.u||0)>=(x.u||0))continue;const f=d.files[x.id],b=f&&F[f.p]?new Blob([await file.slice(...F[f.p]).arrayBuffer()],{type:f.type}):null;
    const t=db.transaction(['items','blobs'],'readwrite');t.objectStore('items').put(x);if(b)t.objectStore('blobs').put(b,x.id);await txd(t);IT[x.id]=x;n++}
  await migrate();return n}
/* files shared into the app from WhatsApp land in a cache written by sw.js */
let INB=[];
async function inbox(){INB=[];if(!('caches'in window))return INB;try{const c=await caches.open('mq-inbox');for(const k of await c.keys()){const r=await c.match(k),n=decodeURIComponent(r.headers.get('X-Name')||'');INB.push(r.headers.get('X-Kind')==='text'?{k,text:await r.text()}:{k,name:n,blob:await r.blob()})}}catch(e){}return INB}
const inDel=async x=>{const c=await caches.open('mq-inbox');await c.delete(x.k)};
/* actions */
async function act(e){const b=e.target.closest('[data-act]');if(!b)return;const d=b.dataset,x=IT[d.id];
  switch(d.act){
    case'play':{const bl=await blobOf(d.id);bl?player(b.parentNode,bl,{go:1}):toast('الملف مش موجود على الجهاز ده');break}
    case'share':share(d.id);break;
    case'rec':gate(d.mq,d.unit);break;
    case'add':addSheet({kind:d.kind,mq:d.mq,unit:d.unit,fresh:d.new});break;
    case'word':wordSheet({w:x,mq:d.mq,unit:d.unit});break;
    case'again':await put({...x,u:0,streak:0,hits:[...x.hits,Date.now()]});toast('زوّدتها مرة، وهتطلع لك فوق');view();break;
    case'drill':drill();break;
    case'breath':breathe();break;
    case'bday':{const c=b.closest('.bch');c.querySelector('.bsel').textContent=d.tx;c.querySelectorAll('.bars button').forEach(o=>o.setAttribute('aria-pressed',o===b));break}
    case'comment':addSheet({kind:'note',mq:x.mq,rec:x.id});break;
    case'fix':case'reopen':{const n={...x,u:0};d.act==='fix'?n.done=Date.now():delete n.done;await put(n);toast(x.type==='word'?(n.done?'مبروك، كلمة اتقنتها':'رجعت للتدريب'):n.done?'مبروك، الملاحظة اتقفلت':'الملاحظة رجعت مفتوحة');view();break}
    case'ok':{const k='ok-'+d.id;IT[k]?await del(k):await put({id:k,type:'ok',t:Date.now()});view();break}
    case'yt':{const h=b.parentNode;h.innerHTML=`<iframe src="https://www.youtube-nocookie.com/embed/${d.id}?autoplay=1&rel=0" title="فيديو" allow="autoplay; encrypted-media; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe><a class="mqb" href="https://www.youtube.com/watch?v=${d.id}" target="_blank" rel="noopener">افتحه في يوتيوب</a>`;break}
    case'del':{const kids=x.type==='lesson'?[...recs(r=>r.unit===x.id),...refs(x.id)]:[];const s=sheet(`<h2>تمسح ده؟</h2><p>${x.type==='lesson'?`الدرس «${esc(x.title)}» وكل اللي جواه (${N(kids.length)} ملفات)`:x.type==='rec'?'تسجيلك يوم '+day(x.t):x.type==='word'?'الكلمة «'+esc(x.word)+'»':'تسجيل الشيخ «'+esc(x.name)+'»'}. مش هينفع يرجع إلا من نسخة احتياطية.</p><button class="btn y">امسح</button><button class="btn alt gap x">سيبه</button>`);
      s.querySelector('.x').onclick=shut;s.querySelector('.y').onclick=async()=>{for(const q of kids)await del(q.id);await del(x.id);shut();toast('اتمسح');if(x.type==='lesson')location.hash='mq-m-'+x.mq;else view()};break}
    case'in':{const q=INB[d.i];addSheet({kind:d.kind,blob:q.blob,name:q.name,text:q.text,t:q.name?fileTime({name:q.name}):0,done:()=>inDel(q)});break}
    case'indel':await inDel(INB[d.i]);view();break;
    case'bak':{b.disabled=true;toast('بيجهّز النسخة');try{const z=await backup();down(z,'نسخة المقامات '+iso(Date.now())+'.zip');await put({...IT.meta,bak:Date.now()});toast('نزلت. ارفعها على Google Drive')}catch(x){toast('ما قدرتش أعمل النسخة، جرّب تاني')}b.disabled=false;break}
    case'res':{const f=$('#mqf');f.onchange=async()=>{if(!f.files[0])return;try{const n=await restore(f.files[0]);toast(n?'رجع '+N(n)+' عنصر':'كل اللي في النسخة موجود عندك');view()}catch(x){toast('الملف ده مش نسخة من البرنامج')}f.value=''};f.click();break}
  }}
async function show(){const p=location.hash.slice(1).split('-');
  try{await boot()}catch(e){console.error(e);$('#view').innerHTML='<p>القسم ده محتاج مساحة تخزين في المتصفح. افتحه من Chrome العادي، مش التصفح المتخفي.</p>';return}
  if(p[0]!=='mq'||location.hash.slice(1).split('-')[0]!=='mq')return;
  if(p[1]==='m')vMaqam(p[2]);else if(p[1]==='u')vUnit(p[2],p[3]);else if(p[1]==='log')vLog();else if(p[1]==='n')vWords();else if(p[1]==='b')vBreath();else if(p[1]==='in')await vIn();else if(p[1]==='bak')vBak();else await vHome()}
/* leaving the page while recording keeps what was recorded */
addEventListener('hashchange',()=>{if(R&&R.mr&&R.mr.state!=='inactive')R.mr.stop()});
document.addEventListener('click',e=>{if(R&&R.mr&&e.target.id==='sheet'){e.stopPropagation();e.preventDefault()}},true);
document.addEventListener('keydown',e=>{if(R&&R.mr&&e.key==='Escape')e.stopImmediatePropagation()},true);
const parent=h=>{const p=h.split('-');return p[1]==='u'?'mq-m-'+p[2]:p[1]?'mq':'home'};
return{show,parent}})();
