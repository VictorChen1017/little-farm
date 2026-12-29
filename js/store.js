import * as db from './db.js';
import { toast } from './ui.js';
import { chime, fanfare, flutePhrase } from './sound.js';
import { BIOMES, BASES } from './bases.js';
import { VERSION as GAME_VERSION } from './version.js';

export const S = { meta: null, creatures: [], drawings: new Map() };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

const DEF_META = { v: 1, stars: 6, owned: ['bow', 'flower', 'partyhat', 'cake'], badges: [], album: [], sound: true, lastOpen: 0,
  owner: '', inv: { starcandy: 5, redturtle: 2, fish: 1, carrot: 1 }, bps: [], custom: [], hunt: { slot: -1, done: [] } };

export async function load() {
  S.creatures = []; S.drawings = new Map(); S.meta = null;
  for (const [k, v] of await db.all()) {
    if (k === 'meta') S.meta = v;
    else if (k.startsWith('c:')) S.creatures.push(v);
    else if (k.startsWith('d:')) S.drawings.set(v.id, v);
  }
  S.meta = { ...structuredClone(DEF_META), ...S.meta };
  applyBiomeNames();
  S.meta.unlocks ??= S.creatures.filter(c => !c.isDraft && c.base !== 'blank').length;
  // 改成解鎖樹之前已經打開的底稿，繼續保留
  S.meta.legacyOpen ??= ['cat', 'rabbit', 'dog', 'turtle', 'salmon', 'gecko', 'tilapia', 'cod', 'newt', 'frog', 'dragonfly', 'beetle', 'deer', 'bear', 'polarbear', 'penguin', 'seal'].slice(0, 2 + S.meta.unlocks);
  const OLD = ['🍙', '🍩', '🧋', '🍫', '🍕', '🌶️', '🍄', '💎', '📚', '🧸', '🎁', '🌈'], NEW = ['onigiri', 'donut', 'boba', 'choco', 'pizza', 'chili', 'mushroom', 'gem', 'book', 'bear', 'gift', 'rainbow'];
  for (const c of S.meta.custom) if (OLD.includes(c.i)) c.i = NEW[OLD.indexOf(c.i)];
  // 舊存檔可能缺的欄位先補上，畫面上就不會出現 undefined、NaN 或 1970 年
  for (const c of S.creatures) { c.diary ||= []; c.traits ||= []; c.name ??= ''; if (!c.isDraft && !c.arrivedAt) c.arrivedAt = c.createdAt || Date.now(); }
  for (const k of ['undefined', 'null', '']) delete S.meta.inv[k]; // 4.2.2 以前 iPhone 的今日特價可能買到 undefined
  // 4.2.3 版本號重編：舊的「4.3」= 現在的 4.2。看過更新說明卡的版本改存成字串 seenVer，比大小用 cmpVer
  if (S.meta.seenVer == null && S.meta.seenMajor != null) S.meta.seenVer = Math.abs(S.meta.seenMajor - 4.3) < 1e-6 ? '4.2' : String(S.meta.seenMajor);
  for (const c of S.creatures) { if (!c.energyAt || !c.moodAt) { c.energyAt ||= Date.now(); c.moodAt ||= Date.now(); saveC(c); } // 5.1 心情、精神從這次打開開始計時
    c.letters ||= []; c.diet = BASES[c.base]?.diet || 'omni'; c.full ??= 60; c.fullAt ||= Date.now(); if (c.base === 'salmon' && c.habitat === 'pond' && !S.meta.riverMoved) { c.habitat = 'river'; saveC(c); }
    if (c.base === 'newt' && c.habitat === 'pond') { c.habitat = 'swamp'; c.move = 'crawl'; saveC(c); } }
  if (!S.meta.riverMoved) { S.meta.riverMoved = 1; saveMeta(); }
  S.creatures.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}
