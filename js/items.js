import { S, saveMeta } from './store.js';
import { pick } from './bases.js';
import { ACC } from './acc.js';
import * as art from './art.js';

export const MATS = { twig: ['twig', '小樹枝'], pebble: ['pebble', '小石頭'], clay: ['clay', '黏土'], leaf: ['leaf', '葉子'], petal: ['petal', '花瓣'],
  feather: ['feather', '羽毛'], rice: ['rice', '糯米'], bean: ['bean', '紅豆'], honey: ['honey', '蜂蜜'], cloth: ['cloth', '布料'] };

// fx：農場裡的反應（全部是整隻動物的動作或疊加效果，任何畫出來的動物都適用）
export const FOODS = {
  starcandy: { n: '星星糖', i: 'star', aff: 2, full: 10, fx: 'sparkle', d: '亮晶晶的糖果，誰都喜歡。' },
  redturtle: { n: '紅龜粿', i: 'rt', aff: 3, full: 35, fx: 'yum', d: '紅通通的古早味，Q彈有嚼勁。' },
  eggcake: { n: '雞蛋糕', i: 'eggcake', aff: 3, full: 25, fx: 'yum', d: '夜市飄香的古早味點心。' },
  fish: { n: '小魚乾', i: 'fish', aff: 2, full: 20, fx: 'yum', d: '小貓的最愛。' },
  bone: { n: '骨頭餅乾', i: 'bone', aff: 2, full: 20, fx: 'yum', d: '小狗的最愛。' },
  carrot: { n: '胡蘿蔔', i: 'carrot', aff: 2, full: 20, fx: 'yum', d: '兔子的最愛。' },
  veg: { n: '青菜', i: 'veg', aff: 2, full: 20, fx: 'yum', d: '烏龜的最愛。' },
  bug: { n: '小蟋蟀', i: 'bug', aff: 2, full: 20, fx: 'yum', d: '守宮的最愛。' },
  shrimp: { n: '小蝦米', i: 'shrimp', aff: 2, full: 20, fx: 'yum', d: '鮭魚的最愛。' },
  berry: { n: '莓果', i: 'berry', aff: 2, full: 15, fx: 'yum', d: '酸酸甜甜。' },
  lotusroot: { n: '蓮藕', i: 'lotusroot', aff: 1, full: 25, fx: 'pond', d: '池塘的朋友特別愛吃。' },
  waterlettuce: { n: '水芙蓉', i: 'waterlettuce', aff: 1, full: 15, fx: 'pond', d: '浮在水面的小植物，池塘的朋友很喜歡。' },
  lotus: { n: '蓮花', i: 'lotus', aff: 2, full: 5, fx: 'pond', d: '池塘裡剛開的蓮花，香香的。' },
  mushroom: { n: '蘑菇', i: 'mushroom', aff: 2, full: 15, fx: 'yum', d: '森林裡撿的普通蘑菇。' },
  magicmush: { n: '迷幻蘑菇', i: 'magicmush', aff: 1, full: 10, fx: 'psy', d: '顏色怪怪的…吃了會看到彩虹一下下。' },
  cactusflower: { n: '仙人掌花', i: 'cactusflower', aff: 2, full: 10, fx: 'sparkle', d: '沙漠裡難得的粉紅小花。' },
  cactusice: { n: '仙人掌冰', i: 'cactusice', aff: 3, full: 20, fx: 'cold', d: '紫紅色的冰，消暑又好吃。' },
  desertrose: { n: '沙漠玫瑰', i: 'desertrose', aff: 2, full: 0, fx: 'obsess', d: '長得像玫瑰的石頭，亮亮的讓人看到入迷。' },
  abai: { n: '阿拜', i: 'millet', aff: 1, full: 100, fx: 'full', d: '用小米做的原住民傳統食物，一口就飽足感全滿！' },
  snail: { n: '蝸牛肉', i: 'snail', aff: -2, full: 10, fx: 'dizzy', d: '看起來怪怪的…吃了可能會頭暈一下。' },
  profrec: { n: '楊教授的錄音檔', i: 'headphones', aff: 1, full: 0, fx: 'doze', d: '聽著聽著就…' },
  ticket: { n: '演唱會門票', i: 'ticket', aff: 3, full: 0, fx: 'dance', d: '要去聽演唱會了！' },
  flyer: { n: '地理營傳單', i: 'scroll', aff: 2, full: 0, fx: 'think', d: '好像在哪裡看過…' },
  chip: { n: '賭場籌碼', i: 'coin', aff: 0, full: 0, fx: 'obsess', d: '亮晶晶，讓人移不開眼睛。' },
  torch: { n: '手電筒', i: 'torch', aff: 1, full: 0, fx: 'glow', keep: true, d: '晚上特別好用，用了不會消失。' },
  hammer: { n: '地質錘', i: 'hammer', aff: 1, full: 0, fx: 'dig', keep: true, d: '敲敲地面，每天能挖到一點東西。用了不會消失。' },
  mic: { n: '麥克風', i: 'mic', aff: 2, full: 0, fx: 'dance', keep: true, d: '一起唱歌跳舞！用了不會消失。' },
  island: { n: '海島冒險王音檔', i: 'radio', aff: 2, full: 0, fx: 'explore', d: '戴上草帽，出發冒險！' },
  offer: { n: '碩士推甄錄取書', i: 'paper', aff: 4, full: 0, fx: 'proud', d: '值得放煙火慶祝。' },
  gradvid: { n: '畢業典禮影片', i: 'film', aff: 3, full: 0, fx: 'cry', d: '看了會掉眼淚的那種。' },
};
export const FX_LABEL = { yum: '開心吃掉', sparkle: '閃閃發亮', doze: '打瞌睡', dance: '跳舞', think: '陷入沉思', obsess: '看到入迷', glow: '發光',
  proud: '驕傲轉圈', cry: '感動落淚', dizzy: '頭暈暈', explore: '去冒險', full: '一口吃飽', cold: '好冰好好吃', psy: '看到彩虹' };
