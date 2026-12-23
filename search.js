// Search across topics, explanation blocks and questions. Only study content (content/*.json) is indexed: nothing from the private section.
(()=>{
'use strict';
const MAP={'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ى':'ي','ئ':'ي','ؤ':'و','ة':'ه','₂':'2','²':'2','³':'3','₃':'3','₁':'1','′':"'"};
const DROP=/[\u064B-\u065F\u0670\u0640*=\[\]]/;
// normal form plus, for each kept character, its place in the original text (used for highlighting)
function norm(s,idx){let o='',sp=true;for(let i=0;i<s.length;i++){let c=s[i];if(DROP.test(c))continue;c=MAP[c]||c.toLowerCase();const d='٠١٢٣٤٥٦٧٨٩'.indexOf(c);if(d>=0)c=String(d);if(!/[a-z0-9\u0621-\u064A.\u00b5\u03b1\u03b2]/.test(c)||(c==='.'&&!/\d/.test(s[i+1]||'')))c=' ';if(c===' '&&sp)continue;sp=c===' ';for(const k of c){o+=k;if(idx)idx.push(i)}}return o}
const SYN=[['heart failure','hf','ضعف القلب','فشل القلب','هبوط القلب','قصور القلب'],['atrial fibrillation','af','رجفان اذيني','الرجفان الاذيني','رجفان'],['atrial flutter','flutter','رفرفه'],['pulmonary embolism','pe','جلطه الرئه','جلطه رئويه','الجلطه الرئويه'],['pulmonary hypertension','ارتفاع ضغط الرئه','ضغط الرئه'],['hypertension','ارتفاع الضغط','ضغط الدم'],['myocardial infarction','stemi','mi','جلطه القلب','احتشاء'],['aortic stenosis','ضيق الاورطي','ضيق الصمام الاورطي'],['mitral regurgitation','ارتجاع الميترالي','ارتجاع المترالي'],['aortic regurgitation','ارتجاع الاورطي'],['mitral stenosis','ضيق الميترالي','ضيق المترالي'],['tricuspid','الصمام الثلاثي'],['valve','valvular','صمام','صمامات'],['endocarditis','التهاب الصمام','التهاب بطانه القلب'],['anticoagulation','anticoagulant','oac','سيوله','مضاد تجلط'],['warfarin','vka','وارفارين','ورفارين'],['diuretic','مدر بول','مدر'],['beta blocker','بيتا بلوكر','bisoprolol'],['potassium','بوتاسيوم'],['sodium','صوديوم'],['creatinine','كرياتينين'],['kidney','ckd','renal','كلي','كلوي'],['diabetes','سكر','السكري'],['obesity','سمنه'],['thyroid','الغده الدرقيه','درقيه'],['hyperthyroidism','thyrotoxicosis','زياده نشاط الغده'],['hypothyroidism','خمول الغده','كسل الغده'],['adrenal','الغده الكظريه','كظريه'],['pituitary','الغده النخاميه','نخاميه'],['cushing','كوشينج'],['addison','اديسون'],['calcium','كالسيوم'],['shock','صدمه'],['pregnancy','حمل','حامل'],['iron','حديد'],['anaemia','anemia','انيميا'],['echo','echocardiography','ايكو'],['ecg','رسم القلب','رسم قلب'],['block','بلوك'],['pacemaker','pacing','منظم ضربات','بطاريه'],['recommendation','توصيه','توصيات'],['amyloidosis','amyloid','اميلويد'],['surgery','جراحه'],['guideline','جايدلاين']].map(g=>g.map(x=>norm(x).trim()));
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let IX=null,VOC=null;
const flat=v=>typeof v==='string'?[v]:Array.isArray(v)?v.flatMap(flat):[];
function build(CH,secsOf,ids){
  if(IX)return;IX=[];const add=o=>{o.n=' '+norm(o.x).trim()+' ';IX.push(o)};
  for(const c in CH)for(const tp of CH[c].topics){if(tp.pending)continue;
    add({k:'t',c,tp:tp.id,x:tp.ar+' · '+tp.en});
    for(const s of secsOf(tp))for(const{b,i}of s.b){if(b.t==='idea'||b.t==='links')continue;const x=[b.x,...(b.head?[b.head.join(' · ')]:[]),...(b.rows?b.rows.map(r=>r.join(' ، ')):[]),...flat(b.items&&b.items.map(y=>typeof y==='string'?y:'')),b.cap].filter(Boolean);
      if(b.rows)x.forEach(y=>add({k:'b',c,tp:tp.id,s:s.k,sn:s.n,i,x:y}));else if(x.length)add({k:'b',h:b.t==='h',c,tp:tp.id,s:s.k,sn:s.n,i,x:x.join(' ')})}
    ids(tp).forEach((id,j)=>{const q=tp.questions&&tp.questions[id];if(q)add({k:'q',c,tp:tp.id,q:j+1,x:[q.stem,q.opts[q.a],q.why,q.trap,...(q.rec||[]).map(r=>r.x)].filter(Boolean).join(' · ')})})}
  VOC=new Set;for(const e of IX)for(const w of e.n.split(' '))if(w.length>3&&!/^\d/.test(w))VOC.add(w)
}
const bare=w=>{const m=w.match(/^(?:وال|بال|فال|كال|لل|ال)(.{3,})$/);return m?m[1]:w};
function parse(q){let s=' '+norm(q).trim()+' ';const T=[];
  for(const g of SYN)for(const p of [...g].sort((a,b)=>b.length-a.length)){const hit=[' '+p+' ',' ال'+p+' '].find(h=>s.includes(h));if(hit){s=s.replace(hit,' ');T.push({a:g,w:p});break}}
  for(const w of s.split(' ').filter(Boolean)){if(/^(في|من|علي|ايه|هو|هي|the|of|in|and|for|و|مع|عن)$/.test(w))continue;T.push({a:[bare(w)],w})}return T}
const has=(n,a)=>{if(/^[a-z0-9.]{1,3}$/.test(a)){const k=n.indexOf(' '+a+' ');return k>=0?k+2:0}const k=n.indexOf(' '+a);if(k>=0)return k+2;return a.length>2?n.indexOf(a)+1:0};
function run(T,ph){const R=[];for(const e of IX){let sc=0,ok=true;for(const t of T){let best=0;for(const a of t.a){const p=has(e.n,a);if(p){const v=(a===t.w||a===bare(t.w)?6:4)+(e.n[p-2]===' '?3:0);if(v>best)best=v}}if(!best){ok=false;break}sc+=best}
    if(!ok)continue;if(ph.length>3&&e.n.includes(ph))sc+=12;sc+=e.k==='t'?40:e.h?14:e.k==='b'?4:0;sc-=Math.min(5,e.n.length/300);R.push({e,sc})}return R.sort((a,b)=>b.sc-a.sc)}
function dist(a,b,m){if(Math.abs(a.length-b.length)>m)return 9;let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const c=[i];let lo=i;for(let j=1;j<=b.length;j++){c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1));if(c[j]<lo)lo=c[j]}if(lo>m)return 9;p=c}return p[b.length]}
function find(q){const T=parse(q);if(!T.length)return{r:[],T};let r=run(T,norm(q).trim()),fix=null;
  if(!r.length){let ch=false;const T2=T.map(t=>{if(t.a.length>1||IX.some(e=>e.n.includes(t.a[0])))return t;const w=t.a[0],m=w.length>7?2:1;if(w.length<4)return t;let b=null,bd=9;for(const v of VOC){const d=dist(w,bare(v),m);if(d<bd){bd=d;b=bare(v);if(d===1&&v[0]===w[0])break}}if(bd<=m){ch=true;const s=parse(b)[0];return s?{a:s.a,w:b}:t}return t});if(ch){r=run(T2,'');if(r.length){fix=T2.map(t=>t.w).join(' ');return{r,T:T2,fix}}}
    if(T.length>1){const any=[];for(const t of T)for(const x of run([t],''))any.push(x);const M=new Map;for(const x of any){const o=M.get(x.e);if(o){o.sc+=x.sc+10}else M.set(x.e,{...x})}r=[...M.values()].sort((a,b)=>b.sc-a.sc);return{r,T,part:true}}}
  return{r,T,fix}}
