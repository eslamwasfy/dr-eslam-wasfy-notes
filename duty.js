// جدول النوبتجيات: the monthly duty roster.
// This repository is public: content/duty.json is encrypted (AES-GCM). The key never appears here; it is entered once on each device and stays on it.
(() => {
'use strict';
const KEY = 'ewz-duty-k', SEEN = 'ewz-duty-v', C = 'ewz-day';
const p2 = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const get = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} };
const E = () => window.EWZ, en = () => E().en(), L = (a, e) => en() ? e : a, N = n => E().NUM(n), esc = s => E().esc(s);
const SH = { M: ['صباح', 'Morning', '٨ ص لـ ٤ م', '8 am to 4 pm', 'صبح', 'AM'], A: ['أفتر نون', 'Afternoon', '٤ م لـ ١٢ بالليل', '4 pm to midnight', 'أفتر', 'PM'], N: ['نايت', 'Night', '١٢ بالليل لـ ٨ ص', 'midnight to 8 am', 'نايت', 'Night'], R: ['تحويلات', 'Referral', 'Referral', 'Referral', 'تحويل', 'Ref'] };
const COL = ['M', 'A', 'N', 'R'], HR = { M: 8, A: 16, N: 24 };
const DAYS = [['الأحد', 'Sun'], ['الاتنين', 'Mon'], ['التلات', 'Tue'], ['الأربع', 'Wed'], ['الخميس', 'Thu'], ['الجمعة', 'Fri'], ['السبت', 'Sat']];
const MON = [['يناير', 'January'], ['فبراير', 'February'], ['مارس', 'March'], ['أبريل', 'April'], ['مايو', 'May'], ['يونيو', 'June'], ['يوليو', 'July'], ['أغسطس', 'August'], ['سبتمبر', 'September'], ['أكتوبر', 'October'], ['نوفمبر', 'November'], ['ديسمبر', 'December']];
const icon = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="12" width="48" height="44" rx="8"/><path d="M8 26h48M21 6v12M43 6v12"/><circle cx="32" cy="41" r="9"/><path d="M32 36v5l4 3"/></svg>';
let D = null, V = 0, ERR = '', busy = null, cur = '', sel = '';
const b64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function load() {
  const k = get(KEY); ERR = ''; D = null;
  if (!k) return;
  let j; try { j = await (await fetch('content/duty.json', { cache: 'no-cache' })).json(); } catch (e) { ERR = 'net'; return; }
  try {
    const key = await crypto.subtle.importKey('raw', b64(k), 'AES-GCM', false, ['decrypt']);
    D = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(j.iv) }, key, b64(j.ct)))); V = j.v;
    await tell();
  } catch (e) { ERR = 'key'; }
}
const ready = () => busy || (busy = load());
const code = r => COL.filter((c, i) => r[i] === D.me);
const row = d => { const m = D.months.find(x => x.m === d.slice(0, 7)); return m && m.rows[+d.slice(8) - 1]; };
const mine = d => { const r = row(d); return r ? code(r) : null; };
const shift = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
async function tell() { // the service worker learns only his own shifts, and only on this device
  const d = {}; for (const m of D.months) m.rows.forEach((r, i) => { const c = code(r); if (c.length) d[`${m.m}-${p2(i + 1)}`] = c.join(''); });
  try { const c = await caches.open(C), o = await c.match('./ewz-day/duty').then(r => r ? r.json() : {}); await c.put('./ewz-day/duty', new Response(JSON.stringify({ v: V, d, off: !!o.off }))); } catch (e) {}
}
async function off(v) { try { const c = await caches.open(C), r = await c.match('./ewz-day/duty'); if (!r) return false; const o = await r.json(); if (v !== undefined) { o.off = v; await c.put('./ewz-day/duty', new Response(JSON.stringify(o))); } return !!o.off; } catch (e) { return false; } }
const nameOf = (c, i = 0) => c == null ? L('الجدول لسه مانزلش', 'Not published yet') : c.length ? c.map(x => SH[x][en() ? 1 : 0]).join(' + ') : L('أوف', 'Off');
const timeOf = c => c && c.length && c[0] !== 'R' ? SH[c[0]][en() ? 3 : 2] : '';
const mName = m => MON[+m.slice(5) - 1][en() ? 1 : 0] + ' ' + [...m.slice(0, 4)].map(c => N(+c)).join('');

