// 掉落機率表（類似 Minecraft 的 loot table）
// 每個來源一張表；表裡有幾個 pool，每個 pool 各抽 rolls 次。
// entry：{ id, w: 權重, n: [最少, 最多] }；{ bp: 1, w } 代表合成圖紙（先給前期圖紙，都拿到才給後期）。
// 圖紙可以加 src：{ bp: 1, src: 'fish' } 只會抽到 RECIPES 裡標 src: 'fish' 的圖紙（釣魚專屬），沒標的是打獵的。
// 機率 = 該項權重 ÷ 同一個 pool 的權重總和。要調平衡只改這個檔案。
export const LOOT = {
  hunt: {
    name: '打獵（射中草叢）',
    pools: [{ rolls: 1, entries: [
      { bp: 1, w: 10 },
      // 少見材料
      { id: 'feather', w: 12, n: [1, 2] }, { id: 'cloth', w: 12, n: [1, 2] }, { id: 'honey', w: 5, n: [1, 2] }, { id: 'bean', w: 5, n: [1, 2] },
      // 一般食物
      { id: 'fish', w: 2, n: [1, 2] }, { id: 'bone', w: 2, n: [1, 2] }, { id: 'carrot', w: 2, n: [1, 2] }, { id: 'veg', w: 2, n: [1, 2] },
      { id: 'bug', w: 2, n: [1, 2] }, { id: 'berry', w: 2, n: [1, 2] },
      { id: 'abai', w: 2, n: [1, 1] }, { id: 'snail', w: 2, n: [1, 2] }, { id: 'starcandy', w: 2, n: [1, 2] },
      // 肉類（稀有）
      { id: 'boar', w: 2 }, { id: 'goat', w: 2 }, { id: 'muntjac', w: 2 }, { id: 'squirrel', w: 1 }, { id: 'sambar', w: 1 }, { id: 'macaque', w: 1 },
      // 朋友彩蛋道具
      { id: 'profrec', w: 4 }, { id: 'ticket', w: 2 }, { id: 'flyer', w: 2 }, { id: 'chip', w: 2 }, { id: 'offer', w: 2 }, { id: 'gradvid', w: 2 },
      { id: 'chatlog', w: 1 }, { id: 'latebell', w: 1 }, { id: 'alcohol', w: 1 }, { id: 'mos', w: 1 },
    ] }],
  },
  // 挑戰模式：草叢跑得快、要射準才算中，所以稀有材料多、數量多、圖紙和肉比較常見
  huntPro: {
    name: '打獵挑戰（每射中一次抽兩份，射中草叢正中央抽三份）',
    pools: [{ rolls: 1, entries: [
      { bp: 1, w: 14 },
      { id: 'feather', w: 12, n: [2, 3] }, { id: 'cloth', w: 12, n: [2, 3] }, { id: 'honey', w: 6, n: [2, 3] }, { id: 'bean', w: 6, n: [2, 3] },
      { id: 'boar', w: 4 }, { id: 'goat', w: 4 }, { id: 'muntjac', w: 4 }, { id: 'squirrel', w: 3 }, { id: 'sambar', w: 3 }, { id: 'macaque', w: 2 },
      { id: 'starcandy', w: 3, n: [2, 3] }, { id: 'abai', w: 3, n: [1, 2] },
      { id: 'profrec', w: 4 }, { id: 'ticket', w: 2 }, { id: 'offer', w: 2 }, { id: 'gradvid', w: 2 }, { id: 'mos', w: 1 },
    ] }],
  },
  'spot:snowdrift': { name: '冰原．雪堆', pools: [
    { rolls: 1, entries: [{ id: 'icefish', w: 2 }, { id: 'snowcone', w: 2 }, { id: 'frostberry', w: 1 }] },
    { rolls: 1, entries: [{ id: 'pebble', w: 1 }, { id: 'clay', w: 1 }] }] },
  'spot:pine': { name: '針葉林．松樹下', pools: [
    { rolls: 1, entries: [{ id: 'pinecone', w: 3 }, { id: 'frostberry', w: 1 }, { id: 'mushroom', w: 1 }] },
    { rolls: 1, entries: [{ id: 'twig', w: 2 }, { id: 'leaf', w: 1 }] }] },
  'spot:reed': { name: '沼澤．蘆葦叢', pools: [
    { rolls: 1, entries: [{ id: 'bug', w: 3 }, { id: 'snail', w: 1 }, { id: 'waterlettuce', w: 1 }] },
    { rolls: 1, entries: [{ id: 'clay', w: 2 }, { id: 'leaf', w: 1 }, { id: 'twig', w: 1 }] }] },
  fish: { name: '湖邊釣魚', pools: [{ rolls: 1, entries: [
      { id: 'shrimp', w: 18, n: [1, 3] }, { id: 'fish', w: 16, n: [1, 2] }, { id: 'icefish', w: 6, n: [1, 2] },
      { id: 'lotusroot', w: 10, n: [1, 2] }, { id: 'waterlettuce', w: 10, n: [1, 2] }, { id: 'lotus', w: 6 },
      { id: 'clay', w: 6, n: [1, 2] }, { id: 'pebble', w: 6, n: [1, 2] }, { id: 'cloth', w: 3 }, { id: 'feather', w: 2 },
      { bp: 1, src: 'fish', w: 10 }, { id: 'island', w: 3 }, { id: 'creekwater', w: 2 }, { id: 'chip', w: 1 }, { id: 'flyer', w: 1 },
    ] }] },
  gold: { name: '河邊淘金（每一盤）', pools: [{ rolls: 1, entries: [
      { id: 'goldflake', w: 12, n: [1, 2] }, { id: 'pebble', w: 5, n: [1, 2] }, { id: 'clay', w: 3 }, { id: 'nugget', w: 1 },
    ] }] },
  // 敲石頭（每一顆）：看石頭外觀猜裡面有什麼。河川是常見和少見礦物，沙石園才有化石和台灣彩蛋
  'rock:river:geode': { name: '河川．圓滾滾的晶洞石', pools: [{ rolls: 1, entries: [
      { id: 'quartz', w: 10, n: [1, 2] }, { id: 'calcite', w: 6 }, { id: 'amethyst', w: 3 }, { id: 'rosequartz', w: 3 }, { id: 'pebble', w: 5, n: [1, 2] }] }] },
  'rock:river:shale': { name: '河川．一層層的頁岩', pools: [{ rolls: 1, entries: [
      { id: 'mica', w: 10, n: [1, 2] }, { id: 'feldspar', w: 6 }, { id: 'pyrite', w: 4 }, { id: 'clay', w: 5, n: [1, 2] }, { id: 'pebble', w: 3 }] }] },
  'rock:river:basalt': { name: '河川．黑亮的火成岩', pools: [{ rolls: 1, entries: [
      { id: 'feldspar', w: 8, n: [1, 2] }, { id: 'quartz', w: 4 }, { id: 'obsidian', w: 3 }, { id: 'malachite', w: 2 }, { id: 'pebble', w: 6, n: [1, 2] }] }] },
  'rock:desert:geode': { name: '沙石園．圓滾滾的晶洞石', pools: [{ rolls: 1, entries: [
      { id: 'amethyst', w: 6 }, { id: 'rosequartz', w: 4 }, { id: 'fluorite', w: 3 }, { id: 'quartz', w: 6, n: [1, 2] },
      { id: 'bluechalc', w: 1 }, { id: 'rhodonite', w: 1 }, { id: 'notebook', w: 1 }, { id: 'loupe', w: 1 }] }] },
  'rock:desert:shale': { name: '沙石園．一層層的頁岩', pools: [{ rolls: 1, entries: [
      { id: 'ammonite', w: 4 }, { id: 'trilobite', w: 4 }, { id: 'amber', w: 3 }, { id: 'pyrite', w: 4 }, { id: 'mica', w: 5, n: [1, 2] },
      { id: 'notebook', w: 2 }, { id: 'loupe', w: 1 }] }] },
  'rock:desert:basalt': { name: '沙石園．黑亮的火成岩', pools: [{ rolls: 1, entries: [
      { id: 'obsidian', w: 5 }, { id: 'sulfur', w: 4 }, { id: 'malachite', w: 3 }, { id: 'feldspar', w: 5, n: [1, 2] },
      { id: 'hokutolite', w: 1 }, { id: 'aragonite', w: 1 }, { id: 'notebook', w: 1 }, { id: 'loupe', w: 1 }] }] },
  night: { name: '夜晚的採集點（晚上 7 點到早上 6 點，一半機率多撿到一樣）', pools: [{ rolls: 1, entries: [
      { id: 'moonberry', w: 4 }, { id: 'glowshroom', w: 3 }, { id: 'firefly', w: 2 },
    ] }] },
  'spot:acacia': { name: '莽原．金合歡樹下', pools: [
    { rolls: 1, entries: [{ id: 'veg', w: 2 }, { id: 'carrot', w: 1 }, { id: 'berry', w: 1 }, { id: 'bug', w: 1 }] },
    { rolls: 1, entries: [{ id: 'twig', w: 2 }, { id: 'pebble', w: 1 }, { id: 'leaf', w: 1 }] }] },
  'spot:jar': { name: '小屋．點心罐', pools: [
    { rolls: 1, entries: [{ id: 'eggcake', w: 2 }, { id: 'redturtle', w: 2 }, { id: 'starcandy', w: 3 }, { id: 'fish', w: 2 }, { id: 'bone', w: 2 }] },
    { rolls: 1, entries: [{ id: 'rice', w: 2 }, { id: 'petal', w: 1 }] }] },
  'spot:clover': { name: '花草原．草地', pools: [
    { rolls: 1, entries: [{ id: 'snail', w: 2 }, { id: 'carrot', w: 1 }, { id: 'berry', w: 1 }, { id: 'azalea', w: 1 }] },
    { rolls: 1, entries: [{ id: 'petal', w: 1 }, { id: 'leaf', w: 1 }, { id: 'twig', w: 1 }] }] },
  'spot:shroom': { name: '林間小徑．蘑菇叢', pools: [
    { rolls: 1, entries: [{ id: 'mushroom', w: 2 }, { id: 'magicmush', w: 1 }] },
    { rolls: 1, entries: [{ id: 'twig', w: 2 }, { id: 'leaf', w: 1 }] }] },
  'spot:creek': { name: '河川．溪邊石縫', pools: [
    { rolls: 1, entries: [{ id: 'shrimp', w: 2 }, { id: 'waterlettuce', w: 1 }] },
    { rolls: 1, entries: [{ id: 'pebble', w: 2 }, { id: 'clay', w: 1 }] }] },
  'spot:lotus': { name: '荷花池塘．荷花', pools: [
    { rolls: 1, entries: [{ id: 'lotusroot', w: 1 }, { id: 'waterlettuce', w: 1 }, { id: 'lotus', w: 1 }] },
    { rolls: 1, entries: [{ id: 'clay', w: 1 }, { id: 'leaf', w: 1 }, { id: 'petal', w: 1 }] }] },
  'spot:cactus': { name: '暖沙石園．仙人掌', pools: [
    { rolls: 1, entries: [{ id: 'cactusflower', w: 1 }, { id: 'cactusice', w: 1 }, { id: 'desertrose', w: 1 }] },
    { rolls: 1, entries: [{ id: 'pebble', w: 1 }, { id: 'clay', w: 1 }, { id: 'twig', w: 1 }] }] },
};

