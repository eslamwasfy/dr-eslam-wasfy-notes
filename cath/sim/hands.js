import {SC} from './steps.js?v=1';
const $=s=>document.querySelector(s),e=s=>`<bdi>${s}</bdi>`;
const store={get:k=>{try{return JSON.parse(localStorage.getItem('hands-'+k))}catch{return null}},set:(k,v)=>{try{localStorage.setItem('hands-'+k,JSON.stringify(v))}catch{}}};
/* ---------- drawing: one path from the hand to inside the artery ---------- */
const W=380,H=232;
function poly(P){const L=[0];for(let i=1;i<P.length;i++)L.push(L[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));return{P,L,n:L[L.length-1]}}
function part(o,a,b){a=Math.max(0,a);b=Math.min(o.n,b);if(b<=a)return'';const at=s=>{let i=1;while(i<o.L.length-1&&o.L[i]<s)i++;const t=(s-o.L[i-1])/(o.L[i]-o.L[i-1]);return[0,1].map(k=>(o.P[i-1][k]+(o.P[i][k]-o.P[i-1][k])*t).toFixed(1))};
  const r=[at(a)];o.P.forEach((p,i)=>{if(o.L[i]>a&&o.L[i]<b)r.push(p.map(x=>x.toFixed(1)))});r.push(at(b));return'M'+r.map(p=>p.join(' ')).join('L')}
