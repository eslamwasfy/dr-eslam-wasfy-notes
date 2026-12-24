import * as T from '../../echo/sim/three.min.js';
import {OrbitControls} from '../../echo/sim/orbit.js';
import {BASE,LEFT,RIGHT,CASES} from './lessons.js?v=1';
const $=s=>document.querySelector(s),rad=Math.PI/180;
const gz=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
/* a: LAO +, RAO -.  b: cranial +, caudal -.  Millimetres: x patient left, y posterior, z head. */
export const S={a:0,b:0,side:'L',sel:'',zoom:1};
const LIM={a:[-60,95],b:[-42,42]},ISO={L:[48,-128,1232],R:[28,-134,1226]};
const COL={'LM':'#ffd84a','LAD prox':'#ff5a4d','LAD mid':'#ff8a3c','LAD distal':'#ffb36b','D1':'#ff7fc0','D2':'#d98cff','LCx prox':'#39b6ff','LCx distal':'#7ad3ff','OM':'#3fe0c0','RCA prox':'#6fd35a','RCA mid':'#b4e04a','RCA distal':'#33b98a','PDA':'#ffd84a','PL':'#39b6ff','AM':'#ff9a5a'};
const SHORT={'LAD prox':'LAD','LAD mid':'','LAD distal':'LAD','LCx prox':'LCx','LCx distal':'LCx','RCA prox':'RCA','RCA mid':'','RCA distal':'RCA'};
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2],sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]],cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],len=p=>Math.hypot(...p);
function basis(a,b){a*=rad;b*=rad;const d=[Math.sin(a)*Math.cos(b),-Math.cos(a)*Math.cos(b),Math.sin(b)],r=[Math.cos(a),Math.sin(a),0];return{d,r,u:cross(d,r)}}
let H,SEG,tree={L:[],R:[]};const G={},SOD=750;
function unpack(buf){const n=new DataView(buf).getUint32(0,true);H=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));SEG=H.seg;tree.L=H.names.slice(0,9);tree.R=H.names.slice(9);
  for(const m of H.m){let o=4+n+m.o;const q=new Uint16Array(buf,o,m.v*3),p=new Float32Array(m.v*3);for(let i=0;i<p.length;i++)p[i]=q[i]*H.sc+H.lo[i%3];o+=m.v*6;const t=new Uint16Array(buf,o,m.t*3);o+=m.t*6;G[m.n]={p,t,g:m.tag?new Uint8Array(buf,o,m.v):null}}}
/* distance of every point from the ostium, for the contrast run */
const PAR={'LM':0,'LAD prox':['LM',1],'LAD mid':['LAD prox',1],'LAD distal':['LAD mid',1],'D1':['LAD prox',1],'D2':['LAD mid',.4],'LCx prox':['LM',1],'LCx distal':['LCx prox',1],'OM':['LCx prox',1],'RCA prox':0,'RCA mid':['RCA prox',1],'RCA distal':['RCA mid',1],'PDA':['RCA distal',1],'PL':['RCA distal',1],'AM':['RCA mid',1]};
const start=k=>{const p=PAR[k];return p?start(p[0])+SEG[p[0]].len*p[1]:0};
/* ---------- how well is a segment seen from this angle ---------- */
function near2(k,a,b,lim){const{r,u}=basis(a,b),P=SEG[k].p,R=SEG[k].r,q=P.map(p=>[dot(p,r),dot(p,u)]);let L=0,l=0,ov=0,n=0;
  for(let i=0;i<P.length;i++){if(lim&&Math.abs(i-lim[0])>lim[1])continue;n++;if(i&&(!lim||Math.abs(i-1-lim[0])<=lim[1])){L+=len(sub(P[i],P[i-1]));l+=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1])}
    let hit=false;for(const j of tree[S.side]){if(j===k)continue;const s=SEG[j];for(let m=0;m<s.p.length&&!hit;m++){const dx=dot(s.p[m],r)-q[i][0],dy=dot(s.p[m],u)-q[i][1],w=R[i]+s.r[m]+.6;if(dx*dx+dy*dy<w*w&&len(sub(P[i],s.p[m]))>7)hit=true}if(hit)break}if(hit)ov++}
  return{fs:L?l/L:1,ov:ov/n}}
const grade=q=>{const s=Math.max(0,(q.fs-.4)/.6)*(1-q.ov*.85);return s};
const word=q=>q.ov>.4?['متغطي بفرع تاني','bad']:q.fs<.65?['قصير، جاي عليك','bad']:q.ov>.15||q.fs<.82?['مقبول','mid']:['مفرود وواضح','ok'];
/* ---------- picture ---------- */
const xr=$('#xr'),W=512;let R,rt,rv,scB,scV,quad,uni,mats=[],color=false,names=true,secret=false,bones=true;
const VS=`uniform vec3 src,D,RR,UU;uniform float f;uniform vec3 lc,le;uniform float lt,ls,lw,ecc;attribute vec3 cl;attribute float at,tg;attribute vec3 ink;varying vec3 vR;varying float vA;varying vec3 vC;
void main(){vec3 p=position;
#ifdef VES
 if(ls>0.&&abs(tg-lt)<.5){float w=exp(-pow(distance(cl,lc)/lw,2.))*ls;vec3 v=p-cl;p=ecc>.5?p-le*dot(v,le)*w:cl+v*(1.-w);}vA=at;vC=ink;
#endif
 vec3 q=p-src;vR=q;gl_Position=vec4(dot(q,RR)*f,dot(q,UU)*f,0.,dot(q,D));}`;
