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
async function unlock(raw){D=norm(JSON.parse(td.decode(await open(raw,box().d))));DEK=raw;TAB='home';MON=null;try{sessionStorage.setItem('ewz-t1-ok',Date.now())}catch(e){}paint();rates()}
function lock(){if(!DEK)return;D=null;DEK=null;try{sessionStorage.removeItem('ewz-t1-ok')}catch(e){}$('#sheet').hidden=true;$('#panel').innerHTML='';gate()}
let hid=0,idle=Date.now();
document.addEventListener('visibilitychange',()=>{if(document.hidden)hid=Date.now();else if(hid&&Date.now()-hid>60000&&!busy)lock()});
for(const e of['pointerdown','keydown','scroll'])addEventListener(e,()=>{idle=Date.now()},{passive:true});
setInterval(()=>{if(Date.now()-idle>300000&&!busy)lock()},15000);
addEventListener('pagehide',()=>{try{if(sessionStorage.getItem('ewz-sess'))sessionStorage.setItem('ewz-sess',Date.now());if(DEK)sessionStorage.setItem('ewz-t1-ok',Date.now())}catch(e){}});
$('#gear').onclick=()=>{TAB='set';paint();scrollTo(0,0)};

function gate(){
  $('#nav').hidden=$('#eye').hidden=$('#calc').hidden=$('#gear').hidden=true;const b=box();
  if(!b||!b.d)return setup();
  V.innerHTML=`<div class="gate col"><h1>ترتيباتي</h1>${b.bio?'<button class="btn" id="fb">افتح بالبصمة أو الوش</button>':''}<form id="pf" class="col"><label class="f">${b.bio?'أو ':''}باسورد القسم<input id="pw" type="password" autocomplete="current-password" required></label><button class="btn ${b.bio?'o':''}">افتح بالباسورد</button></form><p id="er" class="neg" role="alert"></p></div>`;
  const er=m=>{const x=$('#er');if(x)x.textContent=m};
  const bio=async auto=>{if(busy)return;busy=true;er('');try{await unlock(await open(await prfKey(await bioGet(un(b.bio.id),un(b.bio.salt))),b.bio))}catch(e){if(auto!==true)er(e.name==='NotAllowedError'?'البصمة اتلغت. اضغط تاني، أو افتح بالباسورد.':'البصمة ما فتحتش. افتح بالباسورد، وفعّلها من جديد من الإعدادات.')}busy=false};
  if(b.bio){$('#fb').onclick=()=>bio();if(!document.hidden)setTimeout(()=>{if(!DEK&&$('#fb'))bio(true)},300)}let n=0;
  $('#pf').onsubmit=async e=>{e.preventDefault();er('ثانية واحدة…');if(n)await new Promise(r=>setTimeout(r,Math.min(n*1000,8000)));let raw;try{raw=await open(await pwKey($('#pw').value,un(b.salt),b.it),b.pw)}catch(x){n++;return er('الباسورد مش مظبوط.')}try{await unlock(raw);if(!box().bio&&await bioOK())askBio()}catch(x){er('البيانات ما اتقرتش. رجّع نسخة احتياطية.')}};
}
function setup(){
  V.innerHTML=`<div class="gate col"><h1>ترتيباتي</h1><p>اختار باسورد للقسم ده لوحده. البيانات هتتشفر بيه على جهازك، وبعدها تفتح بالبصمة.</p><form id="sf" class="col"><label class="f">الباسورد (٨ حروف أو أكتر)<input id="p1" type="password" autocomplete="new-password" minlength="8" required></label><label class="f">اكتبه تاني<input id="p2" type="password" autocomplete="new-password" minlength="8" required></label><button class="btn">ابدأ</button></form><p class="mute">احفظه كويس. لو نسيته مفيش طريقة نرجّعه بيها.</p><button class="btn o" id="rs">عندي نسخة احتياطية</button><p id="er" class="neg" role="alert"></p></div>`;
  $('#sf').onsubmit=async e=>{e.preventDefault();const p=$('#p1').value;if(p.trim().length<8)return void($('#er').textContent='الباسورد قصير.');if(p!==$('#p2').value)return void($('#er').textContent='الاتنين مش زي بعض.');
    $('#er').textContent='ثانية واحدة…';DEK=rnd(32);D=norm({});await setPw(p);await save();try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(x){}
    TAB='set';paint();if(await bioOK())askBio()};
  $('#rs').onclick=()=>pick(async t=>{const o=JSON.parse(t);if(!o.tartib||!o.box||!o.box.d||!o.box.pw)throw 0;put(o.box);gate();toast('النسخة رجعت. افتحها بالباسورد بتاعها.')});
}
function askBio(){sheet(`<h2>تفتح بالبصمة؟</h2><p>التليفون هيطلب بصمتك أو وشك كل مرة تدخل القسم. الباسورد يفضل احتياطي.</p><div class="col" style="margin-top:14px"><button class="btn" id="by">فعّل البصمة</button><button class="btn o" id="bn">بعدين</button></div>`);$('#bn').onclick=shut;$('#by').onclick=doBio}
async function doBio(){busy=true;try{await bioOn();shut();toast('البصمة اتفعّلت');if(D)paint()}catch(e){toast(e.message==='noprf'?'الجهاز ده ما بيدعمش التشفير بالبصمة. كمّل بالباسورد.':'البصمة ما اتفعّلتش ('+(e.name||'?')+'). جرّب تاني.')}busy=false}
function pick(fn){const i=document.createElement('input');i.type='file';i.accept='.json,application/json';busy=true;i.oncancel=()=>{busy=false};i.onchange=async()=>{try{await fn(await i.files[0].text())}catch(e){toast('الملف ده مش مظبوط.')}busy=false};i.click();setTimeout(()=>{busy=false},120000)}

