import * as T from './three.min.js';
import {OrbitControls} from './orbit.js';
import {STATIONS,BASE,CASES} from './lessons.js?v=2';
const $=s=>document.querySelector(s),rad=Math.PI/180;
const NX=160,NY=170,NZ=255;
const gz=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u);return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
const NAME={1:'LA',2:'LV',3:'RA',4:'RV',5:'Ao',6:'PA',8:'MV',9:'TV',10:'AV',11:'PV',12:'SVC',13:'IVC',14:'Desc Ao',15:'CS',16:'Pulm vein',21:'LAA'};
const COL={0:[38,34,36],1:[232,140,170],2:[196,52,52],3:[88,178,142],4:[74,118,204],5:[236,164,60],6:[128,104,205],7:[150,138,136],8:[255,250,235],9:[255,250,235],10:[255,250,235],11:[255,250,235],12:[40,140,175],13:[25,105,145],14:[236,190,60],15:[70,205,95],16:[236,110,130],17:[116,84,62],18:[186,150,132],19:[60,46,48],20:[14,14,16],21:[222,92,190],22:[160,130,110],23:[176,168,160]};
const GRAY={0:58,1:11,2:11,3:11,4:11,5:11,6:11,7:92,8:215,9:205,10:215,11:195,12:11,13:11,14:11,15:12,16:11,17:105,18:125,19:16,20:10,21:12,22:140,23:165};
/* ---------- cases: small patches on the normal heart ---------- */
const DEF={mv:{24:['A1',[255,214,70]],25:['A2',[245,150,40]],26:['A3',[178,104,30]],27:['P1',[120,225,130]],28:['P2',[60,170,235]],29:['P3',[186,110,235]]},
 tv:{24:['Septal',[255,214,70]],25:['Anterior',[90,180,240]],26:['Posterior',[90,205,120]]},asd:{24:['ASD',[90,225,235]]},pvl:{24:['Ring',[245,235,205]],25:['Leak',[255,150,40]],26:['',[200,190,170]]}};DEF.flail=DEF.mv;
const GEO={mc:[82.4,95.5,141.2],mn:[.651,-.682,-.333],m1:[.622,.228,.749],m2:[.435,.695,-.573],tc:[56.1,62.6,141.4],tn:[.316,-.821,-.476],t1:[.947,.299,.114],t2:[.049,-.487,.872]};
let VOL0,cse='';const patches={};
async function setCase(c){c=DEF[c]?c:'';if(c===cse)return;if(c&&!patches[c]){const[b,m]=await Promise.all([gz(`sim/case-${c}.gz?v=2`),gz(`sim/case-${c}.mesh.gz?v=2`)]);const n=new DataView(b).getUint32(0,true);patches[c]={i:new Uint32Array(b.slice(4,4+n*4)),l:new Uint8Array(b,4+n*4,n),m}}
  if(cse){const p=patches[cse];for(const i of p.i)VOL[i]=VOL0[i]}cse=c;for(let k=24;k<30;k++){delete NAME[k];COL[k]=[255,250,235];GRAY[k]=215}
  if(c){const p=patches[c];p.i.forEach((i,j)=>{VOL[i]=p.l[j]});for(const k in DEF[c]){NAME[k]=DEF[c][k][0];COL[k]=DEF[c][k][1]}if(c==='asd')GRAY[24]=11;if(c==='pvl'){GRAY[24]=300;GRAY[25]=130}}
  if(R)caseMesh()}
/* ---------- probe ---------- */
const ES=[[65,96,76],[63.2,95,90],[62,103,110],[62,112,125],[62,116,140],[61,122,160],[61,123,185],[62,118,215],[63,108,245]];
const ST=[[65,96,76],[78,90,80],[92,80,84],[108,66,85],[118,55,80]];
const TURN0=-32;                       // the handle position that faces the 4-chamber view
export const S={cm:33,turn:0,flex:-10,om:0,D:120};
const LIM={cm:[23,48.4],turn:[-180,180],flex:[-30,115],om:[0,180]};
const inStomach=c=>c>40.2;
function tip(cm){const z=158-(cm-32)*10;
  if(z>=76){let i=0;while(i<ES.length-2&&ES[i+1][2]<z)i++;const a=ES[i],b=ES[i+1],t=Math.min(1,(z-a[2])/(b[2]-a[2]));return a.map((v,j)=>v+(b[j]-v)*t)}
  const q=(76-z)/16,i=Math.min(3,q|0),t=Math.min(1,q-i);return ST[i].map((v,j)=>v+(ST[i+1][j]-v)*t)}
function frame(s){const a=(s.turn+TURN0)*rad,b=s.flex*rad,o=s.om*rad,ant=[-Math.sin(a),-Math.cos(a),0],left=[Math.cos(a),-Math.sin(a),0];
  const f=[Math.cos(b)*ant[0],Math.cos(b)*ant[1],Math.sin(b)],U=[-Math.sin(b)*ant[0],-Math.sin(b)*ant[1],Math.cos(b)];
  return{p:tip(s.cm),f,U,l:left.map((v,i)=>Math.cos(o)*v+Math.sin(o)*U[i])}}
/* ---------- picture ---------- */
var VOL;const NT=220,NR=360,W=640,H=453,HALF=45*rad;
const lab=new Uint8Array(NT*NR),gray=new Float32Array(NT*NR),rgb=new Float32Array(NT*NR*3),noise=new Float32Array(NT*NR);
{let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;const n0=noise.map(()=>-Math.log(1-rnd()*.98));
 for(let t=0;t<NT;t++)for(let r=0;r<NR;r++){let v=0,w=0;for(let k=-3;k<=3;k++){const q=1-Math.abs(k)/4;v+=n0[((t+k+NT)%NT)*NR+r]*q;w+=q}noise[t*NR+r]=v/w}}
