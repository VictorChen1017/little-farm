// 需要等待刷新的小遊戲清單。背包通知卡和地圖的驚嘆號都讀這裡；
// 之後新增小遊戲只要在 GAMES 加一筆。
import { readyCount, fmtLeft } from './hunt.js';
import { fishReady } from './fish.js';
import { goldReady } from './gold.js';
import { rockReady } from './rock.js';
import { fireflyOn } from './firefly.js';
import { bOpen } from './unlock.js';

export const GAMES = [
  { id: 'hunt', icon: 'arrow', biome: 'forest', ready: () => readyCount() > 0, on: () => `林間小徑有 ${readyCount()} 個草叢在沙沙作響`, off: '草叢都靜悄悄的' },
  { id: 'fish', icon: 'rod', biome: 'pond', ready: fishReady, on: () => '荷花池塘的魚兒上鉤了，可以去釣魚', off: '池塘的魚兒在休息' },
  { id: 'gold', icon: 'goldpan', biome: 'river', ready: goldReady, on: () => '清清河川可以淘金了', off: '河底的沙還在沉澱' },
  { id: 'rock', icon: 'rockpile', biome: 'river', ready: () => rockReady('river'), on: () => '清清河川滾來了新的石頭，可以敲敲看', off: '河邊的石頭都敲完了' },
  { id: 'firefly', icon: 'net', biome: 'swamp', ready: fireflyOn, on: () => '霧霧沼澤的螢火蟲出來了，可以去抓', off: '螢火蟲在休息（晚上才出來）' },
  { id: 'rock2', icon: 'rockpile', biome: 'desert', ready: () => rockReady('desert'), on: () => '暖沙石園有奇怪的石頭，裡面可能有化石', off: '沙石園的石頭都敲完了' },
];
export const readyGames = () => GAMES.filter(g => bOpen(g.biome) && g.ready());
export const biomeReady = id => bOpen(id) && GAMES.some(g => g.biome === id && g.ready());
export { fmtLeft };