/* ---------- data ---------- */
// rec: monthly items {id,name,cat,cur,dir,day,from,to,months,amts:[{f,a}]}; dues: dated items {id,date,name,cat,cur,dir,amt,note}
// cat: inst | home | give | debt | sal | sale. paid: {key:{at,amt}}. wi: what-if groups {id,name,on,ev:[{date,amt}]}
function norm(o){return Object.assign({v:1,start:ym(new Date()),rec:[],dues:[],paid:{},spend:[],notes:[],cap:0,bal:{EGP:0,SAR:0,est:true},gold:[],wi:[],rules:[],marks:[],rate:{SAR:0,XAU:0,at:0},show:false,at:0,bk:0,floor:0},o)}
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
const spent=m=>D.spend.filter(s=>s.d.slice(0,7)===m).reduce((a,s)=>a+s.a,0)+Object.values(D.paid).filter(p=>p.cat==='me'&&p.at.slice(0,7)===m).reduce((a,p)=>a+(p.cur==='EGP'?p.amt/(D.rate.SAR||1):p.amt),0);
const SR=()=>D.rate.SAR||0,toE=(a,c)=>c==='SAR'?a*SR():a;
/* cash-flow run: both pockets together in pounds, day by day, from today */
function run(end,extra){
  const now=ym(new Date()),today=iso(new Date()),ev=[];
  for(let m=D.start<now?D.start:now;m<=end;m=addM(m,1)){for(const x of month(m))if(x.cat!=='me'&&!D.paid[x.key])ev.push({d:x.date<today?today:x.date,c:x.cur,a:(x.dir==='in'?1:-1)*x.amt,n:x.name,o:x.dir==='in'?0:1});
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
const TABS=[['home','الرئيسية'],['pay','المدفوعات'],['rep','التقارير'],['plan','الخطة'],['gold','الدهب']];
const CATS=[['in','داخل لك'],['inst','الأقساط'],['home','البيت والمدارس'],['me','مصاريفي هنا'],['give','تبرعات وكفالات'],['debt','ديون ومعارف']],catOf=x=>x.dir==='in'?'in':CATS.some(c=>c[0]===x.cat)?x.cat:'debt';
function paint(){
  if(window.DAY&&DAY.finOn()){const l=[],n=ym(new Date()),t=iso(new Date());for(let i=0;i<4;i++)for(const x of month(addM(n,i)))if(x.dir!=='in'&&x.date>=t&&!D.paid[x.key])l.push(x.date);DAY.finDates(l)}
  $('#eye').hidden=$('#calc').hidden=$('#gear').hidden=$('#nav').hidden=false;$('#eye').textContent=D.show?'إخفاء الأرقام':'إظهار الأرقام';$('#eye').onclick=()=>{D.show=!D.show;save();paint()};
  $('#nav').innerHTML=TABS.map(([k,n])=>`<button data-k="${k}" ${k===TAB?'aria-current="page"':''}>${n}</button>`).join('');
  $('#nav').querySelectorAll('button').forEach(b=>b.onclick=()=>{TAB=b.dataset.k;paint();scrollTo(0,0)});
  ({home:vHome,pay:vPay,rep:vRep,plan:vPlan,gold:vGold,set:vSet})[TAB]();
  V.querySelectorAll('[data-pay]').forEach(b=>b.onclick=()=>{const x=month(b.dataset.m).find(i=>i.key===b.dataset.pay);mark(x,x.amt,iso(new Date()));save();const y=scrollY;paint();scrollTo(0,y);toast('اتسجلت. غلطت؟ اضغط «تم».')});
  V.querySelectorAll('[data-undo]').forEach(b=>b.onclick=()=>fixSheet(b.dataset.m,b.dataset.undo));
  V.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>itemSheet(b.dataset.edit,b.dataset.m))}
const line=(x,m)=>{const p=D.paid[x.key];return`<div class="li ${p?'done':''}"><button class="g linkish" data-edit="${esc(x.rid||x.did)}" data-m="${m}"><b>${esc(x.name)}</b><span class="mute">${M(p?p.amt:x.amt,x.cur)} · ${p?(x.dir==='in'?'وصل ':'اتدفع ')+dS(p.at):dS(x.date)+' · '+inDays(x.date)}</span></button>${p?`<button class="btn s k" data-undo="${esc(x.key)}" data-m="${m}">تم ✓</button>`:`<button class="btn s" data-pay="${esc(x.key)}" data-m="${m}">${x.dir==='in'?'وصل':'دفعت'}</button>`}</div>`};
function late(){const now=ym(new Date()),a=[];for(let m=D.start;m<now;m=addM(m,1))for(const x of month(m))if(!D.paid[x.key])a.push([x,m]);return a}
const empty=()=>!D.rec.length&&!D.dues.length;
const TQ=()=>{try{const i=localStorage.getItem('ewz-tq');return/^[A-Za-z0-9]{16,40}$/.test(i||'')?i:''}catch(e){return''}};
function vHome(){
  if(empty()){V.innerHTML=`<h1>أهلاً</h1><div class="box"><p>القسم فاضي. دخّل ملف البيانات اللي Claude بعتهولك، أو ضيف بنودك بإيدك من «المدفوعات».</p><button class="btn" id="im" style="margin-top:10px">دخّل ملف البيانات</button></div>`;$('#im').onclick=imp;return}
  const now=new Date(),m=ym(now),mo=month(m),lt=late(),day=now.getDate(),pd=day>=25||day<=5,left=mo.filter(x=>!D.paid[x.key]),show=pd?left:left.filter(x=>days(x.date)<=7),r=run(addM(m,12));let nx=null;
  for(let k=m;!nx&&k<=addM(m,14);k=addM(k,1))nx=month(k).find(x=>x.cat==='inst'&&x.dir!=='in'&&!D.paid[x.key]);
  const cl=D.cap-spent(m),l=r.neg;
  V.innerHTML=`<div class="box good"><b>ترتيباتي بقت في حسابك على Claude</b><p>انسخ اللي سجلته هنا، وافتح الصفحة الجديدة، ومن إعداداتها اختار «انقل اللي سجلته على الموبايل».</p><div class="row" style="margin-top:8px"><button class="btn s" id="mvb">انسخ بياناتي للنقل</button>${TQ()?`<a class="btn s o" style="text-decoration:none;display:grid;place-items:center" target="_blank" rel="noopener" href="https://claude.ai/artifact/${TQ()}">افتح الجديدة</a>`:''}</div></div>${noteBox()}
  ${lt.length?`<h2>فات ميعادها</h2><div class="box">${lt.map(([x,k])=>line(x,k)).join('')}</div>`:''}
  <h2>${pd?'قائمة القبض: '+MN[+m.slice(5)-1]:'المطلوب الأسبوع ده'}</h2><div class="box">${show.length?show.map(x=>line(x,m)).join(''):'<p class="pos">مفيش حاجة مطلوبة دلوقتي.</p>'}${left.length>show.length?`<p class="mute" style="padding-top:8px">وباقي ${left.length-show.length} في «المدفوعات».</p>`:''}</div>
  <h2>موقفك</h2><div class="two"><div class="box"><p class="mute">في مصر</p><b>${M(D.bal.EGP,'EGP')}</b></div><div class="box"><p class="mute">في السعودية</p><b>${M(D.bal.SAR,'SAR')}</b></div></div>
  <p style="margin-top:8px">${D.bal.est?'<b class="neg">الرصيد ده تقديري.</b> ':''}<button class="btn s ${D.bal.est?'':'o'}" id="b1">اكتب رصيدي الفعلي</button></p>
  ${nx?`<div class="box"><p class="mute">القسط الجاي ${inDays(nx.date)}</p><p><b>${esc(nx.name)}: ${M(nx.amt,nx.cur)}</b></p><p class="mute">${dName(nx.date)}</p></div>`:''}
  <div class="box"><p class="mute">فاضل لمصروفك الشخصي في ${MN[+m.slice(5)-1]}</p><p class="big ${cl<0?'neg':''}">${M(cl,'SAR')}</p><div class="bar"><i style="width:${D.cap?Math.min(100,spent(m)/D.cap*100):0}%"></i></div><div class="row" style="margin-top:12px"><button class="btn s o" id="af">أقدر أشتري كذا؟</button>${D.spend.some(s=>s.d.slice(0,7)===m)?'<button class="btn s o" id="sl">مصاريف الشهر</button>':''}</div></div>
  ${l?`<div class="box warn"><b>الخط الأحمر: ${dName(l.d)}</b><p>الفلوس تقصّر عند «${esc(l.n)}». المطلوب تدبيره ${M(D.floor-r.min.t,'EGP')}.</p></div>`:`<div class="box good"><b>السنة الجاية متغطية</b></div>`}
  <a class="btn o" href="./#fin" style="display:grid;place-items:center;text-decoration:none">أولاد الجمعية وصور الإيصالات</a>`;
  noteWire();$('#mvb').onclick=async()=>{const{rec,dues,cap,floor,gold,bal,paid,spend,notes}=D;try{await navigator.clipboard.writeText(JSON.stringify({kind:'tartib-move',rec,dues,cap,floor,gold,bal,paid,spend,notes}));toast('اتنسخت. الزقها في الصفحة الجديدة.')}catch(e){toast('النسخ ما اشتغلش')}};$('#b1').onclick=balSheet;$('#af').onclick=()=>buySheet();if($('#sl'))$('#sl').onclick=spendList}
function redBox(r){const l=r.neg;let s=l?`<div class="box warn"><b>الخط الأحمر: ${dName(l.d)}</b><p>لو الأمور مشيت زي ما هي، الفلوس تقصّر عند «${esc(l.n)}». المطلوب تدبيره في الـ 12 شهر الجايين ${M(D.floor-r.min.t,'EGP')}.</p></div>`:`<div class="box good"><b>الـ 12 شهر الجايين متغطيين</b><p>أقل رصيد هتوصله ${M(r.min.t,'EGP')} يوم ${dName(r.min.d)}.</p></div>`;
  if(r.eg&&!(l&&l.d<=r.eg.d))s+=`<div class="box"><b>فلوس مصر لوحدها تخلص ${dName(r.eg.d)}</b><p class="mute">عند «${esc(r.eg.n)}». قبلها هتحتاج تحوّل من السعودية.</p></div>`;return s}
/* ---------- quick note: say or type what happened, check it, save ---------- */
const SR0=window.SpeechRecognition||window.webkitSpeechRecognition;let DRAFT='';
const noteBox=()=>`<div class="box col" style="margin-top:0"><label class="f" for="nt" style="font-size:19px;color:var(--ink);font-weight:700">إيه اللي حصل النهارده؟</label><textarea id="nt" placeholder="دفعت الإيجار، وبعت للولاد، وصرفت 50 ريال أكل">${esc(DRAFT)}</textarea><div class="row"><button class="btn g" id="ng">رتّبها</button>${SR0?'<button class="btn o mic" id="nm">اتكلم</button>':''}</div><div class="row"><button class="btn s o g" id="qa">اسأل Claude</button><button class="btn s o g" id="qb">الزق رده</button></div>${SR0?'<p class="mute">المايك بيستخدم خدمة جوجل عشان تحوّل صوتك لكلام.</p>':'<p class="mute">اضغط المايك اللي في الكيبورد عشان تتكلم.</p>'}</div>`;
function noteWire(){const t=$('#nt');$('#qa').onclick=askSheet;$('#qb').onclick=backSheet;t.oninput=()=>{DRAFT=t.value};$('#ng').onclick=()=>{const a=parse(t.value);a.length?review(a):toast('اكتب أو قول حاجة الأول.')};
  if(!SR0)return;let rec=null;const b=$('#nm');b.onclick=()=>{if(rec){rec.stop();return}rec=new SR0();rec.lang='ar-EG';rec.interimResults=false;busy=true;b.textContent='بسمعك… اضغط لما تخلص';b.classList.add('on');
    rec.onresult=e=>{let x='';for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal)x+=e.results[i][0].transcript;if(x&&t.isConnected){t.value=(t.value.trim()?t.value.trim()+'، ':'')+x.trim();DRAFT=t.value}};
    rec.onerror=e=>toast(e.error==='not-allowed'?'اسمح للبرنامج يستخدم المايك.':'ما سمعتش. جرّب تاني، أو استخدم مايك الكيبورد.');rec.onend=()=>{rec=null;busy=false;idle=Date.now();b.textContent='اتكلم';b.classList.remove('on')};try{rec.start()}catch(e){rec.onend()}}}