const LUT=new Int32Array(W*H),LW=new Float32Array(W*H*2);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const w=(x/W-.5)*Math.SQRT2,d=y/H,r=Math.hypot(w,d),a=Math.atan2(w,d),i=y*W+x;
  if(Math.abs(a)>=HALF||r>=.995){LUT[i]=-1;continue}const u=(a+HALF)/(2*HALF)*(NT-1.001),v=r*(NR-1.001);LUT[i]=(u|0)*NR+(v|0);LW[i*2]=u%1;LW[i*2+1]=v%1}
const cnt=new Float32Array(32),cx=new Float32Array(32),cy=new Float32Array(32);
function sample(s,L,nt,nr){const{p,f,l}=frame(s);for(let t=0;t<nt;t++){const a=-HALF+2*HALF*t/(nt-1),c=Math.cos(a),q=Math.sin(a),dx=c*f[0]+q*l[0],dy=c*f[1]+q*l[1],dz=c*f[2]+q*l[2];
  for(let r=0;r<nr;r++){const m=r/nr*s.D,x=Math.round(p[0]+dx*m),y=Math.round(p[1]+dy*m),z=Math.round(p[2]+dz*m);L[t*nr+r]=x<0||y<0||z<0||x>=NX||y>=NY||z>=NZ?0:VOL[x+NX*(y+NY*z)]}}}
const contact=s=>!(inStomach(s.cm)&&s.flex<40);
const cE=$('#echo'),gE=cE.getContext('2d'),img=gE.createImageData(W,H);
const cT=document.createElement('canvas');cT.width=W;cT.height=H;const gT=cT.getContext('2d'),imT=gT.createImageData(W,H);
let color=true,names=true,secret=false;
function tally(s){sample(s,lab,NT,NR);cnt.fill(0);cx.fill(0);cy.fill(0);
  for(let t=0;t<NT;t++){const a=-HALF+2*HALF*t/(NT-1);for(let r=0;r<NR;r++){const k=lab[t*NR+r],w=r/NR;cnt[k]+=w;cx[k]+=w*w*Math.sin(a);cy[k]+=w*w*Math.cos(a)}}
  for(let k=0;k<32;k++)cnt[k]*=1/NT/NR*200}   // percent of the fan
function paint(){const s=S,ok=contact(s);tally(s);if(!ok)cnt.fill(0);
  for(let t=0;t<NT;t++){let sh=1,pr=-1,edge=0;for(let r=0;r<NR;r++){const i=t*NR+r,k=lab[i];if(k!==pr){if(pr>=0&&(GRAY[k]>40)!==(GRAY[pr]>40))edge=1;if(k===20&&pr>=0&&r>18){edge=1.6;sh*=.25}pr=k}
      let g=GRAY[k];if(k===0)g=g*(.35+.65*Math.exp(-r/NR*1.4));g=(g+edge*95)*sh*(.32+.68*noise[i]);if(r<12)g=70*noise[i];edge*=.72;gray[i]=g;
      const c=COL[k],q=(.86+.14*noise[i])*(k===0?.9:1);rgb[i*3]=c[0]*q;rgb[i*3+1]=c[1]*q;rgb[i*3+2]=c[2]*q}}
  const A=img.data,B=imT.data;
  for(let i=0,j=0;i<W*H;i++,j+=4){const b=LUT[i];if(b<0||!ok){A[j]=A[j+1]=A[j+2]=b<0?0:7;A[j+3]=255;B[j+3]=b<0?0:150;B[j]=B[j+1]=B[j+2]=30;continue}
    const u=LW[i*2],v=LW[i*2+1],w0=(1-u)*(1-v),w1=(1-u)*v,w2=u*(1-v),w3=u*v,b1=b+1,b2=b+NR,b3=b2+1;
    const R=rgb[b*3]*w0+rgb[b1*3]*w1+rgb[b2*3]*w2+rgb[b3*3]*w3,G=rgb[b*3+1]*w0+rgb[b1*3+1]*w1+rgb[b2*3+1]*w2+rgb[b3*3+1]*w3,X=rgb[b*3+2]*w0+rgb[b1*3+2]*w1+rgb[b2*3+2]*w2+rgb[b3*3+2]*w3;
    B[j]=R;B[j+1]=G;B[j+2]=X;B[j+3]=255;
    if(color){A[j]=R;A[j+1]=G;A[j+2]=X}else A[j]=A[j+1]=A[j+2]=Math.min(255,(gray[b]*w0+gray[b1]*w1+gray[b2]*w2+gray[b3]*w3)*1.12);A[j+3]=255}
  gE.putImageData(img,0,0);gT.putImageData(imT,0,0);overlay(ok);
  const m=$('#msg');let tx='';if(!ok)tx='الشاشة سودا: الطرف مش لامس جدار المعدة. اثني لقدّام';m.textContent=tx;m.style.display=tx?'block':'none'}
