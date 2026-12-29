import { S, saveMeta } from './store.js';
import { pick, BIOMES } from './bases.js';
import { ACC, drawItem } from './acc.js';
import * as art from './art.js';
import { rollTable } from './loot.js';
import { MINERALS, BOOKS } from './minerals.js';
import { DECOR } from './decor.js';

export const MATS = { twig: ['twig', '小樹枝'], pebble: ['pebble', '小石頭'], clay: ['clay', '黏土'], leaf: ['leaf', '葉子'], petal: ['petal', '花瓣'],
  feather: ['feather', '羽毛'], rice: ['rice', '糯米'], bean: ['bean', '紅豆'], honey: ['honey', '蜂蜜'], cloth: ['cloth', '布料'],
  goldflake: ['goldflake', '砂金'], film_dot: ['film_dot', '粉紅點點相紙'], film_tape: ['film_tape', '和紙膠帶相紙'], film_night: ['film_night', '星空相紙'], film_grid: ['film_grid', '連拍相紙'], film_gif: ['film_gif', '會動的相紙'], film_id: ['film_id', '寵物證件照相紙'], film_y2k: ['film_y2k', 'Y2K 相紙'], film_kraft: ['film_kraft', '無印風相紙'], film_lace: ['film_lace', '蕾絲相紙'], film_gingham: ['film_gingham', '格紋相紙'], nugget: ['nugget', '金塊'], ginkgo: ['ginkgo', '銀杏'] };