const fold=x=>String(x).replace(/[\u064B-\u0652\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g,'.').replace(/(\d)[,٬](?=\d{3})/g,'$1');
const NW={واحد:1,اتنين:2,اثنين:2,تلاته:3,ثلاثه:3,تلات:3,تلت:3,اربعه:4,اربع:4,خمسه:5,خمس:5,سته:6,ست:6,سبعه:7,سبع:7,تمانيه:8,ثمانيه:8,تمن:8,تمان:8,تسعه:9,تسع:9,عشره:10,عشر:10,حداشر:11,اتناشر:12,تلتاشر:13,اربعتاشر:14,خمستاشر:15,ستاشر:16,سبعتاشر:17,تمنتاشر:18,تسعتاشر:19,عشرين:20,تلاتين:30,ثلاثين:30,اربعين:40,خمسين:50,ستين:60,سبعين:70,تمانين:80,ثمانين:80,تسعين:90,ميه:100,مايه:100,ميتين:200,مائتين:200,تلتميه:300,ثلاثمايه:300,ربعميه:400,اربعمايه:400,خمسميه:500,خمسمايه:500,ستميه:600,ستمايه:600,سبعميه:700,تمنميه:800,تسعميه:900,الفين:2000,مليون:1e6},MU={الف:1000,الاف:1000,تلاف:1000,مليون:1e6};
// turns spoken numbers into digits: "خمسة آلاف وميتين" -> 5200, "ألف ونص" -> 1500
function digit(t){const out=[];let tot=0,cur=0,on=false,big=0;let pre='';const end=()=>{if(on)out.push(pre+String(tot+cur));tot=cur=0;on=false;big=0;pre=''};
  for(const w of t.replace(/([،,؛\n.!؟](?=\s|$)|\n)/g,' $1 ').split(/[ \t]+/)){if(!w)continue;const aw=w[0]==='و'&&w.length>1&&fold(w)!=='واحد',b0=fold(aw?w.slice(1):w),b=/^ب/.test(b0)&&(NW[b0.slice(1)]||MU[b0.slice(1)]||/^ب\d/.test(b0))?b0.slice(1):b0,prev=fold(out[out.length-1]||'');
    const n=/^\d+(\.\d+)?$/.test(b)?+b:MU[b]?null:NW[b]!==undefined?NW[b]:undefined;
    if(MU[b]){if(!on&&aw&&out.length)pre='و';if(aw&&on){tot+=cur;cur=0}cur=(cur||1)*MU[b];tot+=cur;cur=0;big=MU[b];on=true;continue}
    if(n!==undefined&&n!==null&&!/^(يوم|شهر|سنه|الساعه|قسط|دور)$/.test(prev)){if(on&&!(aw&&(big?n<big:n>cur%1e9&&cur<100&&NW[b]!==undefined||NW[b]!==undefined&&cur>=100&&n<100)))end();if(!on&&aw&&out.length)pre='و';cur+=n;on=true;continue}
    if(on&&big&&/^(نص|نصف|ربع)$/.test(b)){tot+=big*(b==='ربع'?.25:.5);continue}
    end();out.push(w)}end();return out.join(' ')}
const STOP=new Set('دفعت دفع قسط من في علي عن الي مع شهر الشهر باقي حق كفاله كفالات مصاريف فلوس النهارده امبارح ريال جنيه اخر دفعه كان كانت بتاع بتاعه بتاعت بعت حولت اديت صرفت ربع سنوي مدينه شيخ محمد عيله عائله ام ابو ابن استاذ دكتور'.split(' '));
const stem=w=>w.replace(/^(و?(?:لل|بال|وال|فال|ال|ل(?=.{3})|ب(?=.{3})))/,'');
const words=x=>fold(x).split(/[^\u0621-\u064Aa-zA-Z0-9]+/).filter(w=>w.length>2&&!STOP.has(w)).map(stem).filter(w=>w.length>2&&!STOP.has(w));
function cand(){const m=ym(new Date()),a=[];for(const[x,k]of late())a.push({...x,m:k});for(const k of[m,addM(m,1)])for(const x of month(k))if(!D.paid[x.key]&&(k===m||x.did))a.push({...x,m:k});return a}
function parse(raw){const C=cand(),used=new Set(),V1='(?:دفعت|بعت|حولت|صرفت|اشتريت|جبت|وصل|وصلت|نزل|قبضت|استلمت|اتبرعت|اديت|أديت|إديت|سددت|شحنت)',V2=V1.slice(0,-1)+'|كلمت|رحت|عملت|خلصت|مضيت|سافرت)';let last='';
  return digit(raw.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/(\d)[,٬](?=\d{3})/g,'$1').replace(/٫/g,'.')).split(new RegExp('\\s*[،,؛\\n]\\s*|\\s*[.!؟](?:\\s|$)|\\s+و?بعدين\\s+|\\s+وكمان\\s+|\\s+و(?='+V2+'\\s)|\\s+و(?=\\d)')).flatMap(q=>{const m=q.match(/^(.*?\d\S*(?:\s+(?:ريال|جنيه))?)\s+و(?!\d)(\S.*\d.*)$/);return m?[m[1],m[2]]:[q]}).map(q=>q.trim()).filter(q=>q.length>1).map(q0=>{let q=fold(q0);
    const nm=q.replace(/(يوم|شهر|الساعه|قسط|دور)\s+\d+/g,'$1').match(/\d+(\.\d+)?/),amt=nm?+nm[0]:null,d=new Date();if(/اول امبارح/.test(q))d.setDate(d.getDate()-2);else if(/امبارح/.test(q))d.setDate(d.getDate()-1);
    const isIn=/(^|\s)(وصل|وصلت|وصلني|نزل|قبضت|استلمت|جالي|رجعلي|دخلي)(\s|$)/.test(q),chg=/(^|\s)(زاد|زادت|بقت|بقي|عدل|خلي|قلت)(\s|$)/.test(q),W=words(q),said=/ريال/.test(q)?'SAR':/جنيه/.test(q)?'EGP':null,F=' '+q+' ';let best=null,bs=0;
    for(const x of C){if(!chg&&(x.dir==='in')!==isIn&&x.dir==='in')continue;if(!chg&&used.has(x.key)||said&&said!==x.cur)continue;const r=D.rec.find(r=>r.id===x.rid)||D.dues.find(r=>r.id===x.did)||{};let sc=new Set(words(x.name).filter(w=>W.includes(w))).size;for(const k of r.k||[])if(F.includes(' '+fold(k)+' '))sc+=2;if(isIn&&x.dir==='in')sc+=.5;if(sc>=1&&sc>bs){bs=sc;best=x}}
    const cur=/ريال/.test(q)?'SAR':/جنيه/.test(q)?'EGP':best?best.cur:null,act=new RegExp('(^|\\s)'+V1+'(\\s|$)').test(q);let t;
    if(best&&chg&&amt&&best.rid)t='set:'+best.rid;else if(best&&(act||amt||W.length<4)){t='pay:'+best.key;used.add(best.key)}else if(amt&&isIn)t='in';else if(amt&&/تبرع|صدقه|زكاه|كفاله/.test(q))t='give';else if(amt&&/(^|\s)(بعت|حولت|اديت|دفعت ل\S+)(\s|$)/.test(q))t='debt';else if(amt)t='me';else t='note';
    const v=q.match(new RegExp('(^|\\s)'+V1+'(\\s|$)'));if(v&&amt)last=t.split(':')[0];
    return{q:q0,t,amt:amt??(best&&t[0]==='p'?best.amt:null),cur:cur||(t==='give'||t==='debt'?'EGP':'SAR'),d:iso(d)}})}
