/* Simulators over the lesson (TEE, C-arm, hands): open full screen, close back to the same line. */
(()=>{const css=`.simh{display:inline-flex;align-items:center;gap:6px;vertical-align:middle;margin-inline-start:10px;padding:4px 11px;border:1px solid #6e1b30;border-radius:18px;background:transparent;color:inherit;font:700 14px/1.5 inherit;font-family:inherit;cursor:pointer}
.simh svg,.simb svg,#simfab svg{width:22px;height:22px;flex:none}
.simb{display:flex;width:100%;align-items:center;gap:12px;margin:12px 0;padding:11px 14px;border:0;border-radius:14px;background:#6e1b30;color:#fff;font:inherit;font-weight:700;line-height:1.5;text-align:start;cursor:pointer}.simb svg{width:30px;height:30px}.simb small{display:block;font-weight:400;opacity:.88}
#simfab{position:fixed;z-index:14;right:14px;bottom:calc(76px + env(safe-area-inset-bottom));display:none;align-items:center;gap:7px;height:46px;padding:0 15px;border:2px solid #fffdfa;border-radius:28px;background:#6e1b30;color:#fff;font:inherit;font-weight:700;box-shadow:0 4px 16px #0005;cursor:pointer}
#simov{position:fixed;inset:0;z-index:9999;background:#faf6f1;display:none}#simov.on{display:block}#simov iframe{border:0;width:100%;height:100%;display:block}
.simh:focus-visible,.simb:focus-visible,#simfab:focus-visible{outline:3px solid #b98c3f;outline-offset:2px}@media print{#simfab,.simh,.simb{display:none!important}}`;
const IC='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2v5"/><circle cx="12" cy="8.5" r="1.8" fill="currentColor"/><path d="M12 9 4 18a12 12 0 0 0 16 0z"/></svg>';
const W=d=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const APPS={tee:{src:'echo/tee-sim.html?embed=1&v=3',ti:'محاكي الـ TEE',ic:IC},carm:{src:'cath/carm.html?embed=1&v=1',ti:'محاكي الـ C-arm',ic:W('<path d="M17 4a9 9 0 1 0 0 16"/><path d="M13 2.5h8M14 21.5h6"/><circle cx="16.5" cy="12" r="1.6" fill="currentColor"/>')},hands:{src:'cath/hands.html?embed=1&v=1',ti:'محاكي الإيد',ic:W('<path d="M3 3l9 9M12 12l8 8M9 9l3-3 6 6-3 3z"/><path d="M2 6l4-4"/>')},rhc:{src:'cath/rhc.html?embed=1&v=1',ti:'محاكي الـ right heart',ic:W('<path d="M2 14h4l2-8 4 13 3-9 2 4h5"/>')}};
const app=d=>APPS[d&&d.app]?d.app:'tee';
const esc=x=>String(x).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const st=document.createElement('style');st.textContent=css;document.head.append(st);
/* one frame at a time, so two 3D pages never hold the phone's memory together */
let ov,fr,cur='',ready=false,next=null,isOpen=false,from=null;const fab=document.createElement('button');fab.id='simfab';fab.type='button';
const send=()=>{if(ready&&next){fr.contentWindow.postMessage({simOpen:next},location.origin);next=null}};
function open(d){from=document.activeElement;next=d||{};const a=app(d);if(!ov){ov=document.createElement('div');ov.id='simov';ov.setAttribute('role','dialog');document.body.append(ov)}
  if(cur!==a){cur=a;ready=false;fr&&fr.remove();fr=document.createElement('iframe');fr.title=APPS[a].ti;fr.src=APPS[a].src;ov.setAttribute('aria-label',APPS[a].ti);ov.append(fr)}
  ov.classList.add('on');document.documentElement.style.overflow='hidden';if(!isOpen){isOpen=true;history.pushState({sim:1},'')}send();fr.focus()}
function hide(){if(!isOpen)return;isOpen=false;ov.classList.remove('on');document.documentElement.style.overflow='';from&&from.focus&&from.focus({preventScroll:true})}
addEventListener('popstate',e=>{if(isOpen){e.stopImmediatePropagation();hide()}},true);
addEventListener('message',e=>{if(e.origin!==location.origin||!fr||e.source!==fr.contentWindow||!e.data)return;if(e.data.sim==='ready'){ready=true;send()}if(e.data.sim==='close'&&isOpen)history.back()});
addEventListener('keydown',e=>{if(isOpen&&e.key==='Escape')history.back()});
const parse=el=>{try{return JSON.parse(el.dataset.sim)}catch{return{}}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-sim]');if(b){e.preventDefault();open(parse(b))}});
/* the floating button opens the simulator at the spot being read */
const spot=()=>{let best=null;for(const b of document.querySelectorAll('[data-sim]')){if(!b.offsetParent)continue;if(b.getBoundingClientRect().top<innerHeight*.6)best=b;else{best||=b;break}}return best?parse(best):{}};fab.onclick=()=>open(spot());
let q=0;const see=()=>{q=0;const b=document.querySelector('[data-sim]');fab.style.display=b?'flex':'none';if(b){const a=app(parse(b));if(fab.dataset.a!==a){fab.dataset.a=a;fab.innerHTML=APPS[a].ic+'<span>المحاكي</span>';fab.setAttribute('aria-label','افتح '+APPS[a].ti)}}};
new MutationObserver(()=>{if(!q)q=requestAnimationFrame(see)}).observe(document.body,{childList:true,subtree:true});document.body.append(fab);see();
window.TEESIM={head:d=>`<button type="button" class="simh" data-sim="${esc(JSON.stringify(d))}" aria-label="افتح المحاكي على الجزء ده">${APPS[app(d)].ic}<span>جرّب</span></button>`,
 block:(d,x,sub)=>`<button type="button" class="simb" data-sim="${esc(JSON.stringify(d))}">${APPS[app(d)].ic}<span>${x}${sub?`<small>${sub}</small>`:''}</span></button>`};
})();
