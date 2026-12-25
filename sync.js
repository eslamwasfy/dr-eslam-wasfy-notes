/* Optional Google sign-in: study progress and "my notes" are kept in the hidden app folder of the owner's own Google Drive.
   Nothing from the private parts (tartib, finance) or the maqamat recordings is read here. */
(()=>{
const E=window.EWZ,en=()=>E.en(),CID='248217639602-k5b46l2fs7b888m35dfsu9867e9q8mte.apps.googleusercontent.com',SCOPE='https://www.googleapis.com/auth/drive.appdata',FN='ewz-data.json',VN='ewz-v-';
const T=()=>en()?{h:'My account and sync',in:'Sign in with Google',why:'Your notes, highlights and question progress move between your phone and computer by themselves. They are kept in your own Google account only.',now:'Sync now',out:'Sign out',ok:'Saved in your account',busy:'Saving…',need:'Saves by itself the next time you open the app',err:'Could not reach your account. Try again.',no:'Sign-in was not completed',done:'Everything is synced',last:'last saved',del:'Delete the copy in my account',sure:'Tap again to delete',gone:'The copy in your account was deleted. What is on this device stays.'}
:{h:'حسابي والمزامنة',in:'الدخول بجوجل',why:'ملاحظاتك وتظليلك وتقدّمك في الأسئلة يمشوا معاك بين الموبايل والكمبيوتر لوحدهم. بيتحفظوا في حسابك إنت في جوجل بس.',now:'زامن دلوقتي',out:'خروج',ok:'محفوظ في حسابك',busy:'بيحفظ…',need:'هيتحفظ لوحده أول ما تفتح البرنامج تاني',err:'ماعرفناش نوصل لحسابك، جرّب تاني',no:'الدخول ماكملش',done:'كل حاجة اتزامنت',last:'آخر حفظ',del:'امسح النسخة اللي في حسابي',sure:'اضغط تاني للمسح',gone:'النسخة اللي في حسابك اتمسحت، واللي على الجهاز ده زي ما هو.'};
const ls={g(k,d){try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}},s(k,v){localStorage.setItem(k,JSON.stringify(v))},r(k){localStorage.removeItem(k)}};
const A='ewz-acct',LA='ewz-acct-last',TK='ewz-gt',QT='ewz-quiet',ST='mrcp-state-v1',LN='ewz-lang-v1';
const tok=()=>{const t=ls.g(TK,null);return t&&t.x>Date.now()+60000?t.t:null},acct=()=>ls.g(A,null);
function login(hint,silent){const n=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');sessionStorage.setItem('ewz-login',JSON.stringify({n,q:silent?1:0,h:location.hash}));try{sessionStorage.setItem('ewz-sess',Date.now())}catch(e){}
 const q=new URLSearchParams({client_id:CID,redirect_uri:new URL('login.html',location.href).href,response_type:'token',scope:SCOPE,state:n,include_granted_scopes:'true'});if(hint)q.set('login_hint',hint);if(silent)q.set('prompt','none');location.href='https://accounts.google.com/o/oauth2/v2/auth?'+q}
// ---- the last version this device and the account agreed on
const op=(s,m,f)=>new Promise((ok,no)=>{const r=indexedDB.open('ewz-sync',1);r.onupgradeneeded=()=>r.result.createObjectStore('b');r.onerror=()=>no(r.error);r.onsuccess=()=>{const d=r.result,t=d.transaction(s,m),q=f(t.objectStore(s));t.oncomplete=()=>{d.close();ok(q&&q.result)};t.onerror=t.onabort=()=>{d.close();no(t.error)}}});
const base={g:e=>op('b','readonly',s=>s.get(e)),s:(e,v)=>op('b','readwrite',s=>s.put(v,e))};
// ---- read and write this device
const SK=['answers','read','sec','chLast','tpLast','day'],SO=['last','mq','bkp'];
function read(){const a=E.state(),o={v:1,s:{},one:{},lang:ls.g(LN,{})||{},mk:{}};SK.forEach(k=>o.s[k]=a[k]||{});SO.forEach(k=>{if(a[k])o.one[k]=a[k]});const D=window.MK?MK.data():{};for(const k in D){const{t,...d}=D[k];o.mk[k]=JSON.parse(JSON.stringify(d))}return JSON.parse(JSON.stringify(o))}
async function write(o){const a={...E.state()};SK.forEach(k=>a[k]=o.s[k]||{});SO.forEach(k=>{if(o.one[k])a[k]=o.one[k]});E.state(a);ls.s(LN,o.lang||{});await MK.replace(o.mk||{})}
// ---- three-way merge: a change on any device stays, and a deletion stays deleted
const J=v=>v===undefined?'':sj(v);function sj(v){return Array.isArray(v)?'['+v.map(sj).join()+']':v&&typeof v==='object'?'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+sj(v[k])).join()+'}':JSON.stringify(v)}
const pick=(b,l,r,f)=>{const B=J(b),L=J(l),R=J(r);return L===R||R===B?l:L===B?r:f(b,l,r)},isO=v=>v&&typeof v==='object'&&!Array.isArray(v);
const mp=(b,l,r,f)=>{b=b||{};l=l||{};r=r||{};const o={};new Set([...Object.keys(l),...Object.keys(r)]).forEach(k=>{const v=pick(b[k],l[k],r[k],f);if(v!==undefined)o[k]=v});return o};
const lst=(b,l,r)=>{const id=x=>x&&x.i?x.i:J(x),bs=new Set((b||[]).map(id)),L=new Set((l||[]).map(id)),R=new Set((r||[]).map(id)),bv={};(b||[]).forEach(x=>bv[id(x)]=x);const rv={};(r||[]).forEach(x=>rv[id(x)]=x);const o=(l||[]).filter(x=>R.has(id(x))||!bs.has(id(x))).map(x=>{const y=rv[id(x)];return y&&J(x)===J(bv[id(x)])?y:x});(r||[]).forEach(x=>{if(!L.has(id(x))&&!bs.has(id(x)))o.push(x)});return o};
const txt=(b,l,r)=>!l?r:!r?l:l.includes(r)?l:r.includes(l)?r:l+'\n'+r;
const newer=(b,l,r)=>l===undefined?r:r===undefined?l:(r.t||0)>(l.t||0)?r:l;
const deep=(b,l,r)=>l===undefined?r:r===undefined?l:isO(l)&&isO(r)?mp(b,l,r,deep):typeof l==='number'&&typeof r==='number'?Math.max(l,r):(isO(l)||isO(r))?l:l;
const note=(b,l,r)=>{if(!l||!r)return l||r;b=b||{};const o={},x=pick(b.x,l.x,r.x,txt),w=pick(b.w,l.w,r.w,lst),v=pick(b.v,l.v,r.v,lst);if(x)o.x=x;if(w&&w.length)o.w=w;if(v&&v.length)o.v=v;return Object.keys(o).length?o:undefined};
const clean=d=>{const n={};for(const k in d.n)if(d.n[k]&&Object.keys(d.n[k]).length)n[k]=d.n[k];const i={};for(const k in d.i)if(d.i[k]&&d.i[k].length)i[k]=d.i[k];return d.h.length||Object.keys(n).length||Object.keys(i).length?{h:d.h,n,i,u:d.u}:undefined};
const page=(b,l,r)=>{const z={h:[],n:{},i:{},u:{}};b=b||z;l=l||z;r=r||z;return clean({h:lst(b.h,l.h,r.h),n:mp(b.n,l.n,r.n,note),i:mp(b.i,l.i,r.i,lst),u:{...r.u,...l.u}})};
function merge(b,l,r){b=b||{s:{},one:{},lang:{},mk:{}};r={s:{},one:{},lang:{},mk:{},...r};const o={v:1,s:{},one:mp(b.one,l.one,r.one,newer)};SK.forEach(k=>o.s[k]=mp(b.s[k],l.s[k],r.s[k],/answers|Last/.test(k)?newer:deep));o.lang=mp(b.lang,l.lang,r.lang,deep);o.mk=mp(b.mk,l.mk,r.mk,page);return o}
// ---- Google Drive
async function api(u,o){const t=tok();if(!t)throw Error('auth');const r=await fetch('https://www.googleapis.com/'+u,{...o,headers:{...(o&&o.headers),Authorization:'Bearer '+t}});if(r.status===401){ls.r(TK);throw Error('auth')}if(!r.ok)throw Error('http '+r.status);return r}
async function files(){let o=[],p='';do{const j=await(await api('drive/v3/files?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name,modifiedTime,md5Checksum)'+(p?'&pageToken='+encodeURIComponent(p):''))).json();o=o.concat(j.files||[]);p=j.nextPageToken}while(p);return o.filter(f=>f.name===FN||f.name.startsWith(VN))}
async function put(id,name,body,mime){const bd='ez'+Math.random().toString(36).slice(2),meta=id?{}:{name,parents:['appDataFolder']};
 return(await api('upload/drive/v3/files'+(id?'/'+id:'')+'?uploadType=multipart&fields=id,md5Checksum',{method:id?'PATCH':'POST',headers:{'Content-Type':'multipart/related; boundary='+bd},body:new Blob([`--${bd}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${bd}\r\nContent-Type: ${mime}\r\n\r\n`,body,`\r\n--${bd}--`])})).json()}
const down=async id=>(await api('drive/v3/files/'+id+'?alt=media'));
// a quiet moment: nothing open, being written, drawn, recorded, played or solved
const idle=()=>!document.documentElement.classList.contains('locked')&&!/^(TEXTAREA|INPUT)$/.test((document.activeElement||{}).tagName||'')&&!document.querySelector('.mkw:not([hidden]),.mkp:not([hidden]),.sheet:not([hidden]),.qzw,dialog[open]')&&!/^#(mq|lx|fin|day-go)/.test(location.hash)&&![...document.querySelectorAll('audio,video')].some(x=>!x.paused);
let running=null,last='',state='',wait=false;
const vids=o=>{const s=new Set();for(const k in o.mk||{})for(const u in o.mk[k].n||{})(o.mk[k].n[u].v||[]).forEach(v=>s.add(v.i));return s};
async function run(apply){const ac=acct();if(!ac)return;state='busy';ui();await MK.ready;
 const l=read(),F=await files(),ds=F.filter(f=>f.name===FN).sort((a,b)=>a.modifiedTime<b.modifiedTime?1:-1);let b=await base.g(ac.e).catch(()=>null);
 if(b&&!ds[0]){out();return} // the copy was deleted from another device: do not upload it again
 // browser data was cleared on this device: take the account's copy, delete nothing
 if(b&&!Object.keys(l.s.answers).length&&!Object.keys(l.s.read).length&&!Object.keys(l.mk).length)b=null;
 let r={};for(const d of ds)r=r.s?merge(null,r,await(await down(d.id)).json()):await(await down(d.id)).json();
 const m=merge(ds[0]?b:null,l,r),mj=J(m),want=vids(m),rv=new Map(F.filter(f=>f.name.startsWith(VN)).map(f=>[f.name.slice(VN.length),f.id])),lv=new Set(await MK.voices());
 for(const i of want){if(lv.has(i)&&!rv.has(i)){const v=await MK.voice(i);await put(null,VN+i,new Blob([JSON.stringify({m:v.m})+'\n',v.b]),'application/octet-stream')}
  else if(!lv.has(i)&&rv.has(i)){const f=new Uint8Array(await(await down(rv.get(i))).arrayBuffer()),n=f.indexOf(10),h=JSON.parse(new TextDecoder().decode(f.slice(0,n)));await MK.voice(i,{m:h.m,b:f.slice(n+1).buffer})}}
 if(!ds[0]||ds.length>1||J(r)!==mj){if(ds[0]){const c=(await files()).find(f=>f.id===ds[0].id);if(!c||c.md5Checksum!==ds[0].md5Checksum)return run(apply)}await put(ds[0]&&ds[0].id,FN,new Blob([JSON.stringify(m)]),'application/json');for(const d of ds.slice(1))await api('drive/v3/files/'+d.id,{method:'DELETE'})}
 if(b){const bv=vids(b);for(const[i,id]of rv)if(!want.has(i)&&bv.has(i))await api('drive/v3/files/'+id,{method:'DELETE'}).catch(()=>{})}
 const stamp=()=>{ls.s(A,{...acct(),t:Date.now()});state='ok';ui()};wait=false;
 if(J(l)===mj){await base.s(ac.e,m);last=mj;stamp();return true}
 if(apply&&idle()&&J(read())===J(l)){await write(m);await base.s(ac.e,m);stamp();sessionStorage.setItem('ewz-synced','1');sessionStorage.setItem('ewz-sess',Date.now());location.reload();return true}
 wait=true;last=J(l);stamp();return true} // newer things are in the account; they are brought in at the next quiet moment
function sync(apply){if(running)return running;return running=run(apply).catch(e=>{state=e.message==='auth'?'need':'err';ui();return false}).finally(()=>running=null)}
function out(){ls.r(TK);const a=acct();if(a)ls.s(LA,a.e);ls.r(A);state='';ui()}
async function wipe(){if(!tok())return login(acct().e);if(running)await running;try{for(const f of await files())await api('drive/v3/files/'+f.id,{method:'DELETE'});await base.s(acct().e,null);out();E.toast(T().gone)}catch(e){E.toast(T().err)}}
// ---- the block in Settings
function fill(el){const a=acct(),t=T();el.innerHTML=`<h3>${t.h}</h3>`+(a?`<p style="margin:0 0 8px"><b dir="ltr">${E.esc(a.e)}</b><br><span class="muted">${{busy:t.busy,need:t.need,err:t.err}[state]||t.ok}${a.t?' · '+t.last+' '+new Date(a.t).toLocaleString(en()?'en-GB':'ar-EG',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}):''}</span></p><div class="seg"><button type="button" data-y="now">${t.now}</button><button type="button" data-y="out">${t.out}</button></div><p style="margin:8px 0 0"><button type="button" data-y="del" style="border:0;background:none;color:var(--bad);text-decoration:underline;min-height:44px">${t.del}</button></p>`:`<button type="button" class="btn alt" data-y="in">${t.in}</button><p class="muted" style="margin:6px 0 0">${t.why}</p>`);
 el.onclick=async e=>{const b=e.target.closest('[data-y]');if(!b)return;const y=b.dataset.y;if(y==='in')login(ls.g(LA,null));else if(y==='out')out();else if(y==='now'){if(!tok())return login(acct().e);document.getElementById('sheet').hidden=true;if(await sync(true))E.toast(t.done);else if(state==='need')login((acct()||{}).e);else E.toast(t.err)}else if(b.dataset.s)wipe();else{b.dataset.s=1;b.textContent=t.sure;setTimeout(()=>{if(b.isConnected){delete b.dataset.s;b.textContent=t.del}},4000)}}}
const ui=()=>document.querySelectorAll('.accbox').forEach(fill);
window.SYNC={mount:fill,merge,on:()=>!!acct()};
// ---- renew the permission by itself, with no taps. If Google wants the owner, stay quiet for half a day
let renewing=false;async function renew(){const a=acct();if(renewing||!a||tok()||document.hidden||navigator.onLine===false||!idle()||ls.g(QT,0)>Date.now())return false;renewing=true;try{const c=new AbortController(),t=setTimeout(()=>c.abort(),4000);await fetch('https://www.gstatic.com/generate_204',{mode:'no-cors',cache:'no-store',signal:c.signal});clearTimeout(t)}catch(e){renewing=false;return false}
 if(document.hidden||tok()||!idle()){renewing=false;return false}ls.s(QT,Date.now()+120000);login(a.e,true);return true}
const open=()=>new Promise(ok=>{const h=document.documentElement;if(!h.classList.contains('locked'))return ok();const o=new MutationObserver(()=>{if(!h.classList.contains('locked')){o.disconnect();ok()}});o.observe(h,{attributes:true,attributeFilter:['class']})});
async function start(){let nw=null;try{nw=sessionStorage.getItem('ewz-login-done');sessionStorage.removeItem('ewz-login-done')}catch(e){}
 if(nw==='no')E.toast(T().no);if(nw==='quiet-no')ls.s(QT,Date.now()+432e5);if(nw==='quiet-ok')ls.r(QT);if(sessionStorage.getItem('ewz-synced')){sessionStorage.removeItem('ewz-synced');E.toast(T().done)}
 await MK.ready;
 if(nw==='ok'){try{const u=(await(await api('drive/v3/about?fields=user(emailAddress)')).json()).user.emailAddress,a=acct();if(!a||a.e!==u)await base.s(u,null);ls.s(A,{e:u,t:a&&a.e===u?a.t:0});ls.s(LA,u);ls.r(QT);ui();if(await sync(true))E.toast(T().done)}catch(e){E.toast(T().err)}return}
 if(!acct())return;ui();if(tok())await sync(true);else if(nw!=='quiet-no'){await open();await renew()}}
let tap=Date.now();['pointerdown','keydown','scroll'].forEach(t=>addEventListener(t,()=>tap=Date.now(),{capture:true,passive:true}));
setInterval(()=>{if(!acct()||document.hidden||running)return;const j=J(read());if(tok()){if(j!==last)sync(false);else if(wait&&idle())sync(true)}else if(Date.now()-tap>90000&&(j!==last||wait))renew()},20000);
addEventListener('hashchange',()=>{if(wait&&acct()&&tok()&&!running)setTimeout(()=>idle()&&sync(true),700)});
document.addEventListener('visibilitychange',async()=>{if(!acct())return;if(document.hidden){if(tok()&&!running&&J(read())!==last)sync(false);return}await open();if(tok())sync(true);else renew()});
start();
})();
