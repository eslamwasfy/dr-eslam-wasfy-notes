// Network first, cache as fallback, so the notes open without internet after one visit.
const C='notes-v8-20261223111052';
self.addEventListener('install',e=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!=='mq-inbox').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// Audio or text shared from another app (WhatsApp) waits in 'mq-inbox' until it is filed in the maqamat section.
async function shareIn(req){try{const f=await req.formData(),c=await caches.open('mq-inbox'),t=Date.now();let i=0;
  for(const x of f.getAll('file'))if(x&&x.size)await c.put('./mq-inbox/'+t+'-'+i++,new Response(x,{headers:{'Content-Type':x.type||'audio/mp4','X-Name':encodeURIComponent(x.name||'')}}));
  const s=(f.get('text')||'').trim();if(s&&!i)await c.put('./mq-inbox/'+t+'-t',new Response(s,{headers:{'X-Kind':'text'}}))}catch(e){}
  return Response.redirect('./#mq-in',303)}
self.addEventListener('fetch',e=>{if(e.request.method==='POST'&&new URL(e.request.url).pathname.endsWith('/share-in'))return e.respondWith(shareIn(e.request));
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok&&new URL(e.request.url).origin===location.origin){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r}).catch(()=>caches.match(e.request)))});