// 玩家可以幫生態區改名（例如把溫暖小屋改成動物農莊）
export function applyBiomeNames() { for (const b of BIOMES) { b.def ??= b.name; b.name = S.meta?.bnames?.[b.id] || b.def; } }
export const saveMeta = () => db.set('meta', S.meta);
window.__S = S; window.__saveMeta = saveMeta;
export const saveC = c => db.set('c:' + c.id, c);
export const saveD = d => db.set('d:' + d.id, d);
export async function deleteCreature(c) {
  S.creatures = S.creatures.filter(x => x !== c);
  S.drawings.delete(c.drawingId);
  await db.del('c:' + c.id); await db.del('d:' + c.drawingId);
}
export async function deleteDrawing(id) { S.drawings.delete(id); await db.del('d:' + id); }

export const LV = [0, 10, 30, 60, 100];
export const levelOf = a => LV.filter(x => a >= x).length; // 1..5
export const visible = () => S.creatures.filter(c => !c.isDraft && !c.hidden && !c.away); // 5.1：借住到朋友家的不在農場
// 自己畫的（不含收養的複本、借住的客人）：解鎖地圖、底稿、畫畫類成就只算這些
export const mine = c => !c.isDraft && !c.guest && !c.adopted;

export function diary(c, text) {
  c.diary.unshift({ t: Date.now(), text });
  if (c.diary.length > 30) c.diary.length = 30;
}
export function daily(c) {
  const d = todayStr();
  if (c.daily?.day !== d) c.daily = { day: d, gain: 0, gift: true };
  return c.daily;
}
export function addAff(c, n) {
  if (n < 0) { c.affection = Math.max(0, c.affection + n); saveC(c); return n; }
  if (curMood(c) >= 80) n = Math.ceil(n * 1.5); // 6.3 心情很好：親密度加得更多（每天上限不變）
  const dl = daily(c);
  const g = Math.max(0, Math.min(n, 15 - dl.gain));
  if (!g) return 0;
  const before = levelOf(c.affection);
  c.affection += g; dl.gain += g;
  const after = levelOf(c.affection);
  if (after > before) {
    diary(c, `和你更親近了（${'♥'.repeat(after)}）`);
    toast(`${c.name} 的親密度升到 ${after} 級！`); flutePhrase('lv');
    if (after >= 3) award('lv3');
    if (after === 5) award('lv5');
  }
  saveC(c);
  return g;
}