const pt=(o,s)=>{s=Math.max(1,s);const d=part(o,Math.max(0,s-.5),s+.01).slice(1).split('L').pop().split(' ');return[+d[0],+d[1]]};
const GEO={r:{sk:84,ay:122,ar:11,ang:35,ax:196},f:{sk:78,ay:140,ar:17,ang:45,ax:206}};
function line(g){const t=g.ang*Math.PI/180,P=[];const l=270;P.push([g.ax-Math.cos(t)*l,g.ay-Math.sin(t)*l]);for(let i=0;i<=8;i++){const q=i/8,b=26,p0=[g.ax-Math.cos(t)*b,g.ay-Math.sin(t)*b],p2=[g.ax+b,g.ay];P.push([0,1].map(k=>(1-q)**2*p0[k]+2*q*(1-q)*[g.ax,g.ay][k]+q*q*p2[k]))}P.push([W+90,g.ay]);const o=poly(P);o.hit=l-g.ar*.55/Math.sin(t);o.skin=l-(g.ay-g.sk)/Math.sin(t);return o}
const Z={lido:0,needle:-1,flash:0,wire:-1,wl:260,sheath:-1,dil:0,syr:0,drug:0,cat:-1,us:0,band:0,air:0,press:0,ooze:0,flow:1,plug:0,j:0,scope:0,ec:-1,rot:0,puff:0,ewire:0,tipk:'L'};
function draw(k,s){if(k==='e')return root(s);const g=GEO[k],o=line(g),x=[];const st=(d,c,w,ex='')=>d&&x.push(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${ex}/>`);
  const dent=s.press*(k==='f'?26:13),sy=g.sk,cx=g.ax-30,ky=(x0)=>sy+dent*Math.exp(-(((x0-cx)/30)**2));
  let sk='M0 '+sy;for(let i=0;i<=W;i+=10)sk+=`L${i} ${ky(i).toFixed(1)}`;x.push(`<path d="${sk}V${H}H0Z" fill="#f6cdb6"/><path d="${sk}" fill="none" stroke="#c98468" stroke-width="5"/>`);
  const nar=s.press*(k==='f'?.75:.5),aw=i=>g.ar*(1-nar*Math.exp(-(((i-cx)/26)**2))),off=i=>dent*.35*Math.exp(-(((i-cx)/30)**2));let up='',dn='';for(let i=0;i<=W;i+=10){up+=`${i?'L':'M'}${i} ${(g.ay-aw(i)+off(i)).toFixed(1)}`;dn=`L${i} ${(g.ay+aw(i)+off(i)).toFixed(1)}`+dn}
  if(k==='f'){x.push(`<rect x="0" y="${g.ay+31}" width="${W}" height="15" fill="#9db7d6" stroke="#5d7ba3"/><text x="${W-6}" y="${g.ay+42}" text-anchor="end" class="t">Vein (medial)</text>`);x.push(`<circle cx="${cx+2}" cy="${H+36}" r="58" fill="#efe6d2" stroke="#b9a67c" stroke-width="2"/><text x="${cx+2}" y="${H-5}" text-anchor="middle" class="t">Femoral head</text>`)}
  else x.push(`<rect x="0" y="${H-52}" width="${W}" height="26" rx="6" fill="#efe6d2" stroke="#b9a67c" stroke-width="2"/><text x="14" y="${H-34}" class="t">Radius</text>`);
  x.push(`<path d="${up}${dn}Z" fill="#d9453f" stroke="#8f1f1c" stroke-width="2.5"/>`);
  if(s.flow)for(let i=0;i<4;i++)x.push(`<path d="M${330-i*88+14} ${g.ay+off(330-i*88)}l-13 0m5-4l-5 4l5 4" stroke="#ffd9d4" stroke-width="2" fill="none" class="fl" style="animation-delay:${i*.12}s"/>`);
  if(s.lido)x.push(`<ellipse cx="${pt(o,o.skin)[0]+4}" cy="${sy+13}" rx="${22*s.lido}" ry="${9*s.lido}" fill="#fff" opacity=".75"/>`);
  if(s.us)x.push(`<g opacity="${s.us}"><rect x="${g.ax-4}" y="${sy-40}" width="46" height="36" rx="7" fill="#4b5a66"/><path d="M${g.ax} ${sy-3}l-14 96h70l-14 -96z" fill="#8fd0ff" opacity=".25"/><text x="${g.ax+50}" y="${sy-20}" class="t">US</text></g>`);
  const hub=(q,c,w,h)=>{const p=pt(o,q);x.push(`<g transform="translate(${p[0]} ${p[1]}) rotate(${q<o.hit-30?g.ang:0})"><rect x="${-w}" y="${-h/2}" width="${w}" height="${h}" rx="3" fill="${c}" stroke="#0005"/></g>`)};
  const slen=k==='f'?198:160;
  if(s.sheath>=0){const t=s.sheath;if(s.dil>.02)st(part(o,t-slen-14,t+22*s.dil),'#2f6fb2',4);st(part(o,t-slen,t),'#f4f1ea',9);st(part(o,t-slen,t),'#5c89b8',9,'stroke-opacity=".55"');hub(t-slen+8,'#6e1b30',16,20)}
  if(s.cat>=0)st(part(o,s.cat-420,s.cat),'#1d7f86',5);
  if(s.needle>=0){st(part(o,s.needle-104,s.needle),'#6f7d88',4.2);st(part(o,s.needle-104,s.needle),'#d7dee3',1.6);hub(s.needle-98,'#2b9a8b',18,13);if(s.flash){const p=pt(o,s.needle-116);for(let i=0;i<3;i++)x.push(`<circle cx="${p[0]-3-i*5}" cy="${p[1]+4+i*9}" r="${4-i*.6}" fill="#c81f1f" class="dr" style="animation-delay:${i*.2}s"/>`)}}
  if(s.wire>=0){st(part(o,s.wire-s.wl,s.wire),'#3a3f44',2.4);if(s.j&&s.wire>o.hit+30){const p=pt(o,s.wire);x.push(`<path d="M${p[0]-1} ${p[1]}q8 0 8 -5t-7 -4" fill="none" stroke="#3a3f44" stroke-width="2.4" stroke-linecap="round"/>`)}}
  if(s.syr){const p=pt(o,(s.needle>=0?s.needle-110:s.sheath-slen-2));x.push(`<g transform="translate(${p[0]} ${p[1]}) rotate(${g.ang})"><rect x="-62" y="-9" width="56" height="18" rx="3" fill="#ffffffd8" stroke="#6b7a85" stroke-width="1.5"/><rect x="${-60+20*(1-s.drug)}" y="-7" width="${20+20*s.drug}" height="14" fill="${s.drug>.5?'#e7b93c':'#d9453f'}" opacity=".75"/><path d="M-62 0h-22m0 -8v16" stroke="#6b7a85" stroke-width="3"/></g>`)}
  if(s.ooze)for(let i=0;i<3;i++)x.push(`<circle cx="${cx-3+i*5}" cy="${sy-6-i*5}" r="${3.6-i*.6}" fill="#c81f1f" class="dr" style="animation-delay:${i*.2}s"/>`);
  if(s.band){const y=sy-3+dent*.4;x.push(`<g opacity="${s.band}"><rect x="${cx-62}" y="${y-20}" width="136" height="12" rx="6" fill="#bfe3f5" stroke="#4d8fb0"/><ellipse cx="${cx+6}" cy="${y+2+s.air*6}" rx="${28+6*s.air}" ry="${7+14*s.air}" fill="#d6f0fb" stroke="#4d8fb0" stroke-width="1.6" opacity=".9"/><rect x="${cx+2}" y="${y-22}" width="8" height="8" fill="#1f9a4d"/></g>`)}
  if(s.press>.02&&!s.band)x.push(`<g opacity="${Math.min(1,s.press*2)}">${[0,1,2].map(i=>`<rect x="${cx-26+i*19}" y="${sy-62+dent-(i===1?0:5)}" width="17" height="60" rx="8" fill="#eebf9f" stroke="#a8694b" stroke-width="1.5"/>`).join('')}</g>`);
  if(s.plug){const p=[g.ax-13,g.ay-g.ar];x.push(`<g opacity="${s.plug}"><rect x="${p[0]-9}" y="${p[1]+3}" width="20" height="4" rx="2" fill="#fff" stroke="#6e1b30"/><circle cx="${p[0]}" cy="${p[1]-6}" r="7" fill="#f0d9a0" stroke="#8a5200"/></g>`)}
  x.push(`<text x="${W-30}" y="${sy-9}" text-anchor="end" class="t">ناحية القلب</text><path d="M${W-24} ${sy-13}h16m-5 -4l5 4l-5 4" fill="none" stroke="#4a3a40" stroke-width="2"/><text x="8" y="${g.ay+4}" class="t w">${k==='f'?'CFA':'Radial'}</text>`);return x.join('')}
/* aortic root, LAO: ascending aorta on the left of the screen, arch runs right, descending aorta by the spine on the right.
   Right sinus and RCA on the left of the screen, left sinus and left main on the right */
const LMP='M246 166q34 -8 52 18t34 44M292 178q24 -12 52 -6',RP='M106 166q-40 -6 -62 14q-24 22 -34 46';
function root(s){const x=[];x.push(`<path d="M310 ${H}V96C310 20 130 6 118 90V150C94 158 94 196 118 208C140 224 168 212 176 196C184 212 214 222 234 206C256 194 254 158 232 150V104C234 78 264 78 266 104V${H}Z" fill="#f3b6b0" stroke="#8f1f1c" stroke-width="3"/><path d="M118 186q28 20 58 0q30 20 56 0" fill="none" stroke="#fff" stroke-width="3"/>`);
  const t=(X,y,a,v)=>`<text x="${X}" y="${y}" text-anchor="${a}" class="t">${v}</text>`,ves=(d,c,o=1)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round" opacity="${o}"/>`;
  let c='';if(s.ec>=0){const q=s.ec,L=s.tipk==='L';let P=[[288,H+60],[288,110],[284,76],[260,48],[215,34],[170,40],[140,64]];
    if(L)P=[...P,[127,108],[128,142],[144,164],[178,172],[216,168],[248,166]];else{const r=s.rot,A=[[136,105],[150,135],[176,158],[226,166]],B=[[140,105],[150,132],[142,156],[104,166]];P=[...P,...A.map((p,i)=>p.map((v,k)=>v+(B[i][k]-v)*r))]}
    const o=poly(smooth(P)),n=o.n*q;if(s.ewire)c+=`<path d="${part(o,0,Math.min(o.n,n+24))}" fill="none" stroke="#3a3f44" stroke-width="2.4"/>`;c+=`<path d="${part(o,0,n)}" fill="none" stroke="#1d7f86" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`}
  x.push(c+ves(LMP,'#d9453f')+ves(RP,'#d9453f'));if(s.puff)x.push(ves(s.tipk==='L'?LMP:RP,'#2b2026',s.puff));
  x.push(t(W-3,150,'end','Left main')+t(6,158,'start','RCA')+t(288,H-5,'middle','Desc Ao')+t(176,H-3,'middle','Aortic valve'));
  if(s.scope)x.push(`<g transform="translate(4 6)"><rect width="112" height="44" rx="6" fill="#111"/><path d="${wave(s.scope)}" fill="none" stroke="#59e07a" stroke-width="2"/><text x="56" y="40" text-anchor="middle" style="fill:#fff;font-size:9px;font-family:system-ui">Ao pressure</text></g>`);return x.join('')}
const smooth=P=>{const r=[];for(let i=0;i<P.length-1;i++){const a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(P.length-1,i+2)];for(let q=0;q<8;q++){const t=q/8;r.push([0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3)))}}r.push(P[P.length-1]);return r};
function wave(k){let d='';for(let i=0;i<=104;i+=2){const t=i/26%1;const v=k===1?(t<.22?Math.sin(t/.22*Math.PI/2):t<.42?1-(t-.22)*1.9:t<.5?.62+(t-.42)*1.1:.7-(t-.5)*1.1):k===2?.25+.1*Math.sin(t*6.28):(t<.2?Math.sin(t/.2*Math.PI/2)*.92:t<.42?.92-(t-.2)*4:.04+(t-.42)*.2);d+=`${i?'L':'M'}${i+4} ${(30-v*24).toFixed(1)}`}return d}
/* ---------- steps ---------- */
let id='rin',n=0,cur={...Z},an=0,busy=false;const done=new Set(store.get('done')||[]);const svg=$('#cv'),M=$('#main');const EMB=new URLSearchParams(location.search).has('embed');
const abs=(k,t)=>{if(k==='e')return t;const o=line(GEO[k]),r={...t};for(const q of['needle','wire','sheath','cat'])if(typeof r[q]==='number'&&r[q]!==-1)r[q]=o.hit+r[q];return r};
const show=()=>{svg.innerHTML=draw(SC[id].k,cur)};
function to(t,cb){const a={...cur},b={...cur,...abs(SC[id].k,t)},t0=performance.now(),o=SC[id].k==='e'?0:line(GEO[SC[id].k]).hit;busy=true;for(const q of['needle','wire','sheath','cat']){if(a[q]===-1&&b[q]!==-1)a[q]=o-190;if(b[q]===-1&&a[q]!==-1)b['_'+q]=1}if(a.ec===-1&&b.ec!==-1)a.ec=0;
  cancelAnimationFrame(an);const st=x=>{const q=Math.min(1,Math.max(0,(x-t0)/1100)),z=q*q*(3-2*q);for(const k in b){if(k[0]==='_')continue;if(typeof b[k]!=='number'||['scope','flow','j','wl','ewire'].includes(k)){cur[k]=b[k];continue}const goal=b['_'+k]?a[k]-230:b[k];cur[k]=a[k]+(goal-a[k])*z}show();if(q<1)an=requestAnimationFrame(st);else{for(const k in b)if(k[0]!=='_')cur[k]=b[k];show();busy=false;cb&&cb()}};an=requestAnimationFrame(st)}
