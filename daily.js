// رسمة اليوم والتذكيرات: one ECG a day with spaced review, and reminders that work without any server.
// This repository is public: nothing personal may be written here. Reminders for ترتيباتي keep DATES only on the phone, never a name or an amount.
(() => {
'use strict';
const p2 = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const today = () => iso(new Date()), plus = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return iso(x); };
const GAP = [1, 3, 7, 16, 35], SRC = ['drill1', 'drill2', 'casea', 'caseb', 'casec'], HOURS = [8, 12, 17, 20];
let X = null; // { S, save, CH, Q, V, num, en, start, toast, chev, icon }
const st = () => { const s = X.S.day = X.S.day || {}; s.box = s.box || {}; s.days = s.days || {}; return s; };
const has = id => X.Q[id] && X.Q[id].fig;
function pool() { // valid-or-not tracings mixed with full readings first, the harder cases later
  const l = SRC.map(k => { const tp = X.CH.ecg && X.CH.ecg.topics.find(x => x.id === k); return tp ? Object.keys(tp.questions).filter(has) : []; });
  const mix = a => { const o = []; for (let i = 0; a.some(x => i < x.length); i++) a.forEach(x => { if (x[i]) o.push(x[i]); }); return o; };
  return [...mix(l.slice(0, 2)), ...mix(l.slice(2))];
}
function plan() {
  const s = st(), d = today();
  if (s.cur && s.cur.d === d && s.cur.ids.every(has)) return s.cur;
  const P = pool(), due = Object.keys(s.box).filter(id => has(id) && s.box[id].due <= d).sort((a, b) => s.box[a].due < s.box[b].due ? -1 : 1), fresh = P.find(id => !s.box[id]);
  let ids = fresh ? [fresh, ...due.slice(0, 2)] : due.slice(0, 3);
  if (!ids.length && P.length) ids = [P.slice().sort((a, b) => s.box[a].due < s.box[b].due ? -1 : 1)[0]];
  s.cur = { d, ids, did: {} }; X.save(); return s.cur;
}
const left = () => { const c = plan(); return c.ids.filter(id => c.did[id] == null); };
const isDone = () => { const c = plan(); return c.ids.length > 0 && !left().length; };
function streak() { const s = st(); let n = 0, d = today(); if (!s.days[d]) d = plus(d, -1); while (s.days[d]) { n++; d = plus(d, -1); } return n; }
function mark(id, ok) {
  const s = st(), c = plan(); if (!c.ids.includes(id) || c.did[id] != null) return;
  const o = s.box[id], b = ok ? (o ? Math.min(o.b + 1, GAP.length - 1) : 2) : 0;
  s.box[id] = { b, due: plus(c.d, GAP[b]) }; c.did[id] = ok ? 1 : 0;
  if (!left().length) { s.days[c.d] = Object.values(c.did).every(Boolean) ? 2 : 1; push(); }
  X.save();
}
const L = (a, e) => X.en() ? e : a, N = n => X.num(n);
const cnt = n => X.en() ? `${n} ECG${n > 1 ? 's' : ''}` : n === 1 ? 'رسمة واحدة' : n === 2 ? 'رسمتين' : N(n) + ' رسومات';
const dayN = n => X.en() ? `${n} day${n > 1 ? 's' : ''}` : n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : N(n) + (n < 11 ? ' أيام' : ' يوم');
function card() {
  if (!X || !pool().length) return '';
  const d = isDone(), k = streak(), n = left().length;
  return `<a class="dayc${d ? ' dn' : ''}" href="#${d ? 'day' : 'day-go'}"><span class="dci">${X.icon}</span><span><b>${d ? L('خلصت رسمة اليوم ✓', 'Today\'s ECG done ✓') : L('رسمة اليوم', 'ECG of the day')}</b><small>${d ? L('الجديدة بكرة إن شاء الله', 'A new one tomorrow') : `${cnt(n)}، ${L('دقيقة أو اتنين', 'a minute or two')}`}${k ? ` · ${L('ماشي بقالك', 'streak')} ${dayN(k)}` : ''}</small></span></a>`;
}
function go() {
  const l = left(); if (!l.length) return view();
  X.start(l, { day: true, rev: false, crumb: () => `<a href="#home">${L('الرئيسية', 'Home')}</a> ‹ <a href="#day">${L('رسمة اليوم', 'ECG of the day')}</a>`, back: 'day', backLabel: () => L('صفحة رسمة اليوم', 'ECG of the day') }, true);
}

/* ---------- reminders ---------- */
const KEY = 'ewz-ntf', C = 'ewz-day';
const cfg = () => { try { return Object.assign({ on: false, fin: false, h: 8 }, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { return { on: false, fin: false, h: 8 }; } };
const setCfg = o => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(cfg(), o))); } catch (e) {} };
const put = async (k, v) => { try { await (await caches.open(C)).put('./ewz-day/' + k, new Response(JSON.stringify(v))); } catch (e) {} };
async function push() { // what the service worker may know: settings and whether today's ECG is done
  const c = cfg(); await put('cfg', { on: c.on, fin: c.fin, h: c.h, done: X && isDone() ? today() : '' });
  if (!c.fin) await put('fin', []);
  try { if (navigator.setAppBadge) c.on && X && !isDone() ? await navigator.setAppBadge(1) : await navigator.clearAppBadge(); } catch (e) {}
}
// called by ترتيباتي while it is unlocked: dates only
const finDates = l => { if (cfg().fin) put('fin', [...new Set(l)].sort().slice(0, 60)); };
const reg = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(Error('sw')), 6000))]);
async function auto() { // true when the browser agreed to wake the app in the background
  try { const r = await reg(); if (!r.periodicSync) return false; await r.periodicSync.register('ewz-day', { minInterval: 6 * 36e5 }); return true; } catch (e) { return false; }
}
async function enable() {
  if (!('Notification' in window) || !('serviceWorker' in navigator)) return L('المتصفح ده مش بيدعم الإشعارات. جرّب Chrome، وعلى الآيفون لازم تثبّت البرنامج الأول.', 'This browser has no notifications.');
  const p = await Notification.requestPermission();
  if (p !== 'granted') return L('الإشعارات مقفولة للبرنامج. افتحها من إعدادات الموبايل: التطبيقات، Dr EWZ Notes، الإشعارات.', 'Notifications are blocked. Allow them in the phone settings.');
  setCfg({ on: true }); await push(); await auto();
  try { await (await reg()).showNotification('Dr EWZ Notes', { body: L('الإشعارات اشتغلت. هفكرك برسمة اليوم.', 'Reminders are on.'), icon: 'icon-192.png', badge: 'icons/notes-v3-96.png', tag: 'ewz-day', data: { url: './#day' } }); } catch (e) { return L('الإذن اتفتح، بس الإشعار التجريبي ماظهرش. اقفل البرنامج وافتحه وجرّب تاني.', 'The test notification did not appear.'); }
  return '';
}
const calUrl = h => { const d = today().replace(/-/g, ''), t = p2(h) + '0000', e = p2(h) + '1000'; return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent('رسمة اليوم') + `&dates=${d}T${t}/${d}T${e}&recur=RRULE:FREQ%3DDAILY&ctz=` + encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Riyadh') + '&details=' + encodeURIComponent(location.origin + location.pathname + '#day'); };
const hName = h => X.en() ? `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}` : `${N(h % 12 || 12)} ${h < 12 ? 'الصبح' : h === 12 ? 'الضهر' : h < 18 ? 'العصر' : 'بالليل'}`;
async function view() {
  const s = st(), c = cfg(), d = isDone(), k = streak(), rv = Object.values(s.box).filter(b => b.b < 2).length, ds = [...Array(14)].map((_, i) => plus(today(), i - 13));
  const ok = 'Notification' in window && Notification.permission === 'granted', on = c.on && ok;
  const tog = (id, v, a, b) => `<div class="seg" id="${id}"><button class="${v ? 'on' : ''}" aria-pressed="${v}">${a}</button><button class="${v ? '' : 'on'}" aria-pressed="${!v}">${b}</button></div>`;
  X.V.innerHTML = `<div class="crumb"><a href="#home">${L('الرئيسية', 'Home')}</a></div><div class="thead"><h1>${L('رسمة اليوم', 'ECG of the day')}</h1></div>
  <p class="muted">${L('كل يوم رسمة جديدة. اللي تغلط فيها ترجعلك بكرة، واللي تعرفها ترجعلك بعد أسبوع، وبعدين بعد أسبوعين وشهر.', 'One new ECG a day. What you miss returns tomorrow; what you know returns later.')}</p>
  ${d ? `<div class="note add"><p><b>${L('خلصت النهارده، بارك الله فيك', 'Done for today')}</b></p></div>` : `<a class="btn" href="#day-go">${L('ابدأ', 'Start')}: ${cnt(left().length)}</a>`}
  <div class="stats"><div class="stat"><b>${N(k)}</b><span>${L('يوم ورا بعض', 'day streak')}</span></div><div class="stat"><b>${N(Object.keys(s.box).length)}</b><span>${L('من', 'of')} ${N(pool().length)} ${L('رسمة شفتها', 'ECGs seen')}</span></div><div class="stat"><b>${N(rv)}</b><span>${L('لسه محتاجة تثبيت', 'to fix')}</span></div></div>
  <div class="ddots" role="img" aria-label="${L('آخر أسبوعين', 'Last two weeks')}">${ds.map(x => `<i class="${s.days[x] === 2 ? 'g' : s.days[x] ? 'y' : ''}${x === today() ? ' t' : ''}"></i>`).join('')}</div><p class="muted" style="text-align:center">${L('آخر أسبوعين. الأخضر: كله صح. الدهبي: خلصتها وفيها غلط.', 'Last two weeks. Green: all correct. Gold: done with mistakes.')}</p>
  <div class="card" id="rmd"><h3>${L('فكّرني', 'Reminders')}</h3>
  <p><b>${L('إشعار رسمة اليوم', 'Daily ECG notification')}</b></p>${tog('n1', on, L('شغال', 'On'), L('مقفول', 'Off'))}
  <p><b>${L('ما يفكرنيش قبل الساعة', 'Not before')}</b></p><div class="seg" id="nh">${HOURS.map(h => `<button data-h="${h}" class="${c.h === h ? 'on' : ''}" aria-pressed="${c.h === h}">${hName(h)}</button>`).join('')}</div>
  <p><b>${L('إشعار مواعيد «ترتيباتي»', 'My plans dates')}</b></p>${tog('n2', on && c.fin, L('شغال', 'On'), L('مقفول', 'Off'))}
  <p class="muted">${L('بيقول «عندك ميعاد بكرة» بس، من غير اسم ولا مبلغ. افتح ترتيباتي مرة بعد ما تشغّله عشان ياخد المواعيد.', 'It only says that a date is near: no name, no amount. Open My plans once after turning it on.')}</p>
  <p id="ns" class="muted" role="status"></p>
  <a class="btn alt" id="cal" target="_blank" rel="noopener" href="${calUrl(c.h)}">${L('تذكير بميعاد ثابت من تقويم جوجل', 'Fixed-time reminder in Google Calendar')}</a></div>`;
  const $ = q => X.V.querySelector(q), say = m => { const e = $('#ns'); if (e) e.textContent = m; };
  const b1 = X.V.querySelectorAll('#n1 button'), b2 = X.V.querySelectorAll('#n2 button');
  b1[0].onclick = async () => { const m = await enable(); await view(); if (m) say(m); }; b1[1].onclick = async () => { setCfg({ on: false, fin: false }); await push(); try { const r = await reg(); r.periodicSync && await r.periodicSync.unregister('ewz-day'); } catch (e) {} view(); };
  b2[0].onclick = async () => { const m = on ? '' : await enable(); if (!m) setCfg({ fin: true }); await push(); await view(); if (m) say(m); }; b2[1].onclick = async () => { setCfg({ fin: false }); await push(); view(); };
  X.V.querySelectorAll('#nh button').forEach(b => b.onclick = async () => { setCfg({ h: +b.dataset.h }); await push(); view(); });
  if (on) { const a = await auto(); say(a ? L('الموبايل بيختار وقت الإشعار بنفسه بعد الساعة اللي حددتها، وممكن يفوّت يوم. لو عايز ميعاد بالدقيقة، استخدم زرار التقويم.', 'The phone picks the exact time and may skip a day. For a fixed time, use the calendar button.') : L('المتصفح ده لسه مش بيسمح بإشعار والبرنامج مقفول. ثبّت البرنامج على الموبايل من Chrome وافتحه من الأيقونة، أو استخدم زرار التقويم.', 'Background reminders need the installed app. Install it, or use the calendar button.')); }
}
window.DAY = { init(x) { X = x; if (cfg().on) auto(); push(); }, card, view, go, mark, finDates, finOn: () => cfg().fin, enable, isOn: () => cfg().on };
})();