function review(a){const C=cand(),nmr=t=>t.startsWith('set:')?'تغيير مبلغ: '+(D.rec.find(r=>r.id===t.slice(4))||{}).name:'';
  sheet(`<h2>كده صح؟</h2><p class="mute">راجع كل سطر وعدّل اللي مش مظبوط.</p>${a.map((x,i)=>`<div class="it" data-i="${i}"><b>${esc(x.q)}</b><select data-f="t" aria-label="النوع">${x.t.startsWith('set:')?`<option value="${esc(x.t)}" selected>${esc(nmr(x.t))}</option>`:''}<option value="me">مصروف شخصي</option><option value="give">تبرع</option><option value="debt">لحد أعرفه</option><option value="in">فلوس دخلت لي</option><option value="note">ملاحظة بس</option><option value="skip">سيبها</option><optgroup label="من القائمة">${C.map(c=>`<option value="pay:${esc(c.key)}">${esc(c.name)}${c.m!==ym(new Date())?' ('+mName(c.m)+')':''}</option>`).join('')}</optgroup></select><div class="two"><input data-f="a" inputmode="decimal" dir="ltr" aria-label="المبلغ" placeholder="المبلغ" value="${x.amt??''}"><select data-f="c" aria-label="العملة"><option value="SAR">ريال</option><option value="EGP">جنيه</option></select></div></div>`).join('')}<p id="fe" class="neg" role="alert"></p><div class="col"><button class="btn" id="y">أيوه، سجّل</button><button class="btn o" id="n">إلغاء</button></div>`);
  const P=[...$('#panel').querySelectorAll('.it')],g=(p,f)=>p.querySelector(`[data-f=${f}]`);
  P.forEach((p,i)=>{g(p,'t').value=a[i].t;g(p,'c').value=a[i].cur;const two=p.querySelector('.two'),sy=()=>{const t=g(p,'t').value;two.hidden=t==='note'||t==='skip';const c=t.startsWith('pay:')&&C.find(q=>'pay:'+q.key===t);if(c)g(p,'c').value=c.cur;g(p,'c').disabled=!!c||t.startsWith('set:')};g(p,'t').onchange=()=>{const c=C.find(q=>'pay:'+q.key===g(p,'t').value);if(c&&!g(p,'a').value)g(p,'a').value=c.amt;sy()};sy()});
  $('#n').onclick=shut;$('#y').onclick=()=>{const R=P.map((p,i)=>({...a[i],t:g(p,'t').value,cur:g(p,'c').value,amt:g(p,'a').value.trim()===''?NaN:+digits(g(p,'a').value)}));
    if(R.some(x=>!['note','skip'].includes(x.t)&&!(x.amt>0)))return void($('#fe').textContent='فيه سطر ناقص مبلغ.');const ks=R.filter(x=>x.t.startsWith('pay:')).map(x=>x.t);if(new Set(ks).size!==ks.length)return void($('#fe').textContent='نفس البند متسجل مرتين.');
    let n=0;R.forEach((x,i)=>{if(x.t==='skip')return;n++;if(x.t==='note')return D.notes.push({d:x.d,x:x.q});if(x.t.startsWith('set:')){const r=D.rec.find(r=>r.id===x.t.slice(4)),m=ym(new Date());r.amts=r.amts.filter(q=>q.f<m);r.amts.push({f:m,a:x.amt});r.u=Date.now();return D.notes.push({d:x.d,x:x.q})}
      if(x.t.startsWith('pay:'))return mark(C.find(c=>'pay:'+c.key===x.t),x.amt,x.d);
      if(x.t==='me'){const e=x.cur==='EGP';D.spend.push({d:x.d,a:e?x.amt/(SR()||1):x.amt,w:x.q,...(e?{e:x.amt}:{})});return void(D.bal[x.cur]-=x.amt)}
      const o={id:'u'+Date.now()+i,date:x.d,name:x.q,cat:x.t==='in'?'sal':x.t,cur:x.cur,dir:x.t==='in'?'in':'out',amt:x.amt,u:Date.now()};if(x.d.slice(0,7)<D.start)D.start=x.d.slice(0,7);D.dues.push(o);mark({...o,key:o.id},x.amt,x.d)});
    DRAFT='';save();shut();paint();toast(n?'اترتبت واتسجلت':'ما اتسجلش حاجة')}}

/* ---------- calculator ---------- */
let CX='',CD=false,CH=[];
// + - before × ÷; "200+10%" adds 10% of 200, "200×10%" is 20
function calc(x){const T=x.match(/\d*\.?\d+|\d+\.|[+\-×÷%]/g)||[];let i=0;const num=()=>{let g=1;while(T[i]==='-'){g=-g;i++}const n=parseFloat(T[i]);if(isNaN(n))throw 0;i++;return g*n};
  const term=()=>{let v=num(),pc=false;if(T[i]==='%'){i++;pc=true}while(T[i]==='×'||T[i]==='÷'){const o=T[i++];if(pc){v/=100;pc=false}let w=num();if(T[i]==='%'){i++;w/=100}if(o==='÷'&&!w)throw 1;v=o==='×'?v*w:v/w}return[v,pc]};
  let[v,p]=term();if(p)v/=100;while(T[i]==='+'||T[i]==='-'){const o=T[i++],[w,q]=term(),d=q?v*w/100:w;v=o==='+'?v+d:v-d}if(i<T.length)throw 0;return Math.round(v*1e8)/1e8}