function overlay(ok){const g=gE;g.save();g.lineWidth=2;const ox=W-66,oy=26;
  g.strokeStyle='#d8d2a0';g.beginPath();g.arc(ox,oy,36,0,Math.PI);g.closePath();g.stroke();g.strokeStyle='#4be36c';g.lineWidth=5;const a=Math.PI-S.om*rad;g.beginPath();g.moveTo(ox,oy);g.lineTo(ox+36*Math.cos(a),oy+36*Math.sin(a));g.stroke();
  g.fillStyle='#4be36c';g.font='700 21px system-ui';g.textAlign='center';g.textBaseline='alphabetic';g.fillText(Math.round(S.om)+'°',ox,oy+62);
  g.fillStyle='#d8d2a0';g.font='15px system-ui';for(let c=2;c<S.D/10;c+=S.D>80?4:2){const d=c*10/S.D*H*Math.SQRT1_2;if(W/2-d>26)g.fillText(c,W/2-d-13,d+3)}
  if(names&&ok&&!secret){g.lineJoin='round';const put=[];
    for(const k of[1,2,3,4,5,14,6,21,12,13,16,15,10,8,9,11,24,25,26,27,28,29]){if(!NAME[k]||cnt[k]<({24:.12,25:.12,26:.12,27:.12,28:.12,29:.12,15:.12,21:.5,10:.12,8:.35,9:.35,11:.35,12:.6,13:.4,16:.6}[k]||1.2))continue;
      const mx=cx[k]/cnt[k]/NT/NR*200,my=cy[k]/cnt[k]/NT/NR*200;let best=1e9,bx=0,by=0;
      for(let t=6;t<NT-6;t+=3){const a=-HALF+2*HALF*t/(NT-1);for(let r=8;r<NR-6;r+=4){if(lab[t*NR+r]!==k)continue;const x=r/NR*Math.sin(a),y=r/NR*Math.cos(a),d=(x-mx)**2+(y-my)**2;if(d<best){best=d;bx=x;by=y}}}
      let x=(bx/Math.SQRT2+.5)*W,y=by*H;const small=k>=8&&k!==14&&k!==21&&k!==12&&k!==13;g.font=`700 ${small?18:23}px system-ui`;const w=g.measureText(NAME[k]).width/2+4;
      for(let n=0;n<6;n++){const h=put.find(q=>Math.abs(q[0]-x)<q[2]+w&&Math.abs(q[1]-y)<22);if(!h)break;y=h[1]+(y>=h[1]?23:-23)}
      x=Math.max(w,Math.min(W-w,x));put.push([x,y,w]);g.strokeStyle='#000b';g.lineWidth=5;g.fillStyle='#fff';g.strokeText(NAME[k],x,y+7);g.fillText(NAME[k],x,y+7)}}
  g.restore()}
/* ---------- 3D ---------- */
const box=$('#p3');let R,scene,cam,orb,heart=new T.Group(),probe=new T.Group(),sec,shaft,secTex,cut=true,camMode='screen',goal=null;const plane=new T.Plane();
const CT=new T.Vector3(75,72,142);
function unpack(mesh){const hl=new DataView(mesh).getUint32(0,true),ix=JSON.parse(new TextDecoder().decode(new Uint8Array(mesh,4,hl))),o0=4+hl;
  for(const m of ix){const vi=new Uint16Array(mesh.slice(o0+m.o,o0+m.o+m.v*6)),ti=new Uint16Array(mesh.slice(o0+m.o+m.v*6,o0+m.o+m.v*6+m.t*6)),g=new T.BufferGeometry(),f=new Float32Array(vi.length);for(let i=0;i<f.length;i++)f[i]=vi[i]/200-5;g.setAttribute('position',new T.BufferAttribute(f,3));g.setIndex(new T.BufferAttribute(ti,1));g.computeVertexNormals();g.computeBoundingBox();m.g=g}return ix}
const cg=new T.Group(),marks=new T.Group();
function label3(t,p,s=1){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.font='700 44px system-ui';g.textAlign='center';g.lineJoin='round';g.lineWidth=9;g.strokeStyle='#fffdfa';g.strokeText(t,128,47);g.fillStyle='#6e1b30';g.fillText(t,128,47);const z=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false,transparent:true}));z.scale.set(24*s,6*s,1);z.position.copy(p);z.renderOrder=9;return z}
function caseMesh(){for(const q of[cg,marks])while(q.children.length){const o=q.children[0];q.remove(o);o.material.dispose()}
  if(cse){const D=DEF[cse];for(const m of(patches[cse].ix||=unpack(patches[cse].m))){const w=m.n==='W',c=w?[185,138,132]:D[m.n][1];if(cse==='asd'&&!w)continue;
      cg.add(new T.Mesh(m.g,new T.MeshStandardMaterial({color:new T.Color(c[0]/255,c[1]/255,c[2]/255).convertSRGBToLinear(),roughness:.55,side:T.DoubleSide})));
      if(!w&&D[m.n][0])marks.add(label3(D[m.n][0],m.g.boundingBox.getCenter(new T.Vector3()).addScaledVector(V(cse==='tv'?GEO.tn:GEO.mn),-6),cse==='tv'?1.2:1))}
    const at=(c,a,x,b,y)=>V(c).addScaledVector(V(a),x).addScaledVector(V(b),y);
    if(cse==='mv'||cse==='flail'||cse==='pvl')marks.add(label3('AV · 12',at(GEO.mc,GEO.m2,-31,GEO.m1,0)),label3('LAA · 9',at(GEO.mc,GEO.m1,34,GEO.m2,0)),label3('Septum · 3',at(GEO.mc,GEO.m1,-34,GEO.m2,0)),label3('Posterior · 6',at(GEO.mc,GEO.m2,27,GEO.m1,0)));
    if(cse==='tv')marks.add(label3('AV',at(GEO.tc,GEO.t1,34,GEO.t2,10)));
    if(cse==='asd')marks.add(label3('ASD',V([45,90,146])),label3('SVC',V([45,85,194])),label3('IVC',V([45,82,112])))}
  $('#bFace').hidden=!cse;$('[data-c=side]').hidden=!!cse;$('#bFace').textContent={tv:'وش الصمام',asd:'وش الـ septum'}[cse]||'زي الجرّاح';faceVis()}
