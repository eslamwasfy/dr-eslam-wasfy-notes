// "ترتيباتي": a private section. This file is public, so it holds NO personal data: no names, no amounts.
// Everything the owner enters is kept only on his device, encrypted with AES-256-GCM. The random data key is
// wrapped twice: by his password (PBKDF2) and, if he turns it on, by the phone's fingerprint/face passkey (WebAuthn PRF).
'use strict';
{
const $=s=>document.querySelector(s),V=$('#v'),KEY='ewz-t1',te=new TextEncoder(),td=new TextDecoder();
try{document.documentElement.dataset.theme=({wine:'wine',black:'black'})[localStorage.getItem('mrcp-theme')]||'light'}catch(e){}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const b64=u=>{let s='';for(const x of new Uint8Array(u))s+=String.fromCharCode(x);return btoa(s)},un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),rnd=n=>crypto.getRandomValues(new Uint8Array(n));
const toast=m=>{const x=$('#toast');x.textContent=m;x.classList.add('show');clearTimeout(x._h);x._h=setTimeout(()=>x.classList.remove('show'),2800)};

/* ---------- vault ---------- */
let D=null,DEK=null,TAB='home',MON=null,busy=false;
const ITER=600000;
const box=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){return null}};
const put=b=>localStorage.setItem(KEY,JSON.stringify(b));
const aes=(raw,u)=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,u);
async function seal(raw,bytes){const iv=rnd(12);return{iv:b64(iv),ct:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},await aes(raw,['encrypt']),bytes))}}
async function open(raw,o){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(o.iv)},await aes(raw,['decrypt']),un(o.ct)))}
async function pwKey(pw,salt,it){const k=await crypto.subtle.importKey('raw',te.encode(pw.normalize('NFKC').trim()),'PBKDF2',false,['deriveBits']);return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:it},k,256))}
async function prfKey(out){const k=await crypto.subtle.importKey('raw',out,'HKDF',false,['deriveBits']);return new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt:new Uint8Array(32),info:te.encode('tartib-wrap-v1')},k,256))}
let chain=Promise.resolve();
function save(){const dek=DEK,txt=JSON.stringify(D);chain=chain.then(async()=>{const s=await seal(dek,te.encode(txt)),b=box();b.d=s;put(b)}).catch(()=>toast('الحفظ ما تمّش. اعمل نسخة احتياطية دلوقتي.'));return chain}
async function setPw(pw){const salt=rnd(16),b=box()||{v:1};b.salt=b64(salt);b.it=ITER;b.pw=await seal(await pwKey(pw,salt,ITER),DEK);put(b)}
async function bioOK(){try{return!!(window.PublicKeyCredential&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())}catch(e){return false}}
async function bioGet(id,salt){
  const c=await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:'public-key',id,transports:['internal']}],userVerification:'required',timeout:60000,extensions:{prf:{eval:{first:salt}}}}});
  const r=c.getClientExtensionResults().prf;if(!r||!r.results||!r.results.first)throw new Error('noprf');return new Uint8Array(r.results.first)}
async function bioOn(){
  const salt=rnd(32),c=await navigator.credentials.create({publicKey:{challenge:rnd(32),rp:{name:'Dr EWZ Notes'},user:{id:rnd(16),name:'tartib',displayName:'ترتيباتي'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'required',userVerification:'required'},timeout:60000,extensions:{prf:{eval:{first:salt}}}}});
  const x=c.getClientExtensionResults().prf;let out=x&&x.results&&x.results.first?new Uint8Array(x.results.first):null;
  if(!out)out=await bioGet(c.rawId,salt);
  const w=await seal(await prfKey(out),DEK),b=box();b.bio={id:b64(c.rawId),salt:b64(salt),...w};put(b)}
async function unlock(raw){D=norm(JSON.parse(td.decode(await open(raw,box().d))));DEK=raw;TAB='home';MON=null;paint();rates()}
function lock(){if(!DEK)return;D=null;DEK=null;$('#sheet').hidden=true;$('#panel').innerHTML='';gate()}
let hid=0,idle=Date.now();
document.addEventListener('visibilitychange',()=>{if(document.hidden)hid=Date.now();else if(hid&&Date.now()-hid>60000&&!busy)lock()});
for(const e of['pointerdown','keydown','scroll'])addEventListener(e,()=>{idle=Date.now()},{passive:true});
setInterval(()=>{if(Date.now()-idle>300000&&!busy)lock()},15000);
$('#lock').onclick=lock;