const CF=n=>n.toLocaleString('en-US',{maximumFractionDigits:4});
function calcSheet(){sheet(`<div class="cx" dir="ltr"><div class="cs"><div id="ce"></div><div id="cr" aria-live="polite"></div></div><div class="cv" dir="rtl" id="cv"></div><div class="ck">${['C','⌫','%','÷','7','8','9','×','4','5','6','-','1','2','3','+','00','0','.','='].map(k=>`<button data-c="${k}" class="${k==='='?'eq':'÷×-+'.includes(k)?'op':/[C⌫%]/.test(k)?'fn':''}" aria-label="${({C:'مسح الكل','⌫':'مسح رقم','÷':'قسمة','×':'ضرب','-':'ناقص','+':'زائد','=':'يساوي','%':'في المية','.':'فاصلة'})[k]||k}">${k==='-'?'−':k}</button>`).join('')}</div></div><div class="row" style="margin-top:12px"><button class="btn s g" id="cw">سجّله مصروف</button><button class="btn s o g" id="cb">أقدر أشتري بيه؟</button></div><div id="chh" class="mute"></div><button class="btn o" id="n" style="width:100%;margin-top:10px">قفل</button>`);
  let R=null;const draw=()=>{R=null;try{if(CX)R=calc(CX.replace(/[+\-×÷]+$/,''))}catch(e){R=e===1?'z':null}
      $('#ce').textContent=CX.replace(/\d+(\.\d*)?/g,m=>{const[a,f]=m.split('.');return (+a).toLocaleString('en-US')+(f!==undefined?'.'+f:'')}).replace(/([+\-×÷])/g,' $1 ').replace(/-/g,'−')||'0';$('#cr').textContent=R==='z'?'القسمة على صفر مش بتنفع':R===null?'':(CD?'':'= ')+CF(R).replace('-','−');$('#ce').classList.toggle('sm',CD);$('#cr').classList.toggle('bg',CD);
      const r=SR(),n=typeof R==='number'&&R?R:0;$('#cv').innerHTML=n&&r?`<span>لو ريال: <b class="num">${CF(Math.round(n*r))}</b> جنيه</span><span>لو جنيه: <b class="num">${CF(Math.round(n/r*100)/100)}</b> ريال</span>`:`<span>الريال ${fx(r)} جنيه</span>`;
      $('#cw').disabled=$('#cb').disabled=!(n>0);$('#chh').innerHTML=CH.slice(0,3).map(h=>`<div dir="ltr">${esc(h)}</div>`).join('')};
  const key=k=>{const L=CX.slice(-1),op=/[+\-×÷]/;if(k==='C'){CX='';CD=false}else if(k==='⌫'){CX=CX.slice(0,-1);CD=false}else if(k==='='){if(typeof R==='number'&&/[+\-×÷%]/.test(CX.slice(1))&&!CD){CH.unshift($('#ce').textContent+' = '+CF(R));CD=true}}
    else{if(CD){CX=op.test(k)||k==='%'?String(R):'';CD=false}const cur=CX.match(/[\d.]*$/)[0];if(op.test(k)){if(!CX){if(k==='-')CX='-'}else if(op.test(L)){if(k==='-'&&/[×÷]/.test(L))CX+='-';else if(CX.length>1)CX=CX.replace(/[+\-×÷]+$/,'')+k}else CX+=k}else if(k==='%'){if(/\d/.test(L))CX+='%'}else if(L==='%'){}else if(k==='.'){if(!cur.includes('.'))CX+=cur?'.':'0.'}else if(cur.replace('.','').length<13){if(cur==='0')CX=CX.slice(0,-1);CX+=k==='00'&&(!cur||cur==='0')?'0':k}}
    if(CX.length>60)CX=CX.slice(0,60);draw()};
  $('#panel').querySelectorAll('[data-c]').forEach(x=>x.onclick=()=>key(x.dataset.c));CKEY=key;$('#n').onclick=shut;
  const val=()=>Math.round(R*100)/100;$('#cw').onclick=()=>{const a=val();form('سجّل مصروف',[['a','المبلغ',a],['c','العملة','SAR',{SAR:'ريال',EGP:'جنيه'}],['w','على إيه (اختياري)','','text']],o=>{if(!(o.a>0))return'اكتب المبلغ.';const e=o.c==='EGP';D.spend.push({d:iso(new Date()),a:e?o.a/(SR()||1):o.a,w:o.w,...(e?{e:o.a}:{})});D.bal[o.c]-=o.a;toast('اتسجل')})};
  $('#cb').onclick=()=>{const a=val();form('أشتري كذا؟',[['a','السعر كامل من غير خصم',a],['c','العملة','SAR',{SAR:'ريال',EGP:'جنيه'}]],o=>{if(!(o.a>0))return'اكتب السعر.';setTimeout(()=>buySheet(o.a,o.c),0)},'احسب')};draw()}
let CKEY=null;$('#calc').onclick=calcSheet;
addEventListener('keydown',e=>{if(!CKEY||!$('.ck')||e.ctrlKey||e.metaKey)return;const k=({'*':'×','/':'÷',Enter:'=',Backspace:'⌫',Delete:'C',',':'.'})[e.key]||e.key;if(/^([\d.%=+\-×÷⌫C])$/.test(k)){e.preventDefault();CKEY(k)}});

/* ---------- Claude bridge: he shares a question with his own data, and pastes the answer back ---------- */
// Nothing is sent by the page itself. The text leaves the phone only through the share sheet or clipboard, when he taps.
function brief(q){const m=ym(new Date()),end=addM(m,12),up=[];for(let k=m;k<=end;k=addM(k,1))for(const x of month(k))if(x.did&&!D.paid[x.key])up.push(`- ${x.date}: ${x.name} [${x.did}] = ${fx(x.amt)} ${CUR[x.cur]}${x.dir==='in'?' (داخل)':''}`);
  return`سؤال من «ترتيباتي» (الجزء المالي في برنامجي):\n${q}\n\nرد عليّ بالعامية المصرية وبصراحة، وابدأ بالخلاصة. ما تفترضش أرقام مش موجودة هنا.\nلو ردك فيه تعديل على البرنامج، حط في آخره بلوك كود واحد بالشكل ده، وأنا هلزقه في البرنامج وهو هيعرضه عليّ قبل ما ينفذ:\n{"kind":"tartib-ops","ops":[...]}\nالأوامر المسموحة:\n{"op":"amount","id":"..","a":رقم,"from":"YYYY-MM"} تغيير مبلغ بند شهري\n{"op":"stop","id":"..","from":"YYYY-MM"} وقف بند شهري\n{"op":"edit","id":"..","a":رقم,"date":"YYYY-MM-DD"} تعديل بند بتاريخ\n{"op":"rename","id":"..","name":".."}\n{"op":"monthly","name":"..","cat":"..","cur":"EGP أو SAR","a":رقم,"day":رقم,"from":"YYYY-MM"} بند شهري جديد\n{"op":"once","name":"..","cat":"..","cur":"..","a":رقم,"date":"YYYY-MM-DD","dir":"out أو in"} بند مرة واحدة\n{"op":"paid","id":"..","m":"YYYY-MM","a":رقم,"date":"YYYY-MM-DD"} تسجيل دفع\n{"op":"rule","t":".."} خط أحمر جديد\ncat واحدة من: inst قسط، home البيت، give تبرع، debt ديون ومعارف، me مصروف شخصي.\n\nموقفي:\nالريال ${fx(SR())} جنيه، والدهب ${fx(D.rate.XAU)} ريال للجرام (تقريبي)\nالبنود الشهرية بأكوادها:\n${D.rec.filter(x=>!x.to||x.to>=m).map(x=>`- ${x.name} [${x.id}] = ${fx(amtAt(x,m)||x.amts[0].a)} ${CUR[x.cur]}${x.dir==='in'?' (داخل)':''}${x.from>m?' من '+x.from:''}${x.to?' لحد '+x.to:''}${x.months?' في شهور '+x.months.join('، '):''}`).join('\n')}\nالجاي في 12 شهر:\n${up.join('\n')||'- مفيش'}\nالخطوط الحمرا:\n${D.rules.map(x=>'- '+x).join('\n')||'- مفيش'}\n\n${summary()}`}