function faceVis(){const f=camMode==='face'&&!!cse;marks.visible=f;for(const m of heart.children)m.visible=!f;for(const t of tags)t.userData.off=f;sec.material.opacity=f?.28:1;shaft.visible=probe.visible=!f;draw3()}
function init3(mesh){R=new T.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(2,devicePixelRatio));R.localClippingEnabled=true;box.prepend(R.domElement);
  scene=new T.Scene();cam=new T.PerspectiveCamera(32,1.4,10,2000);cam.up.set(0,0,1);cam.position.set(-160,-330,240);
  scene.add(new T.HemisphereLight(0xffffff,0x9a8a86,2.1));const d=new T.DirectionalLight(0xffffff,1.7);cam.add(d);d.position.set(60,120,60);scene.add(cam);
  const ix=unpack(mesh);
  const C={LA:0xe88caa,LV:0xc43434,RA:0x58b28e,RV:0x4a76cc,AO:0xeca43c,PA:0x8068cd,VC:0x288caf,WALL:0xb98a84,ESO:0x9a7b62,STO:0xb7a08e};
  for(const m of ix){const g=m.g;
    const see={WALL:.17,ESO:.3,STO:.28}[m.n]||1,mt=new T.MeshStandardMaterial({color:C[m.n],roughness:.62,side:T.DoubleSide,transparent:see<1,opacity:see,depthWrite:see===1,clippingPlanes:[plane]});
    const M=new T.Mesh(g,mt);M.renderOrder=see<1?3:0;M.name=m.n;heart.add(M)}
  scene.add(heart,cg,marks);marks.visible=false;
  secTex=new T.CanvasTexture(cT);secTex.colorSpace=T.SRGBColorSpace;const q=new T.BufferGeometry();q.setAttribute('position',new T.BufferAttribute(new Float32Array(12),3));q.setAttribute('uv',new T.BufferAttribute(new Float32Array([0,1,1,1,0,0,1,0]),2));q.setIndex([0,2,1,1,2,3]);
  sec=new T.Mesh(q,new T.MeshBasicMaterial({map:secTex,transparent:true,side:T.DoubleSide,alphaTest:.05,polygonOffset:true,polygonOffsetFactor:-2}));sec.frustumCulled=false;sec.renderOrder=1;scene.add(sec);
  const rim=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xd4572a}));rim.name='rim';rim.frustumCulled=false;scene.add(rim);sec.rim=rim;
  shaft=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:0x33363c,roughness:.5}));scene.add(shaft);
  const t=new T.Mesh(new T.CapsuleGeometry(5,12,6,14),new T.MeshStandardMaterial({color:0x33363c,roughness:.4}));const w=new T.Mesh(new T.CylinderGeometry(3.6,3.6,1.4,20),new T.MeshStandardMaterial({color:0xf0703a,roughness:.4}));w.name='w';w.rotation.x=Math.PI/2;w.position.z=5;probe.add(t,w);scene.add(probe);
  const mk=(s,p)=>{const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.font='700 42px Sheikh,serif';g.textAlign='center';g.fillStyle='#6e1b30';g.fillText(s,128,46);const z=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:false,transparent:true}));z.scale.set(44,11,1);z.position.set(...p);z.renderOrder=9;scene.add(z);tags.push(z)};
  mk('يمين المريض',[-14,72,142]);mk('شمال المريض',[164,72,142]);mk('الراس',[75,72,262]);mk('الرجلين',[75,72,48]);mk('قدام',[75,-10,142]);mk('الضهر',[75,160,142]);
  orb=new OrbitControls(cam,R.domElement);orb.target.copy(CT);orb.enablePan=false;orb.minDistance=140;orb.maxDistance=700;orb.addEventListener('start',()=>{goal=null;if(camMode!=='face')camMode='free';chips()});orb.addEventListener('change',draw3);
  new ResizeObserver(size).observe(box);size()}
function size(){const w=box.clientWidth,h=box.clientHeight;if(!w||!h)return;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();draw3()}
const V=a=>new T.Vector3(...a);let need=false;const tags=[],v1=new T.Vector3(),v2=new T.Vector3();
function draw3(){if(!need){need=true;requestAnimationFrame(()=>{need=false;cam.getWorldDirection(v1);for(const z of tags)z.visible=!z.userData.off&&Math.abs(v2.copy(z.position).sub(CT).normalize().dot(v1))<.62;R.render(scene,cam)})}}
function camGoal(mode){const{p,f,l}=frame(S),F=V(f),L=V(l),n=new T.Vector3().crossVectors(L,F.clone().negate());
  if(mode==='screen'){const t=V(p).addScaledVector(F,S.D*.47);return{t,p:t.clone().addScaledVector(n,S.D*2.35/Math.min(1,cam.aspect/1.25)),u:F.clone().negate()}}
  if(mode==='face'){const m=cse==='tv'?[GEO.tc,GEO.tn,V(GEO.t1).multiplyScalar(-.95).addScaledVector(V(GEO.t2),-.3)]:cse==='asd'?[[52,94,151],[.69,.715,.1],new T.Vector3(0,0,1)]:[GEO.mc,GEO.mn,V(GEO.m2).negate()];return{t:V(m[0]),p:V(m[0]).addScaledVector(V(m[1]),-(cse==='asd'?185:cse==='tv'?150:118)/Math.min(1,cam.aspect/1.25)),u:m[2]}}
  const u=new T.Vector3(0,0,1);if(mode==='front')return{t:new T.Vector3(75,72,p[2]*.35+88),p:new T.Vector3(40,-205,p[2]*.35+262),u};return{t:new T.Vector3(75,72,p[2]*.5+62),p:new T.Vector3(335,-35,p[2]*.5+205),u}}