function gate(){
  $('#nav').hidden=$('#eye').hidden=$('#lock').hidden=true;const b=box();
  if(!b||!b.d)return setup();
  V.innerHTML=`<div class="gate col"><h1>ترتيباتي</h1>${b.bio?'<button class="btn" id="fb">افتح بالبصمة أو الوش</button>':''}<form id="pf" class="col"><label class="f">${b.bio?'أو ':''}باسورد القسم<input id="pw" type="password" autocomplete="current-password" required></label><button class="btn ${b.bio?'o':''}">افتح بالباسورد</button></form><p id="er" class="neg" role="alert"></p></div>`;
  const er=m=>{const x=$('#er');if(x)x.textContent=m};
  const bio=async()=>{if(busy)return;busy=true;er('');try{await unlock(await open(await prfKey(await bioGet(un(b.bio.id),un(b.bio.salt))),b.bio))}catch(e){er(e.name==='NotAllowedError'?'البصمة اتلغت. اضغط تاني، أو افتح بالباسورد.':'البصمة ما فتحتش. افتح بالباسورد، وفعّلها من جديد من الإعدادات.')}busy=false};
  if(b.bio)$('#fb').onclick=bio;let n=0;
  $('#pf').onsubmit=async e=>{e.preventDefault();er('ثانية واحدة…');if(n)await new Promise(r=>setTimeout(r,Math.min(n*1000,8000)));let raw;try{raw=await open(await pwKey($('#pw').value,un(b.salt),b.it),b.pw)}catch(x){n++;return er('الباسورد مش مظبوط.')}try{await unlock(raw)}catch(x){er('البيانات ما اتقرتش. رجّع نسخة احتياطية.')}};
}
function setup(){
  V.innerHTML=`<div class="gate col"><h1>ترتيباتي</h1><p>اختار باسورد للقسم ده لوحده. البيانات هتتشفر بيه على جهازك، وبعدها تفتح بالبصمة.</p><form id="sf" class="col"><label class="f">الباسورد (٨ حروف أو أكتر)<input id="p1" type="password" autocomplete="new-password" minlength="8" required></label><label class="f">اكتبه تاني<input id="p2" type="password" autocomplete="new-password" minlength="8" required></label><button class="btn">ابدأ</button></form><p class="mute">احفظه كويس. لو نسيته مفيش طريقة نرجّعه بيها.</p><button class="btn o" id="rs">عندي نسخة احتياطية</button><p id="er" class="neg" role="alert"></p></div>`;
  $('#sf').onsubmit=async e=>{e.preventDefault();const p=$('#p1').value;if(p.trim().length<8)return void($('#er').textContent='الباسورد قصير.');if(p!==$('#p2').value)return void($('#er').textContent='الاتنين مش زي بعض.');
    $('#er').textContent='ثانية واحدة…';DEK=rnd(32);D=norm({});await setPw(p);await save();try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(x){}
    TAB='set';paint();if(await bioOK())askBio()};
  $('#rs').onclick=()=>pick(async t=>{const o=JSON.parse(t);if(!o.tartib||!o.box||!o.box.d||!o.box.pw)throw 0;put(o.box);gate();toast('النسخة رجعت. افتحها بالباسورد بتاعها.')});
}
function askBio(){sheet(`<h2>تفتح بالبصمة؟</h2><p>التليفون هيطلب بصمتك أو وشك كل مرة تدخل القسم. الباسورد يفضل احتياطي.</p><div class="col" style="margin-top:14px"><button class="btn" id="by">فعّل البصمة</button><button class="btn o" id="bn">بعدين</button></div>`);$('#bn').onclick=shut;$('#by').onclick=doBio}
async function doBio(){busy=true;try{await bioOn();shut();toast('البصمة اتفعّلت');if(D)paint()}catch(e){toast(e.message==='noprf'?'الجهاز ده ما بيدعمش التشفير بالبصمة. كمّل بالباسورد.':'البصمة ما اتفعّلتش. جرّب تاني.')}busy=false}
function pick(fn){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';busy=true;i.oncancel=()=>{busy=false};i.onchange=async()=>{try{await fn(await i.files[0].text())}catch(e){toast('الملف ده مش مظبوط.')}busy=false};i.click();setTimeout(()=>{busy=false},120000)}

/* ---------- data ---------- */
// rec: monthly items {id,name,cat,cur,dir,day,from,to,months,amts:[{f,a}]}; dues: dated items {id,date,name,cat,cur,dir,amt,note}
// cat: inst | home | give | debt | sal | sale. paid: {key:{at,amt}}. wi: what-if groups {id,name,on,ev:[{date,amt}]}
function norm(o){return Object.assign({v:1,start:ym(new Date()),rec:[],dues:[],paid:{},spend:[],cap:0,bal:{EGP:0,SAR:0,est:true},gold:[],wi:[],rules:[],marks:[],rate:{SAR:0,XAU:0,at:0},show:false,at:0,bk:0,floor:0},o)}
const ym=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'),iso=d=>ym(d)+'-'+String(d.getDate()).padStart(2,'0');
const addM=(m,n)=>{const[y,k]=m.split('-').map(Number);return ym(new Date(y,k-1+n,1))},MN=['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const mName=m=>MN[+m.slice(5)-1]+' '+m.slice(0,4),dName=d=>+d.slice(8)+' '+mName(d.slice(0,7)),days=d=>Math.round((new Date(d+'T12:00')-new Date(iso(new Date())+'T12:00'))/864e5);
const dS=d=>+d.slice(8)+' '+MN[+d.slice(5,7)-1];
const inDays=d=>{const n=days(d);return n<0?`فات من ${-n===1?'يوم':-n===2?'يومين':-n+(-n<11?' أيام':' يوم')}`:n===0?'النهارده':n===1?'بكرة':n===2?'بعد يومين':`بعد ${n} ${n<11?'أيام':'يوم'}`};
const CUR={EGP:'جنيه',SAR:'ريال'},f0=n=>(Math.round(n)||0).toLocaleString('en-US'),fx=n=>(+n).toLocaleString('en-US',{maximumFractionDigits:2});
const M=(n,c,real)=>`<span class="num">${D.show||real?(c==='SAR'?fx(n):f0(n)):'••••'}</span> ${CUR[c]}`;
const amtAt=(r,m)=>{let a=0;for(const x of [...r.amts].sort((p,q)=>p.f<q.f?-1:1))if(x.f<=m)a=x.a;return a};
const recOn=(r,m)=>m>=r.from&&(!r.to||m<=r.to)&&(!r.months||r.months.includes(+m.slice(5)));
const mDay=(m,d)=>{const[y,k]=m.split('-').map(Number);return m+'-'+String(Math.min(d,new Date(y,k,0).getDate())).padStart(2,'0')};
function month(m){const a=[];for(const r of D.rec)if(m>=D.start&&recOn(r,m)&&amtAt(r,m)>0)a.push({key:r.id+'@'+m,rid:r.id,name:r.name,cat:r.cat,cur:r.cur,dir:r.dir||'out',date:mDay(m,r.day),amt:amtAt(r,m)});
  for(const d of D.dues)if(d.date.slice(0,7)===m)a.push({key:d.id,did:d.id,name:d.name,cat:d.cat,cur:d.cur,dir:d.dir||'out',date:d.date,amt:d.amt,note:d.note});
  return a.sort((x,y)=>x.date<y.date?-1:x.date>y.date?1:0)}
const spent=m=>D.spend.filter(s=>s.d.slice(0,7)===m).reduce((a,s)=>a+s.a,0);
const SR=()=>D.rate.SAR||0,toE=(a,c)=>c==='SAR'?a*SR():a;
/* cash-flow run: both pockets together in pounds, day by day, from today */
function run(end,extra){
  const now=ym(new Date()),today=iso(new Date()),ev=[];
  for(let m=D.start<now?D.start:now;m<=end;m=addM(m,1)){for(const x of month(m))if(!D.paid[x.key])ev.push({d:x.date<today?today:x.date,c:x.cur,a:(x.dir==='in'?1:-1)*x.amt,n:x.name,o:x.dir==='in'?0:1});
    if(m>=now&&D.cap)ev.push({d:mDay(m,28),c:'SAR',a:-(m===now?Math.max(0,D.cap-spent(m)):D.cap),n:'المصروف الشخصي',o:1})}
  for(const w of D.wi)if(w.on)for(const e of w.ev)if(e.date>=today&&e.date.slice(0,7)<=end)ev.push({d:e.date,c:'EGP',a:e.amt,n:w.name,o:e.amt>0?0:1});
  if(extra)ev.push({d:today,c:'EGP',a:-extra,n:'',o:1});
  ev.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.o-b.o);
  let t=D.bal.EGP+toE(D.bal.SAR,'SAR'),e=D.bal.EGP;const pts=[{d:today,t}],yr={};let min={t,d:today},neg=null,eg=null;
  for(const x of ev){const v=toE(x.a,x.c);t+=v;if(x.c==='EGP')e+=x.a;pts.push({d:x.d,t});if(t<min.t)min={t,d:x.d};if(!neg&&t<D.floor)neg={d:x.d,t,n:x.n};if(!eg&&e<0)eg={d:x.d,n:x.n};const y=yr[x.d.slice(0,4)]=yr[x.d.slice(0,4)]||{i:0,o:0,t:0};v>0?y.i+=v:y.o-=v;y.t=t}
  return{pts,min,neg,eg,yr,t}}

/* ---------- live prices (only a public price request leaves the phone; none of his data) ---------- */
async function rates(){
  if(!D||Date.now()-D.rate.at<36e5)return;const get=async u=>{const r=await fetch(u,{cache:'no-store',credentials:'omit'});if(!r.ok)throw 0;return r.json()};
  const[a,b]=await Promise.allSettled([get('https://open.er-api.com/v6/latest/SAR'),get('https://api.gold-api.com/price/XAU')]);if(!D||!DEK)return;let ch=false;
  if(a.value&&a.value.rates&&a.value.rates.EGP>1&&!D.rate.man){D.rate.SAR=Math.round(a.value.rates.EGP*.993*100)/100;ch=true}
  if(b.value&&b.value.price>500){D.rate.XAU=Math.round(b.value.price/31.1035*3.75*100)/100;ch=true}
  if(ch){D.rate.at=Date.now();save();if($('#sheet').hidden&&!V.contains(document.activeElement))paint()}}
const rAt=()=>D.rate.at?new Date(D.rate.at).toLocaleString('ar-EG-u-nu-latn',{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}):'لسه ما اتحدثش';

/* ---------- views ---------- */
const TABS=[['home','الرئيسية'],['pay','المدفوعات'],['plan','الخطة'],['gold','الدهب'],['set','الإعدادات']];
const CATS=[['in','داخل لك'],['inst','الأقساط'],['home','البيت والمدارس'],['give','تبرعات وكفالات'],['debt','ديون ومعارف']],catOf=x=>x.dir==='in'?'in':CATS.some(c=>c[0]===x.cat)?x.cat:'debt';
function paint(){
  $('#eye').hidden=$('#lock').hidden=$('#nav').hidden=false;$('#eye').textContent=D.show?'إخفاء الأرقام':'إظهار الأرقام';$('#eye').onclick=()=>{D.show=!D.show;save();paint()};
  $('#nav').innerHTML=TABS.map(([k,n])=>`<button data-k="${k}" ${k===TAB?'aria-current="page"':''}>${n}</button>`).join('');
  $('#nav').querySelectorAll('button').forEach(b=>b.onclick=()=>{TAB=b.dataset.k;paint();scrollTo(0,0)});
  ({home:vHome,pay:vPay,plan:vPlan,gold:vGold,set:vSet})[TAB]();
  V.querySelectorAll('[data-pay]').forEach(b=>b.onclick=()=>paySheet(b.dataset.m,b.dataset.pay));
  V.querySelectorAll('[data-undo]').forEach(b=>b.onclick=()=>{const p=D.paid[b.dataset.undo],x=month(b.dataset.m).find(i=>i.key===b.dataset.undo);sheet(`<h2>ترجّعها «لسه»؟</h2><p>${esc(x.name)}</p><div class="col"><button class="btn" id="y">أيوه، رجّعها</button><button class="btn o" id="n">لأ</button></div>`);$('#n').onclick=shut;$('#y').onclick=()=>{if(p.hit)D.bal[x.cur]+=(x.dir==='in'?-1:1)*p.amt;delete D.paid[x.key];save();shut();paint()}});
  V.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>itemSheet(b.dataset.edit,b.dataset.m))}