function askSheet(){sheet(`<h2>اسأل Claude</h2><label class="f">عايز إيه؟<textarea id="aq" placeholder="أقدر أسافر مصر في مارس؟ رتّب لي مدفوعات يناير.">${esc(DRAFT)}</textarea></label><p class="mute">هيتبعت معاه أرصدتك وبنودك وأسماؤها. اختار تطبيق Claude بس.</p><div class="col"><button class="btn" id="y">${navigator.share?'ابعت لـ Claude':'انسخ السؤال'}</button>${navigator.share?'<button class="btn o" id="cp">انسخه بدل ما تبعته</button>':''}<button class="btn o" id="n">إلغاء</button></div><p id="fe" class="neg" role="alert"></p>`);
  const txt=()=>{const q=$('#aq').value.trim();if(!q){$('#fe').textContent='اكتب سؤالك الأول.';return null}return brief(q)},copy=async()=>{const t=txt();if(!t)return;try{await navigator.clipboard.writeText(t);shut();toast('اتنسخ. الزقه في Claude.')}catch(e){$('#fe').textContent='النسخ ما اشتغلش.'}};
  $('#n').onclick=shut;if($('#cp'))$('#cp').onclick=copy;$('#y').onclick=async()=>{if(!navigator.share)return copy();const t=txt();if(!t)return;try{await navigator.share({text:t});shut()}catch(e){if(e.name!=='AbortError')copy()}}}
const okM=x=>/^20\d\d-(0[1-9]|1[0-2])$/.test(x),okD=x=>/^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x)&&!isNaN(new Date(x+'T12:00')),okA=x=>typeof x==='number'&&isFinite(x)&&x>=0&&x<1e9,okC=x=>['inst','home','give','debt','me'].includes(x),okN=x=>typeof x==='string'&&x.trim()&&x.length<120;
// each allowed change becomes {t: what he reads, f: what runs}; anything else is refused and shown as refused
function plan1(o){const r=D.rec.find(x=>x.id===o.id),d=D.dues.find(x=>x.id===o.id),now=Date.now(),id='u'+now+Math.floor(Math.random()*1e6);
  if(o.op==='amount'&&r&&okA(o.a)&&okM(o.from))return{t:`${r.name}: من ${fx(amtAt(r,o.from))} لـ ${fx(o.a)} ${CUR[r.cur]}، من ${mName(o.from)}`,f(){r.amts=r.amts.filter(q=>q.f<o.from);r.amts.push({f:o.from,a:o.a});r.u=now}};
  if(o.op==='stop'&&r&&okM(o.from))return{t:`وقف «${r.name}» من ${mName(o.from)}`,f(){r.to=addM(o.from,-1);r.u=now}};
  if(o.op==='edit'&&d&&(o.a===undefined||okA(o.a))&&(o.date===undefined||okD(o.date))&&(o.a??o.date)!==undefined)return{t:`${d.name}: ${fx(o.a??d.amt)} ${CUR[d.cur]} يوم ${dName(o.date??d.date)} (كان ${fx(d.amt)} يوم ${dName(d.date)})`,f(){d.amt=o.a??d.amt;d.date=o.date??d.date;d.u=now}};
  if(o.op==='rename'&&(r||d)&&okN(o.name))return{t:`«${(r||d).name}» يبقى «${o.name}»`,f(){(r||d).name=o.name.trim();(r||d).u=now}};
  if(o.op==='monthly'&&okN(o.name)&&okC(o.cat)&&CUR[o.cur]&&okA(o.a)&&o.day>=1&&o.day<=31&&okM(o.from))return{t:`بند شهري جديد: ${o.name}، ${fx(o.a)} ${CUR[o.cur]} يوم ${Math.round(o.day)}، من ${mName(o.from)}`,f(){D.rec.push({id,name:o.name.trim(),cat:o.cat,cur:o.cur,dir:'out',day:Math.round(o.day),from:o.from,amts:[{f:o.from,a:o.a}],u:now})}};
  if(o.op==='once'&&okN(o.name)&&okC(o.cat)&&CUR[o.cur]&&okA(o.a)&&okD(o.date))return{t:`بند جديد (${o.dir==='in'?'داخل':'خارج'}): ${o.name}، ${fx(o.a)} ${CUR[o.cur]} يوم ${dName(o.date)}`,f(){D.dues.push({id,name:o.name.trim(),cat:o.cat,cur:o.cur,dir:o.dir==='in'?'in':'out',amt:o.a,date:o.date,u:now})}};
  if(o.op==='paid'&&(r||d)&&okA(o.a)&&okD(o.date)){const m=r?o.m:d.date.slice(0,7),x=okM(m)&&month(m).find(q=>(q.rid||q.did)===o.id);if(x&&!D.paid[x.key])return{t:`${x.dir==='in'?'وصل':'اتدفع'}: ${x.name}، ${fx(o.a)} ${CUR[x.cur]} يوم ${dName(o.date)}`,f(){if(!D.paid[x.key])mark(x,o.a,o.date)}}}
  if(o.op==='rule'&&typeof o.t==='string'&&o.t.trim()&&o.t.length<300)return{t:`خط أحمر جديد: ${o.t}`,f(){D.rules.push(o.t.trim())}};
  return null}
function findJSON(t){t=t.replace(/[“”]/g,'"').replace(/\u00a0/g,' ');for(let i=t.indexOf('{');i>=0;i=t.indexOf('{',i+1)){let n=0,str=false;for(let j=i;j<t.length;j++){const c=t[j];if(str){if(c==='\\')j++;else if(c==='"')str=false}else if(c==='"')str=true;else if(c==='{')n++;else if(c==='}'&&!--n){try{const o=JSON.parse(t.slice(i,j+1));if(o&&(o.kind==='tartib-ops'||o.kind==='tartib-data'))return o}catch(e){}break}}}return null}
function backSheet(){sheet(`<h2>الزق رد Claude</h2><label class="f">انسخ الرد كله من Claude والزقه هنا<textarea id="bk2" style="min-height:140px"></textarea></label><p id="fe" class="neg" role="alert"></p><div class="col"><button class="btn" id="y">شوف التعديلات</button><button class="btn o" id="n">إلغاء</button></div>`);$('#n').onclick=shut;
  $('#y').onclick=()=>{const o=findJSON($('#bk2').value);if(!o)return void($('#fe').textContent='مفيش تعديلات للبرنامج في الرد ده. لو عايز تعديل، قول لـ Claude: «اديني التعديل للبرنامج».');if(o.kind==='tartib-data'){try{shut();takeData(o)}catch(e){toast('البيانات دي ناقصة.')}return}
    const L=(Array.isArray(o.ops)?o.ops:[]).slice(0,60).map(q=>q&&typeof q==='object'?plan1(q):null),ok=L.filter(Boolean),no=L.length-ok.length;
    sheet(`<h2>أنفّذ دول؟</h2>${ok.map((x,i)=>`<label class="c it" style="display:flex"><input type="checkbox" data-o="${i}" checked><span>${esc(x.t)}</span></label>`).join('')||'<p>مفيش تعديل أقدر أنفّذه.</p>'}${no?`<p class="neg">فيه ${no} تعديل مش مفهوم، ومش هيتنفذ.</p>`:''}<div class="col">${ok.length?'<button class="btn" id="y">نفّذ اللي عليه علامة</button>':''}<button class="btn o" id="n">إلغاء</button></div>`);
    $('#n').onclick=shut;if($('#y'))$('#y').onclick=()=>{const on=[...$('#panel').querySelectorAll('[data-o]')].filter(c=>c.checked).map(c=>ok[c.dataset.o]);on.forEach(x=>x.f());if(on.length)D.notes.push({d:iso(new Date()),x:'تعديل من Claude: '+on.map(x=>x.t).join(' | ')});save();shut();paint();toast(on.length?'اتنفذت':'ما اتنفذش حاجة')}}}

