// 底稿解鎖樹：每一類的第一種靠「總共畫完幾隻範例動物」解鎖，畫過那一種之後才會解鎖同類的其他動物
import { S, saveMeta, mine } from './store.js';
import { BASES, BIOMES } from './bases.js';

export const TREE = [
  { name: '貓狗', nodes: [['cat', { n: 0 }], ['dog', { after: 'cat' }]] },
  { name: '草食小獸', nodes: [['rabbit', { n: 0 }], ['deer', { after: 'rabbit' }]] },
  { name: '魚類', nodes: [['salmon', { n: 2 }], ['tilapia', { after: 'salmon' }], ['cod', { after: 'salmon' }]] },
  { name: '爬蟲', nodes: [['turtle', { n: 3 }], ['gecko', { after: 'turtle' }], ['snake', { after: 'turtle' }]] },
  { name: '兩棲', nodes: [['frog', { n: 4 }], ['newt', { after: 'frog' }]] },
  { name: '昆蟲', nodes: [['beetle', { n: 5 }], ['dragonfly', { after: 'beetle' }]] },
  { name: '熊', nodes: [['bear', { n: 6 }], ['polarbear', { after: 'bear' }]] },
  { name: '冰原海洋', nodes: [['penguin', { n: 7 }], ['seal', { after: 'penguin' }]] },
  { name: '莽原', nodes: [['zebra', { n: 8 }], ['giraffe', { after: 'zebra' }], ['antelope', { after: 'zebra' }], ['hippo', { after: 'zebra' }]] },
];
const RULE = Object.fromEntries(TREE.flatMap(g => g.nodes));
const drawn = () => new Set(S.creatures.filter(mine).map(c => c.base));
export function isOpen(id) {
  const r = RULE[id]; if (!r) return true;
  if (S.meta.devAll || S.meta.legacyOpen?.includes(id)) return true;
  const d = drawn(); if (d.has(id)) return true;
  return (r.n != null ? (S.meta.unlocks || 0) >= r.n : d.has(r.after)) && bOpen(BASES[id].habitat);
}
export const openList = () => Object.keys(RULE).filter(isOpen);
// 解鎖條件清單：[[文字, 已達成], ...]，先生態區再畫動物
export function lockConds(id) {
  const r = RULE[id], hb = BASES[id].habitat;
  return [[`打開「${BIOMES.find(b => b.id === hb).name}」`, bOpen(hb)],
    r.n != null ? [`畫滿 ${r.n} 隻範例動物（${Math.min(r.n, S.meta.unlocks || 0)}/${r.n}）`, (S.meta.unlocks || 0) >= r.n] : [`畫過一隻${BASES[r.after].name}`, drawn().has(r.after)]];
}
export function lockHint(id) {
  const r = RULE[id], hb = BASES[id].habitat, bo = bOpen(hb), draw = r.n != null ? (S.meta.unlocks || 0) >= r.n : drawn().has(r.after);
  const bt = `打開「${BIOMES.find(b => b.id === hb).name}」`, dt = r.n != null ? `再畫 ${r.n - (S.meta.unlocks || 0)} 隻範例動物` : `畫過一隻${BASES[r.after].name}`;
  return !bo && !draw ? `${bt}，並${dt}` : !bo ? bt : dt;
}

// 生態區解鎖：照「畫好的動物總數」一區一區打開。先開小屋～林間小徑，往右開到沙石園，最後往左開到冰原。
export const BIOME_N = { house: 0, meadow: 0, forest: 0, swamp: 2, river: 5, pond: 10, savanna: 15, desert: 20, taiga: 25, snow: 30 };
export const drawnCount = () => S.creatures.filter(mine).length; // 收養、借住來的不算
function bSet() {
  if (!S.meta.bopen) { // 舊存檔：有動物住的區域、之前開過的底稿的區域都保留
    const keep = new Set(S.creatures.filter(c => !c.isDraft).map(c => c.habitat));
    for (const id of S.meta.legacyOpen || []) if (BASES[id]) keep.add(BASES[id].habitat);
    S.meta.bopen = BIOMES.map(b => b.id).filter(id => keep.has(id) || drawnCount() >= BIOME_N[id]); saveMeta();
  }
  return S.meta.bopen;
}
// 打開的範圍一定是連續的一段（中間不會跳過）
export function bRange() {
  if (S.meta.devAll) return [0, BIOMES.length - 1];
  const idx = bSet().map(id => BIOMES.findIndex(b => b.id === id)).filter(i => i >= 0);
  return [Math.min(...idx), Math.max(...idx)];
}
export const bOpenIdx = i => { const [lo, hi] = bRange(); return i >= lo && i <= hi; };
export const bOpen = id => bOpenIdx(BIOMES.findIndex(b => b.id === id));
export const bNeed = id => Math.max(0, BIOME_N[id] - drawnCount());
export const bHint = id => `再畫 ${bNeed(id) || 1} 隻動物就會打開`;
// 畫完一隻之後呼叫：回傳這次新打開的區域
export function syncBiomes() {
  const was = new Set(BIOMES.filter(b => bOpen(b.id)).map(b => b.id)), set = bSet();
  for (const b of BIOMES) if (!set.includes(b.id) && drawnCount() >= BIOME_N[b.id]) set.push(b.id);
  saveMeta();
  return BIOMES.filter(b => bOpen(b.id) && !was.has(b.id));
}
