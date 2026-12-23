// The celebration: confetti, a big word, and a made-up fanfare with claps. No audio files, all drawn and played in the browser.
(()=>{
'use strict';
const calm=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
let AC=null,raf=0;
const COL=['#7a1f35','#a8874a','#1f6b45','#1f5fa8','#e0567a','#f0b429','#6b3fa0'];
// lv 1 small, 2 good, 3 perfect
function sound(ctx,lv){
  const t0=ctx.currentTime+.03,out=ctx.createGain(),cmp=ctx.createDynamicsCompressor();out.gain.value=1.5;out.connect(cmp);cmp.connect(ctx.destination);
  const note=(f,t,d,g,type)=>{const o=ctx.createOscillator(),a=ctx.createGain(),l=ctx.createBiquadFilter();o.type=type;o.frequency.value=f;l.type='lowpass';l.frequency.value=2600;a.gain.setValueAtTime(0,t);a.gain.linearRampToValueAtTime(g,t+.015);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(l);l.connect(a);a.connect(out);o.start(t);o.stop(t+d+.05)};
  if(lv===1){[[784,0],[1047,.11],[1319,.22]].forEach(([f,d])=>note(f,t0+d,.35,.35,'triangle'));return .8}
  [[392,0,.16],[523,.15,.16],[659,.3,.16],[784,.45,.42],[659,.86,.16],[784,1.02,1.1]].forEach(([f,d,l])=>{note(f,t0+d,l+.12,.3,'sawtooth');note(f*2,t0+d,l+.1,.12,'triangle')});
  [523,659,1047].forEach(f=>note(f,t0+1.02,1.2,.16,'sawtooth'));
  const sr=ctx.sampleRate,burst=(t,d,g,fq)=>{const b=ctx.createBuffer(1,Math.ceil(sr*d),sr),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*Math.exp(-i/(x.length*.22));const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),a=ctx.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=fq;f.Q.value=.8;a.gain.value=g;s.connect(f);f.connect(a);a.connect(out);s.start(t)};
  burst(t0,.25,.9,500);if(lv>2)burst(t0+.45,.25,.8,650);
  const end=lv>2?3.6:2.4;for(let k=0;k<(lv>2?170:90);k++){const u=Math.random();burst(t0+.9+u*(end-.9),.035,.55*(1-u*.7),1100+Math.random()*1300)}
  return end;
}
function say(w){try{const s=window.speechSynthesis;if(!s||!w)return;const v=s.getVoices().filter(x=>/^ar/i.test(x.lang)),p=v.find(x=>/EG/i.test(x.lang))||v[0];if(!p)return;const u=new SpeechSynthesisUtterance(w);u.voice=p;u.lang=p.lang;u.rate=1;u.pitch=1.15;s.cancel();s.speak(u)}catch(e){}}
function confetti(lv){
  if(calm())return;cancelAnimationFrame(raf);let c=document.getElementById('confetti');if(!c){c=document.createElement('canvas');c.id='confetti';c.setAttribute('aria-hidden','true');document.body.append(c)}
  const dpr=Math.min(2,devicePixelRatio||1),W=innerWidth,H=innerHeight,g=c.getContext('2d');c.width=W*dpr;c.height=H*dpr;g.scale(dpr,dpr);
  const P=[],N={1:45,2:120,3:220}[lv],shoot=(x,dir,n,delay)=>{for(let i=0;i<n;i++){const a=(-62-Math.random()*36)*Math.PI/180,v=H*(.95+Math.random()*.75);P.push({x,y:H+8,vx:Math.cos(a)*v*.55*dir,vy:Math.sin(a)*v,r:Math.random()*6.3,w:Math.random()*9-4.5,s:6+Math.random()*7,c:COL[Math.random()*COL.length|0],k:Math.random()*3|0,d:delay+Math.random()*.15})}};
  if(lv===1)shoot(W/2,Math.random()<.5?1:-1,N,0);else{shoot(0,1,N/2,0);shoot(W,-1,N/2,.12)}if(lv===3){shoot(0,1,70,1);shoot(W,-1,70,1.1)}
  let last=performance.now(),T=0;const end=lv===3?5.5:4;
  const f=n=>{const dt=Math.min(.04,(n-last)/1000);last=n;T+=dt;g.clearRect(0,0,W,H);let live=0;for(const p of P){if(T<p.d){live++;continue}p.vy+=H*1.15*dt;p.vx*=1-.9*dt;if(p.vy>H*.42)p.vy=H*.42;p.x+=p.vx*dt+Math.sin(T*4+p.r)*.6;p.y+=p.vy*dt;p.r+=p.w*dt;if(p.y>H+20&&p.vy>0)continue;live++;g.save();g.translate(p.x,p.y);g.rotate(p.r);g.fillStyle=p.c;g.scale(1,Math.abs(Math.cos(T*5+p.w))*.8+.2);if(p.k===0){g.beginPath();g.arc(0,0,p.s/2,0,7);g.fill()}else g.fillRect(-p.s/2,-p.s/3,p.s,p.s/(p.k===1?1.6:3));g.restore()}
    if(live&&T<end)raf=requestAnimationFrame(f);else{g.clearRect(0,0,W,H);c.remove()}};raf=requestAnimationFrame(f);
}
function word(big,small,ms){document.querySelectorAll('.bravo').forEach(x=>x.remove());const d=document.createElement('div');d.className='bravo';d.setAttribute('role','status');const b=document.createElement('b'),s=document.createElement('span');b.textContent=big;s.textContent=small||'';d.append(b,s);document.body.append(d);const off=()=>d.remove();d.onclick=off;setTimeout(off,ms)}
window.PARTY={on:()=>{try{return localStorage.getItem('mrcp-sound')!=='off'}catch(e){return true}},sound,
  go(lv,big,small,voice){confetti(lv);if(big)word(big,small,lv===3?3600:lv===2?2800:1700);
    if(this.on())try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();sound(AC,lv);if(voice)setTimeout(()=>say(voice),lv>1?1250:350)}catch(e){}},
  stop(){cancelAnimationFrame(raf);document.querySelectorAll('.bravo,#confetti').forEach(x=>x.remove());try{speechSynthesis.cancel()}catch(e){}}};
try{speechSynthesis.getVoices()}catch(e){}
})();
