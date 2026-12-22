// 6.4 動物好朋友：同一區的兩隻常常碰面玩在一起，感情值累積到 PAL 就變成「好朋友」。
// 存在 S.meta.bonds = { 'idA|idB': 次數 }（id 排序過）。每一對每天最多加 2 次，所以大約 2 天會變好朋友。
// 好朋友：晚上靠在一起睡、碰面會一起跑、餵其中一隻時另一隻會湊過來；圖鑑和日記會寫到對方。不做繁殖。
import { S, saveMeta, saveC, diary, award, todayStr } from './store.js';
import { toast } from './ui.js';

export const PAL = 4, PER_DAY = 2;
const key = (a, b) => [a, b].sort().join('|');
export const bondOf = (a, b) => (S.meta.bonds || {})[key(a.id, b.id)] || 0;
export const isPal = (a, b) => a.id !== b.id && bondOf(a, b) >= PAL;
export const palsOf = c => S.creatures.filter(o => o.id !== c.id && !o.isDraft && isPal(c, o));
// 碰面玩在一起時呼叫；回傳 true 表示這次剛好變成好朋友
export function addBond(a, b) {
  const k = key(a.id, b.id), day = todayStr();
  if (S.meta.bondDay?.day !== day) S.meta.bondDay = { day }; // 每一對每天的次數（兩邊誰先找誰都算同一對）
  const bd = S.meta.bondDay; if ((bd[k] || 0) >= PER_DAY) return false; bd[k] = (bd[k] || 0) + 1;
  const m = (S.meta.bonds ||= {}), was = m[k] || 0; m[k] = was + 1; saveMeta();
  if (was + 1 !== PAL) return false;
  diary(a, `和${b.name}變成好朋友了`); diary(b, `和${a.name}變成好朋友了`); saveC(a); saveC(b);
  award('pal'); toast(`${a.name} 和 ${b.name} 變成好朋友了！`);
  return true;
}
