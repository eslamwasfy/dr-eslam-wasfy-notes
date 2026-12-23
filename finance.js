// السجل المالي: a private ledger inside the notes app.
// This repository is public, so NO names, amounts or receipts may ever be written in this file or in content/.
// Everything the user enters lives only in this browser (IndexedDB "ewz-fin") and in the backup files he saves himself.
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => Number(n || 0).toLocaleString('ar-EG', { maximumFractionDigits: 2 });
const plain = n => Number(n || 0).toLocaleString('ar-EG', { useGrouping: false });
const CUR = { EGP: 'جنيه', SAR: 'ريال' };
const AREA = { charity: 'الأعمال الخيرية', inst: 'الأقساط والالتزامات', buy: 'المشتريات والمصاريف' };
const KIND = { '': 'مش محدد', sadaqa: 'صدقة', zakat: 'زكاة', reward: 'مكافأة أو هدية' };
const EVERY = { 1: 'كل شهر', 2: 'كل شهرين', 3: 'كل ٣ شهور', 6: 'كل ٦ شهور', 12: 'كل سنة' };
const PST = { active: 'معانا', reward: 'مكافأة بس', left: 'خرجوا' };

/* ---------- dates ---------- */
const p2 = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const today = () => iso(new Date());
const curM = () => today().slice(0, 7);
const addM = (ym, n) => { const [y, m] = ym.split('-').map(Number), k = y * 12 + m - 1 + n; return `${Math.floor(k / 12)}-${p2(k % 12 + 1)}`; };
const noon = d => new Date(d + 'T12:00:00');
const days = (a, b) => Math.round((noon(b) - noon(a)) / 864e5);
const mName = ym => { const [y, m] = ym.split('-'); return `شهر ${plain(m)}${y === today().slice(0, 4) ? '' : ' / ' + plain(y)}`; };
const mFull = ym => `${noon(ym + '-01').toLocaleDateString('ar-EG', { month: 'long' })} ${plain(ym.slice(0, 4))}`;
const dName = d => noon(d).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
const dueDate = (ym, day) => { const [y, m] = ym.split('-').map(Number); return `${ym}-${p2(Math.min(day || 1, new Date(y, m, 0).getDate()))}`; };
const HF = (() => { try { return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { year: 'numeric', month: 'numeric', day: 'numeric' }); } catch (e) { return null; } })();
const hijri = d => { const o = {}; if (HF) for (const x of HF.formatToParts(noon(d))) o[x.type] = parseInt(x.value, 10); return o; };
const isRam = d => hijri(d).month === 9;
const toRam = () => { const d = new Date(); d.setHours(12, 0, 0, 0); for (let i = 0; i < 390; i++) { const s = iso(d); if (isRam(s)) return { n: i, y: hijri(s).year, d: s }; d.setDate(d.getDate() + 1); } return null; };
const cntOf = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : `${plain(n)} ${n >= 3 && n <= 10 ? few : many}`;
const nDays = n => cntOf(n, 'يوم واحد', 'يومين', 'أيام', 'يوم');
const nMonths = n => cntOf(n, 'شهر واحد', 'شهرين', 'شهور', 'شهر');