const FS=`precision highp float;uniform float mu,flip,front,tail;uniform vec3 src,iso;varying vec3 vR;varying float vA;varying vec3 vC;
void main(){float t=dot(vR-(iso-src),normalize(vR));if(gl_FrontFacing)t=-t;t*=flip*mu;
#ifdef VES
 float c=(1.-smoothstep(front-14.,front,vA))*(1.-.93*(1.-smoothstep(tail-40.,tail,vA)));t*=c;gl_FragColor=vec4(vC*t,t);
#else
 gl_FragColor=vec4(t);
#endif
}`;
uni={src:{value:new T.Vector3},iso:{value:new T.Vector3},D:{value:new T.Vector3},RR:{value:new T.Vector3},UU:{value:new T.Vector3},f:{value:1},front:{value:1e4},tail:{value:-1e4},lc:{value:new T.Vector3},le:{value:new T.Vector3},lt:{value:-1},ls:{value:0},lw:{value:4},ecc:{value:0},flip:{value:-1}};
const xm=(mu,ves)=>new T.ShaderMaterial({uniforms:{...uni,mu:{value:mu}},vertexShader:VS,fragmentShader:FS,defines:ves?{VES:1}:{},side:T.DoubleSide,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor});
const geo=g=>{const b=new T.BufferGeometry;b.setAttribute('position',new T.BufferAttribute(g.p,3));b.setIndex(new T.BufferAttribute(g.t,1));return b};
function vesGeo(s){const g=G['VES_'+s],b=geo(g),n=g.p.length/3,cl=new Float32Array(n*3),at=new Float32Array(n),tg=new Float32Array(n),ink=new Float32Array(n*3),c={};
  for(const k of tree[s]){const x=new T.Color(COL[k]);c[H.names.indexOf(k)]=[x.r,x.g,x.b]}
  for(let i=0;i<n;i++){const k=H.names[g.g[i]],P=SEG[k].p;let bd=1e9,bi=0;for(let j=0;j<P.length;j++){const dx=P[j][0]-g.p[i*3],dy=P[j][1]-g.p[i*3+1],dz=P[j][2]-g.p[i*3+2],d=dx*dx+dy*dy+dz*dz;if(d<bd){bd=d;bi=j}}
    cl.set(P[bi],i*3);at[i]=start(k)+SEG[k].len*bi/(P.length-1)+Math.max(0,Math.sqrt(bd)-3);tg[i]=g.g[i];ink.set(c[g.g[i]],i*3)}
  b.setAttribute('cl',new T.BufferAttribute(cl,3));b.setAttribute('at',new T.BufferAttribute(at,1));b.setAttribute('tg',new T.BufferAttribute(tg,1));b.setAttribute('ink',new T.BufferAttribute(ink,3));return b}
function cathPath(s){const o=SEG[s==='L'?'LM':'RCA prox'].p[0],A=H.ao,pts=[];let top=0;A.forEach((p,i)=>{if(p[2]>A[top][2])top=i});
  A.forEach((p,i)=>{if(i%4===0&&(i<=top||p[2]>o[2]+34))pts.push(new T.Vector3(...p))});const v=(x,y,z)=>new T.Vector3(x,y,z),e=pts.pop();
  if(s==='L')pts.push(v(e.x-5,e.y+1,o[2]+30),v(o[0]-17,o[1]+3,o[2]+8),v(o[0]-11,o[1]+1,o[2]-3),v(o[0]-1,o[1],o[2]+.5));else pts.push(v(e.x+4,e.y+3,o[2]+30),v(o[0]+8,o[1]+7,o[2]+10),v(o[0]+5,o[1]+5,o[2]+2),v(...o));
  return new T.CatmullRomCurve3(pts,false,'centripetal')}
const vs={},cat={};
function initX(){R=new T.WebGLRenderer({canvas:xr,antialias:false,preserveDrawingBuffer:true});R.setSize(W,W,false);R.autoClear=false;const gl=R.getContext();gl.getExtension('EXT_color_buffer_float');const full=gl.getExtension('EXT_float_blend')&&gl.getExtension('OES_texture_float_linear');if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))throw Error('float');
  const o={type:full?T.FloatType:T.HalfFloatType,format:T.RGBAFormat,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,colorSpace:T.NoColorSpace};rt=new T.WebGLRenderTarget(W,W,o);rv=new T.WebGLRenderTarget(W*2,W*2,o);
  scB=new T.Scene;scV=new T.Scene;const add=(sc,g,m)=>{const x=new T.Mesh(g,m);x.frustumCulled=false;sc.add(x);return x};
  const MU={SPINE:.018,RIBS:.017,STERN:.014,LIVER:.0075,STO:.006,HEART:.0055,AO:.0035};for(const k in MU){const x=add(scB,geo(G[k]),xm(MU[k]));x.name=k}
  for(const s of['L','R']){vs[s]=add(scV,vesGeo(s),xm(.46,true));cat[s]=add(scB,new T.TubeGeometry(cathPath(s),260,1,8),xm(.24));cat[s].name='CATH'}
  quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{B:{value:rt.texture},V:{value:rv.texture},col:{value:0},px:{value:1/W/2}},depthTest:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`precision highp float;uniform sampler2D B,V;uniform float col,px;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   vec4 v(vec2 p){return (texture2D(V,p+vec2(px,px)*.5)+texture2D(V,p+vec2(-px,px)*.5)+texture2D(V,p+vec2(px,-px)*.5)+texture2D(V,p-vec2(px,px)*.5))*.25;}
   void main(){float b=max(texture2D(B,u).r,0.);vec4 c=v(u);float a=max(c.a,0.);float bg=.93*exp(-b);vec2 q=u-.5;bg*=1.-.35*dot(q,q)*2.;bg+=(h(floor(u*512.))-.5)*.035;
   vec3 g=vec3(bg*exp(-a));if(col>.5){vec3 k=a>.01?clamp(c.rgb/c.a,0.,1.):vec3(0.);float w=1.-exp(-a*1.5);g=mix(vec3(bg),k*(.62+.38*exp(-a*.4)),w);}gl_FragColor=vec4(g,1.);}`}));quad.frustumCulled=false}
