// تذكير كل أسبوعين بحفظ نسخة من ملفات خادم القرآن الكريم على جوجل درايف.
// This repository is public: no private links here. The download is the public copy of the public site.
(() => {
'use strict';
const EVERY = 14, FIRST = '2027-01-08', URL_ = 'https://github.com/khadim-quran/khadim-quran.github.io/archive/refs/heads/main.zip';
const p2 = n => String(n).padStart(2, '0'), iso = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`, inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return iso(d); };
let X = null; // { S, save, en, toast, redraw }
const next = () => (X.S.bkp && X.S.bkp.next) || FIRST, due = () => X && iso(new Date()) >= next();
const L = (a, e) => X.en() ? e : a;
const put = async () => { try { await (await caches.open('ewz-day')).put('./ewz-day/bk', new Response(JSON.stringify(next()))); } catch (e) {} }; // the service worker reads this date
function card() {
  if (!due()) return '';
  return `<section class="bkc" id="bkc"><b>${L('احفظ نسخة من خادم القرآن الكريم', 'Save a copy of Khadim al-Quran')}</b>
  <p>${L('عدّى أسبوعين. نزّل الملف، وحطه على جوجل درايف في فولدر «ملفات خادم القرآن الكريم».', 'Two weeks have passed. Download the file and put it in its Google Drive folder.')}</p>
  <a class="btn" href="${URL_}">${L('1. نزّل الملف', '1. Download the file')}</a><button class="btn" type="button" data-bk="${EVERY}">${L('2. تم، حطيته على درايف', '2. Done, it is on Drive')}</button><button class="bkl" type="button" data-bk="1">${L('فكّرني بكرة', 'Remind me tomorrow')}</button></section>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-bk]'); if (!b || !X) return;
  const n = +b.dataset.bk; X.S.bkp = { next: inDays(n), t: Date.now() }; X.save(); put();
  const c = document.getElementById('bkc'); if (c) c.remove();
  X.toast(n > 1 ? L('تمام. هفكرك بعد أسبوعين إن شاء الله', 'Done. Next reminder in two weeks') : L('هفكرك بكرة إن شاء الله', 'I will remind you tomorrow'));
});
window.BKP = { init(x) { X = x; put(); }, card };
})();
