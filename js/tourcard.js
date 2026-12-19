// 教學小卡範本（5.3.5 起）：一張可以左右滑翻頁的小卡，每頁 = 標題＋一段循環小動畫＋三個列點。
// 新系統要教學時，照這個格式填內容就好，不用重寫翻頁、點點、記錄看過：
//   import { tourCards, tourSeen } from './tourcard.js';
//   if (!tourSeen('xxx')) return tourCards({ key: 'xxx', subtitle: '○○怎麼用', pages: [
//     { title: '1. …', points: ['…', '…', '…'], stage: () => [ /* 動畫元件（DOM），用 CSS keyframes 循環 */ ] },
//   ] }, () => 接著做原本的事());
// 動畫元件放在 300×200 的舞台（.tc-stage）裡，自己的 class 和 keyframes 寫在 style.css（例如分享教學的 .lt-*、.p1-* 在 js/lendtour.js）。
// 看過記在 S.meta.coach[key]（存檔只加欄位）；整張卡片都能左右滑翻頁，也有上一頁／下一頁按鈕。
import { S, saveMeta } from './store.js';
import { h, sheet } from './ui.js';

export const tourSeen = key => !!S.meta.coach?.[key];

export function tourCards({ key, subtitle = '', pages }, done) {
  let i = 0;
  const stage = h('div', { class: 'tc-stage' }), title = h('h3', { class: 'center' }), list = h('ul', { class: 'tc-points' }),
    page = h('div', { class: 'tc-page' }, title, stage, list),
    dots = h('div', { class: 'dots' }, ...pages.map(() => h('i'))), prev = h('button', { class: 'btn' }, '上一頁'), next = h('button', { class: 'btn primary grow' });
  const show = (k, dir = 0) => {
    const n = Math.max(0, Math.min(pages.length - 1, k)); if (n === i && dir) return; i = n; const p = pages[i];
    title.textContent = p.title; stage.replaceChildren(...(p.stage?.() || [])); list.replaceChildren(...(p.points || []).map(t => h('li', {}, t)));
    [...dots.children].forEach((d, j) => d.classList.toggle('on', j === i));
    prev.classList.toggle('hidden', i === 0); next.textContent = i < pages.length - 1 ? '下一頁' : '知道了';
    if (dir) { page.classList.remove('flip-l', 'flip-r'); void page.offsetWidth; page.classList.add(dir > 0 ? 'flip-l' : 'flip-r'); }
  };
  const box = h('div', { class: 'tourcard' }, subtitle ? h('p', { class: 'muted small center' }, subtitle) : null, page, dots, h('div', { class: 'row' }, prev, next));
  const s = sheet(box, { onClose: () => { if (key) { (S.meta.coach ||= {})[key] = 1; saveMeta(); } done?.(); } });
  prev.onclick = () => show(i - 1, -1);
  next.onclick = () => i < pages.length - 1 ? show(i + 1, 1) : s.close();
  // 整張卡片左右滑：橫向超過 40px 而且比直向多才算翻頁；滑完的那一下不算按到按鈕
  let sx = null, sy = 0, swiped = false;
  box.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; swiped = false; });
  box.addEventListener('pointerup', e => { if (sx == null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) { swiped = true; show(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1); } });
  box.addEventListener('pointercancel', () => { sx = null; });
  box.addEventListener('click', e => { if (swiped) { e.stopPropagation(); e.preventDefault(); swiped = false; } }, true);
  show(0);
  return s;
}