// fx：農場裡的反應（全部是整隻動物的動作或疊加效果，任何畫出來的動物都適用）
export const FOODS = {
  starcandy: { n: '星星糖', i: 'star', aff: 2, full: 10, fx: 'sparkle', d: '亮晶晶的糖果，誰都喜歡。' },
  redturtle: { n: '紅龜粿', i: 'rt', aff: 3, full: 35, fx: 'yum', d: '紅通通的古早味，Q彈有嚼勁。' },
  eggcake: { n: '雞蛋糕', i: 'eggcake', aff: 3, full: 25, fx: 'yum', d: '夜市飄香的古早味點心。' },
  fish: { n: '小魚乾', i: 'fish', aff: 2, full: 20, fx: 'yum', aqua: 1, d: '小貓的最愛。' },
  bone: { n: '骨頭餅乾', i: 'bone', aff: 2, full: 20, fx: 'yum', meat: 1, d: '小狗的最愛。' },
  carrot: { n: '胡蘿蔔', i: 'carrot', aff: 2, full: 20, fx: 'yum', plant: 1, d: '兔子的最愛。' },
  veg: { n: '青菜', i: 'veg', aff: 2, full: 20, fx: 'yum', plant: 1, d: '烏龜的最愛。' },
  bug: { n: '小蟋蟀', i: 'bug', aff: 2, full: 20, fx: 'yum', d: '守宮的最愛。' },
  shrimp: { n: '小蝦米', i: 'shrimp', aff: 2, full: 20, fx: 'yum', aqua: 1, d: '鮭魚的最愛。' },
  berry: { n: '莓果', i: 'berry', aff: 2, full: 15, fx: 'yum', plant: 1, d: '酸酸甜甜。' },
  lotusroot: { n: '蓮藕', i: 'lotusroot', aff: 1, full: 25, fx: 'pond', aqua: 1, plant: 1, d: '池塘的朋友特別愛吃。' },
  waterlettuce: { n: '水芙蓉', i: 'waterlettuce', aff: 1, full: 15, fx: 'pond', aqua: 1, plant: 1, d: '浮在水面的小植物，池塘的朋友很喜歡。' },
  lotus: { n: '蓮花', i: 'lotus', aff: 2, full: 5, fx: 'pond', aqua: 1, plant: 1, d: '池塘裡剛開的蓮花，香香的。' },
  pinecone: { n: '松果', i: 'pinecone', aff: 1, full: 15, fx: 'yum', plant: 1, d: '針葉林撿到的松果，可以啃好久。' },
  frostberry: { n: '凍莓', i: 'frostberry', aff: 2, full: 15, fx: 'cold', plant: 1, d: '結了一層霜的小莓果，冰冰涼涼。' },
  snowcone: { n: '雪花冰', i: 'snowcone', aff: 2, full: 10, fx: 'cold', d: '冰原上現挖的雪淋上果醬。' },
  icefish: { n: '冰魚', i: 'icefish', aff: 2, full: 30, fx: 'yum', aqua: 1, d: '從冰洞釣上來的小魚，水生的朋友最愛。' },
  mochi: { n: '麻糬', i: 'mochi', aff: 2, full: 30, fx: 'yum', d: '糯米搗成的 Q 彈麻糬。' },
  salad: { n: '田園沙拉', i: 'salad', aff: 2, full: 30, fx: 'yum', plant: 1, d: '紅蘿蔔加青菜，清爽的一盤。' },
  fishsoup: { n: '鮮魚湯', i: 'fishsoup', aff: 3, full: 45, fx: 'yum', aqua: 1, d: '小魚和水芙蓉煮的湯，水生的朋友也能喝。' },
  jam: { n: '莓果醬', i: 'jam', aff: 3, full: 20, fx: 'sparkle', d: '莓果加蜂蜜熬成的果醬。' },
  skewer: { n: '烤蘑菇串', i: 'skewer', aff: 2, full: 35, fx: 'yum', d: '用小樹枝串起來烤，香香的。' },
  mushroom: { n: '蘑菇', i: 'mushroom', aff: 2, full: 15, fx: 'yum', d: '森林裡撿的普通蘑菇。' },
  magicmush: { n: '迷幻蘑菇', i: 'magicmush', aff: 1, full: 10, fx: 'psy', d: '顏色怪怪的…吃了會看到一下下彩虹。' },
  cactusflower: { n: '仙人掌花', i: 'cactusflower', aff: 2, full: 10, fx: 'sparkle', d: '沙漠裡難得的粉紅小花。' },
  cactusice: { n: '仙人掌冰', i: 'cactusice', aff: 3, full: 20, fx: 'cold', d: '紫紅色的冰，消暑又好吃。' },
  desertrose: { n: '沙漠玫瑰', i: 'desertrose', aff: 2, full: 0, fx: 'obsess', d: '長得像玫瑰的石頭，亮亮的讓人看到入迷。' },
  abai: { n: '阿拜', i: 'abai', aff: 1, full: 100, fx: 'full', d: '用小米做的原住民傳統食物，一口就飽足感全滿！' },
  snail: { n: '蝸牛肉', i: 'snail', aff: -2, full: 10, fx: 'dizzy', d: '看起來怪怪的…吃了可能會頭暈一下。' },
  // 記憶藥水／遺忘汁：遺忘汁把和你的回憶（親密度、日記、卡片）暫時藏起來，喝記憶藥水再全部合回來
  memory: { n: '記憶藥水', i: 'potion', aff: 2, full: 0, fx: 'recall', d: '用銀杏熬的藥水，喝了什麼都想得起來。' },
  forget: { n: '遺忘汁', i: 'forgetjuice', aff: 0, full: 0, fx: 'forget', d: '一喝就會忘記好多事…別擔心，只是暫時藏起來。' },
  profrec: { n: '楊教授的錄音檔', i: 'headphones', aff: 1, full: 0, fx: 'doze', d: '聽著聽著就…' },
  ticket: { n: '演唱會門票', i: 'ticket', aff: 3, full: 0, fx: 'dance', d: '要去聽演唱會了！' },
  flyer: { n: '地理營傳單', i: 'scroll', aff: 2, full: 0, fx: 'think', d: '好像在哪裡看過…' },
  chip: { n: '賭場籌碼', i: 'coin', aff: 0, full: 0, fx: 'obsess', d: '亮晶晶，讓人移不開眼睛。' },
  torch: { n: '手電筒', i: 'torch', aff: 1, full: 0, fx: 'glow', keep: true, d: '晚上特別好用，用了不會消失。' },
  boar: { n: '山豬肉', i: 'meatSteak', aff: 3, full: 60, fx: 'yum', meat: 1, d: '打獵才拿得到的山豬肉，香噴噴。吃草的動物不吃。' },
  goat: { n: '山羊肉', i: 'meatRibs', aff: 3, full: 55, fx: 'yum', meat: 1, d: '山羊肉排，吃草的動物不吃。' },
  muntjac: { n: '山羌肉', i: 'meatSmall', aff: 3, full: 45, fx: 'yum', meat: 1, d: '烤成一串的山羌肉，吃草的動物不吃。' },
  squirrel: { n: '飛鼠肉', i: 'meatLeg', aff: 3, full: 35, fx: 'yum', meat: 1, d: '小小一隻飛鼠腿，吃草的動物不吃。' },
  sambar: { n: '水鹿肉', i: 'meatSteak', aff: 4, full: 70, fx: 'yum', meat: 1, d: '很大塊的水鹿肉，吃草的動物不吃。' },
  macaque: { n: '獼猴肉', i: 'meatLeg', aff: 3, full: 50, fx: 'yum', meat: 1, d: '台灣獼猴的肉，很少見。吃草的動物不吃。' },
  hammer: { n: '地質錘', i: 'hammer', aff: 1, full: 0, fx: 'dig', keep: true, d: '敲敲地面，每天能挖到一點東西。用了不會消失。' },
  mic: { n: '麥克風', i: 'mic', aff: 2, full: 0, fx: 'dance', keep: true, d: '一起唱歌跳舞！用了不會消失。' },
  island: { n: '海島冒險王音檔', i: 'radio', aff: 2, full: 0, fx: 'explore', d: '戴上草帽，出發冒險！' },
  offer: { n: '碩士推甄錄取書', i: 'paper', aff: 4, full: 0, fx: 'proud', d: '值得放煙火慶祝。' },
  moonberry: { n: '月光莓', i: 'moonberry', aff: 2, full: 15, fx: 'sparkle', plant: 1, d: '只有晚上才找得到的淡藍色莓果。' },
  glowshroom: { n: '螢光菇', i: 'glowshroom', aff: 2, full: 10, fx: 'glow', d: '夜裡會微微發光的小蘑菇，吃了也會跟著發光。' },
  firefly: { n: '螢火蟲罐', i: 'firefly', aff: 3, full: 0, fx: 'obsess', d: '裝了幾隻螢火蟲的小玻璃罐，會看到入迷。看完就放牠們走。' },
  goldfly: { n: '金色螢火蟲', i: 'goldfly', aff: 6, full: 0, fx: 'glow', d: '沼澤裡難得一見的金色螢火蟲，動物看了會全身發金光。看完就放牠回家。' },
  chatlog: { n: '簡教授與陳市長的對話紀錄', i: 'chatlog', aff: 1, full: 0, fx: 'eyeroll', d: '讀著讀著，白眼就翻上去了。' },
  latebell: { n: '地圖學的晚下課通知', i: 'latebell', aff: 0, full: 0, fx: 'faint', d: '「再講五分鐘就好」…' },
  cookerdoll: { n: '閱覽室的電鍋娃娃', i: 'cookerdoll', aff: 3, full: 0, fx: 'happy', keep: true, d: '閱覽室那隻圓滾滾的電鍋娃娃，抱了會很開心。用了不會消失。' },
  resmap: { n: '研究用的地圖', i: 'resmap', aff: 1, full: 5, fx: 'chew', d: '一張很重要的研究用地圖…被當成點心了。' },
  alcohol: { n: '可食用消毒酒精', i: 'alcohol', aff: 0, full: 0, fx: 'drunk', d: '說是可食用…喝了會醉倒一下下，睡醒就沒事。' },
  azalea: { n: '杜鵑花', i: 'azalea', aff: 1, full: 5, fx: 'overwork', d: '杜鵑花開了，代表又要開始爆肝了。' },
  georyu: { n: '地理龍', i: 'georyu', aff: -1, full: 0, fx: 'scared', keep: true, d: '一條叫地理龍的蛇…動物看到會嚇一跳。用了不會消失。' },
  creekwater: { n: '實驗室溪水樣本', i: 'creekwater', aff: 2, full: 5, fx: 'drink', d: '實驗室採回來的溪水，聽說很好喝。' },
  paper1: { n: '一篇期刊paper', i: 'paper1', aff: 5, full: 0, fx: 'overwork', d: '好不容易生出來的一篇，看了又想爆肝。' },
  patchcar: { n: '學術拼裝車', i: 'patchcar', aff: 3, full: 0, fx: 'dizzy', d: '東拼西湊，居然會動，看久了頭好暈。' },
  thesis: { n: '主人的碩論', i: 'thesis', aff: 3, full: 0, fx: 'degree', once: 1, d: '主人熬了好多夜才寫完的碩士論文。用了不會消失。' },
  oral: { n: '口試委員的提問', i: 'oral', aff: 3, full: 0, fx: 'grilled', d: '「所以你的貢獻是什麼？」' },
  delay: { n: '延畢通知書', i: 'delay', aff: 1, full: 0, fx: 'stone', d: '薄薄一張紙，打開的瞬間世界安靜了。' },
  yearbook: { n: '畢業紀念冊', i: 'yearbook', aff: 4, full: 0, fx: 'party', once: 1, d: '翻開它，大家會一起慶祝。用了不會消失。' },
  unsaved: { n: '忘記存檔的論文', i: 'unsaved', aff: 2, full: 0, fx: 'unsaved', d: '「你有存檔嗎？」「…」' },
  labpc: { n: '實驗室電腦', i: 'labpc', aff: 0, full: 0, fx: 'overwork', keep: true, d: '一打開就停不下來…用了不會消失。' },
  curry: { n: '小小福的咖喱肉排', i: 'curry', aff: 3, full: 50, fx: 'yum', meat: 1, d: '小小福的咖喱肉排飯，什麼肉都能做，香噴噴。吃草的動物不吃。' },
  mos: { n: '小福的摩斯', i: 'mos', aff: 3, full: 40, fx: 'yum', d: '小福買的摩斯漢堡，吃了飽飽。' },
  gradvid: { n: '畢業典禮影片', i: 'film', aff: 3, full: 0, fx: 'cry', d: '看了會掉眼淚的那種。' },
};
// 礦物（敲石頭限定）：有反應的放進 FOODS（拿給動物看），沒有的當材料
for (const m of MINERALS) {
  if (m.wear) continue;
  if (m.fx) FOODS[m.id] = { n: m.n, i: m.id, aff: { common: 1, un: 1, rare: 2, tw: 3, fun: 1 }[m.t], full: 0, fx: m.fx, d: m.d, mineral: 1 };
  else MATS[m.id] = [m.id, m.n];
}
// 5.4：只拿得到一次的東西（once）一律無限使用，不會被用掉
for (const b of BOOKS) FOODS[b.id] = { n: b.n, i: b.id, aff: 3, full: 0, fx: b.fx, d: b.d + '用了不會消失。', mineral: 1, once: 1 };
// 無限使用（keep）機制：先關掉，全部當消耗品；之後想開回來把 KEEP_ON 改成 true 即可
export const KEEP_ON = false;
export const isKeep = id => !!FOODS[id]?.once || (KEEP_ON && !!FOODS[id]?.keep);
// 舊存檔：拿過但已經被用掉的 once 物品補回 1 個（書架記錄在 S.meta.books）
export function restoreOnce() { let n = 0; for (const b of BOOKS) if ((S.meta.books || []).includes(b.id) && !count(b.id)) { S.meta.inv[b.id] = 1; n++; } if (n) saveMeta(); }
// 5.4 背包物品分類（同雜貨攤，可收合、預設打開）：食物＝會佔肚子（同農場「吃不下了」的判斷），特殊道具＝不佔肚子
export const ITEM_GROUPS = [['food', '食物', '會佔肚子，吃飽了就不能再餵'], ['fun', '特殊道具', '不佔肚子，看看牠的反應，吃飽也能用'],
  ['mineral', '礦物', '敲石頭找到的，拿給動物看看'], ['once', '珍藏', '只拿得到一次，用了不會消失'], ['custom', '自創', '自己畫的道具，用了不會消失']];