function snip(x,T,len=150){x=x.replace(/\*\*|==|\[\[|\]\]/g,'');const idx=[],n=norm(x,idx),hits=[];for(const t of T)for(const a of t.a){let p=-1,g=0;const sh=/^[a-z0-9.]{1,3}$/.test(a);while((p=n.indexOf(a,p+1))>=0&&g++<20){if(sh&&(/[a-z0-9]/.test(n[p-1]||' ')||/[a-z0-9]/.test(n[p+a.length]||' ')))continue;hits.push([idx[p],idx[p+a.length-1]+1])}}
  hits.sort((a,b)=>a[0]-b[0]);let s=0,e=x.length;if(x.length>len){const f=hits.length?hits[0][0]:0;s=Math.max(0,f-45);if(s)s=x.indexOf(' ',s)+1;e=Math.min(x.length,s+len);if(e<x.length){const k=x.lastIndexOf(' ',e);if(k>s+40)e=k}}
  let o=s?'… ':'',k=s;for(const[a,b]of hits){if(a<k||b>e)continue;o+=x.slice(k,a)+'\u0001'+x.slice(a,b)+'\u0002';k=b}o+=x.slice(k,e)+(e<x.length?' …':'');return o}
window.FIND={build,find,snip,size:()=>IX?IX.length:0};
})();
