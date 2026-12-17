// 礦物：敲石頭（rock.js）限定。清清河川出常見和少見的，暖沙石園才出稀有化石和台灣彩蛋。
// t：common 常見 / un 少見 / rare 稀有 / tw 台灣彩蛋 / fun 小道具；p：雜貨攤收購價（和砂金、金塊共用每天的收購上限）
// fx：拿給動物看的反應（沒有 fx 的是純材料）；wear：可以戴的飾品（衣櫃）
export const MINERALS = [
  { id: 'quartz', n: '石英', t: 'common', p: 1, d: '透明的六角柱，河邊最常見的礦物。' },
  { id: 'mica', n: '雲母', t: 'common', p: 1, d: '一層一層可以剝開的亮晶晶薄片。' },
  { id: 'feldspar', n: '長石', t: 'common', p: 1, d: '粉粉白白的，岩石裡數量最多的礦物。' },
  { id: 'calcite', n: '方解石', t: 'common', p: 1, d: '隔著它看字會變成兩個。' },
  { id: 'amethyst', n: '紫水晶', t: 'un', p: 3, fx: 'sparkle', d: '晶洞裡一顆顆紫色的尖尖。' },
  { id: 'rosequartz', n: '玫瑰石英', t: 'un', p: 3, fx: 'blush', d: '粉紅色的石英，看了會臉紅。' },
  { id: 'malachite', n: '孔雀石', t: 'un', p: 3, fx: 'rainbow', d: '一圈一圈綠色花紋，像孔雀的羽毛。' },
  { id: 'obsidian', n: '黑曜石', t: 'un', p: 3, fx: 'vanish', d: '火山噴出來的黑玻璃，黑到看不見。' },
  { id: 'pyrite', n: '黃鐵礦', t: 'un', p: 1, fx: 'obsess', d: '金光閃閃！…可是老闆說這是愚人金。' },
  { id: 'ammonite', n: '菊石化石', t: 'rare', p: 6, fx: 'twirl', d: '一圈一圈的螺旋，幾億年前的海裡住過牠。' },
  { id: 'trilobite', n: '三葉蟲化石', t: 'rare', p: 6, fx: 'hop', d: '比恐龍還老的小蟲，躺在頁岩裡睡了好久。' },
  { id: 'amber', n: '琥珀', t: 'rare', p: 6, fx: 'think', d: '金黃色的樹脂，裡面還有一隻小蟲。' },
  { id: 'fluorite', n: '螢石', t: 'rare', p: 6, fx: 'glow', d: '在暗暗的地方會發出淡淡的光。' },
  { id: 'sulfur', n: '硫磺結晶', t: 'rare', p: 4, fx: 'sneeze', d: '黃黃的結晶，聞起來有溫泉的味道。' },
  { id: 'hokutolite', n: '北投石', t: 'tw', p: 10, fx: 'onsen', d: '唯一用台灣地名命名的礦物，在溫泉裡慢慢長大。' },
  { id: 'rhodonite', n: '花蓮玫瑰石', t: 'tw', p: 10, fx: 'grow', d: '花蓮溪谷撿到的粉紅黑紋石頭。' },
  { id: 'bluechalc', n: '台灣藍寶', t: 'tw', p: 10, fx: 'float', d: '台東海岸的藍色玉髓，像把天空裝進石頭。' },
  { id: 'aragonite', n: '澎湖文石', t: 'tw', p: 10, fx: 'sing', d: '澎湖玄武岩裡長出來的花紋石，聽得到海的聲音。' },
  { id: 'notebook', n: '野外記錄本', t: 'fun', p: 2, fx: 'think', d: '寫滿了走向、傾角和看不懂的筆記。' },
  { id: 'loupe', n: '手持放大鏡', t: 'fun', wear: 1, d: '看礦物一定要帶的小放大鏡，可以讓動物戴著。' },
];
// 標本冊書架：集到一定數量的礦物，教授送的書（收集進度獎勵）
export const BOOKS = [
  { id: 'geobook', n: '林教授的《地形學》', at: 10, fx: 'think', d: '厚厚一本，翻開就是河階、沖積扇和曲流。集到 10 種礦物時林教授送的。' },
  { id: 'geocredit', n: '楊教授的地形學學分', at: 20, fx: 'credit', d: '修完了！20 種礦物全部找齊，楊教授終於給過了。' },
];
export const MINERAL_IDS = MINERALS.map(m => m.id);
export const TIER_NAME = { common: '常見', un: '少見', rare: '稀有', tw: '台灣彩蛋', fun: '小道具' };