export const itemGroup = id => { const f = FOODS[id]; if (!f) return 'custom'; if (f.once) return 'once'; if (f.mineral) return 'mineral'; return f.full > 0 ? 'food' : 'fun'; };
if (!KEEP_ON) for (const f of Object.values(FOODS)) if (f.keep) f.d = f.d.replace(/用了不會消失。?/, '').trim();
export const FX_LABEL = { yum: '開心吃掉', sparkle: '閃閃發亮', doze: '打瞌睡', dance: '跳舞', think: '陷入沉思', obsess: '看到入迷', glow: '發光',
  proud: '驕傲轉圈', cry: '感動落淚', dizzy: '頭暈暈', explore: '去冒險', full: '一口吃飽', cold: '好冰好好吃', psy: '看到彩虹',
  eyeroll: '翻白眼', faint: '昏睡過去', happy: '超開心', chew: '嚼嚼嚼', drunk: '醉倒', overwork: '爆肝工作', drink: '咕嚕咕嚕喝掉', onsen: '泡溫泉', credit: '拿到學分', degree: '碩士畢業', grilled: '當場僵住', stone: '石化', party: '大家一起慶祝', unsaved: '石化後大哭', scared: '嚇一跳', forget: '忘記你是誰', recall: '想起一切',
  sneeze: '打噴嚏', grow: '變大', tiny: '變小', blush: '害羞臉紅', twirl: '原地轉圈圈', hop: '跳高高', vanish: '隱形', rainbow: '變彩虹色', sing: '唱歌', burp: '打嗝冒泡泡', fire: '噴小火', float: '飄起來', pond: '池塘的朋友最愛吃', dig: '敲敲挖到東西' };