export const CUSTOM_ICONS = ['onigiri', 'donut', 'boba', 'choco', 'pizza', 'chili', 'mushroom', 'gem', 'book', 'bear', 'gift', 'rainbow'];
export const WEARS = ['vine', 'gradcap', 'pottery'];

// 材料分級：常見材料靠各區採集點撿；蜂蜜、紅豆可在雜貨攤用小星星買；羽毛、布料只有打獵拿得到
// 前期配方只用常見＋可購買材料，後期（late）圖紙才需要打獵限定材料
export const COMMON = ['twig', 'pebble', 'clay', 'leaf', 'petal', 'rice'];
export const BUYABLE = ['honey', 'bean'];
export const HUNT_ONLY = ['feather', 'cloth'];
export const SHOP = [{ id: 'honey', p: 6 }, { id: 'bean', p: 6 }, { id: 'rice', p: 2 }, { id: 'clay', p: 2 }];
export const SHOP_DAILY = 3;
export const RECIPES = [
  { out: 'redturtle', need: { rice: 1, bean: 1 } },
  { out: 'eggcake', need: { rice: 1, honey: 1 } },
  { out: 'hammer', bp: 1, need: { twig: 1, pebble: 1 } },
  { out: 'vine', bp: 1, need: { leaf: 2, twig: 1 } },
  { out: 'pottery', bp: 1, need: { clay: 2 } },
  { out: 'torch', bp: 1, late: 1, need: { twig: 1, feather: 1 } },
  { out: 'mic', bp: 1, late: 1, need: { pebble: 1, cloth: 1 } },
  { out: 'gradcap', bp: 1, late: 1, need: { petal: 1, cloth: 1 } },
];
// 每種材料去哪拿（顯示在材料頁和合成頁）
export const MAT_SRC = { twig: '林間小徑、花草原、沙石園的採集點', pebble: '河川、沙石園的採集點', clay: '河川、池塘、沙石園的採集點', leaf: '林間小徑、花草原、池塘的採集點', petal: '花草原、小屋、池塘的採集點', rice: '小屋的點心罐、雜貨攤', honey: '雜貨攤、打獵', bean: '雜貨攤、打獵', feather: '打獵限定', cloth: '打獵限定' };
const FOOD_DROPS = ['fish', 'bone', 'carrot', 'veg', 'bug', 'shrimp', 'berry', 'lotusroot', 'waterlettuce', 'abai', 'snail', 'starcandy'];
const ODD_DROPS = ['profrec', 'ticket', 'flyer', 'chip', 'island', 'offer', 'gradvid'];

export const food = id => FOODS[id] || S.meta.custom.find(c => c.id === id);
export const nameOf = id => FOODS[id]?.n || MATS[id]?.[1] || ACC[id]?.name || food(id)?.n || id;
export const count = id => S.meta.inv[id] || 0;
export function give(id, n = 1) {
  if (WEARS.includes(id)) { if (!S.meta.owned.includes(id)) S.meta.owned.push(id); }
  else S.meta.inv[id] = count(id) + n;
  saveMeta();
}
export function take(id, n = 1) { S.meta.inv[id] = Math.max(0, count(id) - n); if (!S.meta.inv[id]) delete S.meta.inv[id]; saveMeta(); }
export const canCraft = r => Object.entries(r.need).every(([k, v]) => count(k) >= v);
export const known = r => !r.bp || S.meta.bps.includes(r.out);

