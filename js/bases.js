import { INK } from './render.js';
// 形狀：['e', 圖層, cx, cy, rx, ry, 旋轉] 橢圓；['l', 圖層, [[x,y],...]] 折線
export const BASES = {
  cat: {
    name: '小貓', habitat: 'house', move: 'walk', fav: 'fish', diet: 'carn',
    acts: [['stretch', '伸懶腰～'], ['wiggle', '玩毛線'], ['jump', '喵！']],
    shapes: [['e', 'body', 245, 330, 115, 70], ['e', 'body', 370, 240, 72, 62],
      ['l', 'body', [[318, 200], [322, 140], [358, 182]]], ['l', 'body', [[384, 180], [418, 140], [428, 205]]],
      ['l', 'limb', [[140, 315], [100, 270], [98, 215], [118, 190]]],
      ['l', 'limb', [[185, 380], [185, 440]]], ['l', 'limb', [[225, 390], [225, 445]]], ['l', 'limb', [[285, 390], [285, 445]]], ['l', 'limb', [[325, 380], [325, 440]]],
      ['e', 'pat', 395, 232, 5, 8], ['e', 'pat', 350, 232, 5, 8], ['l', 'pat', [[366, 258], [374, 264], [382, 258]]]],
  },
  dog: {
    name: '小狗', habitat: 'meadow', move: 'walk', fav: 'bone', diet: 'omni',
    acts: [['wiggle', '搖尾巴'], ['jump', '汪！'], ['spin', '追蝴蝶']],
    shapes: [['e', 'body', 245, 320, 122, 68], ['e', 'body', 372, 235, 70, 62], ['e', 'body', 435, 258, 32, 22],
      ['e', 'body', 335, 225, 22, 46, 0.35],
      ['l', 'limb', [[128, 300], [96, 255], [104, 232]]],
      ['l', 'limb', [[180, 370], [180, 440]]], ['l', 'limb', [[225, 380], [225, 445]]], ['l', 'limb', [[285, 380], [285, 445]]], ['l', 'limb', [[325, 370], [325, 440]]],
      ['e', 'pat', 392, 225, 6, 8], ['e', 'pat', 462, 252, 8, 7]],
  },
  rabbit: {
    name: '兔子', habitat: 'meadow', move: 'hop', fav: 'carrot', diet: 'herb',
    acts: [['stand', '張望'], ['wiggle', '嚼嚼'], ['jump', '蹦！']],
    shapes: [['e', 'body', 240, 345, 105, 82], ['e', 'body', 352, 255, 62, 55],
      ['e', 'body', 322, 150, 20, 66, -0.2], ['e', 'body', 368, 148, 20, 66, 0.15],
      ['e', 'limb', 132, 335, 24, 24], ['e', 'limb', 300, 425, 44, 17], ['e', 'limb', 200, 425, 40, 16],
      ['e', 'pat', 372, 248, 5, 7], ['e', 'pat', 410, 268, 6, 5]],
  },
  turtle: {
    name: '烏龜', habitat: 'pond', move: 'crawl', fav: 'veg', diet: 'omni',
    acts: [['shrink', '縮頭…'], ['stand', '曬太陽'], ['wiggle', '慢慢來']],
    shapes: [['l', 'body', [[110, 365], [130, 290], [190, 245], [255, 235], [320, 245], [375, 290], [395, 365], [110, 365]]],
      ['l', 'pat', [[190, 300], [255, 280], [320, 300], [300, 350], [210, 350], [190, 300]]],
      ['e', 'body', 435, 335, 42, 32],
      ['e', 'limb', 165, 385, 30, 22], ['e', 'limb', 345, 385, 30, 22], ['l', 'limb', [[112, 350], [80, 368]]],
      ['e', 'pat', 448, 326, 5, 6]],
  },
  gecko: {
    name: '守宮', habitat: 'desert', move: 'dash', fav: 'bug', diet: 'carn',
    acts: [['stand', '舔眼睛'], ['wiggle', '尾巴晃晃'], ['shrink', '趴著']],
    shapes: [['e', 'body', 250, 335, 105, 38], ['e', 'body', 390, 318, 56, 36],
      ['l', 'limb', [[148, 338], [95, 352], [62, 380], [72, 410], [100, 405]]],
      ['l', 'limb', [[200, 360], [178, 400], [160, 405]]], ['l', 'limb', [[300, 360], [325, 400], [345, 405]]],
      ['l', 'limb', [[205, 310], [180, 275], [162, 270]]], ['l', 'limb', [[300, 310], [325, 275], [345, 270]]],
      ['e', 'pat', 405, 305, 8, 9], ['e', 'pat', 230, 330, 9, 7], ['e', 'pat', 285, 340, 8, 6]],
  },
  salmon: {
    name: '鮭魚', habitat: 'river', move: 'swim', fav: 'shrimp', diet: 'aqua',
    acts: [['wiggle', '啵啵'], ['jump', '嘩啦！'], ['spin', '轉圈圈']],
    shapes: [['e', 'body', 260, 300, 150, 62], ['l', 'limb', [[112, 300], [45, 245], [62, 300], [45, 355], [112, 300]]],
      ['l', 'limb', [[215, 242], [250, 195], [295, 240]]], ['l', 'limb', [[235, 358], [258, 392], [282, 358]]],
      ['l', 'pat', [[330, 255], [318, 300], [330, 345]]], ['e', 'pat', 365, 285, 7, 8], ['l', 'pat', [[400, 318], [410, 312]]]],
  },
  tilapia: {
    name: '吳郭魚', habitat: 'pond', move: 'swim', fav: 'waterlettuce', diet: 'aqua',
    acts: [['wiggle', '咕嘟咕嘟'], ['spin', '轉一圈'], ['jump', '噗通！']],
    shapes: [['e', 'body', 255, 300, 130, 86], ['l', 'limb', [[127, 300], [62, 248], [72, 300], [62, 352], [127, 300]]],
      ['l', 'limb', [[168, 232], [196, 196], [232, 212], [266, 194], [302, 210], [340, 234]]], ['l', 'limb', [[228, 380], [250, 418], [276, 382]]],
      ['l', 'pat', [[205, 240], [200, 360]]], ['l', 'pat', [[250, 226], [248, 374]]], ['l', 'pat', [[295, 232], [296, 366]]],
      ['e', 'pat', 345, 282, 8, 9], ['l', 'pat', [[372, 318], [384, 312]]]],
  },
  cod: {
    name: '鱈魚', habitat: 'river', move: 'swim', fav: 'shrimp', diet: 'aqua',
    acts: [['wiggle', '慢慢游'], ['stand', '發呆'], ['spin', '轉圈圈']],
    shapes: [['e', 'body', 255, 305, 165, 56], ['l', 'limb', [[92, 305], [40, 262], [52, 305], [40, 348], [92, 305]]],
      ['l', 'limb', [[178, 256], [200, 224], [226, 254]]], ['l', 'limb', [[240, 251], [262, 220], [286, 251]]], ['l', 'limb', [[300, 254], [320, 228], [340, 258]]],
      ['l', 'limb', [[230, 360], [255, 388], [280, 360]]], ['l', 'pat', [[130, 300], [250, 292], [380, 300]]],
      ['e', 'pat', 375, 290, 7, 8], ['l', 'pat', [[396, 338], [400, 362]]]],
  },
  newt: {
    name: '蠑螈', habitat: 'swamp', move: 'crawl', fav: 'shrimp', diet: 'aqua',
    acts: [['stand', '眨眨眼'], ['wiggle', '甩尾巴'], ['shrink', '躲起來']],
    shapes: [['e', 'body', 255, 322, 100, 36], ['e', 'body', 376, 310, 48, 32],
      ['l', 'body', [[158, 312], [104, 306], [52, 286], [40, 298], [92, 330], [158, 336]]],
      ['l', 'limb', [[205, 350], [185, 392], [166, 396]]], ['l', 'limb', [[300, 350], [322, 392], [342, 396]]],
      ['l', 'limb', [[208, 296], [186, 262], [168, 258]]], ['l', 'limb', [[302, 294], [324, 262], [344, 258]]],
      ['e', 'pat', 392, 298, 7, 8], ['e', 'pat', 230, 322, 8, 6], ['e', 'pat', 280, 330, 7, 5]],
  },
  frog: {
    name: '青蛙', habitat: 'swamp', move: 'hop', fav: 'bug', diet: 'carn',
    acts: [['jump', '呱！'], ['wiggle', '鼓鼓'], ['stand', '盯蚊子']],
    shapes: [['e', 'body', 255, 330, 125, 78], ['e', 'body', 315, 232, 30, 28], ['e', 'body', 385, 236, 30, 28],
      ['l', 'limb', [[150, 360], [105, 330], [90, 390], [150, 405], [120, 425]]], ['l', 'limb', [[360, 395], [380, 430], [410, 432]]], ['l', 'limb', [[300, 400], [300, 432], [325, 436]]],
      ['e', 'pat', 318, 230, 9, 10], ['e', 'pat', 388, 234, 9, 10], ['l', 'pat', [[320, 300], [350, 312], [385, 300]]]],
  },
  dragonfly: {
    name: '蜻蜓', habitat: 'swamp', move: 'float', fav: 'bug', diet: 'carn',
    acts: [['spin', '咻～'], ['wiggle', '振翅'], ['stand', '停在草上']],
    shapes: [['e', 'body', 180, 300, 105, 11], ['e', 'body', 312, 300, 30, 22], ['e', 'body', 355, 298, 22, 22],
      ['e', 'limb', 300, 240, 72, 17, -0.35], ['e', 'limb', 300, 360, 72, 17, 0.35], ['e', 'limb', 262, 248, 62, 14, -0.6], ['e', 'limb', 262, 352, 62, 14, 0.6],
      ['e', 'pat', 362, 286, 8, 9], ['e', 'pat', 362, 310, 8, 9], ['l', 'pat', [[120, 296], [120, 304]]], ['l', 'pat', [[160, 295], [160, 305]]], ['l', 'pat', [[200, 295], [200, 305]]]],
  },
  beetle: {
    name: '獨角仙', habitat: 'forest', move: 'crawl', fav: 'berry', diet: 'herb',
    acts: [['stand', '舉起角'], ['wiggle', '吸樹液'], ['shrink', '縮起來']],
    shapes: [['e', 'body', 245, 330, 118, 78], ['e', 'body', 372, 318, 42, 50], ['l', 'pat', [[250, 255], [250, 405]]],
      ['l', 'body', [[405, 330], [450, 290], [470, 240], [462, 210], [450, 218], [440, 262], [410, 300]]], ['l', 'body', [[385, 278], [418, 252], [426, 262]]],
      ['l', 'limb', [[200, 395], [180, 430], [160, 438]]], ['l', 'limb', [[260, 402], [262, 438], [245, 448]]], ['l', 'limb', [[340, 360], [360, 400], [380, 410]]],
      ['e', 'pat', 395, 312, 6, 7]],
  },
  blank: { name: '自由創作', habitat: 'forest', move: 'walk', fav: 'berry', diet: 'omni', acts: [['jump', '♪'], ['wiggle', '嘿嘿']], shapes: [] },
};
export const BASE_ORDER = ['cat', 'rabbit', 'dog', 'turtle', 'salmon', 'gecko', 'tilapia', 'cod', 'newt', 'frog', 'dragonfly', 'beetle'];