export const CUSTOM_ICONS = ['onigiri', 'donut', 'boba', 'choco', 'pizza', 'chili', 'mushroom', 'gem', 'book', 'bear', 'gift', 'rainbow'];
export const WEARS = ['vine', 'gradcap', 'pottery', 'flowercrown', 'necklace', 'featherpin', 'knitcap', 'loupe', 'crystalneck', 'amberpend', 'fossilpin', 'obsglasses', 'gemclip'];

// 材料分級：常見材料靠各區採集點撿；蜂蜜、紅豆可在雜貨攤用小星星買；羽毛、布料只有打獵拿得到
// 前期配方只用常見＋可購買材料，後期（late）圖紙才需要打獵限定材料
export const COMMON = ['twig', 'pebble', 'clay', 'leaf', 'petal', 'rice'];
export const BUYABLE = ['honey', 'bean'];
export const HUNT_ONLY = ['feather', 'cloth'];
export const SHOP = [{ id: 'honey', p: 6 }, { id: 'bean', p: 6 }, { id: 'rice', p: 2 }, { id: 'clay', p: 2 }, { id: 'twig', p: 1 }, { id: 'pebble', p: 1 }, { id: 'petal', p: 1 }, { id: 'leaf', p: 1 }, { id: 'carrot', p: 2 }, { id: 'veg', p: 2 }, { id: 'fish', p: 3 }, { id: 'starcandy', p: 2 }];
export const SHOP_DAILY = 5;
// 雜貨攤收購：每天最多賣 SELL_DAILY 個，避免小星星太好賺
export const SELL = [{ id: 'goldflake', p: 1 }, { id: 'nugget', p: 5 }, ...MINERALS.filter(m => m.p).map(m => ({ id: m.id, p: m.p, mineral: 1 }))];
export const SELL_DAILY = 8;
// 收購常見材料：1 個 1★，每天 10 個（和金子分開算）
export const SELL_MATS = ['twig', 'pebble', 'clay', 'leaf', 'petal'];
export const SELL_MAT_DAILY = 10;
// 以物易物：5 個常見材料（自動從最多的扣）換 1 個，每天 3 次
export const BARTER = [{ id: 'honey', n: 5 }, { id: 'bean', n: 5 }];
export const BARTER_DAILY = 3;
// 每日特價：羽毛、布料輪流，每天 1 個
export const SPECIAL = ['feather', 'cloth'], SPECIAL_PRICE = 10;
// 拍貼機相紙：一般每張 10★，不限次數；特殊相紙（連拍、會動）比較貴
// 5.2 照 Victor 的價格排：基本款 5★、花樣款 10★、證件照和連拍 15★、會動 30★（雜貨攤也照這個順序排）
export const FILMS = ['film_dot', 'film_tape', 'film_night', 'film_y2k', 'film_kraft', 'film_lace', 'film_gingham', 'film_id', 'film_grid', 'film_gif'];
export const FILM_PRICES = { film_dot: 5, film_tape: 5, film_night: 5, film_y2k: 10, film_kraft: 10, film_lace: 10, film_gingham: 10, film_id: 15, film_grid: 15, film_gif: 30 }, FILM_PRICE = 10;
export const SPECIAL_FILMS = { film_grid: 15, film_gif: 30 };
export const TRIAL_FILMS = ['film_dot', 'film_tape', 'film_night']; // 拍貼機試用可以挑的外框
export const filmPrice = id => FILM_PRICES[id] ?? FILM_PRICE;
export const RECIPES = [
  { out: 'redturtle', need: { rice: 1, bean: 1 } },
  { out: 'mochi', n: 2, need: { rice: 2 } },
  { out: 'memory', need: { ginkgo: 2, honey: 1 } },
  { out: 'forget', need: { leaf: 2, berry: 1 } },
  { out: 'salad', need: { carrot: 1, veg: 1 } },
  { out: 'skewer', need: { mushroom: 2, twig: 1 } },
  { out: 'jam', n: 2, need: { berry: 2, honey: 1 } },
  { out: 'fishsoup', need: { fish: 1, waterlettuce: 1 } },
  { out: 'flowercrown', need: { petal: 3, leaf: 1 } },
  { out: 'necklace', need: { pebble: 3, twig: 1 } },
  { out: 'eggcake', need: { rice: 1, honey: 1 } },
  { out: 'curry', need: { rice: 1, meat: 1 } },
  { out: 'mos', need: { rice: 1, veg: 1, bean: 1 } },
  // 布置小物（4.3）：簡單的幾樣用常見材料就能做，不用圖紙
  { out: 'dc_fence', decor: 1, need: { twig: 4 } },
  { out: 'dc_stonepath', decor: 1, need: { pebble: 4 } },
  { out: 'dc_flowerbed', decor: 1, need: { petal: 2, leaf: 1, clay: 1 } },
  { out: 'dc_pot', decor: 1, need: { clay: 2, leaf: 1 } },
  { out: 'resmap', bp: 1, src: 'fish', need: { leaf: 2, petal: 1 } },
  { out: 'latebell', bp: 1, need: { pebble: 1, leaf: 1 } },
  { out: 'azalea', bp: 1, need: { petal: 2, leaf: 1 } },
  { out: 'alcohol', bp: 1, need: { rice: 2, berry: 1 } },
  { out: 'chatlog', bp: 1, need: { leaf: 2, honey: 1 } },
  { out: 'creekwater', bp: 1, src: 'fish', need: { clay: 1, leaf: 1 } },
  { out: 'labpc', bp: 1, src: 'fish', late: 1, need: { pebble: 2, feather: 1 } },
  { out: 'cookerdoll', bp: 1, late: 1, need: { clay: 1, cloth: 1 } },
  { out: 'georyu', bp: 1, late: 1, need: { clay: 2, feather: 1 } },
  { out: 'hammer', bp: 1, need: { twig: 1, pebble: 1 } },
  { out: 'vine', bp: 1, need: { leaf: 2, twig: 1 } },
  { out: 'pottery', bp: 1, src: 'fish', need: { clay: 2 } },
  { out: 'torch', bp: 1, late: 1, need: { twig: 1, feather: 1 } },
  { out: 'mic', bp: 1, late: 1, need: { pebble: 1, cloth: 1 } },
  { out: 'gradcap', bp: 1, late: 1, need: { petal: 1, cloth: 1 } },
  { out: 'featherpin', bp: 1, late: 1, need: { feather: 2, petal: 1 } },
  { out: 'knitcap', bp: 1, late: 1, need: { cloth: 2, pebble: 1 } },
  // 6.6 學術彩蛋：論文要進階圖紙；拼裝車一開始就看得到，先知道要什麼再去找（Victor）
  { out: 'paper1', bp: 1, late: 1, need: { creekwater: 5, profrec: 1, hammer: 1 } },
  { out: 'patchcar', need: { creekwater: 3, pyrite: 1, hammer: 1 } },
  // after：前面幾個配方都會了才會想到做法；FOODS 標 once 的只能做一次
  { out: 'thesis', after: ['paper1', 'patchcar'], need: { profrec: 1, patchcar: 2, paper1: 1, labpc: 1 }, keep: ['labpc'] }, // keep：這個配方不消耗的材料
  { out: 'oral', after: ['paper1'], need: { profrec: 1, paper1: 1, chip: 1 } },
  { out: 'delay', after: ['patchcar'], need: { patchcar: 1, chip: 1, offer: 1 } },
  { out: 'unsaved', after: ['paper1'], need: { labpc: 1, paper1: 1 }, spend: ['labpc'] }, // spend：別的配方不消耗、這裡會用掉，畫面上標清楚
  { out: 'yearbook', made: 'thesis', need: { thesis: 1, gradcap: 1, gradvid: 1 } }, // made：做出碩論才解鎖；碩論和學士帽只要有就行，不消耗
  // 礦物飾品：1 個礦物＋常見材料，拿到礦物就看得到配方
  { out: 'crystalneck', mineral: 'amethyst', need: { amethyst: 1, quartz: 2 } },
  { out: 'gemclip', mineral: 'rosequartz', need: { rosequartz: 1, mica: 1 } },
  { out: 'obsglasses', mineral: 'obsidian', need: { obsidian: 2, twig: 1 } },
  { out: 'amberpend', mineral: 'amber', need: { amber: 1, twig: 1 } },
  { out: 'fossilpin', mineral: 'ammonite', need: { ammonite: 1, clay: 1 } },
];
// 每種材料去哪拿（顯示在材料頁和合成頁）
export const MAT_SRC = { ginkgo: '晚上到林間小徑的採集點撿', twig: '林間小徑、針葉林、花草原、莽原、沙石園的採集點', pebble: '河川、冰原、沙石園的採集點', clay: '沼澤、河川、池塘、沙石園的採集點', leaf: '林間小徑、針葉林、花草原、池塘的採集點', petal: '花草原、小屋、池塘的採集點', rice: '小屋的點心罐、雜貨攤', honey: '雜貨攤（也能用常見材料換）、打獵', bean: '雜貨攤（也能用常見材料換）、打獵', feather: '打獵限定、雜貨攤每日特價', cloth: '打獵限定、雜貨攤每日特價', meat: '打獵（山豬、山羊、山羌、飛鼠、水鹿、獼猴肉都可以）', goldflake: '清清河川淘金（可賣給雜貨攤）', film_dot: '雜貨攤（拍貼機用）', film_tape: '雜貨攤（拍貼機用）', film_night: '雜貨攤（拍貼機用）', film_id: '雜貨攤（拍貼機用）', film_y2k: '雜貨攤（拍貼機用）', film_kraft: '雜貨攤（拍貼機用）', film_lace: '雜貨攤（拍貼機用）', film_gingham: '雜貨攤（拍貼機用）', nugget: '清清河川淘金，很少見（可賣給雜貨攤）' };
// 配方用到的道具和礦物去哪拿（不是 MATS，所以分開放）
export const ITEM_SRC = { creekwater: '合成、池塘釣魚', profrec: '打獵', hammer: '合成', pyrite: '清清河川、暖沙石園敲頁岩', patchcar: '合成', paper1: '合成', thesis: '合成', labpc: '合成，圖紙靠釣魚', gradcap: '合成', chip: '打獵、池塘釣魚', offer: '打獵', gradvid: '打獵' };
for (const id of ['quartz', 'mica', 'feldspar', 'calcite']) MAT_SRC[id] = '清清河川、暖沙石園敲石頭';
export const MEATS = ['boar', 'goat', 'muntjac', 'squirrel', 'sambar', 'macaque'];