function place(){const{p,f,U,l}=frame(S),P=V(p),F=V(f),L=V(l),h=S.D,w=S.D*Math.SQRT1_2,a=sec.geometry.attributes.position,q=(i,x,y)=>{const v=P.clone().addScaledVector(L,x).addScaledVector(F,y);a.setXYZ(i,v.x,v.y,v.z);return v};
  q(0,-w,0);q(1,w,0);q(2,-w,h);q(3,w,h);a.needsUpdate=true;secTex.needsUpdate=true;
  const pts=[];let pv=P;for(let i=0;i<=20;i++){const an=-HALF+2*HALF*i/20,v=P.clone().addScaledVector(L,Math.sin(an)*h).addScaledVector(F,Math.cos(an)*h);pts.push(pv,v);pv=v}pts.push(pv,P);sec.rim.geometry.setFromPoints(pts);
  const n=new T.Vector3().crossVectors(L,F.clone().negate());plane.normal.copy(n).negate();plane.constant=cut?n.dot(P)+.05:1e5;
  // tip: local y = shaft, local z = face
  const zc=F.clone(),yc=V(U),xc=new T.Vector3().crossVectors(yc,zc);probe.matrixAutoUpdate=false;probe.matrix.makeBasis(xc,yc,zc).setPosition(P.clone().addScaledVector(F,-5));
  const pth=[P.clone().addScaledVector(F,-5),P.clone().addScaledVector(F,-5).addScaledVector(yc,13)];for(let c=S.cm-2.6;c>21;c-=1.6){const e=tip(c);pth.push(new T.Vector3(e[0],e[1]+5,e[2]))}
  shaft.geometry.dispose();shaft.geometry=new T.TubeGeometry(new T.CatmullRomCurve3(pth),50,3.4,10);
  {const o=camMode==='screen'&&inStomach(S.cm),m=shaft.material;if(m.transparent!==o){m.transparent=o;m.opacity=o?.25:1;m.depthWrite=!o;m.needsUpdate=true}}
  if(camMode==='screen'){const g=camGoal('screen');if(goal)goal=g;else{cam.position.copy(g.p);cam.up.copy(g.u);orb.target.copy(g.t);cam.lookAt(g.t)}}
  draw3()}
let gt=0;function goCam(m){if(!R)return;if(m==='face'&&!cse)m='screen';camMode=m;faceVis();goal=camGoal(m);chips();const p0=cam.position.clone(),u0=cam.up.clone(),t0=orb.target.clone(),b=performance.now();cancelAnimationFrame(gt);
  const step=now=>{if(!goal){resetOrb();return}const q=Math.min(1,Math.max(0,(now-b)/750)),e=q*q*(3-2*q);cam.position.lerpVectors(p0,goal.p,e);orb.target.lerpVectors(t0,goal.t,e);cam.up.lerpVectors(u0,goal.u,e).normalize();cam.lookAt(orb.target);draw3();if(q<1)gt=requestAnimationFrame(step);else{goal=null;resetOrb()}};gt=requestAnimationFrame(step)}
function resetOrb(){orb.dispose();const t=orb.target.clone();orb=new OrbitControls(cam,R.domElement);orb.target.copy(t);orb.update();orb.enablePan=false;orb.minDistance=140;orb.maxDistance=700;orb.addEventListener('start',()=>{goal=null;if(camMode!=='face')camMode='free';chips()});orb.addEventListener('change',draw3)}
function chips(){document.querySelectorAll('[data-c]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===camMode))}
/* ---------- controls ---------- */
const K=[['cm','العمق',['اسحب لفوق','دخّل لتحت'],.1,v=>v.toFixed(1)+' cm'],['turn','لف المقبض',['لف شمال','لف يمين'],1,v=>Math.abs(v)<.5?'0°':(v>0?'R ':'L ')+Math.abs(Math.round(v))+'°'],['flex','العجلة الكبيرة',['اثني لورا','اثني لقدّام'],1,v=>Math.abs(v)<.5?'0°':(v>0?'Ante ':'Retro ')+Math.abs(Math.round(v))+'°'],['om','زاوية المقطع',['قلّل الزاوية','زوّد الزاوية'],1,v=>Math.round(v)+'°']];
$('#ctl').innerHTML=K.map(([k,n,b])=>`<div class="k" id="k-${k}"><button data-k="${k}" data-s="1" aria-label="${b[1]}">${k==='cm'?'▼':k==='turn'?'↷':'+'}</button><div>${n}<b id="v-${k}"></b></div><button data-k="${k}" data-s="-1" aria-label="${b[0]}">${k==='cm'?'▲':k==='turn'?'↶':'−'}</button></div>`).join('');
const flash=t=>{const m=$('#msg');m.textContent=t;m.style.display='block';clearTimeout(flash.t);flash.t=setTimeout(render,2200)};
function nudge(k,d){let v=S[k]+d;if(k==='cm'&&S.flex>30&&Math.abs(d)>0){flash('سيب العجلة الأول: الطرف المثني بيخبط في الجدار');return false}
  const lim=LIM[k].slice();if(k==='flex'&&!inStomach(S.cm))lim[1]=30;S[k]=Math.max(lim[0],Math.min(lim[1],v));if(k==='turn'){if(v>180)S.turn=v-360;if(v<-180)S.turn=v+360}render();return true}
document.querySelectorAll('.k button').forEach(b=>{let h,n;const k=b.dataset.k,st=K.find(x=>x[0]===k)[3]*b.dataset.s,go=()=>{n++;nudge(k,st*(n<6?1:n<25?2:3));h=setTimeout(go,n===1?260:45)},end=()=>{clearTimeout(h);h=0};
  b.addEventListener('pointerdown',e=>{e.preventDefault();stopAnim();n=0;go()});for(const x of['pointerup','pointerleave','pointercancel'])b.addEventListener(x,end);b.addEventListener('contextmenu',e=>e.preventDefault());
  b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();stopAnim();nudge(k,st*2)}})});
