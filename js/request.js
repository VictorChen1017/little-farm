// 6.2 動物的小委託（支線）：朋友自己畫的動物來拜託事情，不做也不影響主線。
// 存在 S.meta.req = { list: [{ id, cid, kind, what, n, got, at }], next: 下一個委託最快出現的時間, done: 完成次數 }
// 規則：同時最多 2 個、不限時、可以婉拒；完成或婉拒後 2 小時才會再來一個（不累積）。
// 獎勵以故事和親密度為主：親密度、心情、日記一篇小故事、2★；每完成 5 個送一件布置小物（平衡紀錄見 docs/BALANCE.md）。
import { S, saveMeta, saveC, award, diary, addAff, addMood, mine, uid } from './store.js';
import { MATS, FOODS, count, take, give, nameOf } from './items.js';
import { DECOR } from './decor.js';
import { toast } from './ui.js';

const MAX = 2, GAP = 2 * 3.6e6, PET_N = 3;
const COMMON = ['twig', 'pebble', 'clay', 'leaf', 'petal', 'rice'];
const SNACKS = ['starcandy', 'eggcake', 'redturtle', 'mochi'];
const GIFT_DECOR = Object.keys(DECOR).filter(id => DECOR[id].p <= 15 && id !== 'dc_snowman' && id !== 'dc_xmastree');
// 彩蛋委託預留位置（Victor 之後設計，先不放內容）：{ id, ask: c => '拜託的話', need: { kind, what, n }, story: c => '完成後的日記' }
export const SPECIAL = [];

const pick = a => a[Math.floor(Math.random() * a.length)];
const trait = c => c.traits?.[0] || '活潑';
const R = () => (S.meta.req ||= { list: [], next: 0, done: 0 });
const who = () => S.creatures.filter(c => mine(c) && !c.hidden && !c.away);

// 個性決定說話的口氣
const TONE = {
  愛撒嬌: s => `拜託嘛～${s}，好不好？`, 貪吃: s => `${s}！做完可以有點心嗎？`, 好奇寶寶: s => `我一直在想…${s}，你覺得呢？`,
  愛睡覺: s => `呼啊…${s}…等你喔…`, 活潑: s => `${s}！快快快！`, 害羞: s => `那個…如果可以的話…${s}…`,
  慢條斯理: s => `不急不急，${s}，有空再說。`, 黏人: s => `${s}，你要一直陪我喔！`,
};
const THANKS = {
  愛撒嬌: w => `收到${w}，蹭了你好久才放開`, 貪吃: w => `拿到${w}，馬上想著要拿去換什麼好吃的`, 好奇寶寶: w => `把${w}翻來翻去研究了一整個下午`,
  愛睡覺: w => `抱著${w}睡了一個好長的午覺`, 活潑: w => `拿著${w}繞著農場跑了三圈`, 害羞: w => `偷偷把${w}藏在小窩最裡面`,
  慢條斯理: w => `慢慢地把${w}擺好，看了很久`, 黏人: w => `一整天都帶著${w}跟在你後面`,
};
const ASK = {
  mat: q => `想要 ${q.n} 個${MATS[q.what][1]}，拿來布置小窩`,
  food: q => `想吃${nameOf(q.what)}`,
  pet: () => `想被摸摸 ${PET_N} 下`,
  play: () => '想要你陪我玩一下',
  letter: () => '想收到你寫的卡片',
  dress: () => '想換一套新衣服',
};
const DONE_W = { mat: q => `${q.n} 個${MATS[q.what][1]}`, food: q => nameOf(q.what) };
// 動作類委託的日記
const DONE_ACT = { pet: '被你摸摸之後，整個下午心情都很好', play: '和你玩得好開心，玩到都不想停', letter: '把你寫的卡片讀了好多遍', dress: '穿著新衣服在農場走來走去，給大家看' };
export const isItem = q => q.kind === 'mat' || q.kind === 'food';

function make(c) {
  const done = R().done, kinds = done === 0 && !R().list.length ? ['pet'] : ['mat', 'mat', 'food', 'pet', 'play', 'letter', 'dress'];
  const kind = pick(kinds), q = { id: uid(), cid: c.id, kind, at: Date.now(), got: 0 };
  if (kind === 'mat') { q.what = pick(COMMON); q.n = 2 + Math.floor(Math.random() * 3); }
  if (kind === 'food') { q.what = pick(SNACKS); q.n = 1; }
  if (kind === 'pet') q.n = PET_N;
  return q;
}
// 打開農場、背包時呼叫：時間到了就補一個委託（同時最多 2 個，請託的動物不重複）
export function ensureReq() {
  const r = R(), now = Date.now();
  r.list = r.list.filter(q => S.creatures.some(c => c.id === q.cid && mine(c)));
  if (r.list.length >= MAX || now < r.next) return;
  const busy = new Set(r.list.map(q => q.cid)), pool = who().filter(c => !busy.has(c.id));
  if (!pool.length) return;
  r.list.push(make(pick(pool))); r.next = now + GAP; saveMeta();
}
export const reqList = () => R().list;
export const reqOf = cid => R().list.find(q => q.cid === cid);
export const askText = (q, c) => (TONE[trait(c)] || TONE.活潑)(ASK[q.kind](q));
export const progress = q => isItem(q) ? `背包裡有 ${Math.min(count(q.what), q.n)} / ${q.n}` : q.kind === 'pet' ? `摸了 ${q.got} / ${q.n}` : '';
export const canHand = q => isItem(q) && count(q.what) >= q.n;
export const goHint = { pet: '去農場在牠身上來回滑動', play: '在農場點牠，選「玩耍」→「互動」', letter: '在農場點牠，選「寫卡片」', dress: '在農場點牠，選「換裝」' };

function finish(q, c) {
  const r = R(); r.list = r.list.filter(x => x !== q); r.done = (r.done || 0) + 1; r.next = Math.max(r.next, Date.now() + GAP);
  addAff(c, 5); addMood(c, 15); diary(c, isItem(q) ? (THANKS[trait(c)] || THANKS.活潑)(DONE_W[q.kind](q)) : DONE_ACT[q.kind]);
  S.meta.stars += 2; let extra = '';
  if (r.done % 5 === 0 && GIFT_DECOR.length) { const d = pick(GIFT_DECOR); give(d); extra = `，還送你一個${DECOR[d].n}（布置小物）`; }
  saveC(c); award('request'); saveMeta();
  toast(`${c.name} 的委託完成了！親密度和心情都提升了，+2★${extra}`);
}
// 交東西（材料、食物）
export function hand(q) {
  const c = S.creatures.find(x => x.id === q.cid); if (!c || !canHand(q)) return false;
  take(q.what, q.n); finish(q, c); return true;
}
// 動作類委託：各系統做完動作時呼叫 reqEvent('play', c)
export function reqEvent(kind, c) {
  const q = reqOf(c?.id); if (!q || q.kind !== kind) return;
  if (++q.got < (q.n || 1)) { saveMeta(); return; }
  finish(q, c);
}
export function decline(q) {
  const r = R(); r.list = r.list.filter(x => x !== q); r.next = Math.max(r.next, Date.now() + GAP); saveMeta();
}