export const food = id => FOODS[id] || S.meta.custom.find(c => c.id === id);
export const nameOf = id => id === 'meat' ? '任何肉' : FOODS[id]?.n || MATS[id]?.[1] || ACC[id]?.name || DECOR[id]?.n || food(id)?.n || (id ?? '');
// 'meat' 是配方用的萬用材料：任何陸地肉都算
export const count = id => id === 'meat' ? MEATS.reduce((t, m) => t + (S.meta.inv[m] || 0), 0) : WEARS.includes(id) ? +S.meta.owned.includes(id) : S.meta.inv[id] || 0;
// 配方用到也不會被扣掉的東西：珍藏和飾品
export const stays = (id, r) => isKeep(id) || WEARS.includes(id) || !!r?.keep?.includes(id);
export function give(id, n = 1) {
  if (WEARS.includes(id)) { if (!S.meta.owned.includes(id)) S.meta.owned.push(id); }
  else S.meta.inv[id] = count(id) + n;
  saveMeta();
}
export function take(id, n = 1) {
  if (stays(id)) return;
  if (id === 'meat') { for (let k = 0; k < n; k++) { const m = MEATS.filter(m => S.meta.inv[m]).sort((a, b) => S.meta.inv[b] - S.meta.inv[a])[0]; if (m) take(m, 1); } return; }
  S.meta.inv[id] = Math.max(0, count(id) - n); if (!S.meta.inv[id]) delete S.meta.inv[id]; saveMeta(); }