$('#bCol').onclick=e=>{color=!color;e.currentTarget.setAttribute('aria-pressed',color);paint()};$('#bLab').onclick=e=>{names=!names;e.currentTarget.setAttribute('aria-pressed',names);paint()};
$('#bCut').onclick=e=>{cut=!cut;e.currentTarget.setAttribute('aria-pressed',cut);R&&place()};document.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>goCam(b.dataset.c));
const level=c=>c<27.5?'فوق في المريء · UE':c<38.6?'نص المريء · ME':c<=40.2?'مدخل المعدة · GEJ':c<46?'جوه المعدة · TG':'أعمق المعدة · Deep TG';
function render(){paint();if(R)place();for(const[k,,,,f]of K)$('#v-'+k).textContent=f(S[k]);$('#where').textContent=level(S.cm);onMove()}
/* ---------- moves ---------- */
let an=0;const stopAnim=()=>{if(an){cancelAnimationFrame(an);an=0;hot();document.querySelectorAll('li.now').forEach(x=>x.classList.remove('now'))}};
const hot=k=>document.querySelectorAll('.k').forEach(x=>x.classList.toggle('hot',x.id==='k-'+k));
const deg=n=>Math.round(Math.abs(n))+' درجة';
function plan(a,b){const m=[],c={...a},add=(k,v)=>{if(Math.abs(c[k]-v)<(k==='cm'?.05:.5))return;const d=v-c[k];let t;
    if(k==='cm')t=d>0?(inStomach(v)&&!inStomach(c.cm)?`دخّل لتحت لحد المعدة، <bdi>Advance</bdi>، ${d.toFixed(0)} سم تقريبًا`:`دخّل لتحت، <bdi>Advance</bdi>، ${d.toFixed(1)} سم`):`اسحب لفوق، <bdi>Withdraw</bdi>، ${(-d).toFixed(1)} سم`;
    if(k==='turn')t=d>0?`لف يمين، <bdi>Turn right</bdi>، حوالي ${deg(d)}`:`لف شمال، <bdi>Turn left</bdi>، حوالي ${deg(d)}`;
    if(k==='flex')t=v===0?'سيب العجلة ترجع مفرودة، <bdi>Neutral</bdi>':d>0?(c.flex<0&&v<=0?'فك الثنية اللي لورا شوية':`اثني لقدّام، <bdi>Anteflex</bdi>`):(c.flex>0&&v>=0?'فك الثنية اللي لقدّام شوية':`اثني لورا سنة، <bdi>Retroflex</bdi>`);
    if(k==='om')t=`${d>0?'زوّد':'قلّل'} الزاوية لحد ${deg(v)}`;m.push({k,v,t});c[k]=v};
  if(Math.abs(b.cm-a.cm)>.05&&a.flex>30)add('flex',0);add('cm',b.cm);add('turn',b.turn);add('flex',b.flex);add('om',b.om);return m}
function run(mv,D,done){stopAnim();let i=0,t0=0,from;const lis=document.querySelectorAll('#moves li');const D0=S.D;
  const step=now=>{if(i>=mv.length){an=0;S.D=D;hot();lis.forEach(x=>x.classList.remove('now'));render();done&&done();return}const m=mv[i];
    if(!t0){t0=now;from=S[m.k];hot(m.k);lis.forEach((x,j)=>x.classList.toggle('now',j===i))}
    const dur=Math.min(4200,1100+Math.abs(m.v-from)*(m.k==='cm'?230:22)),q=Math.min(1,(now-t0)/dur),e=q<.5?2*q*q:1-(2-2*q)**2/2;S[m.k]=from+(m.v-from)*e;S.D=D0+(D-D0)*Math.min(1,(i+e)/mv.length);render();
    if(q>=1&&now-t0>dur+450){i++;t0=0}an=requestAnimationFrame(step)};an=requestAnimationFrame(step)}
const TOL={cm:.6,turn:9,flex:12,om:9};
const near=(a,b)=>Object.keys(TOL).every(k=>Math.abs(a[k]-b[k])<=TOL[k]);
function tell(a,b){const p=plan(a,b).filter(m=>Math.abs(a[m.k]-b[m.k])>TOL[m.k]||(m.k==='flex'&&m.v===0));return p[0]}
/* ---------- lessons ---------- */
let mode='base',idx=0,onMove=()=>{};const M=$('#main'),store={get:k=>{try{return JSON.parse(localStorage.getItem('teesim-'+k))}catch{return null}},set:(k,v)=>{try{localStorage.setItem('teesim-'+k,JSON.stringify(v))}catch{}}};
const done=new Set(store.get('done')||[]),mark=k=>{done.add(k);store.set('done',[...done])};
const lock=ks=>document.querySelectorAll('.k').forEach(x=>x.classList.toggle('off',!!ks&&!ks.includes(x.id.slice(2))));
const set=s=>{stopAnim();Object.assign(S,s);render()};const pick=s=>({cm:s.cm,turn:s.turn,flex:s.flex,om:s.om});
async function go(m,i=0){const need=m==='cases'?CASES[i].case:m==='free'?DR.case:'';try{await setCase(need)}catch{}mode=m;idx=i;secret=false;onMove=()=>{};lock(null);stopAnim();document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===m));if(m!=='free')store.set('at',[m,i]);({base,tour,quiz,cases,free})[m]();}
const EMB=new URLSearchParams(location.search).has('embed');let DR={};
const nav=(m,L)=>`<div class="row">${idx>0?'<button id="pv">اللي قبله</button>':''}${idx<L.length-1?'<button id="nx" class="pri">اللي بعده</button>':m==='base'?'<button id="nm" class="pri">يلا على الـ <bdi>Views</bdi></button>':'<button id="nm" class="pri">اختبرني</button>'}</div>`;
function wire(m){$('#pv')&&($('#pv').onclick=()=>go(m,idx-1));$('#nx')&&($('#nx').onclick=()=>go(m,idx+1));$('#nm')&&($('#nm').onclick=()=>go(m==='base'?'tour':'quiz'));document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{go(m,+b.dataset.go);scrollTo({top:0,behavior:'smooth'})})}
const list=(m,L)=>`<div class="card"><h3>كل ${m==='base'?'التجارب':'الـ <bdi>Views</bdi> بالترتيب'}</h3><div class="list">${L.map((x,i)=>`<button data-go="${i}" class="${done.has(x.id)?'done':''}"><i>${i+1}</i><span>${x.ar}${x.en?` <bdi>${x.en}</bdi>`:''}</span></button>`).join('')}</div></div>`;
function base(){const b=BASE[idx];set({...b.at,D:b.D||120});if(b.cam)goCam(b.cam);
  let n=0;const draw=()=>{M.innerHTML=`<div class="card"><h2>${idx+1}. ${b.ar}</h2>${b.txt}<h3>جرّب دلوقتي</h3><ol>${b.do.map((d,i)=>`<li class="${i===n?'now':''}">${i<n?'✓ ':''}${d.t}</li>`).join('')}</ol>${n?`<div class="good">${b.do[n-1].ok}</div>`:''}${n>=b.do.length?`<p><strong>الخلاصة:</strong> ${b.sum}</p>`:''}<div class="row"><button id="rs">من الأول</button></div>${nav('base',BASE)}</div>${list('base',BASE)}`;wire('base');$('#rs').onclick=()=>go('base',idx);lock(n<b.do.length?b.do[n].k:null)};
  draw();let t=0;onMove=()=>{if(n<b.do.length&&b.do[n].if(cnt,S)&&!t){t=setTimeout(()=>{t=0;if(n<b.do.length&&b.do[n].if(cnt,S)){n++;if(n>=b.do.length)mark(b.id);draw()}},350)}}}