/* ---------- storage ---------- */
const EMPTY = () => ({ v: 1, plans: [], pays: [], people: [], start: '', backup: 0, changed: 0 });
let S = EMPTY(), DB = null, READY = false, FAIL = false, V = null, PARTS = [], onready = () => {};
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const open = () => new Promise((ok, no) => {
  const r = indexedDB.open('ewz-fin', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('files'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
});
const tx = (st, mode, f) => new Promise((ok, no) => { const t = DB.transaction(st, mode), r = f(t.objectStore(st)); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); });
const fGet = id => tx('files', 'readonly', s => s.get(id));
const fPut = (id, v) => tx('files', 'readwrite', s => s.put(v, id));
const fDel = id => tx('files', 'readwrite', s => s.delete(id));
async function save(mark = true) {
  if (mark) S.changed = Date.now();
  try { await tx('kv', 'readwrite', s => s.put(JSON.parse(JSON.stringify(S)), 'state')); return true; }
  catch (e) { toast('الجهاز رفض الحفظ. اعمل نسخة احتياطية دلوقتي وفضّي مساحة.'); return false; }
}
async function init() {
  try {
    DB = await open();
    S = Object.assign(EMPTY(), await tx('kv', 'readonly', s => s.get('state')) || {});
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  } catch (e) { FAIL = true; }
  READY = true; onready();
}
const live = k => S[k].filter(x => !x.del);
const byId = (k, id) => S[k].find(x => x.id === id && !x.del);
const put = (k, o) => { o.u = Date.now(); const i = S[k].findIndex(x => x.id === o.id); i < 0 ? S[k].push(o) : S[k][i] = o; };
const kill = (k, id) => { const i = S[k].findIndex(x => x.id === id); if (i >= 0) S[k][i] = { id, del: true, u: Date.now() }; };

/* ---------- accounting ---------- */
const rate = (p, ym) => { let a = p.amt; for (const r of (p.rates || []).slice().sort((x, y) => x.m < y.m ? -1 : 1)) if (r.m <= ym) a = r.a; return a; };
const paysOf = id => live('pays').filter(x => x.plan === id).sort((a, b) => a.date < b.date ? -1 : 1);
function covered(p) { // how much of every month is covered; one payment can cover several months
  const c = {};
  for (const x of paysOf(p.id)) {
    let left = x.amt, last = x.m || x.date.slice(0, 7);
    for (let i = 0; i < (x.n || 1) && left > 0; i++) {
      const ym = addM(x.m || x.date.slice(0, 7), i * (p.every || 1)), need = Math.max(0, rate(p, ym) - (c[ym] || 0)), g = Math.min(need, left);
      c[ym] = (c[ym] || 0) + g; left -= g; last = ym;
    }
    if (left > 0) c[last] = (c[last] || 0) + left;
  }
  return c;
}
function dues(p, until) {
  const c = covered(p), o = [];
  for (let i = 0, ym = p.start; ym <= until && (!p.count || i < p.count) && (!p.stop || ym < p.stop) && i < 600; i++, ym = addM(p.start, i * (p.every || 1))) {
    const amt = rate(p, ym), paid = c[ym] || 0;
    o.push({ p, ym, amt, paid, left: Math.max(0, amt - paid), date: dueDate(ym, p.day) });
  }
  return o;
}
const finished = p => p.stop ? p.stop <= curM() : !!p.count && dues(p, '2999-12').every(d => !d.left);
const activePlans = a => live('plans').filter(p => (!a || p.area === a) && !finished(p));
const nextDue = p => dues(p, addM(curM(), 60)).find(d => d.left > 0);
const allDues = until => live('plans').flatMap(p => dues(p, until));
const add = (o, cur, n) => { o[cur] = (o[cur] || 0) + n; return o; };
const sum = (l, f = x => x.amt, c = x => x.cur) => l.reduce((o, x) => add(o, c(x), f(x)), {});
const money = (o, zero = '٠') => { const k = Object.keys(CUR).filter(c => o[c]); return k.length ? k.map(c => `${num(o[c])} <small>${CUR[c]}</small>`).join('<br>') : zero; };
const moneyT = o => Object.keys(CUR).filter(c => o[c]).map(c => `${num(o[c])} ${CUR[c]}`).join(' و') || '٠';
const m1 = (n, c) => `${num(n)} ${CUR[c]}`;
const ramOf = x => x.ram ? (x.ramY || hijri(x.date).year) : null;

function alerts() {
  const o = [], t = today(), L = live('plans');
  for (const p of L) {
    const ds = dues(p, addM(curM(), 2)).filter(d => d.left > 0), late = ds.filter(d => d.date < t), soon = ds.filter(d => d.date >= t && days(t, d.date) <= (p.warn || 7));
    if (late.length) o.push({ k: 'late', r: 0, t: p.name, s: `${late.length > 3 ? nMonths(late.length) : late.map(d => mName(d.ym)).join(' و')} مش متسجل إنه اتدفع: ${m1(late.reduce((a, d) => a + d.left, 0), p.cur)}`, h: `fin-pay-${p.id}`, b: 'سجّل الدفع' });
    for (const d of soon) { const n = days(t, d.date); o.push({ k: 'soon', r: 1 + n / 100, t: p.name, s: `${m1(d.left, p.cur)} عن ${mName(d.ym)}، ${n === 0 ? 'معادها النهارده' : 'باقي ' + nDays(n)} (${dName(d.date)})`, h: `fin-pay-${p.id}`, b: 'دفعت' }); }
  }
  const r = live('plans').some(p => p.area === 'charity') || live('pays').some(x => x.area === 'charity') ? toRam() : null;
  if (r && r.n > 0 && r.n <= 60) {
    const prev = sum(live('pays').filter(x => ramOf(x) === r.y - 1));
    o.push({ k: 'info', r: 3, t: `رمضان بعد ${nDays(r.n)}`, s: Object.keys(prev).length ? `رمضان اللي فات صرفت ${moneyT(prev)}. جهّز ميزانية السنة دي.` : 'حدد ميزانية رمضان من دلوقتي. وأي دفعة تبعه علّم عليها «تبع رمضان» وأنت بتسجلها.', h: 'fin-report', b: 'الملخص' });
  }
  if (live('pays').length && S.changed > S.backup && Date.now() - S.backup > 14 * 864e5) o.push({ k: 'info', r: 4, t: 'النسخة الاحتياطية', s: S.backup ? `آخر نسخة من ${nDays(Math.floor((Date.now() - S.backup) / 864e5))}.` : 'السجل على الجهاز ده بس. احفظ أول نسخة عشان ما يضيعش.', h: 'fin-data', b: 'احفظ نسخة' });
  return o.sort((a, b) => a.r - b.r);
}
const urgent = () => alerts().filter(a => a.k !== 'info');

/* ---------- icons and small pieces ---------- */
const I = d => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  fin: I('<path d="M14 8h30a5 5 0 0 1 5 5v14"/><path d="M14 8a5 5 0 0 0-5 5v38a5 5 0 0 0 5 5h16"/><path d="M18 8v48M26 20h15M26 30h9"/><circle cx="45" cy="44" r="13"/><path d="M39 44.500l4.500 4.500 8-9"/>'),
  charity: I('<path d="M34 28s-12-7-12-15c0-4 3-7 6.500-7 2.500 0 4.500 1.500 5.500 3.500C35 7.500 37 6 39.500 6 43 6 46 9 46 13c0 8-12 15-12 15z"/><path d="M6 38h8c5 0 8 4 13 4h8a4 4 0 0 1 0 8h-9"/><path d="M38 47l13-7a4.500 4.500 0 0 1 5 7L42 57H22l-8-4H6"/>'),
  inst: I('<rect x="8" y="12" width="48" height="44" rx="6"/><path d="M8 24h48M20 6v11M44 6v11"/><path d="M20 40l8 8 16-15"/>'),
  buy: I('<path d="M12 20h40l4 36H8z"/><path d="M22 26v-8a10 10 0 0 1 20 0v8"/>'),
  log: I('<path d="M12 6h40v52l-7-5-6 5-7-5-7 5-6-5-7 5z"/><path d="M22 20h20M22 30h20M22 40h12"/>'),
  report: I('<path d="M8 56h48"/><rect x="13" y="34" width="9" height="16" rx="2"/><rect x="28" y="22" width="9" height="28" rx="2"/><rect x="43" y="10" width="9" height="40" rx="2"/>'),
  kids: I('<path d="M32 18c-6-5-14-6-24-6v36c10 0 18 1 24 6 6-5 14-6 24-6V12c-10 0-18 1-24 6z"/><path d="M32 18v36M16 24h8M16 33h8M40 24h8M40 33h8"/>'),
  data: I('<path d="M32 6l22 8v16c0 14-9 23-22 28C19 53 10 44 10 30V14z"/><path d="M32 20v18M24 31l8 8 8-8"/>')
};
const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
const row = (i, h, ic, ti, sub, cls = '') => `<a class="nrow ${cls}" href="#${h}">${i ? `<span class="nn">${plain(i)}</span>` : ''}${ic ? `<span class="ni">${ic}</span>` : ''}<span class="nt"><b>${ti}</b>${sub ? `<small>${sub}</small>` : ''}</span><span class="nc">${CHEV}</span></a>`;
const crumb = (...x) => `<div class="crumb"><a href="#home">الرئيسية</a>${x.map(([h, n]) => ` ‹ <a href="#${h}">${esc(n)}</a>`).join('')}</div>`;
const headr = (ic, ti, sub) => `<div class="nhead">${ic ? `<span class="nhi">${ic}</span>` : ''}<div><h1>${esc(ti)}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div></div>`;
const stats = l => `<div class="stats fst">${l.map(([v, n]) => `<div class="stat"><b>${v}</b><span>${n}</span></div>`).join('')}</div>`;
const toast = m => { const x = $('#toast'); x.textContent = m; x.classList.add('show'); clearTimeout(x._h); x._h = setTimeout(() => x.classList.remove('show'), 3200); };
const go = h => { history.replaceState(null, '', '#' + h); PARTS = h.split('-').slice(1); render(); };
const draw = h => { V.innerHTML = `<div class="fin" dir="rtl" lang="ar">${h}</div>`; };
const F = {
  text: (id, l, v = '', x = '') => `<label class="fl" for="${id}">${l}<input id="${id}" value="${esc(v)}" autocomplete="off" ${x}></label>`,
  amt: (id, l, v = '') => F.text(id, l, v, 'inputmode="decimal" dir="ltr"'),
  area: (id, l, v = '') => `<label class="fl" for="${id}">${l}<textarea id="${id}" rows="3">${esc(v)}</textarea></label>`,
  sel: (id, l, o, v) => `<label class="fl" for="${id}">${l}<select id="${id}">${Object.entries(o).map(([k, n]) => `<option value="${esc(k)}" ${String(k) === String(v ?? '') ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`,
  chk: (id, l, v) => `<label class="fc"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}><span>${l}</span></label>`
};
const toNum = s => { const v = String(s ?? '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g, '.').replace(/[,٬،\s]/g, ''); return /^\d+(\.\d+)?$/.test(v) ? +v : NaN; };
const isYM = s => /^\d{4}-(0[1-9]|1[0-2])$/.test(s), isD = s => /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s);
const val = id => $('#' + id).value.trim();
const bad = m => { const e = $('#ferr'); e.textContent = m; e.scrollIntoView({ block: 'center' }); return false; };

/* ---------- views ---------- */
const alertBox = l => l.length ? `<div class="fal">${l.map(a => `<div class="fa ${a.k}"><div><b>${esc(a.t)}</b><span>${esc(a.s)}</span></div><a class="fab" href="#${a.h}">${a.b}</a></div>`).join('')}</div>` : `<div class="fa ok"><div><b>كله تمام</b><span>مفيش حاجة متأخرة، ولا حاجة معادها قرّب.</span></div></div>`;
function dueList(ym) {
  const l = allDues(ym).filter(d => d.ym === ym).sort((a, b) => a.date < b.date ? -1 : 1);
  if (!l.length) return '<p class="muted">مفيش التزامات في الشهر ده.</p>';
  return `<div class="fdl">${l.map(d => `<a class="fd" href="#fin-plan-${d.p.id}"><span><b>${esc(d.p.name)}</b><small>${dName(d.date)}</small></span><span class="fr"><b>${m1(d.amt, d.p.cur)}</b>${chip(d)}</span></a>`).join('')}</div>`;
}
const chip = d => d.left <= 0 ? '<i class="chip ok">اتدفع ✓</i>' : d.paid ? `<i class="chip">فاضل ${num(d.left)}</i>` : d.date < today() ? '<i class="chip late">مش متسجل</i>' : '<i class="chip">لسه</i>';
function overview() {
  if (!live('plans').length && !live('pays').length && !live('people').length) {
    draw(crumb() + headr(IC.fin, 'السجل المالي') + `<div class="empty">${IC.fin}<p>السجل لسه فاضي على الجهاز ده.</p></div>
    <div class="gap"><a class="btn" href="#fin-data">حمّل ملف البيانات</a><a class="btn alt" href="#fin-editplan-charity">ضيف أول التزام بإيدك</a><a class="btn alt" href="#fin-pay">سجّل دفعة</a></div>`); return;
  }
  const m = curM(), n = addM(m, 1), d = allDues(m).filter(x => x.ym === m), c = x => x.p.cur, cp = activePlans('charity'), ip = activePlans('inst');
  draw(crumb() + headr(IC.fin, 'السجل المالي', mFull(m)) + alertBox(alerts()) +
    stats([[money(sum(d, x => x.amt, c)), 'مطلوب الشهر ده'], [money(sum(d, x => Math.min(x.paid, x.amt), c)), 'اتدفع منه'], [money(sum(d, x => x.left, c)), 'فاضل عليك']]) +
    `<a class="btn" href="#fin-pay">+ دفعت حاجة</a>
    <h2 class="sec">عليك إيه الشهر ده</h2>${dueList(m)}
    <h2 class="sec">الشهر الجاي (${mFull(n)})</h2><p class="fsum">المطلوب: <b>${moneyT(sum(allDues(n).filter(x => x.ym === n), x => x.left, c))}</b></p>${dueList(n)}
    <h2 class="sec">أقسام السجل</h2><div class="nlist">
    ${row(1, 'fin-charity', IC.charity, AREA.charity, `${cntOf(cp.length, 'التزام واحد', 'التزامين', 'التزامات', 'التزام')} · ${cntOf(live('people').filter(x => x.st === 'active').length, 'طالب واحد', 'طالبين', 'طلاب', 'طالب')}`)}
    ${row(2, 'fin-inst', IC.inst, AREA.inst, ip.length ? cntOf(ip.length, 'التزام واحد', 'التزامين', 'التزامات', 'التزام') : 'لسه فاضي')}
    ${row(3, 'fin-buy', IC.buy, AREA.buy, 'اللي اشتريته واللي صرفته')}
    ${row(4, 'fin-log', IC.log, 'كل الحركات والإيصالات', cntOf(live('pays').length, 'حركة واحدة', 'حركتين', 'حركات', 'حركة'))}
    ${row(5, 'fin-report', IC.report, 'الملخص', 'شهر بشهر، والسنة، ورمضان')}
    ${row(6, 'fin-data', IC.data, 'النسخة الاحتياطية والتذكيرات', S.backup ? 'آخر نسخة: ' + dName(iso(new Date(S.backup))) : 'لسه مفيش نسخة محفوظة')}</div>`);
}
const planRow = (p, i) => { const nx = nextDue(p); const lf = p.count ? dues(p, '2999-12').filter(d => d.left > 0) : null;
  return row(i + 1, 'fin-plan-' + p.id, '', esc(p.name), `${m1(rate(p, curM()), p.cur)} ${EVERY[p.every || 1]}${finished(p) ? ' · خلص' : nx ? ` · الجاي ${mName(nx.ym)}` : ''}${lf && lf.length ? ` · فاضل ${num(lf.reduce((a, d) => a + d.left, 0))}` : ''}`, finished(p) ? 'soon' : ''); };
function areaView(a) {
  const P = live('pays').filter(x => x.area === a), y = today().slice(0, 4), plans = live('plans').filter(p => p.area === a).sort((x, z) => finished(x) - finished(z)), rm = {};
  P.forEach(x => { const r = ramOf(x); if (r) add(rm[r] = rm[r] || {}, x.cur, x.amt); });
  const lr = Object.keys(rm).sort().pop(), other = P.filter(x => !x.plan).sort((p, q) => p.date < q.date ? 1 : -1);
  let h = crumb(['fin', 'السجل المالي']) + headr(IC[a], AREA[a]) +
    stats([[money(sum(P)), 'كل اللي متسجل'], [money(sum(P.filter(x => x.date.startsWith(y)))), 'سنة ' + plain(y)], a === 'charity' ? [lr ? money(rm[lr]) : '—', lr ? `رمضان ${plain(lr)} هـ` : 'رمضان: لسه مش متسجل'] : [money(sum(P.filter(x => x.date.startsWith(curM())))), 'الشهر ده']]) +
    `<a class="btn" href="#fin-pay-${a}">+ ${a === 'buy' ? 'ضيف مشتريات أو مصروف' : 'سجّل دفعة'}</a>`;
  if (a === 'charity') h += `<div class="nlist">${row(0, 'fin-kids', IC.kids, 'طلبة القرآن', cntOf(live('people').filter(x => x.st === 'active').length, 'طالب واحد', 'طالبين', 'طلاب', 'طالب') + ' معانا، ووصلوا لفين')}</div>`;
  if (a !== 'buy') h += `<h2 class="sec">الالتزامات الثابتة</h2>${plans.length ? `<div class="nlist">${plans.map(planRow).join('')}</div>` : `<p class="muted">${a === 'inst' ? 'ضيف كل قسط: قيمته، ويوم كام، وباقي كام قسط. البرنامج هيفكرك قبله ويحسب الباقي.' : 'لسه مفيش التزامات.'}</p>`}<a class="btn alt" href="#fin-editplan-${a}">+ ${a === 'inst' ? 'ضيف قسط أو التزام' : 'ضيف كفالة أو التزام'}</a>`;
  h += `<h2 class="sec">${a === 'buy' ? 'الحركات' : 'دفعات مرة واحدة'}</h2>${payList(other)}`;
  draw(h);
}
const payTitle = x => x.title || (x.plan && byId('plans', x.plan) ? byId('plans', x.plan).name : AREA[x.area]);
const payList = l => l.length ? `<div class="fdl">${l.map(x => `<a class="fd" href="#fin-rec-${x.id}"><span><b>${esc(payTitle(x))}</b><small>${dName(x.date)}${x.plan ? ' · عن ' + (x.n > 1 ? `${mName(x.m)} ولمدة ${nMonths(x.n * ((byId('plans', x.plan) || {}).every || 1))}` : mName(x.m)) : ''}${x.rc ? ' · 📎 إيصال' : ''}${x.ram ? ' · رمضان' : ''}</small></span><span class="fr"><b>${m1(x.amt, x.cur)}</b></span></a>`).join('')}</div>` : '<p class="muted">لسه مفيش حاجة متسجلة هنا.</p>';
function planView(id) {
  const p = byId('plans', id); if (!p) return overview();
  const ps = paysOf(id), nx = nextDue(p), all = dues(p, p.count ? '2999-12' : [addM(curM(), 3), ...ps.map(x => addM(x.m, (x.n - 1) * (p.every || 1)))].sort().pop()), left = p.count ? all.reduce((a, d) => a + d.left, 0) : null;
  draw(crumb(['fin', 'السجل المالي'], ['fin-' + p.area, AREA[p.area]]) + headr(IC[p.area], p.name, `${m1(rate(p, curM()), p.cur)} ${EVERY[p.every || 1]}، يوم ${plain(p.day || 1)}`) +
    stats([[money(sum(ps)), 'دفعت لحد دلوقتي'], p.count ? [left ? m1(left, p.cur) : 'خلص ✓', `فاضل من ${cntOf(p.count, 'قسط واحد', 'قسطين', 'أقساط', 'قسط')}`] : [m1(rate(p, curM()) * 12 / (p.every || 1), p.cur), 'في السنة'], [nx ? mName(nx.ym) : '—', 'الدفعة الجاية']]) +
    (nx ? `<a class="btn" href="#fin-pay-${id}">+ دفعت</a>` : '') +
    (p.via || p.note ? `<div class="note">${p.via ? `<p><b>طريقة الدفع:</b> ${esc(p.via)}</p>` : ''}${p.note ? `<p>${esc(p.note)}</p>` : ''}</div>` : '') +
    `<h2 class="sec">شهر بشهر</h2><div class="fdl">${all.map(d => `<div class="fd"><span><b>${mFull(d.ym)}</b><small>${dName(d.date)}</small></span><span class="fr"><b>${m1(d.amt, p.cur)}</b>${chip(d)}</span></div>`).join('')}</div>
    <h2 class="sec">الدفعات</h2>${payList(ps.slice().reverse())}<div class="gap"><a class="btn alt" href="#fin-editplan-${id}">عدّل الالتزام</a></div>`);
}
function planForm(x) {
  const old = byId('plans', x), p = old || { area: x === 'inst' ? 'inst' : 'charity', cur: 'EGP', every: 1, day: 25, start: curM(), warn: 7 }, nx = old && nextDue(old);
  draw(crumb(['fin', 'السجل المالي'], ['fin-' + p.area, AREA[p.area]]) + headr('', old ? 'تعديل الالتزام' : p.area === 'inst' ? 'قسط أو التزام جديد' : 'كفالة أو التزام جديد') + `<form id="ff" class="ff">
    ${F.text('a1', 'الاسم', p.name, 'required maxlength="120"')}<div class="f2">${F.amt('a2', p.area === 'inst' ? 'قيمة القسط' : 'المبلغ', old ? rate(p, nx ? nx.ym : curM()) : '')}${F.sel('a3', 'العملة', CUR, p.cur)}</div>
    ${old ? F.text('a12', 'لو غيّرت المبلغ، يبدأ من شهر', nx ? nx.ym : curM(), 'type="month"') : ''}
    <div class="f2">${F.sel('a4', 'بيتكرر', EVERY, p.every)}${F.amt('a5', 'يوم كام في الشهر', p.day)}</div>
    <div class="f2">${F.text('a6', 'أول شهر', p.start, 'type="month" required')}${F.amt('a7', 'عدد الأقساط (سيبه فاضي لو مستمر)', p.count || '')}</div>
    ${F.amt('a8', 'فكّرني قبلها بكام يوم', p.warn)}${F.sel('a9', 'القسم', { charity: AREA.charity, inst: AREA.inst }, p.area)}
    ${F.text('a10', 'طريقة الدفع (من غير أرقام حسابات)', p.via)}${F.area('a11', 'ملاحظات', p.note)}
    ${old ? F.text('a13', 'وقفته من شهر (فاضي لو لسه شغال)', p.stop || '', 'type="month"') : ''}<p id="ferr" role="alert"></p><button class="btn">احفظ</button>${old ? '<button type="button" class="btn alt" id="dl">امسح الالتزام</button>' : ''}</form>`);
  $('#ff').onsubmit = async e => {
    e.preventDefault(); const a = toNum(val('a2')), day = toNum(val('a5')), w = toNum(val('a8')), ct = val('a7') ? toNum(val('a7')) : 0, st = val('a6');
    if (!val('a1')) return bad('اكتب الاسم.'); if (!(a > 0)) return bad('اكتب المبلغ أرقام بس.'); if (!(day >= 1 && day <= 31 && day % 1 === 0)) return bad('يوم الدفع لازم يكون من ١ لـ ٣١.');
    if (!isYM(st)) return bad('اختار أول شهر.'); if (!(ct >= 0 && ct <= 600 && ct % 1 === 0)) return bad('عدد الأقساط مش مظبوط.'); if (!(w >= 0 && w <= 60)) return bad('أيام التذكير من ٠ لـ ٦٠.');
    const q = { ...(old || { id: uid(), amt: a }), name: val('a1'), cur: val('a3'), every: +val('a4'), day, start: st, count: ct || null, warn: w, area: val('a9'), via: val('a10'), note: val('a11') };
    if (old) {
      const from = val('a12'), sp = val('a13'); if (sp && !isYM(sp)) return bad('شهر الإيقاف مش مظبوط.'); q.stop = sp || null;
      if (old.cur !== q.cur && paysOf(old.id).length) return bad('الالتزام ده عليه دفعات بالعملة القديمة. وقّفه واعمل واحد جديد بالعملة التانية.');
      if (a !== rate(p, nx ? nx.ym : curM())) { if (!isYM(from)) return bad('المبلغ الجديد يبدأ من شهر كام؟'); if (from <= st) { q.amt = a; q.rates = []; } else q.rates = [...(p.rates || []).filter(r => r.m < from), { m: from, a }]; }
      if (old.area !== q.area) for (const y of paysOf(old.id)) put('pays', { ...y, area: q.area });
    }
    put('plans', q); if (await save()) { toast('اتحفظ'); go('fin-plan-' + q.id); }
  };
  if (old) $('#dl').onclick = async () => {
    if (paysOf(old.id).length) return bad('الالتزام ده عليه دفعات متسجلة، فمسحه هيبوّظ الحسابات. الأحسن تكتب «وقفته من شهر».');
    if (confirm('تمسح الالتزام ده؟')) { kill('plans', old.id); await save(); go('fin-' + old.area); }
  };
}

/* one form for: paying one or several commitments with a single receipt, a one-off payment, or editing a record */
let NEWFILE = null;
function payForm(x, edit) {
  const old = edit && byId('pays', x); if (edit && !old) return logView();
  NEWFILE = null;
  const pl = old ? (old.plan && byId('plans', old.plan) ? [byId('plans', old.plan)] : []) : live('plans').filter(p => nextDue(p) && (!AREA[x] || p.area === x)).sort((a, b) => nextDue(a).date < nextDue(b).date ? -1 : 1);
  let mode = old ? (old.plan ? 'plan' : 'other') : x === 'buy' || !pl.length ? 'other' : 'plan';
  const area = old ? old.area : AREA[x] ? x : 'charity';
  draw(crumb(['fin', 'السجل المالي']) + headr('', old ? 'تعديل الحركة' : 'دفعت حاجة') + `<form id="ff" class="ff">
    ${old || !pl.length ? '' : `<div class="seg"><button type="button" data-m="plan">التزام ثابت أو قسط</button><button type="button" data-m="other">حاجة تانية</button></div>`}
    <div id="mp"><p class="muted">${old ? '' : 'علّم على كل اللي دفعته. لو تحويل واحد غطّى كذا حاجة، علّم عليهم كلهم.'}</p>${pl.map(p => { const nx = old ? { ym: old.m } : nextDue(p), on = old || p.id === x;
      return `<div class="pl" data-p="${p.id}"><label class="fc"><input type="checkbox" class="pc" ${on ? 'checked' : ''} ${old ? 'disabled' : ''}><span><b>${esc(p.name)}</b><small>${m1(rate(p, nx.ym), p.cur)} · ${mName(nx.ym)}</small></span></label>
      <div class="plb" ${on ? '' : 'hidden'}><div class="f3"><label class="fl">من شهر<input class="pm" type="month" value="${nx.ym}"></label><label class="fl">كام دفعة<input class="pn" inputmode="numeric" dir="ltr" value="${old ? old.n : 1}"></label><label class="fl">المبلغ (${CUR[p.cur]})<input class="pa" inputmode="decimal" dir="ltr" value="${old ? old.amt : nextDue(p).left}"></label></div></div></div>`; }).join('')}</div>
    <div id="mo">${F.sel('b1', 'القسم', AREA, area)}${F.text('b2', 'دفعت في إيه', old && !old.plan ? old.title : '', 'maxlength="160"')}<div class="f2">${F.amt('b3', 'المبلغ', old && !old.plan ? old.amt : '')}${F.sel('b4', 'العملة', CUR, old ? old.cur : area === 'buy' ? 'SAR' : 'EGP')}</div></div>
    <p class="fsum" id="tot"></p>
    ${F.text('b5', 'تاريخ الدفع', old ? old.date : today(), 'type="date" required')}
    <div id="ch">${F.sel('b6', 'نوعها', KIND, old ? old.kind : '')}${F.chk('b7', 'تبع مصاريف رمضان', old ? old.ram : isRam(today()))}</div>
    ${F.area('b8', 'ملاحظة', old ? old.note : '')}
    <label class="fl" for="b9">الإيصال (صورة أو PDF)<input id="b9" type="file" accept="image/*,application/pdf"></label><div id="pv"></div>
    <p id="ferr" role="alert"></p><button class="btn" id="sv">احفظ</button></form>`);
  const isC = () => mode === 'other' ? val('b1') === 'charity' : $$('.pl').some(r => $('.pc', r).checked && byId('plans', r.dataset.p).area === 'charity');
  const paint = () => {
    $('#mp').hidden = mode !== 'plan'; $('#mo').hidden = mode !== 'other'; $('#ch').hidden = !isC(); $$('.seg button').forEach(b => { b.classList.toggle('on', b.dataset.m === mode); b.setAttribute('aria-pressed', b.dataset.m === mode); });
    const o = {}; if (mode === 'plan') $$('.pl').forEach(r => { if ($('.pc', r).checked) add(o, byId('plans', r.dataset.p).cur, toNum($('.pa', r).value) || 0); });
    $('#tot').innerHTML = mode === 'plan' && !old ? `إجمالي اللي دفعته: <b>${moneyT(o)}</b>` : '';
  };
  $$('.seg button').forEach(b => b.onclick = () => { mode = b.dataset.m; paint(); });
  $$('.pl').forEach(r => { const p = byId('plans', r.dataset.p), re = () => { const m = $('.pm', r).value, n = toNum($('.pn', r).value); if (isYM(m) && n >= 1 && n <= 60) { const c = covered(p); let a = 0; for (let i = 0; i < n; i++) { const ym = addM(m, i * (p.every || 1)); a += Math.max(0, rate(p, ym) - (old ? 0 : c[ym] || 0)); } $('.pa', r).value = a; } paint(); };
    $('.pc', r).onchange = e => { $('.plb', r).hidden = !e.target.checked; paint(); }; $('.pm', r).onchange = re; $('.pn', r).oninput = re; $('.pa', r).oninput = paint; });
  $('#b1').onchange = () => { if (!old) $('#b4').value = val('b1') === 'buy' ? 'SAR' : 'EGP'; paint(); };
  $('#b5').onchange = () => { if (isD(val('b5'))) $('#b7').checked = isRam(val('b5')); };
  $('#b9').onchange = async e => { const f = e.target.files[0]; NEWFILE = null; $('#pv').innerHTML = ''; if (!f) return; try { NEWFILE = await shrink(f); showFile($('#pv'), NEWFILE); } catch (y) { e.target.value = ''; bad(y.message); } };
  paint();
  $('#ff').onsubmit = async e => {
    e.preventDefault(); const date = val('b5'); if (!isD(date)) return bad('اختار تاريخ الدفع.'); if (date > today()) return bad('التاريخ ده لسه ما جاش. سجّل الدفعة بعد ما تتدفع.');
    const out = [], c = isC(), ram = c && $('#b7').checked, hy = hijri(date), base = { date, note: val('b8'), kind: c ? val('b6') : '', ram, ramY: ram ? hy.year + (hy.month > 9 ? 1 : 0) : null };
    if (mode === 'plan') {
      for (const r of $$('.pl').filter(q => $('.pc', q).checked)) {
        const p = byId('plans', r.dataset.p), m = $('.pm', r).value, n = toNum($('.pn', r).value), a = toNum($('.pa', r).value);
        if (!isYM(m) || !(n >= 1 && n <= 60 && n % 1 === 0) || !(a > 0)) return bad(`راجع الشهر والمبلغ بتوع «${p.name}».`);
        if (!old && (covered(p)[m] || 0) >= rate(p, m) && !confirm(`${mName(m)} متسجل إنه مدفوع في «${p.name}». تسجل دفعة تانية عليه؟`)) return;
        out.push({ ...(old || { id: uid() }), ...base, area: p.area, plan: p.id, cur: p.cur, m, n, amt: a });
      }
      if (!out.length) return bad('علّم على الحاجة اللي دفعتها.');
    } else {
      const a = toNum(val('b3')); if (!val('b2')) return bad('اكتب دفعت في إيه.'); if (!(a > 0)) return bad('اكتب المبلغ أرقام بس.');
      out.push({ ...(old || { id: uid() }), ...base, area: val('b1'), plan: null, title: val('b2'), cur: val('b4'), amt: a });
    }
    $('#sv').disabled = true;
    try { if (NEWFILE) { const id = uid(); await fPut(id, NEWFILE); const was = old && old.rc; out.forEach(o => o.rc = id); out.forEach(o => put('pays', o)); if (was) await dropFile(was); } else out.forEach(o => put('pays', o)); }
    catch (y) { $('#sv').disabled = false; return bad('الإيصال ما اتحفظش. جرّب صورة أصغر.'); }
    if (await save()) { toast(c ? 'اتسجلت، تقبّل الله منك' : 'اتسجلت في السجل'); go(old ? 'fin-rec-' + old.id : 'fin'); } else $('#sv').disabled = false;
  };
}
const dropFile = async id => { if (id && !live('pays').some(x => x.rc === id)) await fDel(id).catch(() => {}); };
const OKT = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
async function shrink(f) { // receipts are stored small, so the phone does not fill up
  if (f.type === 'application/pdf') { if (f.size > 6e6) throw Error('ملف الـ PDF أكبر من ٦ ميجا.'); return { type: f.type, blob: new Blob([await f.arrayBuffer()], { type: f.type }) }; }
  const u = URL.createObjectURL(f);
  try {
    const im = new Image(); im.src = u; await im.decode(); const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .82)); if (!b) throw 0; return { type: 'image/jpeg', blob: b };
  } catch (e) { throw Error('الصورة دي ما فتحتش. خد لها سكرين شوت وجرّب تاني.'); } finally { URL.revokeObjectURL(u); }
}
function showFile(el, f) {
  const u = URL.createObjectURL(f.blob); setTimeout(() => URL.revokeObjectURL(u), 6e5);
  el.innerHTML = f.type === 'application/pdf' ? `<a class="btn alt" href="${u}" target="_blank" rel="noopener">افتح الإيصال (PDF)</a>` : `<figure class="rc"><img src="${u}" alt="صورة الإيصال"></figure>`;
}
async function recView(id) {
  const x = byId('pays', id); if (!x) return logView();
  draw(crumb(['fin', 'السجل المالي'], ['fin-log', 'كل الحركات']) + headr(IC[x.area], payTitle(x), dName(x.date)) + stats([[m1(x.amt, x.cur), 'المبلغ'], [x.plan ? mName(x.m) : AREA[x.area], x.plan ? (x.n > 1 ? `أول شهر من ${cntOf(x.n, 'دفعة', 'دفعتين', 'دفعات', 'دفعة')}` : 'عن شهر') : 'القسم'], [KIND[x.kind || ''], x.ram ? 'تبع رمضان' : 'نوعها']]) +
    (x.note ? `<div class="note"><p>${esc(x.note)}</p></div>` : '') + `<div id="rcb">${x.rc ? '<p class="muted">جارٍ فتح الإيصال…</p>' : '<p class="muted">مفيش إيصال. تقدر تضيفه من «عدّل».</p>'}</div>
    <div class="gap"><a class="btn" href="#fin-edit-${id}">عدّل</a><button class="btn alt" id="dl">امسح الحركة</button></div>`);
  $('#dl').onclick = async () => { if (!confirm('تمسح الحركة دي وإيصالها؟ مش هترجع.')) return; kill('pays', id); await save(); await dropFile(x.rc); toast('اتمسحت'); go('fin-log'); };
  if (x.rc) { const f = await fGet(x.rc).catch(() => null), b = $('#rcb'); if (b) f ? showFile(b, f) : b.innerHTML = '<p class="muted">الإيصال مش موجود على الجهاز ده.</p>'; }
}
let LF = 'all';
function logView() {
  const all = live('pays').sort((a, b) => a.date < b.date ? 1 : a.date > b.date ? -1 : b.u - a.u), l = all.filter(x => LF === 'all' || (LF === 'rc' ? !x.rc : x.area === LF));
  draw(crumb(['fin', 'السجل المالي']) + headr(IC.log, 'كل الحركات والإيصالات') + `<div class="tfil">${[['all', 'الكل'], ...Object.entries(AREA), ['rc', 'من غير إيصال']].map(([k, n]) => `<button class="fchip" data-f="${k}" aria-pressed="${k === LF}">${n}</button>`).join('')}</div>
    <p class="fsum">الإجمالي: <b>${moneyT(sum(l))}</b></p>${payList(l)}<div class="gap"><a class="btn" href="#fin-pay">+ دفعت حاجة</a></div>`);
  $$('.fchip', V).forEach(b => b.onclick = () => { LF = b.dataset.f; logView(); });
}
let RY = null;
function reportView() {
  const P = live('pays'), first = [S.start, ...P.map(x => x.date.slice(0, 7))].filter(Boolean).sort()[0] || curM(), ys = []; for (let y = +first.slice(0, 4); y <= +curM().slice(0, 4); y++) ys.push(String(y));
  if (!ys.includes(RY)) RY = ys[ys.length - 1];
  const Y = P.filter(x => x.date.startsWith(RY)), C = Object.keys(CUR).filter(c => Y.some(x => x.cur === c)), ms = []; for (let m = RY + '-01'; m <= RY + '-12' && m <= curM(); m = addM(m, 1)) if (m >= first) ms.push(m);
  const at = (c, m, a) => Y.filter(x => x.cur === c && (!m || x.date.startsWith(m)) && (!a || x.area === a)).reduce((s, x) => s + x.amt, 0), cell = n => n ? num(n) : '—';
  const rm = {}; P.forEach(x => { const r = ramOf(x); if (r) add(rm[r] = rm[r] || {}, x.cur, x.amt); });
  const yr = {}; for (let i = 0; i < 12; i++) { const m = addM(curM(), i + 1); for (const d of allDues(m)) if (d.ym === m) add(yr[d.p.area] = yr[d.p.area] || {}, d.p.cur, d.amt); }
  const kd = {}; Y.filter(x => x.area === 'charity').forEach(x => add(kd[x.kind || ''] = kd[x.kind || ''] || {}, x.cur, x.amt));
  const gaps = ms.filter(m => !Y.some(x => x.date.startsWith(m)));
  draw(crumb(['fin', 'السجل المالي']) + headr(IC.report, 'الملخص') + (ys.length > 1 ? `<div class="tfil">${ys.map(y => `<button class="fchip" data-y="${y}" aria-pressed="${y === RY}">${plain(y)}</button>`).join('')}</div>` : '') +
    stats([[money(sum(Y)), 'كل اللي دفعته في ' + plain(RY)], [money(sum(Y.filter(x => x.area === 'charity'))), 'منهم للخير'], [money(sum(Y.filter(x => x.area !== 'charity'))), 'أقساط ومشتريات']]) +
    `<h2 class="sec">شهر بشهر</h2>${C.length ? C.map(c => `<h3 class="grp">بالـ${CUR[c]}</h3><div class="tw"><table class="ft"><thead><tr><th>الشهر</th><th>الخير</th><th>أقساط</th><th>مشتريات</th><th>المجموع</th></tr></thead><tbody>${ms.map(m => `<tr><td>${plain(m.slice(5))}</td>${['charity', 'inst', 'buy', ''].map(a => `<td>${cell(at(c, m, a))}</td>`).join('')}</tr>`).join('')}<tr class="tt"><td>السنة</td>${['charity', 'inst', 'buy', ''].map(a => `<td>${cell(at(c, '', a))}</td>`).join('')}</tr></tbody></table></div>`).join('') : '<p class="muted">مفيش دفعات في السنة دي.</p>'}
    ${gaps.length ? `<p class="muted">مفيش أي دفعات متسجلة بتاريخ: ${gaps.map(m => mName(m)).join('، ')}. لو دفعت فيها، سجّلها بتاريخها القديم عشان المجموع يبقى صح.</p>` : ''}
    <h2 class="sec">رمضان</h2>${Object.keys(rm).length ? `<div class="fdl">${Object.keys(rm).sort().reverse().map(y => `<div class="fd"><span><b>رمضان ${plain(y)} هـ</b></span><span class="fr"><b>${moneyT(rm[y])}</b></span></div>`).join('')}</div>` : '<p class="muted">لسه مفيش مصاريف متعلّم عليها «تبع رمضان».</p>'}
    <h2 class="sec">الخير في ${plain(RY)} حسب النوع</h2>${Object.keys(kd).length ? `<div class="fdl">${Object.keys(kd).map(k => `<div class="fd"><span><b>${KIND[k]}</b></span><span class="fr"><b>${moneyT(kd[k])}</b></span></div>`).join('')}</div>` : '<p class="muted">لسه مفيش.</p>'}
    <h2 class="sec">الـ ١٢ شهر الجايين</h2><p class="muted">الالتزامات الثابتة بس، بالمبالغ الحالية، حتى لو جزء منها مدفوع مقدم.</p><div class="fdl">${Object.keys(yr).map(a => `<div class="fd"><span><b>${AREA[a]}</b></span><span class="fr"><b>${moneyT(yr[a])}</b></span></div>`).join('') || '<p class="muted">مفيش التزامات.</p>'}</div>`);
  $$('.fchip', V).forEach(b => b.onclick = () => { RY = b.dataset.y; reportView(); });
}
const lastP = k => (k.log || []).slice().sort((a, b) => a.d < b.d ? 1 : -1)[0];
function kidsView() {
  const l = live('people'); let h = crumb(['fin', 'السجل المالي'], ['fin-charity', AREA.charity]) + headr(IC.kids, 'طلبة القرآن');
  for (const s of Object.keys(PST)) { const g = l.filter(k => k.st === s); if (g.length) h += `<h2 class="sec">${PST[s]} (${plain(g.length)})</h2><div class="nlist">${g.map((k, i) => { const p = lastP(k); return row(i + 1, 'fin-kid-' + k.id, '', esc(k.name), [k.grade, p && p.n ? 'وصل: ' + p.n : ''].filter(Boolean).map(esc).join(' · '), s === 'left' ? 'soon' : ''); }).join('')}</div>`; }
  draw(h + (l.length ? '' : '<p class="muted">لسه مفيش طلبة متسجلين.</p>') + '<div class="gap"><a class="btn" href="#fin-editkid">+ ضيف طالب</a></div>');
}
function kidView(id) {
  const k = byId('people', id); if (!k) return kidsView();
  const lg = (k.log || []).map((x, i) => ({ ...x, i })).sort((a, b) => a.d < b.d ? 1 : -1);
  draw(crumb(['fin', 'السجل المالي'], ['fin-charity', AREA.charity], ['fin-kids', 'طلبة القرآن']) + headr(IC.kids, k.name, esc([k.grade, PST[k.st]].filter(Boolean).join(' · '))) +
    `<div class="note">${k.join ? `<p><b>معانا من:</b> ${mFull(k.join)}</p>` : ''}${k.from ? `<p><b>بدأ من:</b> ${esc(k.from)}</p>` : ''}${k.note ? `<p>${esc(k.note)}</p>` : ''}</div>
    <h2 class="sec">سجل التقدم</h2>${lg.length ? `<div class="fdl">${lg.map(x => `<div class="fd kd"><span><small>${dName(x.d)}</small><b>${x.n ? 'الجديد: ' + esc(x.n) : ''}</b>${x.r ? `<small>المراجعة: ${esc(x.r)}</small>` : ''}</span><button class="fx" data-i="${x.i}" aria-label="امسح التقرير ده">✕</button></div>`).join('')}</div>` : '<p class="muted">لسه مفيش تقارير.</p>'}
    <h2 class="sec">تقرير جديد</h2><form id="ff" class="ff">${F.text('c1', 'التاريخ', today(), 'type="date" required')}${F.text('c2', 'الجديد وصل لفين', '')}${F.text('c3', 'المراجعة', '')}<p id="ferr" role="alert"></p><button class="btn">ضيف التقرير</button></form>
    <div class="gap"><a class="btn alt" href="#fin-editkid-${id}">عدّل بيانات الطالب</a></div>`);
  $('#ff').onsubmit = async e => { e.preventDefault(); if (!isD(val('c1'))) return bad('اختار التاريخ.'); if (!val('c2') && !val('c3')) return bad('اكتب الجديد أو المراجعة.'); put('people', { ...k, log: [...(k.log || []), { d: val('c1'), n: val('c2'), r: val('c3') }] }); if (await save()) { toast('اتضاف التقرير'); kidView(id); } };
  $$('.fx', V).forEach(b => b.onclick = async () => { if (!confirm('تمسح التقرير ده؟')) return; put('people', { ...k, log: k.log.filter((_, i) => i !== +b.dataset.i) }); await save(); kidView(id); });
}
function kidForm(id) {
  const old = byId('people', id), k = old || { st: 'active', join: curM() };
  draw(crumb(['fin', 'السجل المالي'], ['fin-charity', AREA.charity], ['fin-kids', 'طلبة القرآن']) + headr('', old ? 'تعديل بيانات الطالب' : 'طالب جديد') + `<form id="ff" class="ff">${F.text('d1', 'الاسم', k.name, 'required maxlength="120"')}${F.text('d2', 'الصف', k.grade)}${F.sel('d3', 'الحالة', { active: 'معانا', reward: 'مكافأة بس', left: 'خرج' }, k.st)}${F.text('d4', 'معانا من شهر', k.join || '', 'type="month"')}${F.text('d5', 'بدأ الحفظ من', k.from)}${F.area('d6', 'ملاحظات', k.note)}<p id="ferr" role="alert"></p><button class="btn">احفظ</button>${old ? '<button type="button" class="btn alt" id="dl">امسح الطالب</button>' : ''}</form>`);
  $('#ff').onsubmit = async e => { e.preventDefault(); if (!val('d1')) return bad('اكتب الاسم.'); if (val('d4') && !isYM(val('d4'))) return bad('الشهر مش مظبوط.'); const q = { ...(old || { id: uid(), log: [] }), name: val('d1'), grade: val('d2'), st: val('d3'), join: val('d4'), from: val('d5'), note: val('d6') }; put('people', q); if (await save()) { toast('اتحفظ'); go('fin-kid-' + q.id); } };
  if (old) $('#dl').onclick = async () => { if (confirm('تمسح الطالب وتقاريره؟ لو خرج بس، غيّر الحالة لـ «خرج».')) { kill('people', id); await save(); go('fin-kids'); } };
}

/* ---------- backup, restore, calendar ---------- */
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
const un64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const keyOf = async (pw, salt) => crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 400000 }, await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
async function pack(pw) {
  const files = {}; for (const id of new Set(live('pays').map(x => x.rc).filter(Boolean))) { const f = await fGet(id); if (f) files[id] = { type: f.type, data: b64(new Uint8Array(await f.blob.arrayBuffer())) }; }
  const raw = new TextEncoder().encode(JSON.stringify({ app: 'ewz-fin', v: 1, start: S.start, plans: S.plans, pays: S.pays, people: S.people, files })), salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  return JSON.stringify({ app: 'ewz-fin-enc', v: 1, salt: b64(salt), iv: b64(iv), data: b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(pw, salt), raw))) });
}
const okId = s => typeof s === 'string' && /^[a-z0-9]{1,40}$/i.test(s), okS = s => s == null || typeof s === 'string', okN = n => typeof n === 'number' && isFinite(n) && n >= 0;
const CHECK = {
  plans: x => okS(x.name) && okN(x.amt) && CUR[x.cur] && ['charity', 'inst'].includes(x.area) && isYM(x.start) && EVERY[x.every] && okN(x.day) && (x.count == null || okN(x.count)) && (!x.stop || isYM(x.stop)) && okS(x.via) && okS(x.note) && (x.rates || []).every(r => isYM(r.m) && okN(r.a)),
  pays: x => isD(x.date) && okN(x.amt) && CUR[x.cur] && AREA[x.area] && (!x.plan || (okId(x.plan) && isYM(x.m) && okN(x.n) && x.n >= 1 && x.n <= 60)) && (!x.rc || okId(x.rc)) && okS(x.title) && okS(x.note) && (!x.kind || KIND[x.kind]),
  people: x => okS(x.name) && PST[x.st] && okS(x.grade) && okS(x.from) && okS(x.note) && (!x.join || isYM(x.join)) && (x.log || []).every(l => isD(l.d) && okS(l.n) && okS(l.r))
};
async function restore(o) { // merges: for the same item the newer edit wins, so two devices can be brought together
  if (!o || o.app !== 'ewz-fin') throw Error('الملف ده مش ملف السجل المالي.');
  for (const k of Object.keys(CHECK)) if (!Array.isArray(o[k]) || !o[k].every(x => x && okId(x.id) && okN(x.u) && (x.del || CHECK[k](x)))) throw Error('الملف ناقص أو فيه بيانات مش مظبوطة، فما غيّرتش حاجة.');
  let n = 0;
  for (const [id, f] of Object.entries(o.files || {})) if (okId(id) && f && OKT.includes(f.type) && typeof f.data === 'string') await fPut(id, { type: f.type, blob: new Blob([un64(f.data)], { type: f.type }) });
  for (const k of Object.keys(CHECK)) for (const x of o[k]) { const i = S[k].findIndex(y => y.id === x.id); if (i < 0) { S[k].push(x); n++; } else if (x.u > S[k][i].u) { S[k][i] = x; n++; } }
  if (isYM(o.start || '') && (!S.start || o.start < S.start)) S.start = o.start;
  if (!await save()) throw Error('الجهاز رفض الحفظ.'); return n;
}
async function give(name, type, text) {
  const f = new File([text], name, { type });
  if (/android|iphone|ipad/i.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === 'AbortError') return false; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); return true;
}
function ics() { // neutral wording on purpose: a calendar can be seen by other people
  const ds = [...new Set(allDues(addM(curM(), 12)).filter(d => d.left > 0 && d.date >= today()).map(d => d.date))].sort(), st = new Date().toISOString().replace(/[-:]|\.\d+/g, '');
  const al = t => ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:راجع Dr EWZ Notes', 'TRIGGER:' + t, 'END:VALARM'];
  return { n: ds.length, t: ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dr EWZ Notes//AR', ...ds.flatMap(d => { const x = d.replace(/-/g, ''); return ['BEGIN:VEVENT', `UID:ewz-${x}@notes`, 'DTSTAMP:' + st, `DTSTART:${x}T100000`, `DTEND:${x}T101500`, 'SUMMARY:راجع Dr EWZ Notes', ...al('-P3D'), ...al('PT0S'), 'END:VEVENT']; }), 'END:VCALENDAR', ''].join('\r\n') };
}
function dataView() {
  draw(crumb(['fin', 'السجل المالي']) + headr(IC.data, 'النسخة الاحتياطية والتذكيرات') + `<div class="note"><p>كل بياناتك وإيصالاتك محفوظة <b>على الجهاز ده بس</b>. مفيش حاجة منها بتترفع على الإنترنت ولا على GitHub. فلو مسحت بيانات المتصفح أو غيّرت الموبايل، النسخة الاحتياطية هي اللي بترجّعها.</p></div>
    <h2 class="sec">١. حمّل ملف بيانات</h2><p class="muted">نسخة احتياطية، أو ملف من جهازك التاني. بيضيف على الموجود، ولو نفس الحاجة موجودة بياخد الأحدث.</p><form id="fi" class="ff"><label class="fl" for="e1">الملف<input id="e1" type="file"></label><div id="pwb" hidden>${F.text('e2', 'باسورد النسخة', '', 'type="password" dir="ltr"')}</div><p id="ierr" class="er" role="alert"></p><button class="btn">حمّل الملف</button></form>
    <h2 class="sec">٢. احفظ نسخة احتياطية</h2><p class="muted">${S.backup ? 'آخر نسخة: ' + dName(iso(new Date(S.backup))) + '.' : 'لسه مفيش نسخة.'} الملف بيتقفل بالباسورد اللي هتكتبه. لو نسيته، محدش يقدر يفتحه، فاختار واحد فاكره.</p><form id="fe" class="ff">${F.text('e3', 'باسورد النسخة (٨ حروف أو أكتر)', '', 'type="password" autocomplete="new-password" dir="ltr"')}${F.text('e4', 'اكتبه تاني', '', 'type="password" autocomplete="new-password" dir="ltr"')}<p id="eerr" class="er" role="alert"></p><button class="btn">احفظ نسخة</button></form>
    <h2 class="sec">٣. تذكير والبرنامج مقفول</h2><p class="muted">البرنامج بيحذرك أول ما تفتحه. ولو عايز الموبايل ينبهك لوحده، ضيف المواعيد لتقويمك. التنبيه مكتوب فيه «راجع Dr EWZ Notes» بس، من غير أسامي ولا مبالغ.</p><button class="btn alt" id="ic">ملف مواعيد السنة للتقويم</button>`);
  $('#fi').onsubmit = async e => {
    e.preventDefault(); const er = $('#ierr'), f = $('#e1').files[0]; er.textContent = ''; if (!f) { er.textContent = 'اختار الملف الأول.'; return; }
    try {
      let o; try { o = JSON.parse(await f.text()); } catch (y) { throw Error('الملف ده مش ملف السجل المالي.'); }
      if (o && o.app === 'ewz-fin-enc') {
        const pw = $('#e2').value; if (!pw) { $('#pwb').hidden = false; $('#e2').focus(); er.textContent = 'النسخة دي مقفولة. اكتب الباسورد بتاعها.'; return; }
        er.textContent = 'ثانية واحدة…'; try { o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(o.iv) }, await keyOf(pw, un64(o.salt)), un64(o.data)))); } catch (y) { throw Error('الباسورد مش مظبوط.'); }
      }
      const n = await restore(o); toast(n ? `اتحمّل: ${cntOf(n, 'بند واحد', 'بندين', 'بنود', 'بند')}` : 'كل اللي في الملف موجود عندك'); go('fin');
    } catch (y) { er.textContent = y.message; }
  };
  $('#fe').onsubmit = async e => {
    e.preventDefault(); const er = $('#eerr'), a = $('#e3').value; er.textContent = ''; if (a.length < 8) { er.textContent = 'الباسورد أقل من ٨ حروف.'; return; } if (a !== $('#e4').value) { er.textContent = 'الاتنين مش زي بعض.'; return; }
    er.textContent = 'ثانية واحدة…'; try { if (await give(`ewz-backup-${today()}.json`, 'application/json', await pack(a))) { S.backup = Date.now(); await save(false); toast('النسخة جاهزة. احفظها في مكان أمين.'); dataView(); } else er.textContent = ''; } catch (y) { er.textContent = 'النسخة ما اتعملتش. جرّب تاني.'; }
  };
  $('#ic').onclick = async () => { const c = ics(); c.n ? await give('ewz-reminders.ics', 'text/calendar', c.t) : toast('مفيش مواعيد جاية.'); };
}

function render() {
  if (!V) return; const [a, b] = PARTS;
  if (FAIL) draw(crumb() + headr(IC.fin, 'السجل المالي') + '<div class="empty"><p>المتصفح ده مانع التخزين على الجهاز، فالسجل مش هيشتغل. لو فاتح نافذة خفية، افتح البرنامج من نافذة عادية.</p></div>');
  else if (!READY) draw('<p class="muted">جارٍ التحميل…</p>');
  else (({ charity: () => areaView('charity'), inst: () => areaView('inst'), buy: () => areaView('buy'), plan: () => planView(b), editplan: () => planForm(b), pay: () => payForm(b), rec: () => recView(b), edit: () => payForm(b, true), log: logView, report: reportView, kids: kidsView, kid: () => kidView(b), editkid: () => kidForm(b), data: dataView })[a] || overview)();
  scrollTo(0, 0);
}
window.FIN = {
  icon: IC.fin,
  view(el, parts) { V = el; PARTS = parts; render(); },
  sub: () => { if (!READY || FAIL) return ''; const n = urgent().length; return n ? cntOf(n, 'تنبيه واحد محتاجك', 'تنبيهين محتاجينك', 'تنبيهات محتاجاك', 'تنبيه محتاجك') : 'الالتزامات والأقساط والمصاريف'; },
  hot: () => READY && !FAIL && urgent().length > 0,
  parent: p => !p[1] ? 'home' : ({ kid: 'fin-kids', editkid: 'fin-kids', rec: 'fin-log', edit: 'fin-log', kids: 'fin-charity' })[p[1]] || 'fin',
  start(cb) { onready = cb; init(); }
};
})();
