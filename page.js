// صفحتي: quick links to his public page and accounts, plus Facebook's own page widget.
// Public links only. No tokens, keys or private addresses in this file (the repo is public).
(() => {
'use strict';
const FB = 'https://www.facebook.com/dr.Eslam.wasfy';
const IC = p => `<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const LINKS = [
  { k: 'fb', ar: 'صفحتي على فيسبوك', en: 'My Facebook page', sub: 'اهتمام من القلب', sub_en: 'Ihtimam min al-qalb', url: FB,
    ic: IC('<rect x="8" y="8" width="48" height="48" rx="12"/><path d="M36 56V34h7l1-8h-8v-5c0-2 1-4 4-4h4v-7h-6c-7 0-10 4-10 10v6h-6v8h6v22"/>') },
  { k: 'inbox', ar: 'الرسايل والتعليقات', en: 'Messages and comments', sub: 'فيسبوك وإنستجرام في مكان واحد', sub_en: 'Meta Business Suite inbox (Facebook and Instagram)', url: 'https://business.facebook.com/latest/inbox/all',
    ic: IC('<path d="M8 14h48v30H26l-12 10V44H8z"/><path d="M18 26h28M18 34h18"/>') },
  { k: 'tt', ar: 'تيك توك', en: 'TikTok', sub: '@eslam.wasfy0', sub_en: '@eslam.wasfy0', url: 'https://www.tiktok.com/@eslam.wasfy0',
    ic: IC('<path d="M36 8v32a10 10 0 1 1-10-10"/><path d="M36 8c1 7 6 12 14 13"/>') },
  { k: 'li', ar: 'لينكد إن', en: 'LinkedIn', sub: 'بروفايلي', sub_en: 'My profile', url: 'https://www.linkedin.com/in/eslam-zaher-a04727272',
    ic: IC('<rect x="8" y="8" width="48" height="48" rx="8"/><path d="M20 28v18M20 19v1M30 46V28M30 36c0-5 3-8 7-8s7 3 7 8v10"/>') }
];
const en = () => window.EWZ && EWZ.en();
const T = (ar, e) => en() ? e : ar;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = IC('<circle cx="32" cy="20" r="10"/><path d="M12 56c2-12 10-18 20-18s18 6 20 18"/><path d="M46 10l4-4M52 18h5"/>');

function css() {
  if (document.getElementById('pg-css')) return;
  const s = document.createElement('style'); s.id = 'pg-css';
  s.textContent = `.pgw{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:14px 0 22px}
.pgb{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-height:104px;padding:12px 8px;background:var(--card);border:1.5px solid var(--line);border-bottom:3.5px solid color-mix(in srgb,var(--br) 35%,var(--line));border-radius:16px;text-decoration:none;color:inherit;text-align:center;box-shadow:0 6px 14px -12px rgba(60,15,30,.55)}
.pgb:active{transform:translateY(2px);border-bottom-width:1.5px}.pgb:focus-visible{outline:3px solid var(--acc);outline-offset:2px}
.pgb svg{width:34px;height:34px;color:var(--br)}.pgb b{font-size:.98em}.pgb small{color:var(--mute);font-size:.78em;line-height:1.35}
.pgf{background:var(--card);border:1.5px solid var(--line);border-radius:16px;padding:10px;overflow:hidden}
.pgf iframe{display:block;width:100%;height:620px;border:0;border-radius:10px;background:var(--soft)}
.pgn{color:var(--mute);font-size:.84em;margin:10px 4px 0;line-height:1.6}.pgn a{color:var(--br);font-weight:700}`;
  document.head.appendChild(s);
}

function show() {
  css();
  const V = EWZ.V;
  const btns = LINKS.map(l => `<a class="pgb" href="${esc(l.url)}" target="_blank" rel="noopener">${l.ic}<b>${esc(T(l.ar, l.en))}</b><small>${esc(T(l.sub, l.sub_en))}</small></a>`).join('');
  V.innerHTML = `<div class="crumb"></div><div class="nhead"><span class="nhi">${icon}</span><div><h1>${T('صفحتي', 'My page')}</h1><div class="sub">${T('كل حساباتي في مكان واحد', 'All my accounts in one place')}</div></div></div>
<div class="pgw">${btns}</div>
<h2 class="sec2">${T('آخر بوستات الصفحة', 'Latest page posts')}</h2>
<div class="pgf" id="pgf">${navigator.onLine === false ? '' : '<div id="pgi"></div>'}</div>
<p class="pgn" id="pgn">${T('ده عرض فيسبوك نفسه لآخر البوستات. لو الصندوق فضل فاضي (مثلًا من غير نت أو المتصفح مانع فيسبوك)، افتح', 'This is Facebook\'s own view of the latest posts. If the box stays empty (no internet, or the browser blocks Facebook), open')} <a href="${FB}" target="_blank" rel="noopener">${T('الصفحة على فيسبوك', 'the page on Facebook')}</a>.</p>`;
  scrollTo(0, 0);
  const box = document.getElementById('pgi');
  if (!box) { document.getElementById('pgf').hidden = true; return; }
  // Facebook's widget needs a pixel width between 180 and 500.
  const w = Math.max(180, Math.min(500, Math.floor(box.clientWidth || 340)));
  const src = 'https://www.facebook.com/plugins/page.php?' + new URLSearchParams({
    href: FB, tabs: 'timeline', width: w, height: 620, small_header: 'true', adapt_container_width: 'true',
    hide_cover: 'false', show_facepile: 'false', locale: en() ? 'en_US' : 'ar_AR'
  });
  const f = document.createElement('iframe');
  f.src = src; f.title = T('آخر بوستات صفحة اهتمام من القلب', 'Latest posts from the page'); f.loading = 'lazy';
  f.setAttribute('allow', 'encrypted-media; clipboard-write'); f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
  f.onerror = () => { document.getElementById('pgf').hidden = true; };
  box.replaceWith(f);
}

window.PG = { show, icon };
})();