const line=(x,m)=>{const p=D.paid[x.key];return`<div class="li ${p?'done':''}"><button class="g linkish" data-edit="${esc(x.rid||x.did)}" data-m="${m}"><b>${esc(x.name)}</b><span class="mute">${M(p?p.amt:x.amt,x.cur)} · ${p?(x.dir==='in'?'وصل ':'اتدفع ')+dS(p.at):dS(x.date)+' · '+inDays(x.date)}</span></button>${p?`<button class="btn s k" data-undo="${esc(x.key)}" data-m="${m}">تم ✓</button>`:`<button class="btn s" data-pay="${esc(x.key)}" data-m="${m}">${x.dir==='in'?'وصل':'دفعت'}</button>`}</div>`};
function late(){const now=ym(new Date()),a=[];for(let m=D.start;m<now;m=addM(m,1))for(const x of month(m))if(!D.paid[x.key])a.push([x,m]);return a}
const empty=()=>!D.rec.length&&!D.dues.length;
function vHome(){
  if(empty()){V.innerHTML=`<h1>أهلاً</h1><div class="box"><p>القسم فاضي. دخّل ملف البيانات اللي Claude بعتهولك، أو ضيف بنودك بإيدك من «المدفوعات».</p><button class="btn" id="im" style="margin-top:10px">دخّل ملف البيانات</button></div>`;$('#im').onclick=imp;return}
  const m=ym(new Date()),mo=month(m),lt=late(),left=mo.filter(x=>!D.paid[x.key]),r=run(addM(m,12)),nx=[];
  for(let k=m;nx.length<3&&k<=addM(m,14);k=addM(k,1))for(const x of month(k))if(x.cat==='inst'&&x.dir!=='in'&&!D.paid[x.key]&&nx.length<3)nx.push(x);
  const cl=D.cap-spent(m);
  V.innerHTML=`${D.bal.est?'<div class="box warn"><b>الأرصدة دي تقديرية</b><p>اكتب اللي معاك فعلًا في مصر والسعودية، عشان كل الحسابات تطلع صح.</p><button class="btn s" id="b0">اكتب رصيدي</button></div>':''}
  ${nx[0]?`<div class="box"><p class="mute">القسط الجاي</p><p><b>${esc(nx[0].name)}</b></p><p class="big">${M(nx[0].amt,nx[0].cur)}</p><p>${dName(nx[0].date)} · ${inDays(nx[0].date)}</p>${nx.slice(1).map(x=>`<p class="mute">وبعده ${esc(x.name)}: ${M(x.amt,x.cur)}، ${dName(x.date)}</p>`).join('')}</div>`:''}
  <div class="two"><div class="box"><p class="mute">في مصر</p><b>${M(D.bal.EGP,'EGP')}</b></div><div class="box"><p class="mute">في السعودية</p><b>${M(D.bal.SAR,'SAR')}</b></div></div><p style="margin-top:6px"><button class="btn s o" id="b1">عدّل الرصيد</button></p>
  ${redBox(r)}
  <h2>مصروفك الشخصي في ${MN[+m.slice(5)-1]}</h2><div class="box"><p class="mute">فاضل من ${M(D.cap,'SAR')}</p><p class="big ${cl<0?'neg':''}">${M(cl,'SAR')}</p><div class="bar"><i style="width:${D.cap?Math.min(100,spent(m)/D.cap*100):0}%"></i></div><div class="row" style="margin-top:12px"><button class="btn s" id="sp">سجّل مصروف</button><button class="btn s o" id="af">أشتري كذا؟</button>${D.spend.some(s=>s.d.slice(0,7)===m)?'<button class="btn s o" id="sl">مصاريف الشهر</button>':''}</div></div>
  ${lt.length?`<h2>فات ميعادها</h2><div class="box">${lt.map(([x,k])=>line(x,k)).join('')}</div>`:''}
  <h2>المطلوب في ${MN[+m.slice(5)-1]}</h2><div class="box">${left.length?left.map(x=>line(x,m)).join(''):'<p class="pos">كله تمام، مفيش حاجة فاضلة الشهر ده.</p>'}</div>
  <p class="mute">الريال ${fx(SR())} جنيه · الدهب عيار 24 ${fx(D.rate.XAU)} ريال للجرام (تقريبي) · ${rAt()}</p>`;
  for(const i of['#b0','#b1'])if($(i))$(i).onclick=balSheet;$('#sp').onclick=spendSheet;$('#af').onclick=()=>buySheet();if($('#sl'))$('#sl').onclick=spendList}