export const canCraft = r => Object.entries(r.need).every(([k, v]) => count(k) >= v);
export const known = r => r.made ? count(r.made) > 0 : r.after ? r.after.every(o => known(RECIPES.find(q => q.out === o))) : r.mineral ? (S.meta.minerals || []).includes(r.mineral) : !r.bp || S.meta.bps.includes(r.out);

export const bpLeft = () => RECIPES.filter(x => x.bp && !S.meta.bps.includes(x.out));
export const rollLoot = () => rollTable('hunt', bpLeft)[0];
export const rollPro = () => rollTable('huntPro', bpLeft)[0];
export const rollSpot = id => rollTable('spot:' + id, bpLeft);
export function claim(l) {
  if (l.bp) { if (!S.meta.bps.includes(l.bp)) S.meta.bps.push(l.bp); saveMeta(); return `${nameOf(l.bp)}的合成圖紙`; }
  give(l.id, l.n); return `${nameOf(l.id)} ×${l.n}`;
}

// 圖示：emoji、'b字' 圓形字章、'rt' 紅龜粿
export function iconEl(id, size = 40) {
  const f = food(id), ic = id === 'meat' ? 'meatSteak' : f?.i || MATS[id]?.[0] || id;
  const cv = document.createElement('canvas'), k = 2; cv.width = cv.height = size * k; cv.style.width = cv.style.height = size + 'px';
  const x = cv.getContext('2d'); x.scale(k, k); drawIcon(x, ic, size / 2, size / 2, size * .8); return cv;
}
export function drawIcon(x, ic, cx, cy, s) {
  x.save(); x.textAlign = 'center'; x.textBaseline = 'middle';
  if (art.has(ic)) { art.draw(x, ic, cx, cy, s * 1.1); }
  else if (ic?.startsWith?.('d:')) { x.translate(cx, cy); x.scale(s / 110, s / 110); drawItem(x, { a: ic, x: 0, y: 0, s: 1 }); } // 玩家自己畫的道具圖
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
  { id: 'snowdrift', b: 'snow', fx: .6, fy: .5, art: 'snowcone', name: '雪堆', area: [.15, .85, .25, .9] },
  { id: 'pine', b: 'taiga', fx: .5, fy: .6, art: 'pinecone', name: '松樹下', area: [.1, .9, .3, .9] },
  { id: 'jar', b: 'house', fx: .78, fy: .22, art: 'jar', name: '點心罐', area: [.5, .9, .15, .5] },
  { id: 'clover', b: 'meadow', fx: .4, fy: .75, art: 'snail', name: '草地', area: [.1, .9, .2, .9] },
  { id: 'shroom', b: 'forest', fx: .65, fy: .55, art: 'mushroom', name: '蘑菇叢', area: [.1, .9, .3, .9] },
  { id: 'reed', b: 'swamp', fx: .5, fy: .6, art: 'bug', name: '蘆葦叢', area: [.1, .9, .3, .9] },
  { id: 'creek', b: 'river', fx: .78, fy: .7, art: 'shrimp', name: '溪邊石縫', area: 'bank' },
  { id: 'lotus', b: 'pond', fx: .38, fy: .5, art: 'lotus', name: '荷花', area: [.36, .64, .44, .62] },
  { id: 'acacia', b: 'savanna', fx: .5, fy: .6, art: 'veg', name: '金合歡樹下', area: [.1, .9, .3, .9] },
  { id: 'cactus', b: 'desert', fx: .5, fy: .4, art: 'cactusflower', name: '仙人掌', area: [.1, .9, .25, .9] },
];
for (const sp of SPOTS) sp.biome = BIOMES.findIndex(x => x.id === sp.b);
export const SPOT_CD = 10 * 60e3;
