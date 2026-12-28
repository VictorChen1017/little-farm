import { syncBiomes } from './unlock.js';
import { load, S } from './store.js';
import { restoreOnce } from './items.js';
import { registerPages, go, toast, h } from './ui.js';
import { tick } from './sound.js';
import { el as artEl } from './art.js';
import * as farm from './farm.js';
import * as draw from './draw.js';
import * as codex from './codex.js';
import * as wardrobe from './wardrobe.js';
import * as editor from './editor.js';
import * as bag from './bag.js';
import { intro } from './intro.js';
import { startGuide } from './guide.js';
import { syncTime } from './hunt.js';
import { whatsNew } from './devtools.js';
import { backupNudge } from './backup.js';
import { IS_BETA } from './version.js';
import { fromLink } from './share.js';
import { seasonNote } from './seasonnote.js';

registerPages({ farm, draw, codex, wardrobe, editor, bag });
document.addEventListener('gesturestart', e => e.preventDefault());
// 暫時只認一根手指：畫布上第二根以後的觸點全部忽略（避免多指時畫面跳動）
let activePtr = null;
const onlyOne = e => {
  if (e.target?.tagName !== 'CANVAS' || e.target.classList.contains('booth-cv') || e.target.classList.contains('paper')) return; // 拍貼機、畫畫頁可以雙指縮放
  if (e.type === 'pointerdown') { if (activePtr === null) activePtr = e.pointerId; else if (e.pointerId !== activePtr) { e.stopImmediatePropagation(); e.preventDefault(); } }
  else if (activePtr !== null && e.pointerId !== activePtr) { e.stopImmediatePropagation(); e.preventDefault(); }
};
for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) window.addEventListener(t, onlyOne, { capture: true, passive: false });
for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, e => { if (e.pointerId === activePtr) activePtr = null; });
window.addEventListener('touchstart', e => { if (e.touches.length > 1 && e.target?.tagName === 'CANVAS') e.preventDefault(); }, { passive: false });
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
const TAB_ART = { farm: 'sprout', draw: 'pencil', bag: 'backpack', codex: 'book', wardrobe: 'dress' };
document.querySelectorAll('#tabs button').forEach(b => { b.querySelector('b').replaceChildren(artEl(TAB_ART[b.dataset.tab], 26)); b.addEventListener('click', () => { tick(); go(b.dataset.tab); }); });
// 以前送出去的專屬連結帶有 ?k=：照常打開遊戲，只把這段從網址列拿掉
function dropKey() {
  try { const u = new URL(location.href); if (!u.searchParams.has('k')) return; u.searchParams.delete('k'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch { }
}
(async () => {
  try { await navigator.storage?.persist?.(); } catch { }
  await load();
  syncBiomes(); // 6.1：解鎖門檻降低，舊存檔打開時補開已經達到的生態區
  restoreOnce(); // 5.4：拿過但用掉的珍藏補回來
  if (!S.meta.seKey) seasonNote(); // 5.8：第一次打開（或剛更新）只記下現在的季節，不算換季
  dropKey();
  try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); } catch { }
  document.getElementById('loading')?.remove();
  go('farm');
  // 取名、新手教學或更新說明卡
  // 朋友傳來的連結（#lf=代碼）：新玩家取完名、教完再問要不要收下
  if (!S.meta.owner || !S.meta.tut) intro(() => { go(S.creatures.some(c => !c.isDraft) ? 'farm' : 'draw'); fromLink(); }); else if (!fromLink() && !whatsNew() && !seasonNote()) backupNudge();
  if (IS_BETA) document.body.classList.add('beta');
  syncTime(); startGuide();
  fontHint();
})();
// 6.0.6 字體提示：字體下載完畫面會自己換好；過了 10 秒還沒下載好（網路很慢或斷線），才跳一條可以點的提示，點了重新整理
function fontHint() {
  const ok = () => { try { return document.fonts.check('16px Iansui', '小農場'); } catch { return true; } };
  setTimeout(() => {
    if (ok()) return;
    const bar = h('button', { class: 'toast fonthint', onclick: () => location.reload() }, '字體還在下載，字看起來怪怪的話，點這裡重新整理');
    document.body.append(bar);
    const done = () => { if (!ok()) return; bar.classList.add('out'); setTimeout(() => bar.remove(), 500); document.fonts.removeEventListener('loadingdone', done); };
    document.fonts.addEventListener('loadingdone', done); setTimeout(() => bar.remove(), 30e3);
  }, 10e3);
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  // 遊戲檔案先用手機裡存的版本；新版在背景下載好之後提示一下，下次打開就是新版
  // 5.5：剛打開、還沒碰畫面（20 秒內）就換好新版的話，直接重新整理一次，打開一次就是新版；已經在玩了就只提示，不打斷
  const had = !!navigator.serviceWorker.controller, t0 = Date.now(); let touched = false, reloading = false;
  addEventListener('pointerdown', () => { touched = true; }, { capture: true, once: true });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had || reloading) return;
    if (!touched && Date.now() - t0 < 20e3) { reloading = true; toast('換成新版本…'); setTimeout(() => location.reload(), 400); }
    else toast('新版本準備好了，重新打開就會更新');
  });
  // 等畫面載完再開始存檔案，不跟首次載入搶網路
  // 5.5：加到主畫面的遊戲常常好幾天沒真正關掉，從背景切回來時（最多半小時一次）也問一下有沒有新版
  addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(reg => {
    let last = Date.now();
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Date.now() - last > 30 * 60e3) { last = Date.now(); reg.update().catch(() => { }); } });
  }).catch(() => { }));
}