function redBox(r){const l=r.neg;let s=l?`<div class="box warn"><b>الخط الأحمر: ${dName(l.d)}</b><p>لو الأمور مشيت زي ما هي، الفلوس تقصّر عند «${esc(l.n)}». المطلوب تدبيره في الـ 12 شهر الجايين ${M(D.floor-r.min.t,'EGP')}.</p></div>`:`<div class="box good"><b>الـ 12 شهر الجايين متغطيين</b><p>أقل رصيد هتوصله ${M(r.min.t,'EGP')} يوم ${dName(r.min.d)}.</p></div>`;
  if(r.eg&&!(l&&l.d<=r.eg.d))s+=`<div class="box"><b>فلوس مصر لوحدها تخلص ${dName(r.eg.d)}</b><p class="mute">عند «${esc(r.eg.n)}». قبلها هتحتاج تحوّل من السعودية.</p></div>`;return s}
function vPay(){
  const m=MON||(MON=ym(new Date())),mo=month(m);let y=0;for(const k in D.paid){const p=D.paid[k];if(p.at.slice(0,4)===m.slice(0,4)&&p.cat==='give')y+=toE(p.amt,p.cur)}
  V.innerHTML=`<div class="mn"><button class="btn s o" id="pv">السابق</button><b>${mName(m)}</b><button class="btn s o" id="nx">التالي</button></div>
  ${CATS.map(([k,n])=>{const a=mo.filter(x=>catOf(x)===k);if(!a.length)return'';const sum=c=>a.filter(x=>x.cur===c&&!D.paid[x.key]).reduce((s,x)=>s+x.amt,0),t=['EGP','SAR'].filter(c=>sum(c)).map(c=>M(sum(c),c)).join(' + ');return`<h2>${n}</h2><div class="box">${a.map(x=>line(x,m)).join('')}<p class="mute" style="padding-top:8px">${t?'فاضل '+t:'خلصت'}</p>${k==='give'?`<p class="mute">اللي سجلته تبرعات في ${m.slice(0,4)}: ${M(y,'EGP')}</p>`:''}</div>`}).join('')||'<div class="box"><p>مفيش بنود في الشهر ده.</p></div>'}
  <div class="row"><button class="btn" id="ad">ضيف بند</button></div><p class="mute" style="margin-top:10px">اضغط على اسم أي بند عشان تعدّل مبلغه أو توقفه.</p>`;
  $('#pv').onclick=()=>{MON=addM(m,-1);paint()};$('#nx').onclick=()=>{MON=addM(m,1);paint()};$('#ad').onclick=()=>itemSheet(null,m)}
function chart(r,end){const p=r.pts.filter(x=>x.d.slice(0,7)<=end),W=720,H=260,t0=+new Date(p[0].d),t1=Math.max(t0+1,+new Date(end+'-28')),hi=Math.max(1,...p.map(x=>x.t)),lo=Math.min(0,...p.map(x=>x.t)),X=d=>20+(+new Date(d)-t0)/(t1-t0)*(W-40),Y=v=>14+(hi-v)/(hi-lo)*(H-50);
  let d=`M${X(p[0].d)} ${Y(p[0].t)}`;for(let i=1;i<p.length;i++)d+=`H${X(p[i].d).toFixed(1)}V${Y(p[i].t).toFixed(1)}`;let yl='';for(let y=+p[0].d.slice(0,4)+1;y<=+end.slice(0,4);y++)yl+=`<line x1="${X(y+'-01-01')}" x2="${X(y+'-01-01')}" y1="14" y2="${H-34}" stroke="var(--line)"/><text x="${X(y+'-01-01')+5}" y="${H-10}" font-size="20" fill="var(--mute)" font-family="system-ui">${y}</text>`;
  return`<svg class="chart" viewBox="0 0 ${W} ${H}" direction="ltr" role="img" aria-label="الرصيد المتوقع مع الوقت">${yl}<line x1="20" x2="${W-20}" y1="${Y(D.floor)}" y2="${Y(D.floor)}" stroke="var(--bad)" stroke-width="3" stroke-dasharray="8 6"/><path d="${d}" fill="none" stroke="var(--br)" stroke-width="4"/></svg>`}