const FOV=()=>158/S.zoom;let secretSide='';
const cam0=new T.Camera;
function proj(p){const{d,r,u}=basis(S.a,S.b),iso=ISO[S.side],q=sub(p,iso),z=dot(q,d)+SOD,k=SOD/z/(FOV()/2);return[.5+dot(q,r)*k/2,.5-dot(q,u)*k/2]}
function paint(){if(!R)return;const{d,r,u}=basis(S.a,S.b),iso=ISO[S.side];uni.iso.value.set(...iso);uni.src.value.set(iso[0]-d[0]*SOD,iso[1]-d[1]*SOD,iso[2]-d[2]*SOD);uni.D.value.set(...d);uni.RR.value.set(...r);uni.UU.value.set(...u);uni.f.value=SOD/(FOV()/2);
  for(const s of['L','R']){vs[s].visible=cat[s].visible=s===S.side}scB.children.forEach(x=>{if(x.name!=='CATH')x.visible=bones});
  R.setClearColor(0,0);R.setRenderTarget(rt);R.clear();R.render(scB,cam0);R.setRenderTarget(rv);R.clear();R.render(scV,cam0);R.setRenderTarget(null);quad.material.uniforms.col.value=color?1:0;R.render(quad,cam0);labels()}
const ov=$('#ov'),go2=ov.getContext('2d');
function labels(){const X=ov.width,c=go2;c.clearRect(0,0,X,X);if(secret&&!secretMark)return;c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
  if(S.sel&&SEG[S.sel]&&(!secret||secretMark)){c.strokeStyle='#fff';c.lineWidth=2;c.setLineDash([7,6]);const P=SEG[S.sel].p,{r,u}=basis(S.a,S.b);for(const sg of[-1,1]){c.beginPath();P.forEach((p,i)=>{const q=proj(p),n=proj(P[Math.min(P.length-1,i+1)]),m=proj(P[Math.max(0,i-1)]),dx=n[0]-m[0],dy=n[1]-m[1],l=Math.hypot(dx,dy)||1,w=13*sg;const x=q[0]*X-dy/l*w,y=q[1]*X+dx/l*w;i?c.lineTo(x,y):c.moveTo(x,y)});c.stroke()}c.setLineDash([])}
  if(mark){const q=proj(mark);c.strokeStyle='#ffd84a';c.lineWidth=4;c.beginPath();c.arc(q[0]*X,q[1]*X,26,0,7);c.stroke()}
  if(!names||secret)return;const put=[];c.font='700 23px system-ui';for(const k of tree[S.side]){const t=k in SHORT?(k==='LAD prox'||k==='LCx distal'?'':SHORT[k]):k;if(!t||k==='LAD distal'&&0)continue;const P=SEG[k].p,i=Math.round((P.length-1)*(k==='LM'?.5:k==='LAD distal'?.35:k==='LCx prox'?.55:k==='RCA prox'?.7:k==='RCA distal'?.6:.8)),q=proj(P[i]);let x=q[0]*X+30,y=q[1]*X-14,w=c.measureText(t).width/2+5;x=Math.max(w,Math.min(X-w,x));y=Math.max(40,Math.min(X-60,y));for(let g=0;g<6&&put.some(o=>Math.abs(o[0]-x)<o[2]+w&&Math.abs(o[1]-y)<25);g++)y+=26;put.push([x,y,w]);
    c.strokeStyle='#000c';c.lineWidth=1.5;c.beginPath();c.moveTo(q[0]*X,q[1]*X);c.lineTo(x,y);c.stroke();c.lineWidth=5;c.strokeStyle='#000d';c.strokeText(t,x,y);c.fillStyle=COL[k];c.fillText(t,x,y)}
  c.font='700 20px system-ui';for(const[p,t]of marks()){const q=proj(p);if(q[0]<.04||q[0]>.96||q[1]<.08||q[1]>.88)continue;c.lineWidth=5;c.strokeStyle='#000c';c.strokeText(t,q[0]*X,q[1]*X);c.fillStyle='#fff';c.fillText(t,q[0]*X,q[1]*X)}}
