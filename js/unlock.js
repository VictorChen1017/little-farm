// 底稿解鎖樹：每一類的第一種靠「總共畫完幾隻範例動物」解鎖，畫過那一種之後才會解鎖同類的其他動物
import { S } from './store.js';
import { BASES } from './bases.js';

export const TREE = [
  { name: '貓狗', nodes: [['cat', { n: 0 }], ['dog', { after: 'cat' }]] },
  { name: '草食小獸', nodes: [['rabbit', { n: 0 }], ['deer', { after: 'rabbit' }]] },
  { name: '魚類', nodes: [['salmon', { n: 2 }], ['tilapia', { after: 'salmon' }], ['cod', { after: 'salmon' }]] },
  { name: '爬蟲', nodes: [['turtle', { n: 3 }], ['gecko', { after: 'turtle' }]] },
  { name: '兩棲', nodes: [['frog', { n: 4 }], ['newt', { after: 'frog' }]] },
  { name: '昆蟲', nodes: [['beetle', { n: 5 }], ['dragonfly', { after: 'beetle' }]] },
  { name: '熊', nodes: [['bear', { n: 6 }], ['polarbear', { after: 'bear' }]] },
  { name: '冰原海洋', nodes: [['penguin', { n: 7 }], ['seal', { after: 'penguin' }]] },
  { name: '莽原', nodes: [['zebra', { n: 8 }], ['giraffe', { after: 'zebra' }], ['antelope', { after: 'zebra' }], ['hippo', { after: 'zebra' }]] },
];
const RULE = Object.fromEntries(TREE.flatMap(g => g.nodes));
const drawn = () => new Set(S.creatures.filter(c => !c.isDraft).map(c => c.base));
export function isOpen(id) {
  const r = RULE[id]; if (!r) return true;
  if (S.meta.devAll || S.meta.legacyOpen?.includes(id)) return true;
  const d = drawn(); if (d.has(id)) return true;
  return r.n != null ? (S.meta.unlocks || 0) >= r.n : d.has(r.after);
}
export const openList = () => Object.keys(RULE).filter(isOpen);
export function lockHint(id) {
  const r = RULE[id];
  return r.n != null ? `再畫 ${r.n - (S.meta.unlocks || 0)} 隻範例動物` : `先畫一隻${BASES[r.after].name}`;
}
