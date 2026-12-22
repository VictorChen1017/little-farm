import { S, deleteCreature } from './store.js';
import { h, go, confirmSheet, toast } from './ui.js';
import { BASES, BASE_ORDER, BIOMES, guideOps } from './bases.js';
import { makeLayers, replay, LAYERS } from './render.js';
import { thumb } from './acc.js';
import { el as artEl, sprite } from './art.js';
import { newCreature, editCreature } from './flows.js';
import { TREE, isOpen, lockHint, lockConds } from './unlock.js';

function preview(base) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 192;
  const L = makeLayers(192 / 512); replay(L, guideOps(base));
  const x = cv.getContext('2d'); for (const l of LAYERS) x.drawImage(L[l].c, 0, 0);
  if (base === 'blank') { x.drawImage(sprite('flower', 96), 48, 48); }
  if (base === 'upload') { x.drawImage(sprite('paper', 96), 48, 48); }
  return cv;
}
export function mount(view) {
  const drafts = S.creatures.filter(c => c.isDraft);
  const card = (id, child) => {
    const locked = !isOpen(id);
    return h('button', { class: 'card pick' + (locked ? ' locked' : '') + (child ? ' child' : ''), onclick: () => locked ? toast(`${lockHint(id)}就會解鎖`) : newCreature(id) },
      h('i', { class: 'tape ' + (child ? 't2' : 't1') }), locked ? h('div', { class: 'lock' }, artEl('lock', 40)) : preview(id), h('b', {}, locked && child ? '？？？' : BASES[id].name),
      locked ? h('ul', { class: 'conds' }, ...lockConds(id).map(([t, ok]) => h('li', { class: ok ? 'ok' : '' }, (ok ? '✓ ' : '・') + t))) : h('span', { class: 'muted small' }, BIOMES.find(b => b.id === BASES[id].habitat).name));
  };
  view.append(h('div', { class: 'page' },
    h('h2', {}, '畫一位新朋友'),
    h('p', { class: 'muted' }, '選一個底稿開始，或自由創作。每隻動物要同時達成兩個條件才會解鎖：牠住的生態區已經打開，而且畫過需要的動物（或畫滿需要的數量）。'),
    ...TREE.map(g => h('div', { class: 'tree-row' }, h('div', { class: 'tree-name muted small' }, g.name), h('div', { class: 'grid3' }, ...g.nodes.map(([id], i) => card(id, i > 0))))),
    h('div', { class: 'tree-row' }, h('div', { class: 'tree-name muted small' }, '自由'), h('div', { class: 'grid3' }, h('button', { class: 'card pick', onclick: () => newCreature('blank') }, h('i', { class: 'tape t3' }), preview('blank'), h('b', {}, '自由創作'), h('span', { class: 'muted small' }, '想畫什麼都可以')),
      // 6.0 上傳畫稿：選一張手繪或線稿，轉成底稿線條，變成一隻自由創作的新動物（程式在 js/upload.js，按了才載入）
      h('button', { class: 'card pick', onclick: () => import('./upload.js').then(m => m.uploadSheet()).catch(() => toast('打不開上傳畫稿，請連上網路再試一次')) }, h('i', { class: 'tape t3' }), preview('upload'), h('b', {}, '上傳畫稿'), h('span', { class: 'muted small' }, '把畫好的圖變成底稿')))),
    drafts.length ? h('h3', {}, '還沒畫完的草稿') : null,
    h('div', { class: 'list' }, ...drafts.map(c => h('div', { class: 'card row' },
      thumb(c, 64), h('div', { class: 'grow' }, h('b', {}, (BASES[c.base] || BASES.blank).name + '草稿'), h('div', { class: 'muted small' }, c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '')),
      h('button', { class: 'btn primary', onclick: () => editCreature(c) }, '繼續畫'),
      h('button', { class: 'btn ghost', onclick: () => confirmSheet(`要刪除這張還沒畫完的${(BASES[c.base] || BASES.blank).name}底稿嗎？畫好的線條會全部清掉，找不回來。`, '刪除', async () => { await deleteCreature(c); go('draw'); }) }, artEl('trash', 24)))))));
}