function go(i,at=0){id=SC[i]?i:'rin';n=0;cancelAnimationFrame(an);busy=false;const c=SC[id];cur={...Z,...abs(c.k,c.start||{})};for(let j=0;j<at;j++){Object.assign(cur,abs(c.k,c.steps[j].to));n++}show();document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===id));ui()}
function ui(ok='',bad=''){const c=SC[id],s=c.steps[n],fin=n>=c.steps.length;
  $('#tray').innerHTML=c.tools.map(([k,t])=>`<button data-u="${k}" ${fin?'disabled':''}>${t}</button>`).join('');
  M.innerHTML=`<div class="card"><h2>${c.ar}</h2>${n===0&&!ok&&!bad?`<p>${c.intro}</p>`:''}${ok?`<div class="good">${ok}</div>`:''}${bad?`<div class="hint">${bad}</div>`:''}${fin?`<p><strong>الخلاصة:</strong> ${c.sum}</p><div class="row"><button id="rs">من الأول</button>${EMB?'<button id="bk" class="pri">اقفل وارجع للشرح</button>':''}</div>`:`<h3>الخطوة ${n+1} من ${c.steps.length}: ${s.q}</h3><p class="src">اختار من الأدوات اللي فوق.</p><div class="row"><button id="hp">مش عارف</button><button id="rs">من الأول</button></div>`}</div>
  <div class="card"><h3>الخطوات</h3><ol>${c.steps.map((x,i)=>`<li class="${i===n?'now':''}">${i<n?'✓ '+x.a:i===n?'؟':'…'}</li>`).join('')}</ol></div><p class="src">الرسمة مقطع طولي للشرح، مش بمقاسات حقيقية.</p>`;
  $('#rs').onclick=()=>go(id);$('#bk')&&($('#bk').onclick=shut);$('#hp')&&($('#hp').onclick=()=>pick(s.u,true));document.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>pick(b.dataset.u))}
function pick(u,help){if(busy)return;const c=SC[id],s=c.steps[n];if(!s)return;if(u!==s.u){ui('',(s.no&&s.no[u])||s.bad||'مش دلوقتي. فكّر: إيه اللي ناقص عشان الخطوة دي تنجح؟');return}
  to(s.to,()=>{n++;if(n>=c.steps.length){done.add(id);store.set('done',[...done])}ui(`${help?'الإجابة: ':''}<strong>${s.a}.</strong> ${s.why}`)})}
const shut=()=>parent.postMessage({sim:'close'},location.origin);
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>go(b.dataset.m));
if(EMB){document.body.classList.add('emb');const x=$('header a');x.textContent='✕ اقفل';x.onclick=v=>{v.preventDefault();shut()};addEventListener('keydown',v=>{if(v.key==='Escape')shut()});addEventListener('message',v=>{if(v.origin===location.origin&&v.source===parent&&v.data&&v.data.simOpen)go(v.data.simOpen.sc||'rin')});parent.postMessage({sim:'ready'},location.origin)}
go('rin');window.HANDS={go,pick,SC,get n(){return n},get busy(){return busy},get cur(){return cur}};