/* ---------- weekly (Saturday to Friday) and monthly report ---------- */
let RP={k:'w',o:0};
function span(){const d=new Date();d.setHours(12,0,0,0);if(RP.k==='w'){d.setDate(d.getDate()-(d.getDay()+1)%7+7*RP.o);const e=new Date(d);e.setDate(e.getDate()+6);return[iso(d),iso(e)]}const m=addM(ym(d),RP.o);return[m+'-01',mDay(m,31)]}
function report(a,b){const nm=(k,p)=>{if(p.n)return p.n;const id=k.split('@')[0],x=D.rec.find(q=>q.id===id)||D.dues.find(q=>q.id===id);return x?x.name:'بند'},inn=d=>d>=a&&d<=b,E=[];
  for(const[k,p]of Object.entries(D.paid))if(inn(p.at))E.push({d:p.at,n:nm(k,p),a:p.amt,c:p.cur,k:p.dir==='in'?'in':p.cat});for(const s of D.spend)if(inn(s.d))E.push({d:s.d,n:s.w||'مصروف',a:s.e||s.a,c:s.e?'EGP':'SAR',k:'me'});for(const s of D.notes)if(inn(s.d))E.push({d:s.d,n:s.x,k:'note'});
  E.sort((x,y)=>x.d<y.d?1:x.d>y.d?-1:0);const sum=f=>{const o={};for(const x of E)if(x.a&&f(x))o[x.c]=(o[x.c]||0)+x.a;return o};
  const left=[];for(let m=D.start>a.slice(0,7)?D.start:a.slice(0,7);m<=b.slice(0,7);m=addM(m,1))for(const x of month(m))if(!D.paid[x.key]&&inn(x.date))left.push(x);
  const n0=new Date(b+'T12:00');n0.setDate(n0.getDate()+1);const n1=new Date(n0);n1.setDate(n1.getDate()+(RP.k==='w'?6:30));const next=[];for(let m=ym(n0);m<=ym(n1);m=addM(m,1))for(const x of month(m))if(!D.paid[x.key]&&x.date>=iso(n0)&&x.date<=iso(n1))next.push(x);
  return{E,sum,left,next}}
const two=o=>['SAR','EGP'].filter(c=>o[c]).map(c=>M(o[c],c)).join(' + ')||'مفيش';
function vRep(){const[a,b]=span(),q=report(a,b),cats=CATS.filter(c=>c[0]!=='in').map(([k,n])=>[n,q.sum(x=>x.k!=='in'&&catOf({cat:x.k})===k)]).filter(x=>Object.keys(x[1]).length),ttl=RP.k==='w'?`من ${dS(a)} لـ ${dS(b)}`:mName(a.slice(0,7)),ds=[...new Set(q.E.map(x=>x.d))];
  V.innerHTML=`<div class="seg"><button data-r="w" aria-pressed="${RP.k==='w'}">الأسبوع</button><button data-r="m" aria-pressed="${RP.k==='m'}">الشهر</button></div><div class="mn"><button class="btn s o" id="pv">السابق</button><b>${ttl}</b><button class="btn s o" id="nx" ${RP.o>=0?'disabled':''}>التالي</button></div>
  <div class="box"><div class="kv"><span>دخل لك</span><b class="pos">${two(q.sum(x=>x.k==='in'))}</b></div><div class="kv"><span>خرج منك</span><b class="neg">${two(q.sum(x=>x.k!=='in'))}</b></div></div>
  ${cats.length?`<h2>راحت فين؟</h2><div class="box">${cats.map(([n,o])=>`<div class="kv"><span>${n}</span><b>${two(o)}</b></div>`).join('')}</div>`:''}
  ${q.left.length?`<h2>لسه ما اتدفعش</h2><div class="box">${q.left.map(x=>line(x,x.date.slice(0,7))).join('')}</div>`:''}
  <h2>يوم بيوم</h2><div class="box">${ds.map(d=>`<p class="mute" style="margin-top:6px">${dS(d)}</p>${q.E.filter(x=>x.d===d).map(x=>`<div class="kv"><span>${esc(x.n)}</span>${x.a?`<b class="${x.k==='in'?'pos':''}">${M(x.a,x.c)}</b>`:''}</div>`).join('')}`).join('')||'<p class="mute">لسه ما سجلتش حاجة في الفترة دي.</p>'}</div>
  <h2>الجاي بعدها</h2><div class="box">${q.next.map(x=>`<div class="kv"><span>${esc(x.name)}<br><span class="mute">${dS(x.date)}</span></span><b>${M(x.amt,x.cur)}</b></div>`).join('')||'<p class="mute">مفيش مواعيد.</p>'}</div>
  <button class="btn o" id="rc">انسخ التقرير لـ Claude</button>`;
  V.querySelectorAll('[data-r]').forEach(x=>x.onclick=()=>{RP={k:x.dataset.r,o:0};paint()});$('#pv').onclick=()=>{RP.o--;paint()};$('#nx').onclick=()=>{RP.o++;paint()};$('#rc').onclick=copyS}
async function copyS(){try{await navigator.clipboard.writeText(summary());toast('اتنسخ. الزقه في محادثة «الملف المالي».')}catch(e){toast('النسخ ما اشتغلش')}}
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
  ${redBox(run(addM(m,12)))}<h2>لو حصل كذا؟</h2><div class="box">${D.wi.map((w,i)=>`<div class="li"><label class="c g"><input type="checkbox" data-w="${i}" ${w.on?'checked':''}><span>${esc(w.name)}<br><span class="mute">${w.ev.map(e=>(e.amt<0?'خارج ':'داخل ')+M(Math.abs(e.amt),'EGP')+' '+dName(e.date)).join('، ')}</span></span></label><button class="btn s o" data-wd="${i}">شيل</button></div>`).join('')||'<p class="mute">جرّب مثلًا بيع شقة أو مصروف كبير، وشوف أثره على الخطة.</p>'}<button class="btn s o" id="wa" style="margin-top:8px">ضيف احتمال</button></div>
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
  $('#im').onclick=imp;$('#cp').onclick=copyS;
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
function mark(x,amt,at,hit=true){D.paid[x.key]={at,amt,cur:x.cur,cat:x.cat,dir:x.dir,n:x.name,hit};if(hit)D.bal[x.cur]+=(x.dir==='in'?1:-1)*amt}
function unmark(key){const p=D.paid[key];if(p.hit)D.bal[p.cur]+=(p.dir==='in'?-1:1)*p.amt;delete D.paid[key]}
function fixSheet(m,key){const p=D.paid[key],x=month(m).find(i=>i.key===key);form(x.name,[['a','المبلغ ('+CUR[x.cur]+')',p.amt],['d','التاريخ',p.at,'date'],['h','محسوبة من رصيدي',p.hit,'check'],['z','رجّعها «لسه»',false,'check']],o=>{if(!(o.a>=0&&o.d))return'كمّل البيانات.';unmark(key);if(!o.z)mark(x,o.a,o.d,o.h)})}
const spendSheet=()=>form('سجّل مصروف',[['a','المبلغ (ريال)',''],['w','على إيه (اختياري)','','text']],o=>{if(!(o.a>0))return'اكتب المبلغ.';D.spend.push({d:iso(new Date()),a:o.a,w:o.w});D.bal.SAR-=o.a});
function spendList(){const m=ym(new Date());sheet(`<h2>مصاريف الشهر</h2>${D.spend.map((s,i)=>s.d.slice(0,7)===m?`<div class="li"><div class="g"><b>${M(s.a,'SAR')}</b><span class="mute">${esc(s.w||'من غير وصف')} · ${dName(s.d)}</span></div><button class="btn s o" data-sd="${i}">شيل</button></div>`:'').join('')}<button class="btn" id="n" style="margin-top:12px">تمام</button>`);$('#n').onclick=shut;$('#panel').querySelectorAll('[data-sd]').forEach(b=>b.onclick=()=>{const[s]=D.spend.splice(b.dataset.sd,1);if(s.e)D.bal.EGP+=s.e;else D.bal.SAR+=s.a;save();shut();paint()})}
function buySheet(a,c,label){
  if(!a)return form('أشتري كذا؟',[['a','السعر كامل من غير خصم',''],['c','العملة','SAR',{SAR:'ريال',EGP:'جنيه'}]],o=>{if(!(o.a>0))return'اكتب السعر.';setTimeout(()=>buySheet(o.a,o.c),0)},'احسب');
  const m=ym(new Date()),e=toE(a,c),s=c==='SAR'?a:a/(SR()||1),cl=D.cap-spent(m),r0=run(addM(m,12)),r1=run(addM(m,12),e);let v,w,k;
  if(s<=cl&&!label){k='good';v='يسمح';w=`جوه مصروفك الشخصي، ويفضل لك ${M(cl-s,'SAR')} الشهر ده.`}
  else if(r1.neg){k='warn';v='ما يسمحش دلوقتي';w=r0.neg?`عندك أصلًا عجز متوقع ${M(D.floor-r0.min.t,'EGP')} في السنة الجاية، وده يوصّله ${M(D.floor-r1.min.t,'EGP')}.`:`هيخلي الرصيد يقصّر يوم ${dName(r1.neg.d)} عند «${esc(r1.neg.n)}».`}
  else{k='';v='يسمح بس على حساب الاحتياطي';w=`أقل رصيد في السنة الجاية ينزل من ${M(r0.min.t,'EGP')} لـ ${M(r1.min.t,'EGP')}.`}
  sheet(`<h2>${esc(label||'النتيجة')}</h2><p>${M(s,'SAR')} = ${M(e,'EGP')}</p><div class="box ${k}"><b>${v}</b><p>${w}</p></div><p class="mute">الحسبة على رصيدك وأقساطك المسجلة، ومش توقّع لسعر الدهب أو العملة.</p><button class="btn" id="n">تمام</button>`);$('#n').onclick=shut}
