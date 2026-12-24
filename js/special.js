// 特別的日子：只在指定的日子、只對拿到專屬連結的那一位玩家出現一次（一年一次）。
// 公開的程式碼裡只放雜湊值，不放日期和連結碼本身。
// 4.3 起：改成打開遊戲時的生日開場動畫（js/opening.js），送一組生日限定飾品，不送星星；新玩家看完才進取名和新手教學。
import { S, saveMeta } from './store.js';
import { bdayIntro, bdaySong } from './sound.js';
import { ACC, ACC_ORDER } from './acc.js';
import { IS_BETA } from './version.js';
import { opening } from './opening.js';

const KEY = '45316ea69aecac7e', DAYS = ['969df1bfc31b761c', '2c110d9e851a9866', 'beddce0994dd3314', 'd9372f06d658c631', '3318e7596e020275', '874f4769620a5d21', '758d3c37f08bae53', '2dd9bb749d21b306'];
async function hs(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16); }
// 測試版限定：開發者工具裡的「假裝今天是生日」（存在這支手機，清空存檔也不會被洗掉）
export const FAKE_KEY = 'little-farm-beta:fake-bday';
export const fakeBday = () => { try { return IS_BETA && localStorage.getItem(FAKE_KEY) === '1'; } catch { return false; } };

export const BDAY_SLIDES = [
  ['在這個特別的日子裡', '為你獻上誠摯的祝福'],
  ['這裡是一座屬於你的農場', '慢慢讓它變得熱鬧吧！'],
  ['祝你生日快樂！', { text: '開發者 Victor', small: true }],
];
const BDAY_ACC = ACC_ORDER.filter(id => ACC[id].season === 'bday');

// 從專屬連結進來時記住這台裝置（連結碼不會留在網址列）
export async function claimKey() {
  try {
    const u = new URL(location.href), k = u.searchParams.get('k'); if (!k) return;
    if (await hs('lf-k:' + k) === KEY) { S.meta.vip = 1; saveMeta(); }
    u.searchParams.delete('k'); history.replaceState(null, '', u.pathname + u.search + u.hash);
  } catch { }
}
const LAST_YEAR = 2026;
async function isToday() {
  const y = new Date().getFullYear();
  if (S.meta.spSeen === y) return false;
  if (fakeBday()) return true;
  if (y > LAST_YEAR) return false; // 6.1.1：只在今年播，明年起不再出現
  if (!S.meta.vip || !crypto.subtle) return false;
  const d = new Date(), md = String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  return DAYS.includes(await hs('lf-d:' + md));
}
// 打開遊戲時先問這個：今天是壽星的日子就先播生日開場，播完（或不是今天）再呼叫 next
export async function checkSpecial(next) {
  let ok = false;
  try { ok = await isToday(); } catch { }
  if (!ok) return next?.();
  S.meta.spSeen = new Date().getFullYear();
  const got = BDAY_ACC.filter(id => !S.meta.owned.includes(id)); S.meta.owned.push(...got); saveMeta();
  showSpecial(false, next);
}
export function showSpecial(preview, onEnd) {
  const names = BDAY_ACC.map(id => ACC[id].name).join('、');
  opening({
    slides: BDAY_SLIDES, intro: bdayIntro, music: bdaySong, musicAt: 1, onEnd, // 第一張卡放鈴鐺前奏，第二張卡進生日快樂歌
    note: preview ? '（預覽：不會送飾品，也不會記錄已看過）' : `生日禮物：一組生日限定飾品（${names}），可以幫朋友戴上`,
  });
}