export function rollLoot() {
  const r = Math.random(), bpLeft = RECIPES.filter(x => x.bp && !S.meta.bps.includes(x.out));
  if (r < .1 && bpLeft.length) { const early = bpLeft.filter(x => !x.late); return { bp: pick(early.length ? early : bpLeft).out }; }
  if (r < .24) return { id: pick(ODD_DROPS), n: 1 };
  if (r < .48) return { id: pick(FOOD_DROPS), n: 1 + (Math.random() < .3) };
  return { id: pick(Math.random() < .7 ? HUNT_ONLY : BUYABLE), n: 1 + Math.floor(Math.random() * 2) };
}
export function claim(l) {
  if (l.bp) { if (!S.meta.bps.includes(l.bp)) S.meta.bps.push(l.bp); saveMeta(); return `${nameOf(l.bp)}的合成圖紙`; }
  give(l.id, l.n); return `${nameOf(l.id)} ×${l.n}`;
}

// 圖示：emoji、'b字' 圓形字章、'rt' 紅龜粿
export function iconEl(id, size = 40) {
  const f = food(id), ic = f?.i || MATS[id]?.[0] || id;
  const cv = document.createElement('canvas'), k = 2; cv.width = cv.height = size * k; cv.style.width = cv.style.height = size + 'px';
  const x = cv.getContext('2d'); x.scale(k, k); drawIcon(x, ic, size / 2, size / 2, size * .8); return cv;
}
export function drawIcon(x, ic, cx, cy, s) {
  x.save(); x.textAlign = 'center'; x.textBaseline = 'middle';
  if (art.has(ic)) { art.draw(x, ic, cx, cy, s * 1.1); }
  else if (ic === 'rt') {
    x.translate(cx, cy); x.fillStyle = '#d9534f'; x.strokeStyle = '#4a3b32'; x.lineWidth = s * .05;
    x.beginPath(); x.ellipse(0, 0, s * .42, s * .34, 0, 0, 7); x.fill(); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.ellipse(0, 0, s * .2, s * .15, 0, 0, 7);
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; x.moveTo(Math.cos(a) * s * .2, Math.sin(a) * s * .15); x.lineTo(Math.cos(a) * s * .38, Math.sin(a) * s * .3); }
    x.stroke();
  } else if (ic?.[0] === 'b') {
    x.fillStyle = '#fff3d6'; x.strokeStyle = '#4a3b32'; x.lineWidth = s * .05; x.beginPath(); x.arc(cx, cy, s * .42, 0, 7); x.fill(); x.stroke();
    x.fillStyle = '#4a3b32'; x.font = `${s * .5}px Iansui, sans-serif`; x.fillText(ic.slice(1), cx, cy + s * .03);
  } else { x.fillStyle = '#000'; x.font = `${s * .8}px sans-serif`; x.fillText(ic || '❔', cx, cy + s * .05); }
  x.restore();
}

// 場景裡可以撿東西的地方（每 10 分鐘可以撿一次）
export const SPOTS = [
  { id: 'jar', biome: 0, fx: .78, fy: .22, art: 'jar', name: '點心罐', drops: ['eggcake', 'redturtle', 'starcandy', 'fish', 'bone'], mats: ['rice', 'petal', 'rice'], area: [.5, .9, .15, .5] },
  { id: 'clover', biome: 1, fx: .4, fy: .75, art: 'snail', name: '草地', drops: ['snail', 'snail', 'carrot', 'berry'], mats: ['petal', 'leaf', 'twig'], area: [.1, .9, .2, .9] },
  { id: 'shroom', biome: 2, fx: .65, fy: .55, art: 'mushroom', name: '蘑菇叢', drops: ['mushroom', 'mushroom', 'magicmush'], mats: ['twig', 'leaf', 'twig'], area: [.1, .9, .3, .9] },
  { id: 'creek', biome: 3, fx: .78, fy: .7, art: 'shrimp', name: '溪邊石縫', drops: ['shrimp', 'shrimp', 'waterlettuce'], mats: ['pebble', 'clay', 'pebble'], area: 'bank' },
  { id: 'lotus', biome: 4, fx: .38, fy: .5, art: 'lotus', name: '荷花', drops: ['lotusroot', 'waterlettuce', 'lotus'], mats: ['clay', 'leaf', 'petal'], area: [.36, .64, .44, .62] },
  { id: 'cactus', biome: 5, fx: .5, fy: .4, art: 'cactusflower', name: '仙人掌', drops: ['cactusflower', 'cactusice', 'desertrose'], mats: ['pebble', 'clay', 'twig'], area: [.1, .9, .25, .9] },
];
export const SPOT_CD = 10 * 60e3;