// bpLeft()：還沒拿到的圖紙清單（由 items.js 傳入，避免循環引用）
export function rollTable(key, bpLeft = () => []) {
  const out = [];
  for (const pool of LOOT[key].pools) for (let k = 0; k < (pool.rolls || 1); k++) {
    const all = bpLeft(), mine = e => all.filter(r => (r.src || 'hunt') === (e.src || 'hunt')), ents = pool.entries.filter(e => !e.bp || mine(e).length);
    let r = Math.random() * ents.reduce((s, e) => s + e.w, 0), e = ents[0];
    for (const x of ents) { if ((r -= x.w) < 0) { e = x; break; } }
    if (e.bp) { const left = mine(e), early = left.filter(x => !x.late); out.push({ bp: (early.length ? early : left)[Math.floor(Math.random() * (early.length ? early : left).length)].out }); continue; }
    const [a, b] = e.n || [1, 1]; out.push({ id: e.id, n: a + Math.floor(Math.random() * (b - a + 1)) });
  }
  return out;
}
// 給開發者工具看的機率表（百分比）
export function lootReport() {
  return Object.entries(LOOT).map(([k, t]) => ({ key: k, name: t.name, pools: t.pools.map(p => { const tot = p.entries.reduce((s, e) => s + e.w, 0); return p.entries.map(e => ({ id: e.bp ? '合成圖紙' : e.id, pct: e.w / tot * 100, n: e.n || [1, 1] })); }) }));
}