const marks=()=>showBone?[[[0,-45,1232],'Spine']]:[];let showBone=false,mark=null,secretMark=false;
/* ---------- room ---------- */
const box=$('#p3');let R3,sc,cam,orb,arm,tint={},camMode='foot',goal=null;
function init3(){R3=new T.WebGLRenderer({antialias:true,alpha:true});R3.setPixelRatio(Math.min(2,devicePixelRatio));box.prepend(R3.domElement);sc=new T.Scene;sc.add(new T.HemisphereLight(0xffffff,0xb9a99a,2.4));const l=new T.DirectionalLight(0xffffff,1.6);l.position.set(-300,-700,500);sc.add(l);
  const M=(k,c,o,x={})=>{const g=geo(G[k]);g.computeVertexNormals();const m=new T.Mesh(g,new T.MeshStandardMaterial({color:c,transparent:o<1,opacity:o,depthWrite:o>=1,roughness:.75,side:T.DoubleSide,...x}));sc.add(m);return m};
  M('SPINE','#cdbfa6',1);M('RIBS','#d8cdbb',.4);tint.skin=M('SKIN','#c98f78',.17,{side:T.FrontSide});tint.heart=M('HEART','#c4545c',.2);
  for(const s of['L','R']){const g=vs[s]?vs[s].geometry.clone():vesGeo(s);g.computeVertexNormals();g.setAttribute('color',g.getAttribute('ink'));tint[s]=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.5}));sc.add(tint[s])}
  const bed=new T.Mesh(new T.BoxGeometry(420,14,1000),new T.MeshStandardMaterial({color:'#8fa3ad',transparent:true,opacity:.55,depthWrite:false}));bed.position.set(0,46,1150);sc.add(bed);tint.bed=bed;
  arm=new T.Group;const g=new T.MeshStandardMaterial({color:'#e8e4de',roughness:.45}),dk=new T.MeshStandardMaterial({color:'#6e1b30',roughness:.5}),gold=new T.MeshStandardMaterial({color:'#d39a2d',roughness:.5});
  const det=new T.Mesh(new T.BoxGeometry(190,46,190),dk);det.position.y=265;const src=new T.Mesh(new T.CylinderGeometry(52,70,100,24),gold);src.position.y=-345;
  const arc=new T.Mesh(new T.TorusGeometry(330,19,12,50,Math.PI),g);arc.rotation.y=Math.PI/2;arc.rotation.order='YXZ';arc.position.y=-20;const ag=new T.Group;arc.rotation.set(0,0,0);arc.rotation.z=-Math.PI/2;ag.add(arc);ag.rotation.y=-Math.PI/2;arm.add(ag);
  const beam=new T.Mesh(new T.ConeGeometry(105,540,4,1,true),new T.MeshBasicMaterial({color:'#ffcf5a',transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide}));beam.rotation.x=Math.PI;beam.rotation.y=Math.PI/4;beam.position.y=-25;const bg=new T.Group;bg.add(beam);arm.add(det,src,bg);sc.add(arm);
  cam=new T.PerspectiveCamera(32,1,10,6000);orb=new OrbitControls(cam,R3.domElement);orb.enablePan=false;cam.up.set(0,-1,0);const g0=goalOf('foot');cam.position.copy(g0.p);orb.target.copy(g0.t);mkOrb();new ResizeObserver(size).observe(box);size()}
function size(){const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;R3.setSize(w,h,false);R3.domElement.style.width='100%';cam.aspect=w/h;cam.updateProjectionMatrix();draw3()}
let dq=0;const draw3=()=>{if(R3&&!dq)dq=requestAnimationFrame(()=>{dq=0;R3.render(sc,cam)})};
function mkOrb(){const t=orb.target.clone();orb.dispose();orb=new OrbitControls(cam,R3.domElement);orb.target.copy(t);orb.update();orb.enablePan=false;orb.minDistance=300;orb.maxDistance=2600;orb.addEventListener('start',()=>{goal=null;camMode='';chips()});orb.addEventListener('change',draw3)}
function goalOf(m){const i=new T.Vector3(...ISO[S.side]),V=(x,y,z)=>new T.Vector3(x,y,z);if(m==='det'){const{d,u}=basis(S.a,S.b);return{p:i.clone().add(V(...d).multiplyScalar(420)),t:i,u:V(...u)}}
  if(m==='foot')return{p:V(-560,-820,180),t:V(0,-60,1230),u:V(0,-1,0)};if(m==='side')return{p:V(-1500,-260,1230),t:V(0,-60,1230),u:V(0,-1,0)};return{p:V(0,-250,-250),t:V(0,-60,1230),u:V(0,-1,0)}}