function vPlan(){
  const m=ym(new Date()),y0=+m.slice(0,4),end=(y0+5)+'-12',r=run(end),lastD=D.dues.filter(d=>d.dir!=='in').map(d=>d.date).sort().pop(),big=D.dues.filter(d=>d.dir!=='in'&&!D.paid[d.id]&&d.cat==='inst'&&d.date.slice(0,7)<=addM(m,24)).sort((a,b)=>b.amt-a.amt).slice(0,5).sort((a,b)=>a.date<b.date?-1:1),rest=D.dues.filter(d=>d.dir!=='in'&&d.cat==='inst'&&!D.paid[d.id]).reduce((s,d)=>s+toE(d.amt,d.cur),0);
  V.innerHTML=`<h1>الخطة الخماسية</h1><div class="box"><p class="mute">الرصيد المتوقع (مصر + السعودية) لحد آخر ${y0+5}. الخط المتقطع هو الخط الأحمر.</p>${chart(r,end)}${r.neg?`<p><b class="neg">أول مرة تنزل تحت الخط: ${dName(r.neg.d)}</b>، عند «${esc(r.neg.n)}».</p>`:'<p class="pos">الخطة ما بتنزلش تحت الخط الأحمر.</p>'}</div>
  <h2>لو حصل كذا؟</h2><div class="box">${D.wi.map((w,i)=>`<div class="li"><label class="c g"><input type="checkbox" data-w="${i}" ${w.on?'checked':''}><span>${esc(w.name)}<br><span class="mute">${w.ev.map(e=>(e.amt<0?'خارج ':'داخل ')+M(Math.abs(e.amt),'EGP')+' '+dName(e.date)).join('، ')}</span></span></label><button class="btn s o" data-wd="${i}">شيل</button></div>`).join('')||'<p class="mute">جرّب مثلًا بيع شقة أو مصروف كبير، وشوف أثره على الخطة.</p>'}<button class="btn s o" id="wa" style="margin-top:8px">ضيف احتمال</button></div>
  <h2>سنة بسنة</h2><div class="box tw"><table><tr><th>السنة</th><th>داخل</th><th>خارج</th><th>آخر السنة</th></tr>${Object.keys(r.yr).sort().map(y=>{const q=r.yr[y];return`<tr><td><span class="num">${y}</span></td><td>${mm(q.i)}</td><td>${mm(q.o)}</td><td class="${q.t<0?'neg':'pos'}">${mm(q.t)}</td></tr>`}).join('')}</table><p class="mute">بالمليون جنيه، على ريال ${fx(SR())}، والمرتب والمصاريف زي ما هي، ومن غير الدهب.</p></div>
  <h2>أكبر أقساط في سنتين</h2><div class="box">${big.map(d=>`<div class="li"><div class="g"><b>${esc(d.name)}</b><span class="mute">${dName(d.date)} · ${inDays(d.date)}</span></div><b>${M(d.amt,d.cur)}</b></div>`).join('')||'<p class="mute">مفيش.</p>'}</div>
  <h2>إمتى تخلص؟</h2><div class="box">${lastD?`<p>آخر قسط مسجل: <b>${dName(lastD)}</b>. الباقي من الأقساط كلها ${M(rest,'EGP')}.</p>`:''}${D.marks.length?`<ul>${D.marks.map(x=>`<li><b>${dName(x.date)}</b>: ${esc(x.t)}</li>`).join('')}</ul>`:''}</div>
  ${D.rules.length?`<h2>الخطوط الحمرا</h2><div class="box"><ul>${D.rules.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}`;
  V.querySelectorAll('[data-w]').forEach(b=>b.onchange=()=>{D.wi[b.dataset.w].on=b.checked;save();const s=scrollY;paint();scrollTo(0,s)});
  V.querySelectorAll('[data-wd]').forEach(b=>b.onclick=()=>{D.wi.splice(b.dataset.wd,1);save();paint()});$('#wa').onclick=wiSheet}
const mm=v=>`<span class="num">${D.show?(v/1e6).toFixed(2):'••'}</span>`;
function vGold(){
  const p=D.rate.XAU,g=D.gold.reduce((s,l)=>s+l.g,0),cost=D.gold.reduce((s,l)=>s+l.g*l.p,0),win=D.gold.filter(l=>l.p<p),wg=win.reduce((s,l)=>s+l.g,0),wp=win.reduce((s,l)=>s+l.g*(p-l.p),0);
  V.innerHTML=`<h1>الدهب والعملة</h1><div class="two"><div class="box"><p class="mute">جرام 24 (ريال)</p><p class="big"><span class="num">${fx(p)}</span></p></div><div class="box"><p class="mute">الريال (جنيه)</p><p class="big"><span class="num">${fx(SR())}</span></p></div></div><p class="mute">${rAt()}. السعر من السوق العالمي وتقريبي. سعر البيع والشراء الفعلي في تطبيق البنك، والريال هنا ناقص فرق البنك.${D.rate.man?' سعر الريال مثبّت بإيدك.':''}</p><div class="row"><button class="btn s o" id="rf">حدّث دلوقتي</button><button class="btn s o" id="rm">اكتب السعر بإيدي</button></div>
  <h2>اللي عندك</h2><div class="box"><p class="big"><span class="num">${D.show?fx(g):'••'}</span> جرام</p><p>قيمتهم ${M(g*p,'SAR')}، وتكلفتهم ${M(cost,'SAR')}. ${g*p>=cost?'<b class="pos">كسبان</b>':'<b class="neg">خسران</b>'} ${M(Math.abs(g*p-cost),'SAR')}.</p><p>الكسبان اللي قاعدتك تسمح ببيعه: <b><span class="num">${D.show?fx(wg):'••'}</span> جرام</b>، مكسبه ${M(wp,'SAR')}.</p></div>
  <div class="box">${D.gold.map((l,i)=>`<div class="li"><div class="g"><b><span class="num">${D.show?fx(l.g):'••'}</span> جرام على <span class="num">${D.show?fx(l.p):'••'}</span></b><span class="mute">${mName(l.d.slice(0,7))} · <span class="${l.p<p?'pos':'neg'}">${l.p<p?'كسبان':'خسران، يتعادل فوق سعر الشراء'}</span></span></div><button class="btn s o" data-gs="${i}">بعت منه</button></div>`).join('')||'<p class="mute">مفيش دفعات.</p>'}</div>
  <div class="row"><button class="btn" id="ga">سجّل شراء</button><button class="btn o" id="gq">لو اشتريت دهب؟</button></div>`;
  $('#rf').onclick=async()=>{D.rate.at=0;D.rate.man=false;await rates();toast(D&&D.rate.at?'اتحدث':'السعر ما وصلش. جرّب تاني بعد شوية.');if(D)paint()};
  $('#rm').onclick=()=>form('السعر بإيدي',[['s','الريال بكام جنيه',SR()],['x','جرام 24 بكام ريال',p]],o=>{if(!(o.s>1&&o.x>1))return'اكتب السعرين.';D.rate.SAR=o.s;D.rate.XAU=o.x;D.rate.man=true;D.rate.at=Date.now()});
  $('#ga').onclick=()=>form('شراء دهب',[['g','كام جرام',''],['p','سعر الجرام بالريال',p],['d','التاريخ',iso(new Date()),'date']],o=>{if(!(o.g>0&&o.p>0&&o.d))return'كمّل البيانات.';D.gold.push({g:o.g,p:o.p,d:o.d});D.bal.SAR-=o.g*o.p});
  $('#gq').onclick=()=>form('لو اشتريت كام جرام؟',[['g','الجرامات',40]],o=>{if(!(o.g>0))return'اكتب عدد الجرامات.';setTimeout(()=>buySheet(o.g*p*1.02,'SAR',`${fx(o.g)} جرام (السعر + حوالي 2% فرق)`),0)},'احسب');
  V.querySelectorAll('[data-gs]').forEach(b=>b.onclick=()=>{const l=D.gold[b.dataset.gs];form('بيع من الدفعة',[['g','كام جرام',l.g],['p','سعر البيع بالريال',p]],o=>{if(!(o.g>0&&o.g<=l.g&&o.p>0))return'العدد أكبر من الدفعة أو ناقص.';if(o.p<l.p&&!l.ask){l.ask=1;return'السعر ده تحت تكلفتك، يعني ضد قاعدتك. اضغط تاني لو متأكد.'}delete l.ask;l.g-=o.g;if(l.g<=0)D.gold.splice(D.gold.indexOf(l),1);D.bal.SAR+=o.g*o.p})})}
function vSet(){
  const b=box(),old=D.bk?Math.floor((Date.now()-D.bk)/864e5):null;
  V.innerHTML=`<h1>الإعدادات</h1><h2>البيانات من Claude وإليه</h2><div class="box col"><p>عندك تغيير في الخطة؟ Claude يبعتلك ملف وتدخّله هنا. اللي سجلته بإيدك بيفضل زي ما هو.</p><button class="btn" id="im">دخّل ملف البيانات</button><button class="btn o" id="cp">انسخ ملخص لـ Claude</button><p class="mute">الملخص فيه أرقامك وأسماء البنود. الزقه في محادثة «الملف المالي» بس.</p></div>
  <h2>الأمان</h2><div class="box col"><p>${b.bio?'<b class="pos">البصمة شغالة</b> على القسم ده.':'القسم بيفتح بالباسورد.'} بيقفل لوحده لو خرجت دقيقة أو سبته 5 دقايق.</p><button class="btn ${b.bio?'o':''}" id="bi">${b.bio?'وقّف البصمة':'فعّل البصمة'}</button><button class="btn o" id="cpw">غيّر الباسورد</button></div>
  <h2>نسخة احتياطية</h2><div class="box col ${old===null||old>30?'warn':''}"><p>${old===null?'<b>لسه ما عملتش نسخة.</b>':`آخر نسخة من ${old} يوم.`} البيانات على الجهاز ده بس، فلو ضاع أو مسحت بيانات المتصفح تروح. النسخة بتطلع متشفرة بباسوردك.</p><button class="btn" id="bk">احفظ نسخة متشفرة</button></div>
  <h2>السقف والخط الأحمر</h2><div class="box col"><button class="btn o" id="cap">المصروف الشخصي: ${M(D.cap,'SAR')} في الشهر</button><button class="btn o" id="fl">الرصيد ما ينزلش تحت: ${M(D.floor,'EGP')}</button></div>
  <h2>مسح</h2><div class="box"><button class="btn o" id="wp">امسح القسم من الجهاز ده</button></div>`;
  $('#im').onclick=imp;$('#cp').onclick=async()=>{try{await navigator.clipboard.writeText(summary());toast('اتنسخ')}catch(e){toast('النسخ ما اشتغلش')}};
  $('#bi').onclick=()=>{if(b.bio){const x=box();delete x.bio;put(x);toast('البصمة وقفت');paint()}else doBio()};
  $('#cpw').onclick=()=>form('باسورد جديد',[['a','الباسورد الجديد (٨ حروف أو أكتر)','','password'],['b','اكتبه تاني','','password']],async o=>{if(o.a.trim().length<8)return'قصير.';if(o.a!==o.b)return'الاتنين مش زي بعض.';await setPw(o.a);toast('اتغيّر')});
  $('#bk').onclick=async()=>{D.bk=Date.now();await save();const x=box();delete x.bio;const u=URL.createObjectURL(new Blob([JSON.stringify({tartib:1,box:x})],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='tartib-backup-'+iso(new Date())+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),60000);paint()};
  $('#cap').onclick=()=>form('سقف المصروف الشخصي',[['a','ريال في الشهر',D.cap]],o=>{if(!(o.a>=0))return'اكتب رقم.';D.cap=o.a});$('#fl').onclick=()=>form('الخط الأحمر',[['a','أقل رصيد بالجنيه',D.floor]],o=>{if(!(o.a>=0))return'اكتب رقم.';D.floor=o.a});
  $('#wp').onclick=()=>{sheet(`<h2>تمسح كل حاجة؟</h2><p>كل اللي سجلته هنا هيتمسح من الجهاز ده ومش هيرجع غير من نسخة احتياطية.</p><div class="col"><button class="btn o" id="y">امسح</button><button class="btn" id="n">لأ، سيبها</button></div>`);$('#n').onclick=shut;$('#y').onclick=async()=>{await chain;localStorage.removeItem(KEY);shut();D=DEK=null;gate()}}}

/* ---------- sheets ---------- */
function sheet(h){$('#panel').innerHTML=h;$('#sheet').hidden=false}
function shut(){$('#sheet').hidden=true;$('#panel').innerHTML=''}
$('#sheet').onclick=e=>{if(e.target.id==='sheet')shut()};addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
const digits=s=>String(s).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g,'.').replace(/[,،٬\s]/g,'');
// f: [key,label,value,type]; type: number (default) | text | date | password | month | {opt:value} | check
function form(title,f,fn,ok,pre){
  sheet(`<h2>${esc(title)}</h2>${pre||''}<form id="ff" class="col">${f.map(([k,l,v,t])=>t==='check'?`<label class="c"><input type="checkbox" name="${k}" ${v?'checked':''}>${esc(l)}</label>`:`<label class="f">${esc(l)}${t&&typeof t==='object'?`<select name="${k}">${Object.entries(t).map(([a,b])=>`<option value="${esc(a)}" ${a===v?'selected':''}>${esc(b)}</option>`).join('')}</select>`:`<input name="${k}" value="${esc(v)}" ${t?`type="${t}"`:'inputmode="decimal" dir="ltr"'} ${t==='password'?'autocomplete="new-password"':'autocomplete="off"'}>`}</label>`).join('')}<p id="fe" class="neg" role="alert"></p><button class="btn">${ok||'احفظ'}</button><button type="button" class="btn o" id="fx">إلغاء</button></form>`);
  $('#fx').onclick=shut;$('#ff').onsubmit=async e=>{e.preventDefault();const o={},F=e.target.elements;for(const[k,,,t]of f)o[k]=t==='check'?F[k].checked:t?F[k].value:F[k].value.trim()===''?NaN:+digits(F[k].value);const er=await fn(o);if(er)return void($('#fe').textContent=er);save();shut();paint()}}
const balSheet=()=>form('رصيدي الفعلي دلوقتي',[['e','في مصر (جنيه)',D.bal.EGP],['s','في السعودية (ريال)',D.bal.SAR]],o=>{if(isNaN(o.e)||isNaN(o.s))return'اكتب الرقمين.';D.bal={EGP:o.e,SAR:o.s,est:false}});
function paySheet(m,key){const x=month(m).find(i=>i.key===key);form(x.dir==='in'?'وصل؟':'دفعت؟',[['a','المبلغ ('+CUR[x.cur]+')',x.amt],['d','التاريخ',iso(new Date()),'date'],['h',x.dir==='in'?'ضيفه على رصيدي':'اخصمه من رصيدي',true,'check']],o=>{if(!(o.a>=0&&o.d))return'كمّل البيانات.';D.paid[key]={at:o.d,amt:o.a,cur:x.cur,cat:x.cat,hit:o.h};if(o.h)D.bal[x.cur]+=(x.dir==='in'?1:-1)*o.a;toast('اتسجلت')},x.dir==='in'?'أيوه، وصل':'أيوه، دفعت',`<p><b>${esc(x.name)}</b></p>${x.note?`<p class="mute">${esc(x.note)}</p>`:''}`)}
const spendSheet=()=>form('سجّل مصروف',[['a','المبلغ (ريال)',''],['w','على إيه (اختياري)','','text']],o=>{if(!(o.a>0))return'اكتب المبلغ.';D.spend.push({d:iso(new Date()),a:o.a,w:o.w});D.bal.SAR-=o.a});
function spendList(){const m=ym(new Date());sheet(`<h2>مصاريف الشهر</h2>${D.spend.map((s,i)=>s.d.slice(0,7)===m?`<div class="li"><div class="g"><b>${M(s.a,'SAR')}</b><span class="mute">${esc(s.w||'من غير وصف')} · ${dName(s.d)}</span></div><button class="btn s o" data-sd="${i}">شيل</button></div>`:'').join('')}<button class="btn" id="n" style="margin-top:12px">تمام</button>`);$('#n').onclick=shut;$('#panel').querySelectorAll('[data-sd]').forEach(b=>b.onclick=()=>{const[s]=D.spend.splice(b.dataset.sd,1);D.bal.SAR+=s.a;save();shut();paint()})}
function buySheet(a,c,label){
  if(!a)return form('أشتري كذا؟',[['a','السعر كامل من غير خصم',''],['c','العملة','SAR',{SAR:'ريال',EGP:'جنيه'}]],o=>{if(!(o.a>0))return'اكتب السعر.';setTimeout(()=>buySheet(o.a,o.c),0)},'احسب');
  const m=ym(new Date()),e=toE(a,c),s=c==='SAR'?a:a/(SR()||1),cl=D.cap-spent(m),r0=run(addM(m,12)),r1=run(addM(m,12),e);let v,w,k;
  if(s<=cl&&!label){k='good';v='يسمح';w=`جوه مصروفك الشخصي، ويفضل لك ${M(cl-s,'SAR')} الشهر ده.`}
  else if(r1.neg){k='warn';v='ما يسمحش دلوقتي';w=r0.neg?`عندك أصلًا عجز متوقع ${M(D.floor-r0.min.t,'EGP')} في السنة الجاية، وده يوصّله ${M(D.floor-r1.min.t,'EGP')}.`:`هيخلي الرصيد يقصّر يوم ${dName(r1.neg.d)} عند «${esc(r1.neg.n)}».`}
  else{k='';v='يسمح بس على حساب الاحتياطي';w=`أقل رصيد في السنة الجاية ينزل من ${M(r0.min.t,'EGP')} لـ ${M(r1.min.t,'EGP')}.`}
  sheet(`<h2>${esc(label||'النتيجة')}</h2><p>${M(s,'SAR')} = ${M(e,'EGP')}</p><div class="box ${k}"><b>${v}</b><p>${w}</p></div><p class="mute">الحسبة على رصيدك وأقساطك المسجلة، ومش توقّع لسعر الدهب أو العملة.</p><button class="btn" id="n">تمام</button>`);$('#n').onclick=shut}
const wiSheet=()=>form('احتمال جديد',[['n','الاسم','','text'],['t','النوع','in',{in:'فلوس داخلة',out:'فلوس خارجة'}],['a','المبلغ بالجنيه',''],['d','التاريخ','','date']],o=>{if(!(o.n.trim()&&o.a>0&&o.d))return'كمّل البيانات.';D.wi.push({id:'u'+Date.now(),name:o.n.trim(),on:true,u:Date.now(),ev:[{date:o.d,amt:o.t==='in'?o.a:-o.a}]})});
function itemSheet(id,m){
  const cat={give:'تبرع أو كفالة',home:'البيت والمدارس',inst:'قسط',debt:'دين أو معارف',sal:'دخل'};
  if(!id)return form('بند جديد',[['n','الاسم','','text'],['k','النوع','give',cat],['a','المبلغ',''],['c','العملة','EGP',{EGP:'جنيه',SAR:'ريال'}],['r','التكرار','m',{m:'كل شهر',o:'مرة واحدة'}],['d','التاريخ (أو أول ميعاد)',m===ym(new Date())?iso(new Date()):m+'-01','date']],o=>{if(!(o.n.trim()&&o.a>0&&o.d))return'كمّل البيانات.';const b={id:'u'+Date.now(),name:o.n.trim(),cat:o.k,cur:o.c,dir:o.k==='sal'?'in':'out',u:Date.now()},f=o.d.slice(0,7);if(f<D.start)D.start=f;o.r==='m'?D.rec.push({...b,day:+o.d.slice(8),from:f,amts:[{f,a:o.a}]}):D.dues.push({...b,date:o.d,amt:o.a})});
  const r=D.rec.find(x=>x.id===id),d=D.dues.find(x=>x.id===id);
  if(r)form(r.name,[['n','الاسم',r.name,'text'],['a','المبلغ ('+CUR[r.cur]+')',amtAt(r,m)],['d','يوم كام في الشهر',r.day],['x','وقّفه من '+mName(m),false,'check']],o=>{if(!(o.n.trim()&&o.a>=0&&o.d>=1&&o.d<=31))return'كمّل البيانات.';r.name=o.n.trim();r.day=Math.round(o.d);if(o.x)r.to=addM(m,-1);else if(o.a!==amtAt(r,m)){r.amts=r.amts.filter(q=>q.f<m);r.amts.push({f:m,a:o.a})}r.u=Date.now()},'احفظ',`<p class="mute">تغيير المبلغ يمشي من ${mName(m)} وبعده. الشهور اللي قبله زي ما هي.</p>`);
  else if(d)form(d.name,[['n','الاسم',d.name,'text'],['a','المبلغ ('+CUR[d.cur]+')',d.amt],['d','التاريخ',d.date,'date'],['x','امسح البند ده',false,'check']],o=>{if(!(o.n.trim()&&o.a>=0&&o.d))return'كمّل البيانات.';if(o.x){D.dues.splice(D.dues.indexOf(d),1);D.gone=(D.gone||[]).concat(d.id);return}d.name=o.n.trim();d.amt=o.a;d.date=o.d;d.u=Date.now()},'احفظ',d.note?`<p class="mute">${esc(d.note)}</p>`:'')}

/* ---------- import from Claude / summary to Claude ---------- */
function imp(){pick(async t=>{const o=JSON.parse(t);if(o.kind!=='tartib-data'||!Array.isArray(o.rec)||!Array.isArray(o.dues))throw 0;const first=empty(),gone=D.gone||[];
  const mix=(mine,his)=>{const a=his.filter(h=>!gone.includes(h.id)).map(h=>{const l=mine.find(q=>q.id===h.id);return l&&l.u&&l.u>(o.at||0)?l:h});return a.concat(mine.filter(l=>l.u&&!his.some(h=>h.id===l.id)))};
  D.rec=mix(D.rec,o.rec);D.dues=mix(D.dues,o.dues);const on=Object.fromEntries(D.wi.map(w=>[w.id,w.on]));D.wi=mix(D.wi,o.wi||[]).map(w=>({...w,on:on[w.id]??!!w.on}));for(const k of['rules','marks'])if(o[k])D[k]=o[k];
  if(first){for(const k of['bal','cap','gold','start','floor'])if(o[k]!==undefined)D[k]=o[k];Object.assign(D.paid,o.paid||{});if(o.rate&&!D.rate.at)Object.assign(D.rate,o.rate)}
  D.at=o.at||Date.now();await save();TAB='home';paint();scrollTo(0,0);rates();toast('البيانات دخلت. امسح الملف من التنزيلات.')})}
function summary(){const m=ym(new Date()),r=run(addM(m,12)),P=Object.entries(D.paid).sort((a,b)=>a[1].at<b[1].at?1:-1).slice(0,40).map(([k,p])=>{const id=k.split('@')[0],x=D.rec.find(q=>q.id===id)||D.dues.find(q=>q.id===id);return`- ${p.at}: ${x?x.name:k}${k.includes('@')?' ('+k.split('@')[1]+')':''} = ${fx(p.amt)} ${CUR[p.cur]}`});
  return`تحديث من «ترتيباتي» — ${iso(new Date())}\nالرصيد: مصر ${f0(D.bal.EGP)} جنيه، السعودية ${fx(D.bal.SAR)} ريال${D.bal.est?' (تقديري)':''}\nالمصروف الشخصي في ${mName(m)}: ${fx(spent(m))} من ${fx(D.cap)} ريال\nالدهب: ${D.gold.map(l=>`${fx(l.g)} جم على ${fx(l.p)}`).join('، ')}\nالبنود الشهرية: ${D.rec.filter(x=>recOn(x,m)).map(x=>`${x.name} ${fx(amtAt(x,m))} ${CUR[x.cur]}`).join('، ')}\nالخط الأحمر: ${r.neg?r.neg.d+'، والعجز '+f0(D.floor-r.min.t)+' جنيه':'مفيش في 12 شهر'}\nاللي اتسجل:\n${P.join('\n')||'- لسه مفيش'}`}
gate();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
