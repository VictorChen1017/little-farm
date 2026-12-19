// 5.3.5 分享／借住教學：第一次按「分享／借住」先跳出 3 頁小卡（不是真的操作一遍）
// 每頁一段循環的小動畫（兩支手繪小手機＋手指，CSS 動畫，不放影片）＋三個列點。
// 看過記在 S.meta.coach.lend；分享選單標題旁的「?」和設定的「重看教學」可以再看。
import { S, saveMeta } from './store.js';
import { h, sheet } from './ui.js';
import { el } from './art.js';

const pill = (cls, text) => h('div', { class: 'lt-pill ' + cls }, text);
const card = cls => h('div', { class: 'lt-card ' + cls }, el('bear', 22), h('i', { class: 'lt-qr' }));
const pet = cls => h('div', { class: 'lt-pet ' + cls }, el('bear', 34));
const finger = cls => h('div', { class: 'lt-finger ' + cls }, el('hand', 30));
const phone = (who, ...kids) => h('div', { class: 'lt-phone ' + (who === '你' ? 'l' : 'r') }, h('span', { class: 'lt-who' }, who), ...kids);

const PAGES = [
  { title: '1. 做一張寵物卡片', points: ['在圖鑑點一隻動物，按「分享／借住」', '「分享」送朋友一份複本，「借住」讓牠去朋友家住一陣子', '卡片可以存到相簿，或直接傳給朋友'],
    stage: () => [phone('你', pet('p1-pet'), pill('p1-btn', '分享／借住'), card('p1-card')), phone('朋友'), card('p1-fly'), finger('p1-f')] },
  { title: '2. 朋友收下卡片', points: ['朋友打開小農場，到「圖鑑 → 朋友的代碼」', '按「掃描卡片」對準卡片，或「從相簿選卡片」', '也可以直接貼上代碼'],
    stage: () => [phone('你', card('p2-card')), phone('朋友', pill('p2-btn1', '朋友的代碼'), pill('p2-btn2', '掃描卡片'), h('div', { class: 'lt-scan p2-scan' }, h('i')), pet('p2-pet'), h('div', { class: 'lt-heart p2-heart' }, el('heart', 18))), finger('p2-f')] },
  { title: '3. 借住完回家', points: ['住完了，朋友在圖鑑點牠，按「送牠回家」', '朋友把回寄卡片傳回來，你一樣用「朋友的代碼」收下', '「分享」送的是複本，不用寄回'],
    stage: () => [phone('你', pet('p3-home'), h('div', { class: 'lt-heart p3-heart' }, el('heart', 18))), phone('朋友', pet('p3-pet'), pill('p3-btn', '送牠回家'), card('p3-card')), card('p3-fly'), finger('p3-f')] },
];

export function lendTour(done) {
  let i = 0;
  const stage = h('div', { class: 'lt-stage' }), title = h('h3', { class: 'center' }), list = h('ul', { class: 'lt-points' }),
    dots = h('div', { class: 'dots' }, ...PAGES.map(() => h('i'))), prev = h('button', { class: 'btn' }, '上一頁'), next = h('button', { class: 'btn primary grow' });
  const show = k => {
    i = Math.max(0, Math.min(PAGES.length - 1, k)); const p = PAGES[i];
    title.textContent = p.title; stage.replaceChildren(...p.stage()); list.replaceChildren(...p.points.map(t => h('li', {}, t)));
    [...dots.children].forEach((d, j) => d.classList.toggle('on', j === i));
    prev.classList.toggle('hidden', i === 0); next.textContent = i < PAGES.length - 1 ? '下一頁' : '知道了';
  };
  const s = sheet(h('div', { class: 'lendtour' }, h('p', { class: 'muted small center' }, '分享和借住怎麼用'), title, stage, list, dots,
    h('div', { class: 'row' }, prev, next)), { onClose: () => { (S.meta.coach ||= {}).lend = 1; saveMeta(); done?.(); } });
  prev.onclick = () => show(i - 1);
  next.onclick = () => i < PAGES.length - 1 ? show(i + 1) : s.close();
  // 左右滑也能翻頁
  let sx = null; stage.addEventListener('pointerdown', e => { sx = e.clientX; });
  stage.addEventListener('pointerup', e => { if (sx != null && Math.abs(e.clientX - sx) > 40) show(i + (e.clientX < sx ? 1 : -1)); sx = null; });
  show(0);
}
export const lendSeen = () => !!S.meta.coach?.lend;
