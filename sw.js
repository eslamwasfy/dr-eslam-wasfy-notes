// Network first, cache as fallback, so the notes open without internet after one visit.
const C='notes-v9-20261231104216';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!=='mq-inbox'&&x!=='ewz-day').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// Audio or text shared from another app (WhatsApp) waits in 'mq-inbox' until it is filed in the maqamat section.
async function shareIn(req){try{const f=await req.formData(),c=await caches.open('mq-inbox'),t=Date.now();let i=0;
  for(const x of f.getAll('file'))if(x&&x.size)await c.put('./mq-inbox/'+t+'-'+i++,new Response(x,{headers:{'Content-Type':x.type||'audio/mp4','X-Name':encodeURIComponent(x.name||'')}}));
  const s=(f.get('text')||'').trim();if(s&&!i)await c.put('./mq-inbox/'+t+'-t',new Response(s,{headers:{'X-Kind':'text'}}))}catch(e){}
  return Response.redirect('./#mq-in',303)}
self.addEventListener('fetch',e=>{if(e.request.method==='POST'&&new URL(e.request.url).pathname.endsWith('/share-in'))return e.respondWith(shareIn(e.request));
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok&&new URL(e.request.url).origin===location.origin){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request)))});

// Reminders (daily.js): the browser wakes this worker now and then; it reads only settings and dates kept on the phone.
const rd=async(k,d)=>{try{const r=await(await caches.open('ewz-day')).match('./ewz-day/'+k);return r?await r.json():d}catch(e){return d}};
const wr=async(k,v)=>(await caches.open('ewz-day')).put('./ewz-day/'+k,new Response(JSON.stringify(v)));
const dstr=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
async function remind(){const c=await rd('cfg',null),n=new Date(),t=dstr(n);if(!c||!c.on||n.getHours()<c.h||n.getHours()>=23)return;const l=await rd('last',{});
  const o=(tag,body,url)=>self.registration.showNotification('Dr EWZ Notes',{body,tag,icon:'icon-192.png',badge:'icons/notes-v3-20261224053946.png',lang:'ar',dir:'rtl',data:{url}});
  if(c.done!==t&&l.day!==t){await o('ewz-day','رسمة اليوم مستنياك. دقيقة واحدة.','./#day-go');l.day=t;await wr('last',l)}
  const bk=await rd('bk','');if(bk&&t>=bk&&l.bk!==t){await o('ewz-bk','عدّى أسبوعين. احفظ نسخة من خادم القرآن على درايف.','./#home');l.bk=t;await wr('last',l)}
  // Duty roster (duty.js): his own shifts, kept on this device only; also says when a new roster is out.
  const du=await rd('duty',null);if(du&&!du.off){const m=new Date(n);m.setDate(m.getDate()+1);const W={M:'صباح ٨ ص',A:'أفتر نون ٤ م',N:'نايت ١٢ بالليل',R:'تحويلات'},S=x=>[...x].map(k=>W[k]).join(' و'),a=(du.d[t]||'').replace('M',n.getHours()<16?'M':''),b=du.d[dstr(m)]||'';
    if((a||b)&&l.du!==t){await o('ewz-duty',[a&&'النهارده: '+S(a),b&&'بكرة: '+S(b)].filter(Boolean).join('. ')+'.','./#duty');l.du=t;await wr('last',l)}
    try{const j=await(await fetch('content/duty.json',{cache:'no-store'})).json();if(j.v>du.v&&l.dv!==j.v){await o('ewz-duty-new','نزل جدول نوبتجيات جديد. افتحه وشوف أيامك.','./#duty');l.dv=j.v;await wr('last',l)}}catch(e){}}
  if(c.fin&&l.fin!==t){const m=new Date(n);m.setDate(m.getDate()+1);const f=await rd('fin',[]),a=f.includes(t),b=f.includes(dstr(m));if(a||b){await o('ewz-fin',a?'عندك ميعاد النهارده.':'عندك ميعاد بكرة.','./tartib.html');l.fin=t;await wr('last',l)}}}
self.addEventListener('periodicsync',e=>{if(e.tag==='ewz-day')e.waitUntil(remind())});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=new URL((e.notification.data||{}).url||'./',self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async w=>{for(const c of w)if(c.url.startsWith(self.registration.scope)){try{await c.focus();await c.navigate(u);return}catch(x){}}return self.clients.openWindow(u)}))});