export const BIOMES = [
  { id: 'snow', name: '雪白冰原', ground: '#eef3f6', hill: '#dce7ee' },
  { id: 'taiga', name: '寒帶針葉林', ground: '#d6e6da', hill: '#a9c7b4' },
  { id: 'house', name: '溫暖小屋', ground: '#ead2b0', hill: '#e3c9a5' },
  { id: 'meadow', name: '花草原', ground: '#bfe0a2', hill: '#a9d58c' },
  { id: 'forest', name: '林間小徑', ground: '#9fc98f', hill: '#7fb27a' },
  { id: 'swamp', name: '霧霧沼澤', ground: '#aac79e', hill: '#8fb59a' },
  { id: 'river', name: '清清河川', ground: '#b5dcc0', hill: '#94c9a8' },
  { id: 'pond', name: '荷花池塘', ground: '#b9dfb8', hill: '#9ccfa6' },
  { id: 'desert', name: '暖沙石園', ground: '#f0dca8', hill: '#e8c98c' },
];
// 食性是隱藏屬性（介面不顯示）：herb 草食不吃肉、carn 肉食對純植物興趣缺缺、omni 雜食什麼都吃、aqua 水生只吃水產和水生植物
export const DIETS = { herb: '草食', omni: '雜食', carn: '肉食', aqua: '水生' };
export const MOVES = { walk: '走路', hop: '跳跳', crawl: '慢慢爬', dash: '衝刺', float: '飄飄', swim: '游泳' };
export const TOYS = ['ball', 'yarn', 'leaf'];
export const TRAITS = ['愛撒嬌', '貪吃', '好奇寶寶', '愛睡覺', '活潑', '害羞', '慢條斯理', '黏人'];
export const NAMES = ['麻糬', '小湯圓', '豆花', '芝麻', '布丁', '奶茶', '可可', '米香', '花生', '咕嚕', '小餅乾', '泡芙', '糖糖', '棉花', '桂圓', '紅豆', '白白', '球球', '小栗子', '蜜柑', '小饅頭', '鬆餅', '阿福', '多多', '飯糰', '綠豆', '豆皮', '雪花', '蛋捲', '小葡萄'];
export const pick = a => a[Math.floor(Math.random() * a.length)];

function sample(sh) {
  if (sh[0] === 'l') return sh[2];
  const [, , cx, cy, rx, ry, rot = 0] = sh, pts = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i <= 40; i++) {
    const t = i / 40 * Math.PI * 2, x = Math.cos(t) * rx, y = Math.sin(t) * ry;
    pts.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return pts;
}
export function guideOps(id) {
  return (BASES[id]?.shapes || []).map(sh => ({
    t: 'stroke', l: sh[1], color: INK, width: 7,
    points: sample(sh).map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10, 0.8]),
  }));
}
