// 布置小物（4.3）：資料表。圖畫在 art.js（同名 dc_xxx），擺放和拖曳在 farm.js，買在 bag.js 雜貨攤。
// 背包裡沒擺出去的數量放 S.meta.inv[id]；擺在農場上的放 S.meta.decor = [{ id, b: 生態區 id, x: 區內左右 0..1, y: 地面上下 0..1, s: 大小, f: 1/-1 翻面 }]
// sz：預設大小（相對於畫面，動物約 70）；flat：平貼地面，永遠畫在動物後面
export const DECOR = {
  dc_fence: { n: '柵欄', p: 5, sz: 66 },
  dc_stonepath: { n: '石板路', p: 5, sz: 70, flat: 1 },
  dc_pot: { n: '盆栽', p: 6, sz: 48 },
  dc_flowerbed: { n: '花圃', p: 8, sz: 64 },
  dc_chair: { n: '小木椅', p: 10, sz: 54 },
  dc_mailbox: { n: '信箱', p: 12, sz: 70 },
  dc_picnic: { n: '野餐墊', p: 12, sz: 84, flat: 1 },
  dc_lamp: { n: '路燈', p: 14, sz: 108 },
  dc_bench: { n: '長椅', p: 15, sz: 80 },
  dc_scarecrow: { n: '稻草人', p: 16, sz: 104 },
  dc_snowman: { n: '雪人', p: 18, sz: 84 },
  dc_well: { n: '小水井', p: 20, sz: 92 },
  dc_swing: { n: '鞦韆', p: 22, sz: 108 },
  dc_xmastree: { n: '聖誕樹', p: 25, sz: 118 },
};
export const DECOR_IDS = Object.keys(DECOR);
export const DECOR_MAX = 20; // 每一區最多擺幾個
export const isDecor = id => id in DECOR;