function tour(){const s=STATIONS[idx],pr=idx?STATIONS[idx-1]:null,start=pr?pr:{cm:33,turn:0,flex:0,om:0,D:120},mv=plan(pick(start),pick(s));let tryIt=false,win=false;
  set({...pick(start),D:start.D});goCam('screen');
  M.innerHTML=`<div class="card"><h2>${idx+1}. ${s.ar}</h2><p class="en" dir="ltr" style="text-align:right">${s.en}</p><p>${s.why}</p>
  <h3>${pr?`إزاي توصله من ${pr.ar}`:'إزاي توصله'}</h3><ol id="moves">${mv.map(m=>`<li>${m.t}</li>`).join('')}</ol><div id="fb"></div><div class="row"><button id="show" class="pri">ورّيني الحركة</button><button id="try">هعملها بنفسي</button></div>
  <h3>بص على إيه</h3><ul>${s.look.map(x=>`<li>${x}</li>`).join('')}</ul>
  <table>${[['المستوى',s.lvl],['الزاوية المعتادة',`<bdi>${s.typ}</bdi>`],['يمين وشمال الشاشة',s.side],['زي إيه في الـ <bdi>TTE</bdi>',s.tte],['بنستخدمه في',s.use],['غلطة المبتدئ',s.err]].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table>
  ${s.img?`<figure><img src="sim/img/${s.img}.webp" loading="lazy" alt="${s.en}"><figcaption>صورة حقيقية من مريض. ${s.cap}</figcaption></figure>`:''}${nav('tour',STATIONS)}</div>${list('tour',STATIONS)}
  <p class="src">المجسم: قلب إنسان من <a href="https://lifesciencedb.jp/bp3d/" target="_blank" rel="noopener"><bdi>BodyParts3D, © DBCLS, CC BY-SA 2.1 JP</bdi></a>، والـ cusps بتاعة الـ <bdi>AV</bdi> مرسومة، ومعاها وريقات الميترال والـ tricuspid. الصور: <a href="https://doi.org/10.1186/1471-2261-9-18" target="_blank" rel="noopener"><bdi>Kothavale et al., BMC Cardiovasc Disord 2009, CC BY 2.0</bdi></a> ومقصوصة. القلب هنا ثابت، والزوايا اللي في المجسم بتاعة شخص واحد، فعند المريض ظبّط على الصورة مش على الرقم.</p>`;
  wire('tour');const fb=$('#fb');$('#show').onclick=()=>{tryIt=false;fb.innerHTML='';set({...pick(start),D:start.D});run(mv,s.D,()=>{mark(s.id)})};
  $('#try').onclick=()=>{set({...pick(start),D:s.D});tryIt=true;win=false;onMove()};
  onMove=()=>{if(!tryIt||win)return;if(near(S,s)){win=true;mark(s.id);fb.innerHTML='<div class="good">وصلت. ده هو الـ view</div>';return}const t=tell(S,s);fb.innerHTML=t?`<div class="hint">الخطوة الجاية: ${t.t}</div>`:''}}
const tx=x=>String(x||'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
const target=d=>{const s=typeof d.to==='string'?STATIONS.find(x=>x.id===d.to):d.to?{cm:d.to[0],turn:d.to[1],flex:d.to[2],om:d.to[3],D:d.to[4]||120,ar:d.tn||''}:null;return s};
function drill(d,head,foot){const to=target(d),a=d.at||(to?[to.cm,to.turn,to.flex,to.om,to.D]:[33,0,-10,0,120]),st={cm:a[0],turn:a[1],flex:a[2],om:a[3],D:a[4]||120};set(st);goCam(d.cam||'screen');
  const mv=to&&d.at?plan(pick(st),pick(to)):[];
  M.innerHTML=`<div class="card">${head}${(d.n||[]).map(x=>`<p>${tx(x)}</p>`).join('')}${mv.length?`<h3>المطلوب</h3><ol id="moves">${mv.map(m=>`<li>${m.t}</li>`).join('')}</ol>`:''}<div id="fb"></div><div class="row">${mv.length?'<button id="show" class="pri">ورّيني الحركة</button>':''}<button id="rs">من الأول</button></div>${foot||''}</div>`;
  $('#rs').onclick=()=>go(mode,idx);if(mv.length)$('#show').onclick=()=>{set(st);run(mv,to.D||120,()=>{})};
  let won=false;onMove=()=>{if(!mv.length||won||an)return;const f=$('#fb');if(near(S,to)){won=true;if(typeof d.to==='string')mark(d.to);f.innerHTML=`<div class="good">وصلت. ${tx(d.ok||'')}</div>`;return}const t=tell(S,to);f.innerHTML=t?`<div class="hint">الخطوة الجاية: ${t.t}</div>`:''};onMove()}
function free(){drill(DR,`<h2>${tx(DR.ti||'طبّق اللي قريته')}</h2>`,EMB?'<div class="row"><button id="bk" class="pri">اقفل وارجع للشرح</button></div>':'');$('#bk')&&($('#bk').onclick=shut)}
function cases(){const c=CASES[idx];drill(c,`<h2>${c.ar}</h2>`,`<h3>جرّب بالترتيب</h3><div class="list">${c.go.map((g,i)=>`<button data-g="${i}"><i>${i+1}</i><span>${tx(g.x)}</span></button>`).join('')}</div>`);
  M.insertAdjacentHTML('beforeend',`<div class="card"><h3>كل الحالات</h3><div class="list">${CASES.map((x,i)=>`<button data-go="${i}"><i>${i+1}</i><span>${x.ar}</span></button>`).join('')}</div></div><p class="src">الحالات دي مرسومة فوق القلب الطبيعي للتعليم، مش مرضى حقيقيين.</p>`);
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{go('cases',+b.dataset.go);scrollTo({top:0,behavior:'smooth'})});
  document.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{const g=c.go[b.dataset.g],q={cm:g.at[0],turn:g.at[1],flex:g.at[2],om:g.at[3]};document.querySelectorAll('[data-g]').forEach(x=>x.classList.toggle('done',x===b));if(g.cam)goCam(g.cam);else if(camMode!=='face')goCam('screen');run(plan(pick(S),q),g.at[4]||110,()=>{})})}