const wiSheet=()=>form('احتمال جديد',[['n','الاسم','','text'],['t','النوع','in',{in:'فلوس داخلة',out:'فلوس خارجة'}],['a','المبلغ بالجنيه',''],['d','التاريخ','','date']],o=>{if(!(o.n.trim()&&o.a>0&&o.d))return'كمّل البيانات.';D.wi.push({id:'u'+Date.now(),name:o.n.trim(),on:true,u:Date.now(),ev:[{date:o.d,amt:o.t==='in'?o.a:-o.a}]})});
function itemSheet(id,m){
  const cat={give:'تبرع أو كفالة',me:'من مصروفي الشخصي',home:'البيت والمدارس',inst:'قسط',debt:'دين أو معارف',sal:'دخل'};
  if(!id)return form('بند جديد',[['n','الاسم','','text'],['k','النوع','give',cat],['a','المبلغ',''],['c','العملة','EGP',{EGP:'جنيه',SAR:'ريال'}],['r','التكرار','m',{m:'كل شهر',o:'مرة واحدة'}],['d','التاريخ (أو أول ميعاد)',m===ym(new Date())?iso(new Date()):m+'-01','date']],o=>{if(!(o.n.trim()&&o.a>0&&o.d))return'كمّل البيانات.';const b={id:'u'+Date.now(),name:o.n.trim(),cat:o.k,cur:o.c,dir:o.k==='sal'?'in':'out',u:Date.now()},f=o.d.slice(0,7);if(f<D.start)D.start=f;o.r==='m'?D.rec.push({...b,day:+o.d.slice(8),from:f,amts:[{f,a:o.a}]}):D.dues.push({...b,date:o.d,amt:o.a})});
  const r=D.rec.find(x=>x.id===id),d=D.dues.find(x=>x.id===id);
  if(r)form(r.name,[['n','الاسم',r.name,'text'],['a','المبلغ ('+CUR[r.cur]+')',amtAt(r,m)],['d','يوم كام في الشهر',r.day],['x','وقّفه من '+mName(m),false,'check']],o=>{if(!(o.n.trim()&&o.a>=0&&o.d>=1&&o.d<=31))return'كمّل البيانات.';r.name=o.n.trim();r.day=Math.round(o.d);if(o.x)r.to=addM(m,-1);else if(o.a!==amtAt(r,m)){r.amts=r.amts.filter(q=>q.f<m);r.amts.push({f:m,a:o.a})}r.u=Date.now()},'احفظ',`<p class="mute">تغيير المبلغ يمشي من ${mName(m)} وبعده. الشهور اللي قبله زي ما هي.</p>`);
  else if(d)form(d.name,[['n','الاسم',d.name,'text'],['a','المبلغ ('+CUR[d.cur]+')',d.amt],['d','التاريخ',d.date,'date'],['x','امسح البند ده',false,'check']],o=>{if(!(o.n.trim()&&o.a>=0&&o.d))return'كمّل البيانات.';if(o.x){D.dues.splice(D.dues.indexOf(d),1);D.gone=(D.gone||[]).concat(d.id);return}d.name=o.n.trim();d.amt=o.a;d.date=o.d;d.u=Date.now()},'احفظ',d.note?`<p class="mute">${esc(d.note)}</p>`:'')}

/* ---------- import from Claude / summary to Claude ---------- */
function imp(){pick(async t=>takeData(JSON.parse(t)))}
async function takeData(o){if(o.kind!=='tartib-data'||!Array.isArray(o.rec)||!Array.isArray(o.dues))throw 0;const first=empty(),gone=D.gone||[];
  const mix=(mine,his)=>{const a=his.filter(h=>!gone.includes(h.id)).map(h=>{const l=mine.find(q=>q.id===h.id);return l&&l.u&&l.u>(o.at||0)?l:h});return a.concat(mine.filter(l=>l.u&&!his.some(h=>h.id===l.id)))};
  D.rec=mix(D.rec,o.rec);D.dues=mix(D.dues,o.dues);const on=Object.fromEntries(D.wi.map(w=>[w.id,w.on]));D.wi=mix(D.wi,o.wi||[]).map(w=>({...w,on:on[w.id]??!!w.on}));for(const k of['rules','marks'])if(o[k])D[k]=o[k];
  if(first){for(const k of['bal','cap','gold','start','floor'])if(o[k]!==undefined)D[k]=o[k];Object.assign(D.paid,o.paid||{});if(o.rate&&!D.rate.at)Object.assign(D.rate,o.rate)}
  D.at=o.at||Date.now();await save();TAB='home';paint();scrollTo(0,0);rates();toast('البيانات دخلت. لو ملف، امسحه من التنزيلات.')}
function summary(){const m=ym(new Date()),r=run(addM(m,12)),P=Object.entries(D.paid).sort((a,b)=>a[1].at<b[1].at?1:-1).slice(0,40).map(([k,p])=>{const id=k.split('@')[0],x=D.rec.find(q=>q.id===id)||D.dues.find(q=>q.id===id);return`- ${p.at}: ${x?x.name:k}${k.includes('@')?' ('+k.split('@')[1]+')':''} = ${fx(p.amt)} ${CUR[p.cur]}`});
  return`تحديث من «ترتيباتي» — ${iso(new Date())}\nالرصيد: مصر ${f0(D.bal.EGP)} جنيه، السعودية ${fx(D.bal.SAR)} ريال${D.bal.est?' (تقديري)':''}\nالمصروف الشخصي في ${mName(m)}: ${fx(spent(m))} من ${fx(D.cap)} ريال\nالدهب: ${D.gold.map(l=>`${fx(l.g)} جم على ${fx(l.p)}`).join('، ')}\nالبنود الشهرية: ${D.rec.filter(x=>recOn(x,m)).map(x=>`${x.name} ${fx(amtAt(x,m))} ${CUR[x.cur]}`).join('، ')}\nالخط الأحمر: ${r.neg?r.neg.d+'، والعجز '+f0(D.floor-r.min.t)+' جنيه':'مفيش في 12 شهر'}\nاللي اتسجل:\n${P.join('\n')||'- لسه مفيش'}\nمصاريف شخصية:\n${D.spend.filter(x=>x.d>=addM(m,-1)).map(x=>`- ${x.d}: ${x.w||'مصروف'} = ${fx(x.a)} ريال`).join('\n')||'- مفيش'}\nملاحظات:\n${D.notes.slice(-30).map(x=>`- ${x.d}: ${x.x}`).join('\n')||'- مفيش'}`}
gate();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
}