// 成就章是「導引」：每個都提示一個還沒發現的玩法，依正常的遊玩順序分成四個階段
export const BADGES = {
  codex: '打開圖鑑', free: '自由創作一位朋友', custom: '自創一個道具',
  season: '換季', first: '畫出第一位朋友', feed: '第一次餵東西', gift: '收下動物的小禮物', spot: '第一次採集', play: '和動物玩耍', dress: '第一次換裝',
  hunt: '第一次射箭', craft: '第一次合成', craft5: '合成 5 次東西', quirk: '給朋友一個特殊道具', bname: '幫地方取名字', shop: '在雜貨攤買東西', draw5: '農場有 5 位朋友', map: '打開新地圖', photo: '拍下第一張照片', rename: '幫朋友取名字', salmon: '解鎖鮭魚',
  fish: '第一次釣到魚', gold: '第一次淘到金', letter: '寫了第一張卡片', barter: '第一次以物易物', sell: '把材料賣給雜貨攤', booth: '完成一次拍貼照', buybooth: '買下拍貼機與相紙', sellgold: '把砂金或金塊賣給雜貨攤', fix: '修改過一次畫像', acc: '畫了自己的飾品', lv3: '和一位朋友變成好朋友', ten: '農場有 10 位朋友',
  decor: '布置一件小物', share: '分享一位朋友', upload: '用上傳畫稿畫出一位朋友', request: '完成一個小委託', goal: '完成一個每日小目標', care: '哄朋友睡覺',
  rock: '第一次敲開石頭', firefly: '第一次抓螢火蟲', lv5: '和一位朋友親密度滿格', night: '在夜裡撿到特別的東西', twenty: '農場有 20 位朋友', allmap: '打開所有地圖', five: '每個生態區都有住民',
};
export const BADGE_HINT = {
  codex: '點下方的「圖鑑」看看', free: '到「畫畫」最下面的「自由」，畫一隻自己想像的動物', custom: '到背包的「自創」，發明一樣自己的東西',
  season: '換季的時候，回農場看看', first: '到「畫畫」選一個底稿開始畫', feed: '在農場點一隻動物，選「給東西」', gift: '動物頭上冒出禮物時，點一下禮物', spot: '點農場裡發亮、冒星星的地方', play: '點一隻動物，選「玩耍」', dress: '到「衣櫃」幫動物戴飾品',
  hunt: '林間小徑的草叢沙沙作響時，點它拉弓射一次', craft: '到背包的「合成」，用材料做東西', shop: '背包裡的「雜貨攤」', draw5: '再多畫幾位朋友', map: '多畫幾隻動物，右邊的新地圖就會打開', photo: '按農場右上角的相機', rename: '在圖鑑點一隻動物，幫牠改名字', bname: '點農場上方的地名或地圖，幫生態區改名字', craft5: '到背包的「合成」，總共做 5 次東西', quirk: '給動物一個「特殊道具」，看看會發生什麼', salmon: '畫滿 2 隻範例動物並打開清清河川',
  fish: '到荷花池塘的碼頭釣魚', gold: '清清河川可以淘金', letter: '在圖鑑點一隻動物，寫卡片給牠', barter: '雜貨攤的「以物易物」', sell: '到雜貨攤最下面的「收購」，賣掉用不完的材料', booth: '買下拍貼機後，用相紙拍一張拍貼照（試用不算）', buybooth: '到雜貨攤的「特別道具」買拍貼機和相紙', sellgold: '到雜貨攤的「收購」賣砂金或金塊', fix: '在圖鑑點「修改畫像」', acc: '到衣櫃畫一個自己的飾品', lv3: '每天餵牠、陪牠玩，親密度到 3 級', ten: '農場有 10 位朋友',
  decor: '按農場右下角的「布置」，擺一件小物（雜貨攤有賣，也能合成）', share: '在圖鑑點一隻動物，選「分享／借住」', upload: '到「畫畫」最下面的「自由」，選「上傳畫稿」', request: '點頭上有小信的朋友，看看牠想拜託什麼（背包最上面也看得到）', goal: '完成一個背包最上面的「今日小目標」，再領獎勵', care: '在農場點一隻動物，選「玩耍」→「哄睡」',
  rock: '到清清河川的石頭堆，拿地質錘敲敲看', firefly: '晚上到霧霧沼澤，拿網子抓螢火蟲', lv5: '親密度到滿格 5 級', night: '晚上 7 點後去採集看看', twenty: '畫滿 20 位朋友', allmap: '一路往右、再往左，打開所有生態區', five: '讓每個生態區都住著朋友',
};
export const STAGES = [
  { name: '新手農夫', ids: ['first', 'feed', 'gift', 'spot', 'play', 'dress', 'hunt', 'craft', 'map'], stars: 10, items: { film_dot: 2 } },
  { name: '小小探險家', ids: ['codex', 'shop', 'sell', 'barter', 'craft5', 'quirk', 'salmon', 'rename', 'bname', 'photo'], stars: 15, items: { film_tape: 2 } },
  { name: '農場好幫手', ids: ['letter', 'fish', 'gold', 'sellgold', 'acc', 'buybooth', 'booth', 'free'], stars: 20, items: { film_night: 2 } },
  { name: '大農場主', ids: ['custom', 'fix', 'rock'], stars: 30, items: { film_dot: 1, film_tape: 1, film_night: 1 } },
  // 6.1：第 5 階段，都是做一次就完成的新玩法（要等待、要累積的成就一律放隱藏成就，主線才不會卡住）
  { name: '農場的日常', ids: ['decor', 'share', 'upload', 'request', 'goal', 'care'], stars: 30, items: { film_tape: 1, film_night: 1 } },
];
// 額外的成就章：不屬於任何階段（不影響階段完成和獎勵），列在階段下面，名稱和提示都看得到
export const EXTRA = ['draw5', 'allmap', 'season']; // 5.8 換季：要等真實的季節換，放在階段裡會卡住階段
// 隱藏成就：成就章最下面，沒拿到前只顯示「？？？」，拿到才知道是什麼（條件只寫在程式裡）
export const HIDDEN = {
  save: { name: '建立第一個存檔點', note: '匯出了存檔', stars: 5, items: { film_tape: 1 } },     // 匯出 zip
  reborn: { name: '輪迴轉生', note: '匯入了存檔', stars: 5, items: { starcandy: 3 } },          // 匯入存檔
  adopt: { name: '領養代替購買', note: '讓一位朋友離開了農場', stars: 5, items: { eggcake: 2 } }, // 刪掉一隻動物
  history: { name: '發現歷史的秘密', note: '翻開了改版紀錄', stars: 5, items: { film_night: 1 } }, // 打開改版紀錄
  freefly: { name: '螢火蟲回家了', note: '把抓到的螢火蟲放走', stars: 5, items: { moonberry: 2 } },  // 抓螢火蟲結束選放走
  geologist: { name: '小小地質學家', note: '收齊了礦物標本冊', stars: 20, items: { film_night: 2 } }, // 20 種礦物全找到
  // 6.1：原本在第 4 階段、要等很久或只有晚上能做的，移到這裡
  lv3: { name: '和一位朋友變成好朋友', note: '和一位朋友的親密度到了 3 顆心', stars: 5, items: { starcandy: 1 } },
  ten: { name: '農場有 10 位朋友', note: '農場住了 10 位朋友', stars: 10, items: { film_tape: 1 } },
  twenty: { name: '農場有 20 位朋友', note: '農場住了 20 位朋友', stars: 15, items: { film_night: 1 } },
  five: { name: '每個生態區都有住民', note: '十個生態區都有朋友住', stars: 15, items: { film_tape: 1 } },
  lv5: { name: '和一位朋友親密度滿格', note: '和一位朋友親密度滿格', stars: 10, items: { starcandy: 2 } },
  night: { name: '在夜裡撿到特別的東西', note: '晚上的採集點撿到了夜間限定的東西', stars: 5, items: { moonberry: 1 } },
  firefly: { name: '第一次抓螢火蟲', note: '晚上在霧霧沼澤抓到螢火蟲', stars: 5, items: { film_dot: 1 } },
  master: { name: '碩士學位', note: '完成了主人的碩論', stars: 10, items: { starcandy: 2 } }, // 6.6
  pal: { name: '形影不離', note: '兩位朋友變成了好朋友', stars: 5, items: { starcandy: 2 } }, // 6.4
  ginkgo: { name: '多吃銀杏', note: '回頭重看了教學', stars: 5, items: { ginkgo: 2 } },          // 點開重看教學
};
for (const [k, v] of Object.entries(HIDDEN)) BADGES[k] = v.name;
export function award(id) {
  if (S.meta.badges.includes(id)) return;
  S.meta.badges.push(id); S.meta.stars += 3;
  const hd = HIDDEN[id]; if (hd) { S.meta.stars += hd.stars; for (const [k, n] of Object.entries(hd.items)) S.meta.inv[k] = (S.meta.inv[k] || 0) + n; }
  saveMeta();
  toast(hd ? `解開隱藏成就：${hd.name}！（+${3 + hd.stars}★ 和小禮物）` : `獲得成就章：${BADGES[id]}（+3★）`);
  const st = STAGES.find(s => s.ids.includes(id));
  if (st && st.ids.every(b => S.meta.badges.includes(b))) setTimeout(() => fanfare('stage'), 300); else chime();
}
export function checkBadges() {
  const live = S.creatures.filter(mine);
  if (live.length >= 1) award('first');
  if (live.length >= 5) award('draw5');
  if (live.length >= 10) award('ten');
  if (live.length >= 20) award('twenty');
  if (live.some(c => levelOf(c.affection) >= 3)) award('lv3');
  if (live.some(c => levelOf(c.affection) >= 5)) award('lv5');
  if ((S.meta.bopen || []).length > 3 || S.meta.devAll) award('map');
  if ((S.meta.bopen || []).length >= BIOMES.length || S.meta.devAll) award('allmap');
  if (new Set(live.map(c => c.habitat)).size >= BIOMES.length) award('five');
}