function chips(){document.querySelectorAll('[data-c]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===camMode))}
let gt=0;function goCam(m){if(!R3)return;camMode=m;chips();goal=goalOf(m);const p0=cam.position.clone(),u0=cam.up.clone(),t0=orb.target.clone(),b=performance.now();cancelAnimationFrame(gt);place();
  const step=now=>{if(!goal)return mkOrb();goal=goalOf(m);const q=Math.min(1,Math.max(0,(now-b)/800)),e=q*q*(3-2*q);cam.position.lerpVectors(p0,goal.p,e);orb.target.lerpVectors(t0,goal.t,e);cam.up.lerpVectors(u0,goal.u,e).normalize();cam.lookAt(orb.target);draw3();if(q<1)gt=requestAnimationFrame(step);else{goal=null;mkOrb()}};gt=requestAnimationFrame(step)}
function place(){if(!R3)return;const{d,r,u}=basis(S.a,S.b),m=new T.Matrix4().makeBasis(new T.Vector3(...r),new T.Vector3(...d),new T.Vector3(...cross(r,d)));arm.quaternion.setFromRotationMatrix(m);arm.position.set(...ISO[S.side]);tint.L.visible=S.side==='L';tint.R.visible=S.side==='R';
  arm.visible=camMode!=='det';tint.skin.visible=tint.bed.visible=camMode!=='det';if(camMode==='det'&&!goal){const g=goalOf('det');cam.position.copy(g.p);cam.up.copy(g.u);orb.target.copy(g.t);cam.lookAt(g.t)}draw3()}
/* ---------- angle pad with the heat map ---------- */
const pad=$('#pad'),gp=pad.getContext('2d'),heat={};const PX=a=>(a-LIM.a[0])/(LIM.a[1]-LIM.a[0]),PY=b=>1-(b-LIM.b[0])/(LIM.b[1]-LIM.b[0]);
function heatOf(k){if(heat[k])return heat[k];const n=32,m=22,c=document.createElement('canvas');c.width=n;c.height=m;const g=c.getContext('2d'),im=g.createImageData(n,m);let best=[-1];for(let y=0;y<m;y++)for(let x=0;x<n;x++){const a=LIM.a[0]+(x+.5)/n*(LIM.a[1]-LIM.a[0]),b=LIM.b[1]-(y+.5)/m*(LIM.b[1]-LIM.b[0]),s=grade(near2(k,a,b)),i=(y*n+x)*4;if(s>best[0])best=[s,a,b];const c1=[176,58,52],c2=[236,190,80],c3=[58,150,96],t=s<.55?s/.55:(s-.55)/.45,p=s<.55?c1:c2,q=s<.55?c2:c3;for(let j=0;j<3;j++)im.data[i+j]=p[j]+(q[j]-p[j])*Math.min(1,t);im.data[i+3]=255}
  g.putImageData(im,0,0);return heat[k]={c,best}}
function drawPad(){const w=pad.width,h=pad.height,c=gp;c.fillStyle='#fffdfa';c.fillRect(0,0,w,h);if(S.sel&&!secret){c.imageSmoothingEnabled=true;c.globalAlpha=.8;c.drawImage(heatOf(S.sel).c,0,0,w,h);c.globalAlpha=1}
  c.strokeStyle='#6e1b3055';c.lineWidth=2;for(const a of[-30,0,45,90]){c.beginPath();c.moveTo(PX(a)*w,0);c.lineTo(PX(a)*w,h);c.stroke()}for(const b of[-30,0,30]){c.beginPath();c.moveTo(0,PY(b)*h);c.lineTo(w,PY(b)*h);c.stroke()}
  c.fillStyle='#2d2226';c.font='700 22px system-ui';c.textAlign='left';c.fillText('RAO',6,PY(0)*h-7);c.textAlign='right';c.fillText('LAO',w-6,PY(0)*h-7);c.textAlign='center';c.fillText('CRA',PX(18)*w,22);c.fillText('CAU',PX(18)*w,h-8);
  if(!secret){c.beginPath();c.arc(PX(S.a)*w,PY(S.b)*h,13,0,7);c.fillStyle='#6e1b30';c.fill();c.strokeStyle='#fff';c.lineWidth=4;c.stroke()}}
const mv=e=>{const q=pad.getBoundingClientRect();stop();let a=LIM.a[0]+(e.clientX-q.left)/q.width*(LIM.a[1]-LIM.a[0]),b=LIM.b[1]-(e.clientY-q.top)/q.height*(LIM.b[1]-LIM.b[0]);if(Math.abs(a)<2.5)a=0;if(Math.abs(b)<2.5)b=0;setA(a,b)};
pad.addEventListener('pointerdown',e=>{if(locked)return;pad.setPointerCapture(e.pointerId);mv(e)});pad.addEventListener('pointermove',e=>{if(!locked&&pad.hasPointerCapture(e.pointerId))mv(e)});
let locked=false;const clamp=(v,l)=>Math.max(l[0],Math.min(l[1],v));
function setA(a,b){S.a=clamp(a,LIM.a);S.b=clamp(b,LIM.b);req()}
let rq=0;const req=()=>{if(!rq)rq=requestAnimationFrame(()=>{rq=0;render()})};
const nameA=(a,b)=>{a=Math.round(a);b=Math.round(b);const x=a>0?'LAO '+a:a<0?'RAO '+-a:'',y=b>0?'CRA '+b:b<0?'CAU '+-b:'';return(x||y)?(x||'AP')+(y?' · '+y:''):'AP'};
function render(){paint();place();drawPad();$('#ang').textContent=secret?'؟':nameA(S.a,S.b);$('#va').textContent=secret?'؟':S.a>.5?'LAO '+Math.round(S.a):S.a<-.5?'RAO '+Math.round(-S.a):'0';$('#vb').textContent=secret?'؟':S.b>.5?'CRA '+Math.round(S.b):S.b<-.5?'CAU '+Math.round(-S.b):'0';meter();onMove()}
/* ---------- meter ---------- */
function meter(){const m=$('#meter');if(!m)return;m.innerHTML=tree[S.side].map(k=>{const q=near2(k,S.a,S.b),w=word(q);return`<button data-seg="${k}" aria-pressed="${S.sel===k}"><i style="background:${COL[k]}"></i><bdi>${k}</bdi><span class="bar"><u class="${w[1]}" style="width:${Math.round(q.fs*100)}%"></u></span><em class="${w[1]}">${w[0]}</em></button>`}).join('')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-seg]');if(b){S.sel=S.sel===b.dataset.seg?'':b.dataset.seg;render()}});
const meterCard=()=>`<div class="card"><h3>كل جزء باين قد إيه من هنا؟</h3><p class="src">الشريط = الطول الباين من الطول الحقيقي. دوس على جزء، ولوحة الزوايا فوق هتتلوّن: الأخضر أحسن زوايا ليه، والأحمر أوحش.</p><div class="mt" id="meter"></div></div>`;
/* ---------- contrast run ---------- */
let inj=0;function inject(){cancelAnimationFrame(inj);const t0=performance.now(),mx=S.side==='L'?200:290;const st=n=>{const t=(n-t0)/1000;uni.front.value=t*mx/1.5;uni.tail.value=t>2.4?(t-2.4)*mx/1.7:-1e4;if(t>4.8){uni.front.value=1e4;uni.tail.value=-1e4;paint();return}paint();inj=requestAnimationFrame(st)};inj=requestAnimationFrame(st)}
/* ---------- controls ---------- */
$('#ctl').innerHTML=[['a','C-arm يمين وشمال','va','LAO','RAO'],['b','ناحية الراس والرجل','vb','CRA','CAU']].map(([k,n,v,p,q])=>`<div class="k"><button data-k="${k}" data-s="-1">${q}</button><div>${n}<b id="${v}"></b></div><button data-k="${k}" data-s="1">${p}</button></div>`).join('');
document.querySelectorAll('.k button').forEach(b=>{let h,n;const k=b.dataset.k,s=+b.dataset.s,step=()=>{n++;setA(S.a+(k==='a'?s*(n<8?1:2):0),S.b+(k==='b'?s*(n<8?1:2):0));h=setTimeout(step,n===1?260:45)},end=()=>{clearTimeout(h)};b.addEventListener('pointerdown',e=>{e.preventDefault();if(locked)return;stop();n=0;step()});for(const x of['pointerup','pointerleave','pointercancel'])b.addEventListener(x,end);b.addEventListener('contextmenu',e=>e.preventDefault());b.addEventListener('keydown',e=>{if(!locked&&(e.key==='Enter'||e.key===' ')){e.preventDefault();setA(S.a+(k==='a'?s*5:0),S.b+(k==='b'?s*5:0))}})});
const tog=(id,f)=>$(id).onclick=e=>{e.currentTarget.setAttribute('aria-pressed',f());render()};tog('#bCol',()=>color=!color);tog('#bLab',()=>names=!names);$('#bInj').onclick=inject;$('#bBig').onclick=e=>{const x=document.body.classList.toggle('big');e.currentTarget.textContent=x?'صغّر':'كبّر'};
document.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>goCam(b.dataset.c));
const side=s=>{if(S.side!==s){S.side=s;S.sel=''}document.querySelectorAll('[data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===s))};document.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{if(locked)return;if(mode!=='base'&&mode!=='free')go(b.dataset.t==='L'?'left':'right');else{side(b.dataset.t);render()}});
let an=0;const stop=()=>{cancelAnimationFrame(an);an=0};
function fly(a,b,done){stop();const a0=S.a,b0=S.b,t0=performance.now(),D=500+Math.hypot(a-a0,b-b0)*22;const st=n=>{const q=Math.min(1,Math.max(0,(n-t0)/D)),e=q*q*(3-2*q);S.a=a0+(a-a0)*e;S.b=b0+(b-b0)*e;if(q>=1)an=0;render();if(q<1)an=requestAnimationFrame(st);else done&&done()};an=requestAnimationFrame(st)}
/* ---------- narrowings ---------- */
let LES=null;function lesion(l){LES=l;mark=null;if(!l){uni.ls.value=0;return}const s=SEG[l.seg],i=Math.round((s.p.length-1)*l.at),p=s.p[i],t=sub(s.p[Math.min(s.p.length-1,i+2)],s.p[Math.max(0,i-2)]);uni.lc.value.set(...p);uni.lt.value=H.names.indexOf(l.seg);uni.ls.value=l.sev;uni.lw.value=l.w||5.5;uni.ecc.value=l.ecc?1:0;LES.i=i;LES.p=p;
  if(l.ecc){const{d}=basis(...l.ecc),n=len(t),k=t.map(x=>x/n),m=dot(d,k);let e=d.map((x,j)=>x-k[j]*m);const q=len(e);e=e.map(x=>x/q);LES.e=e;uni.le.value.set(...e)}}
function seen(){const q=near2(LES.seg,S.a,S.b,[LES.i,5]);if(q.ov>.12)return[false,'فرع تاني راكب عليه. غيّر الزاوية.'];if(q.fs<.72)return[false,'الجزء ده جاي عليك فقصير. افرده.'];if(LES.e){const d=Math.abs(dot(basis(S.a,S.b).d,LES.e));if(d>.62)return[false,'باين، بس من الناحية العريضة. بص عليه من زاوية تانية بعيدة.']}return[true,'']}
/* ---------- pages ---------- */
let mode='base',idx=0,onMove=()=>{};const M=$('#main'),store={get:k=>{try{return JSON.parse(localStorage.getItem('carm-'+k))}catch{return null}},set:(k,v)=>{try{localStorage.setItem('carm-'+k,JSON.stringify(v))}catch{}}};
const done=new Set(store.get('done')||[]),tick=k=>{done.add(k);store.set('done',[...done])};let DR={};const EMB=new URLSearchParams(location.search).has('embed');
const LST={base:BASE,left:LEFT,right:RIGHT,cases:CASES};
function reset(){stop();cancelAnimationFrame(inj);uni.front.value=1e4;uni.tail.value=-1e4;secret=secretMark=false;locked=false;showBone=false;mark=null;S.sel='';S.zoom=1;lesion(null);onMove=()=>{};box.classList.remove('hid');document.querySelector('.lab').classList.remove('lock')}
function go(m,i=0){reset();mode=m;idx=i;document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));if(m!=='free'&&m!=='quiz')store.set('at',[m,i]);({base,left:()=>tour('left',LEFT),right:()=>tour('right',RIGHT),cases,quiz,free})[m]()}
const nx=(m,L)=>{const o=Object.keys(LST),n=o[o.indexOf(m)+1];return`<div class="row">${idx?'<button data-go="'+(idx-1)+'">اللي قبله</button>':''}${idx<L.length-1?'<button class="pri" data-go="'+(idx+1)+'">اللي بعده</button>':`<button class="pri" data-m2="${n||'quiz'}">${{left:'يلا على الشمال',right:'يلا على الـ RCA',cases:'يلا على الحالات'}[n]||'اختبرني'}</button>`}</div>`};
const list=(L,t)=>`<div class="card"><h3>${t}</h3><div class="list">${L.map((x,i)=>`<button data-go="${i}" class="${done.has(x.id)?'done':''}"><i>${i+1}</i><span>${x.ar}${x.en?` <bdi>${x.en}</bdi>`:''}</span></button>`).join('')}</div></div>`;
const wire=()=>{M.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{go(mode,+b.dataset.go);scrollTo({top:0,behavior:'smooth'})});M.querySelectorAll('[data-m2]').forEach(b=>b.onclick=()=>{go(b.dataset.m2);scrollTo({top:0,behavior:'smooth'})});meter()};
const src='<p class="src">المجسم: شرايين وعضم إنسان واحد من <a href="https://lifesciencedb.jp/bp3d/" target="_blank" rel="noopener"><bdi>BodyParts3D, © DBCLS, CC BY-SA 2.1 JP</bdi></a>، والأشعة محسوبة منه. مكان الفروع بيختلف من مريض لمريض، فالزاوية نقطة بداية وبعدها ظبّط على الصورة.</p>';
function base(){const b=BASE[idx];side(b.side||'L');S.a=b.at[0];S.b=b.at[1];S.sel=b.sel||'';showBone=!!b.bone;render();if(b.cam)goCam(b.cam);let n=0;
  const draw=()=>{M.innerHTML=`<div class="card"><h2>${idx+1}. ${b.ar}</h2>${b.txt}<h3>جرّب دلوقتي</h3><ol>${b.do.map((d,i)=>`<li class="${i===n?'now':''}">${i<n?'✓ ':''}${d.t}</li>`).join('')}</ol>${n?`<div class="good">${b.do[n-1].ok}</div>`:''}${n>=b.do.length?`<p><strong>الخلاصة:</strong> ${b.sum}</p>`:''}${nx('base',BASE)}</div>${b.meter?meterCard():''}${list(BASE,'كل التجارب')}${src}`;wire()};draw();
  let t=0;onMove=()=>{if(n<b.do.length&&b.do[n].if(S,camMode)&&!t)t=setTimeout(()=>{t=0;if(b===BASE[idx]&&mode==='base'&&n<b.do.length&&b.do[n].if(S,camMode)){n++;if(n>=b.do.length)tick(b.id);draw()}},400)}}