function css() {
  if (document.getElementById('du-css')) return;
  const s = document.createElement('style'); s.id = 'du-css';
  s.textContent = `.dug{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;margin:12px 0}.dug>span{text-align:center;font-size:.68em;color:var(--mute);padding:4px 0;white-space:nowrap;overflow:hidden}
.dud{min-height:60px;padding:4px 1px;border:1.5px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);font:inherit;line-height:1.35;display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0}
.dud b{font-size:.95em}.dud i{font-style:normal;font-size:.68em;font-weight:700;white-space:nowrap}.dud.M{background:#fdf0cf;color:#4d3500}.dud.A{background:#f6d9cf;color:#5c1d0b}.dud.N{background:#3a2a4d;color:#fff}.dud.R{background:#e3ebe6;color:#1f4634}
.dud.td{outline:3px solid var(--acc);outline-offset:1px}.dud.sl{border-color:var(--br);box-shadow:0 0 0 2px var(--br)}.dud:focus-visible{outline:3px solid var(--acc)}
.dut{width:100%;border-collapse:collapse;font-size:.8em;direction:ltr;table-layout:fixed}.dut th,.dut td{border:1px solid var(--line);padding:6px 1px;text-align:center;overflow-wrap:anywhere}.dut th{background:var(--soft)}.dut .me{background:var(--br);color:var(--brink);font-weight:700}.dut .we{background:var(--soft)}
.dul{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;margin:8px 0 0}.dul dt{color:var(--mute)}.dul dd{margin:0;font-weight:700;direction:ltr;text-align:end;font-size:.88em;align-self:center}.duin{width:100%;min-height:48px;border:2px solid var(--line);border-radius:12px;padding:8px 12px;font:inherit;background:var(--bg);color:var(--ink);direction:ltr;margin-bottom:10px}`;
  document.head.appendChild(s);
}

function card() { // home page
  if (!get(KEY)) return '';
  setTimeout(() => ready().then(() => { const c = document.getElementById('duc'); if (c) c.outerHTML = body(); }), 0);
  return D ? body() : '<span id="duc" hidden></span>';
}
function body() {
  css(); if (!D) return '<span id="duc" hidden></span>';
  const a = mine(shift(0)), b = mine(shift(1)), nw = String(V) !== get(SEEN);
  return `<a class="dayc" id="duc" href="#duty"><span class="dci">${icon}</span><span><b>${nw ? L('نزل جدول نوبتجيات جديد', 'New duty roster') : L('النهارده: ', 'Today: ') + nameOf(a)}</b><small>${nw ? L('النهارده: ', 'Today: ') + nameOf(a) + ' · ' : ''}${L('بكرة: ', 'Tomorrow: ')}${nameOf(b)}${timeOf(b) ? '، ' + timeOf(b) : ''}</small></span></a>`;
}