// 備份檔（zip 裡的 save.json）格式：{ app: 'little-farm', v: 存檔格式, game: 遊戲版本, at: 匯出時間, rows: [[key, value], …] }
//   v 是「存檔格式」，只有 rows 的結構改到舊版看不懂時才 +1（遊戲版本照常往上跳，不會動到 v）。詳見 docs/save-format.md
//   匯入時 v 比這裡新就清楚說「請先更新遊戲」，不會硬匯進去弄壞存檔；沒有 v 的當成 1
export const SAVE_FORMAT = 1;
export async function exportSave() {
  return JSON.stringify({ app: 'little-farm', v: SAVE_FORMAT, game: GAME_VERSION, at: Date.now(), rows: (await db.all()).filter(([k]) => k !== 'tmp') });
}
// 先檢查看不看得懂（匯入前、還沒取代任何資料時就叫），看不懂就丟出給玩家看的說明
export function checkSave(text) {
  let o; try { o = typeof text === 'string' ? JSON.parse(text) : text; } catch { throw new Error('這個檔案讀不懂，可能不是小農場的存檔，或檔案壞掉了。'); }
  if (!o || o.app !== 'little-farm') throw new Error('這不是小農場的存檔。');
  const v = o.v ?? 1;
  if (!Number.isInteger(v) || v < 1) throw new Error('看不懂這份存檔的格式，可能是別人改過的小農場做的。');
  if (v > SAVE_FORMAT) throw new Error(`這份存檔是比較新的小農場${o.game ? `（${o.game} 版）` : ''}做的，這裡還讀不懂。請關掉遊戲再打開，更新後再匯入一次。`);
  if (!Array.isArray(o.rows) || !o.rows.every(r => Array.isArray(r) && r.length === 2)) throw new Error('這份存檔裡少了資料，可能沒有存完整。');
  return o;
}
export async function importSave(text) {
  const o = checkSave(text);
  await db.replaceAll(o.rows); await load();
}