function tour(m,L){const s=L[idx];side(m==='left'?'L':'R');const p=idx?L[idx-1].at:[0,0];S.a=p[0];S.b=p[1];S.sel='';render();
  M.innerHTML=`<div class="card"><h2>${idx+1}. ${s.ar}</h2><p class="en" dir="ltr" style="text-align:right">${s.en} · ${nameA(...s.at)}</p><p>${s.why}</p><div class="row"><button class="pri" id="show">ورّيني الحركة</button><button id="try">هوصله بنفسي</button></div><div id="fb"></div><h3>هتشوف إيه</h3><ul>${s.look.map(x=>`<li>${x}</li>`).join('')}</ul><table>${[['أحسن لـ',s.good],['ضعيف في',s.bad],['تعرفه إزاي',s.id2],['الـ C-arm راح فين',s.arm]].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>${nx(m,L)}</div>${meterCard()}${list(L,'كل الزوايا بالترتيب')}${src}`;wire();
  $('#show').onclick=()=>{$('#fb').innerHTML='';fly(...s.at,()=>{tick(s.id)})};$('#try').onclick=()=>{S.a=p[0];S.b=p[1];render();$('#fb').innerHTML=`<div class="hint">وصّل النقطة لـ <bdi>${nameA(...s.at)}</bdi></div>`;onMove=()=>{if(Math.abs(S.a-s.at[0])<5&&Math.abs(S.b-s.at[1])<5){onMove=()=>{};tick(s.id);$('#fb').innerHTML='<div class="good">وصلت. ده هو.</div>'}}};fly(...s.at)}
