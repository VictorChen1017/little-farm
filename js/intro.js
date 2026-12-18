import { S, saveMeta } from './store.js';
import { h, sheet } from './ui.js';
import { el } from './art.js';
import { VERSION, minorOf } from './version.js';
import { makeLayers, replay, LAYERS } from './render.js';
import { guideOps } from './bases.js';

const STEPS = [
  ['farm', o => `歡迎回家，${o}！`, '這是你的小農場。動物們住在十個生態區，左右滑動就能到處逛逛，上面的小圖示可以直接跳過去。各區閃閃發亮的東西點一下就能撿到食物，過一陣子又會長出來。'],
  ['draw', () => '畫一位新朋友', '選一個底稿開始畫。畫到一半可以先存起來，之後隨時回來修改。每畫完一隻範例動物，就會解鎖新的底稿。'],
  ['pet', () => '摸摸與照顧', '點動物打開牠的小卡片。在牠身上來回滑動就是摸摸；也可以給牠東西、陪牠玩、寫卡片給牠。動物不會生病，也不會離開。'],
  ['save', () => '記得備份', '存檔放在這支手機的瀏覽器裡。偶爾到「圖鑑」右上角的齒輪設定匯出 zip，換手機也能接著玩。'],
  ['more', () => '慢慢探索吧', '採集、打獵、雜貨攤、拍貼機、衣櫃…第一次碰到時，會再一步一步帶你看。想重看可以點成就章旁邊的「?」，或到設定裡的「重看教學」。'],
];
const A = (n, sz, cls) => el(n, sz, cls);
const art = {
  farm: () => h('div', { class: 'tut-art pan' }, h('span', {}, ...['house', 'flower', 'tree', 'lotus', 'cactus'].map(n => A(n, 52)))),
  draw: () => h('div', { class: 'tut-art' }, h('div', { class: 'draw-svg' })),
  pet: () => h('div', { class: 'tut-art' }, preview(), A('hand', 40, 'pet-h'), A('heart', 26, 'pet-l')),
  hunt: () => h('div', { class: 'tut-art' }, A('bush', 80, 'bush'), A('arrow', 40, 'arrow')),
  bag: () => h('div', { class: 'tut-art craft' }, A('twig', 44), h('span', {}, '＋'), A('pebble', 44), h('span', {}, '＝'), A('hammer', 52, 'pop')),
  save: () => h('div', { class: 'tut-art' }, A('box', 64, 'bounce')),
  more: () => h('div', { class: 'tut-art' }, A('backpack', 48), A('camera', 48), A('dress', 48)),
};
function preview() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 200; cv.style.width = cv.style.height = '100px';
  const L = makeLayers(200 / 512); replay(L, guideOps('cat')); const x = cv.getContext('2d'); for (const l of LAYERS) x.drawImage(L[l].c, 0, 0);
  return cv;
}
export function tutorial(done) {
  let i = 0;
  const body = h('div', { class: 'tut' }), s = sheet(body, { onClose: () => { S.meta.firstAt ??= Date.now(); S.meta.tut = 1; if (S.meta.seenVer == null) S.meta.seenVer = minorOf(VERSION); saveMeta(); done?.(); } });
  function show() {
    const [k, title, text] = STEPS[i], a = art[k]();
    if (k === 'draw') a.firstChild.innerHTML = '<svg viewBox="0 0 120 80"><path d="M20 55 Q25 25 55 30 Q60 12 70 28 Q80 14 82 34 Q100 40 92 58 Q60 70 20 55 M30 58 L30 72 M50 62 L50 74 M70 62 L70 74 M86 58 L86 72" fill="none" stroke="#4a3b32" stroke-width="3" stroke-linecap="round"/></svg>';
    body.replaceChildren(a, h('h3', {}, title(S.meta.owner)), h('p', {}, text), h('div', { class: 'dots' }, ...STEPS.map((_, j) => h('i', { class: j === i ? 'on' : '' }))),
      h('div', { class: 'row between' },
        i ? h('button', { class: 'btn ghost', onclick: () => { i--; show(); } }, '‹ 上一步') : h('span'),
        h('button', { class: 'btn primary', onclick: () => { if (++i < STEPS.length) show(); else s.close(); } }, i < STEPS.length - 1 ? '下一步' : '開始吧！')));
  }
  show();
}
export function askOwner(done, edit) {
  const inp = h('input', { class: 'input', maxlength: 12, placeholder: '你的名字', value: S.meta.owner || '' });
  const s = sheet(h('div', { class: 'namebox' }, h('div', { class: 'tut-art' }, el('sprout', 64, 'bounce')),
    h('h3', {}, edit ? '改主人的名字' : '你好！農場主人叫什麼名字呢？'), inp,
    edit ? null : h('p', { class: 'muted small' }, '先隨便取一個也沒關係，之後可以在「圖鑑 → 齒輪設定」隨時改。'),
    h('button', { class: 'btn primary wide', onclick: () => { const v = inp.value.trim(); if (!v) return inp.focus(); S.meta.owner = v; saveMeta(); s.close(); } }, '就是我')),
    { onClose: () => { if (S.meta.owner) done?.(); else askOwner(done); } });
}
export function intro(done) {
  if (!S.meta.owner) return askOwner(() => intro(done));
  if (!S.meta.tut) return tutorial(done);
  done?.();
}