export const curFull = c => Math.max(0, Math.min(100, (c.full ?? 60) - (Date.now() - (c.fullAt || Date.now())) / 3.6e6 * 5));
export function setFull(c, v) { c.full = Math.max(0, Math.min(100, v)); c.fullAt = Date.now(); }
// 5.1 心情、精神（存檔只加 c.mood/moodAt、c.energy/energyAt，舊存檔用預設值）。低了只換表情動作，不懲罰；下限 50，幾天沒上線也不會跌到底
const clampS = v => Math.max(50, Math.min(100, Number.isFinite(v) ? v : 70));
export const curMood = c => { c.moodAt ||= Date.now(); return clampS((c.mood ?? 75) - Math.max(0, Date.now() - c.moodAt) / 3.6e6 * 3); }; // 每小時 -3；手機時間往回調也不會變高
export function addMood(c, n) { c.mood = clampS(curMood(c) + n); c.moodAt = Date.now(); }
// 精神：白天每小時 -3，晚上 0～6 點睡覺每小時 +15（最多往回算 3 天）
export function curEnergy(c) {
  c.energyAt ||= Date.now(); // 第一次算的時候開始計時（沒存過的舊存檔、新動物）
  let e = clampS(c.energy ?? 85), t = Math.max(c.energyAt, Date.now() - 72 * 3.6e6); const now = Date.now();
  while (t < now) { const step = Math.min(3.6e6, now - t); e = clampS(e + (new Date(t).getHours() < 6 ? 15 : -3) * step / 3.6e6); t += step; }
  return e;
}
export function addEnergy(c, n) { c.energy = clampS(curEnergy(c) + n); c.energyAt = Date.now(); }