function cases(){const c=CASES[idx];side(c.side);S.a=c.at[0];S.b=c.at[1];lesion(c.les);names=true;render();let won=false,moved=false;
  M.innerHTML=`<div class="card"><h2>${c.ar}</h2><p>${c.txt}</p><div id="fb"></div><div class="row"><button id="hp">فين الضيق؟</button><button id="sol" class="pri">ورّيني الزاوية</button></div><div id="ex"></div>${nx('cases',CASES)}</div>${list(CASES,'كل الحالات')}<p class="src">الضيق مرسوم على شرايين طبيعية للتعليم، مش مريض حقيقي.</p>`;wire();
  const win=()=>{won=true;tick(c.id);mark=LES.p;paint();$('#fb').innerHTML='<div class="good">كده الضيق باين صح.</div>';$('#ex').innerHTML=c.ex};
  $('#hp').onclick=()=>{mark=mark?null:LES.p;paint()};$('#sol').onclick=()=>fly(...c.sol,()=>{if(!won)win()});onMove=()=>{if(won||an)return;if(!moved){moved=S.a!==c.at[0]||S.b!==c.at[1];if(!moved)return}const[k,t]=seen();if(k)win();else $('#fb').innerHTML=mark?`<div class="hint">${t}</div>`:''};}
function quiz(){const q=store.get('q')||{r:0,n:0},all=[...LEFT.map(x=>[x,'L']),...RIGHT.map(x=>[x,'R'])],[s,sd]=all[Math.random()*all.length|0];side(sd);S.a=s.at[0];S.b=s.at[1];locked=true;document.querySelector('.lab').classList.add('lock');const seg=Math.random()<.4,score=`<p class="src">صح ${q.r} من ${q.n}</p>`;let o,ans;color=false;$('#bCol').setAttribute('aria-pressed',false);
  if(camMode==='det')goCam('foot');secret=true;if(seg){const T1=tree[sd].filter(k=>{const v=near2(k,S.a,S.b);return v.ov<.3&&v.fs>.6});ans=T1[Math.random()*T1.length|0];o=[ans];const oth=tree[sd].filter(k=>k!==ans).sort(()=>Math.random()-.5);o.push(...oth.slice(0,3));S.sel=ans;secretMark=true}else{ans=nameA(...s.at);const L=sd==='L'?LEFT:RIGHT;o=[ans,...L.filter(x=>x!==s).sort(()=>Math.random()-.5).slice(0,3).map(x=>nameA(...x.at))]}o.sort(()=>Math.random()-.5);render();
  if(R3){arm.visible=false;box.classList.add('hid')}
  M.innerHTML=`<div class="card"><h2>${seg?'الجزء اللي حواليه خط متقطع اسمه إيه؟':'الصورة دي من أنهي زاوية؟'}</h2><p>${seg?`الزاوية <bdi>${nameA(...s.at)}</bdi>`:'ابدأ بالضهر والقسطرة: يمين الصورة ولا شمالها؟ وبعدها الحجاب الحاجز.'}</p><div class="list">${o.map((x,i)=>`<button data-o="${i}"><span><bdi>${x}</bdi></span></button>`).join('')}</div><div id="ans"></div>${score}</div>`;
  M.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const ok=o[b.dataset.o]===ans;M.querySelectorAll('[data-o]').forEach((x,i)=>{x.disabled=true;if(o[i]===ans)x.style.borderColor='#1f6b45'});q.n++;q.r+=ok?1:0;store.set('q',q);secret=secretMark=locked=false;document.querySelector('.lab').classList.remove('lock');box.classList.remove('hid');render();$('#ans').innerHTML=`<div class="${ok?'good':'hint'}">${ok?'صح.':'لأ، الإجابة '+`<bdi>${ans}</bdi>.`} ${seg?'':s.id2}</div><div class="row"><button class="pri" id="ag">سؤال تاني</button><button id="op">افتح شرحها</button></div>`;$('#ag').onclick=()=>go('quiz');$('#op').onclick=()=>go(sd==='L'?'left':'right',(sd==='L'?LEFT:RIGHT).indexOf(s))})}