function lock(msg) {
  E().V.innerHTML = `<div class="crumb"></div><div class="thead"><h1>${L('جدول النوبتجيات', 'Duty roster')}</h1></div><div class="card"><p>${L('الجدول متشفّر. افتح لينك التفعيل مرة واحدة على الجهاز ده، أو الصق المفتاح هنا.', 'The roster is encrypted. Open the activation link once on this device, or paste the key here.')}</p>
  <form id="duf"><input class="duin" id="duk" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${L('مفتاح الجدول', 'Roster key')}"><button class="btn">${L('افتح الجدول', 'Open the roster')}</button></form><p class="muted" role="status">${msg || ''}</p></div>`;
  document.getElementById('duf').onsubmit = e => { e.preventDefault(); use(document.getElementById('duk').value); };
}
async function use(v) {
  const k = String(v).trim().replace(/^.*duty-k-/, ''); if (!/^[A-Za-z0-9_-]{43}$/.test(k)) return lock(L('المفتاح ناقص أو فيه غلطة.', 'The key is not complete.'));
  const old = get(KEY); set(KEY, k); busy = load(); await busy;
  if (ERR === 'key') { set(KEY, old); busy = load(); await busy; return lock(L('المفتاح ده مش بتاع الجدول.', 'This key does not open the roster.')); }
  page();
}
function show(h) {
  css();
  if (h.startsWith('duty-k-')) { history.replaceState(null, '', '#duty'); use(h.slice(7)); return; } // the key leaves the address bar at once
  if (!get(KEY)) return lock();
  E().V.innerHTML = `<p class="muted">${L('ثانية واحدة…', 'Loading…')}</p>`;
  ready().then(() => { if (location.hash === '#duty') page(); });
}
async function page() {
  const W = E().V;
  if (!D) { busy = null; return ERR === 'net' ? void (W.innerHTML = `<div class="thead"><h1>${L('جدول النوبتجيات', 'Duty roster')}</h1></div><p>${L('الجدول ما اتحمّلش. اتأكد من النت وافتح الصفحة تاني.', 'The roster did not load. Check the connection and open it again.')}</p>`) : lock(L('المفتاح القديم مابقاش شغال. الصق المفتاح الجديد.', 'The old key no longer works.')); }
  set(SEEN, String(V));
  const ms = D.months.map(x => x.m), t = shift(0);
  if (!ms.includes(cur)) cur = ms.includes(t.slice(0, 7)) ? t.slice(0, 7) : ms[ms.length - 1];
  if (sel.slice(0, 7) !== cur) sel = t.slice(0, 7) === cur ? t : cur + '-01';
  const M = D.months.find(x => x.m === cur), wd = new Date(cur + '-01T12:00:00').getDay(), cn = COL.map(c => M.rows.filter(r => code(r).includes(c)).length);
  const short = []; let last = null; // rest under 11 hours
  for (const m of D.months) m.rows.forEach((r, i) => { for (const c of code(r)) if (HR[c]) { const s = new Date(`${m.m}-${p2(i + 1)}T00:00:00`).getTime() / 36e5 + HR[c]; if (last != null && s - last < 11 && m.m === cur) short.push(i + 1); last = s + 8; } });
  const isOff = await off(), nOn = 'Notification' in window && Notification.permission === 'granted' && DAY.isOn() && !isOff;
  W.innerHTML = `<div class="crumb"></div><div class="thead"><h1>${L('جدول النوبتجيات', 'Duty roster')}</h1></div>
  ${ms.length > 1 ? `<div class="seg" id="dum">${ms.map(m => `<button data-m="${m}" class="${m === cur ? 'on' : ''}" aria-pressed="${m === cur}">${mName(m)}</button>`).join('')}</div>` : `<h2>${mName(cur)}</h2>`}
  <div class="dug">${DAYS.map(d => `<span>${d[en() ? 1 : 0]}</span>`).join('')}${'<div></div>'.repeat(wd)}${M.rows.map((r, i) => { const d = `${cur}-${p2(i + 1)}`, c = code(r); return `<button class="dud ${c[0] || ''}${d === t ? ' td' : ''}${d === sel ? ' sl' : ''}" data-d="${d}" aria-label="${N(i + 1)}: ${nameOf(c)}"><b>${N(i + 1)}</b><i>${c.length ? c.map(x => SH[x][en() ? 5 : 4]).join('+') : L('أوف', 'Off')}</i></button>`; }).join('')}</div>
  <div class="card" id="dux"></div>
  <p class="muted">${COL.map((c, i) => `${SH[c][en() ? 1 : 0]} ${N(cn[i])}`).join(' · ')}</p>
  ${short.length ? `<div class="note warn"><p>${L('راحة أقل من ١١ ساعة قبل شيفت يوم', 'Less than 11 hours of rest before the shift on')} ${short.map(N).join(L(' و', ', '))}</p></div>` : ''}
  ${M.note ? `<p class="muted">${esc(M.note)}</p>` : ''}
  <div class="card"><h3>${L('فكّرني بالنوبتجية', 'Duty reminders')}</h3><div class="seg" id="dun"><button class="${nOn ? 'on' : ''}" aria-pressed="${nOn}">${L('شغال', 'On')}</button><button class="${nOn ? '' : 'on'}" aria-pressed="${!nOn}">${L('مقفول', 'Off')}</button></div>
  <p class="muted" id="dus" role="status">${L('إشعار كل يوم بنوبتجية النهارده وبكرة، وإشعار لما ينزل جدول جديد. الموبايل هو اللي بيختار الوقت، وممكن يفوّت يوم.', 'A daily notice of today and tomorrow, and one when a new roster arrives. The phone picks the time and may skip a day.')}</p></div>
  <details><summary>${L('جدول كل الدكاترة', 'Everyone')}</summary><table class="dut"><thead><tr><th></th><th>8am-4pm</th><th>4pm-12am</th><th>12am-8am</th><th>Referral</th></tr></thead><tbody>${M.rows.map((r, i) => { const w = (wd + i) % 7; return `<tr><td class="${w > 4 ? 'we' : ''}">${DAYS[w][1]} ${i + 1}</td>${COL.map((c, j) => `<td class="${r[j] === D.me ? 'me' : w > 4 ? 'we' : ''}">${esc(r[j])}</td>`).join('')}</tr>`; }).join('')}</tbody></table></details>`;
  const day = () => { const i = +sel.slice(8) - 1, r = M.rows[i], c = code(r), x = M.extra && M.extra[i]; document.getElementById('dux').innerHTML = `<h3>${DAYS[(wd + i) % 7][en() ? 1 : 0]} ${N(i + 1)}: ${nameOf(c)}</h3>${timeOf(c) ? `<p>${timeOf(c)}${c[0] === 'N' ? L('، بيبدأ بالليل في آخر اليوم ده ويخلص الصبح اللي بعده', ', starting at the end of this day') : ''}</p>` : ''}<dl class="dul">${COL.map((k, j) => `<dt>${SH[k][en() ? 1 : 0]}</dt><dd>${esc(r[j])}</dd>`).join('')}${x ? M.cols.map((k, j) => x[j] ? `<dt>${esc(k)}</dt><dd>${esc(x[j]).replace(/\//g, '/<wbr>')}</dd>` : '').join('') : ''}</dl>`; };
  day();
  W.querySelectorAll('.dud').forEach(b => b.onclick = () => { sel = b.dataset.d; W.querySelectorAll('.dud').forEach(x => x.classList.toggle('sl', x === b)); day(); });
  W.querySelectorAll('#dum button').forEach(b => b.onclick = () => { cur = b.dataset.m; page(); });
  const [y, n] = W.querySelectorAll('#dun button');
  y.onclick = async () => { const m = DAY.isOn() && Notification.permission === 'granted' ? '' : await DAY.enable(); if (!m) await off(false); await page(); const s = document.getElementById('dus'); if (m && s) s.textContent = m; };
  n.onclick = async () => { await off(true); page(); };
}
window.DUTY = { card, show, icon };
})();