const shut=()=>parent.postMessage({sim:'close'},location.origin);
function quiz(){const q=store.get('q')||{r:0,n:0};const s=STATIONS[Math.random()*STATIONS.length|0],reach=Math.random()<.4;goCam('screen');
  const score=`<p class="src">صح ${q.r} من ${q.n}</p>`,end=(ok,h)=>{q.n++;q.r+=ok?1:0;store.set('q',q);secret=false;paint();$('#ans').innerHTML=`<div class="${ok?'good':'hint'}">${h}</div><div class="row"><button class="pri" id="again">سؤال تاني</button><button id="open">افتح شرحه</button></div>`;$('#again').onclick=()=>go('quiz');$('#open').onclick=()=>go('tour',STATIONS.indexOf(s))};
  if(reach){set({cm:33,turn:0,flex:0,om:0,D:s.D});let won=false;M.innerHTML=`<div class="card"><h2>وصّلني لـ ${s.ar}</h2><p class="en" dir="ltr" style="text-align:right">${s.en}</p><p>ابدأ من نص المريء والزاوية صفر، وحرّك لحد ما توصل.</p><div id="ans"><div class="row"><button id="hp">تلميح</button><button id="gv">مش عارف</button></div><div id="hh"></div></div>${score}</div>`;
    $('#hp').onclick=()=>{const t=tell(S,s);$('#hh').innerHTML=`<div class="hint">${t?t.t:'قربت جدًا'}</div>`};$('#gv').onclick=()=>{won=true;const mv=plan(pick(S),pick(s));run(mv,s.D,()=>end(false,'دي كانت الحركات: '+mv.map(m=>m.t).join('، ثم ')))};onMove=()=>{if(!won&&near(S,s)){won=true;end(true,'وصلت صح')}}}
  else{secret=true;set({...pick(s),D:s.D});lock([]);const o=[s];while(o.length<4){const x=STATIONS[Math.random()*STATIONS.length|0];if(!o.includes(x))o.push(x)}o.sort(()=>Math.random()-.5);
    M.innerHTML=`<div class="card"><h2>إيه اسم الـ view ده؟</h2><p>بص على الزاوية وعلى مكان الـ probe. ولو عايزه أصعب، اقفل الألوان.</p><div class="list" id="op">${o.map((x,i)=>`<button data-o="${i}"><span>${x.ar} <bdi>${x.en}</bdi></span></button>`).join('')}</div><div id="ans"></div>${score}</div>`;
    M.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{const ok=o[b.dataset.o]===s;M.querySelectorAll('[data-o]').forEach((x,i)=>{x.disabled=true;if(o[i]===s)x.style.borderColor='#1f6b45'});end(ok,(ok?'صح. ':'لأ، ده '+s.ar+'. ')+s.look[0])})}}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>go(b.dataset.m));
try{const[v,m]=await Promise.all([gz('sim/heart.vol.gz?v=2'),gz('sim/heart.mesh.gz?v=2')]);VOL0=new Uint8Array(v);VOL=VOL0.slice();try{init3(m)}catch(e){R=null;box.insertAdjacentHTML('afterbegin','<p style="padding:36px 20px 0;margin:0">المتصفح ده مش بيدعم الـ 3D، بس شاشة الإيكو شغالة.</p>')}
  $('#load').remove();
  const open=d=>{if(d&&typeof d==='object'&&Object.keys(d).length){DR=d;go('free')}else if(mode==='free'||!M.innerHTML)go('base',0);scrollTo(0,0)};
  if(EMB){document.body.classList.add('emb');const x=$('header a');x.textContent='✕ اقفل';x.onclick=e=>{e.preventDefault();shut()};addEventListener('keydown',e=>{if(e.key==='Escape')shut()});
    addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent&&e.data&&e.data.simOpen)open(e.data.simOpen)});parent.postMessage({sim:'ready'},location.origin)}
  const at=store.get('at');if(EMB);else if(at&&at[0]!=='quiz'&&({base:BASE,tour:STATIONS,cases:CASES})[at[0]]?.[at[1]])go(at[0],at[1]);else go('base',0)}catch(e){$('#load').innerHTML='<p>المحاكي ما اتحملش. اتأكد من النت وافتح الصفحة تاني.</p>';console.error(e)}
window.SIM={S,set,go,cnt,tally,STATIONS,BASE,near,plan,render,run,goCam,contact,setCase,CASES};