const tx=x=>String(x||'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
const shut=()=>parent.postMessage({sim:'close'},location.origin);
function free(){const d=DR,s=d.to&&[...LEFT,...RIGHT].find(x=>x.id===d.to);side(d.side||(s&&RIGHT.includes(s)?'R':'L'));S.a=(d.from||[0,0])[0];S.b=(d.from||[0,0])[1];S.sel=d.seg||'';showBone=!!d.bone;render();goCam(d.cam||'foot');const g=s?s.at:d.at;
  M.innerHTML=`<div class="card"><h2>${tx(d.ti||'طبّق اللي قريته')}</h2>${(d.n||[]).map(x=>`<p>${tx(x)}</p>`).join('')}${s?`<ul>${s.look.map(x=>`<li>${x}</li>`).join('')}</ul>`:''}<div class="row">${g?'<button id="rs">الحركة تاني</button>':''}${EMB?'<button id="bk" class="pri">اقفل وارجع للشرح</button>':''}</div></div>${meterCard()}`;meter();$('#bk')&&($('#bk').onclick=shut);if(g){$('#rs').onclick=()=>go('free');fly(...g)}}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>go(b.dataset.m));
try{unpack(await gz('carm.gz?v=1'));try{initX();init3()}catch(e){console.error(e);R=null;$('#xp').insertAdjacentHTML('beforeend','<p class="nogl">المتصفح ده مش بيدعم الرسم المجسم. افتح الصفحة من كروم أو سفاري محدّث.</p>')}
  $('#load').remove();const open=d=>{if(d&&d.page)go(d.page,0);else if(d&&(d.at||d.to)){DR=d;go('free')}else if(mode==='free'||!M.innerHTML)go('base',0);scrollTo(0,0)};
  if(EMB){document.body.classList.add('emb');const x=$('header a');x.textContent='✕ اقفل';x.onclick=e=>{e.preventDefault();shut()};addEventListener('keydown',e=>{if(e.key==='Escape')shut()});addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent&&e.data&&e.data.simOpen)open(e.data.simOpen)});parent.postMessage({sim:'ready'},location.origin)}
  else{const at=store.get('at');at&&LST[at[0]]?.[at[1]]?go(at[0],at[1]):go('base',0)}}catch(e){const l=$('#load');if(l)l.innerHTML='<p>المحاكي ما اتحملش. اتأكد من النت وافتح الصفحة تاني.</p>';console.error(e)}
window.CARM={S,go,setA,render,near2,fly,seen,goCam,heatOf,LST,uni,get les(){return LES}};
