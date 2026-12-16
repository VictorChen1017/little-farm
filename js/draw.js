import { S } from './store.js';
import { h, go, confirmSheet } from './ui.js';
import { BASES, BASE_ORDER, BIOMES, guideOps } from './bases.js';
import { makeLayers, replay, LAYERS } from './render.js';
import { thumb } from './acc.js';
import { newCreature, editCreature } from './flows.js';
import { deleteCreature } from './store.js';

function preview(base) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 192;
  const L = makeLayers(192 / 512); replay(L, guideOps(base));
  const x = cv.getContext('2d'); for (const l of LAYERS) x.drawImage(L[l].c, 0, 0);
  if (base === 'blank') { x.fillStyle = '#c9a27e'; x.font = '64px sans-serif'; x.textAlign = 'center'; x.fillText('✿', 96, 118); }
  return cv;
}
export function mount(view) {
  const drafts = S.creatures.filter(c => c.isDraft);
  view.append(h('div', { class: 'page' },
    h('h2', {}, '畫一位新朋友'),
    h('p', { class: 'muted' }, '選一個底稿開始，或自由創作。畫到一半可以先存起來，之後隨時回來改。'),
    h('div', { class: 'grid3' }, ...BASE_ORDER.map(id => h('button', { class: 'card pick', onclick: () => newCreature(id) },
      h('i', { class: 'tape t1' }), preview(id), h('b', {}, BASES[id].name),
      h('span', { class: 'muted small' }, BIOMES.find(b => b.id === BASES[id].habitat).name)))),
    drafts.length ? h('h3', {}, '還沒畫完的草稿') : null,
    h('div', { class: 'list' }, ...drafts.map(c => h('div', { class: 'card row' },
      thumb(c, 64), h('div', { class: 'grow' }, h('b', {}, BASES[c.base].name + '草稿'), h('div', { class: 'muted small' }, new Date(c.createdAt).toLocaleDateString())),
      h('button', { class: 'btn primary', onclick: () => editCreature(c) }, '繼續畫'),
      h('button', { class: 'btn ghost', onclick: () => confirmSheet('要丟掉這張草稿嗎？', '丟掉', async () => { await deleteCreature(c); go('draw'); }) }, '🗑'))))));
}
