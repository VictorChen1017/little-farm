// 四季與節日（5.1）：照手機日期（台灣）。只用數字建 Date，不用 Date.parse（iPhone Safari 會 NaN）。
// 3～5 月春、6～8 月夏、9～11 月秋、12～2 月冬；節日：聖誕 12/1～12/26、新年 12/27～農曆正月十五。
// 6.5 多了五個節日，都是「節日當天前後各 2 天」（共 5 天，Victor 12-24：當天不一定會玩）：情人節 2/14、萬聖節 10/31 每年都有；
//     端午、中元、中秋是農曆，只有 FEST_DAYS 表裡有的年份才有（Victor 12-24：先做今年這一輪 2027，明年再加）。
//     情人節會和新年重疊：fest 還是新年（景色照新年），fests 裡兩個都有（兩邊的飾品都上架）。
import { IS_BETA } from './version.js';
export const SEASON_NAME = { spring: '春天', summer: '夏天', autumn: '秋天', winter: '冬天' };
export const FEST_NAME = { xmas: '聖誕節', ny: '新年', valentine: '情人節', duanwu: '端午節', zhongyuan: '中元節', midautumn: '中秋節', halloween: '萬聖節' };
// 農曆正月初一 [月, 日]；表外的年份用 2/10 估
const LNY = { 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8] };
// 農曆節日的國曆日期 [月, 日]（2027：人事行政總處 116 年行事曆；中元節照香港天文台 2027 年曆，七月初一是 8/2）
export const FEST_DAYS = { 2027: { duanwu: [6, 9], zhongyuan: [8, 16], midautumn: [9, 15] } };
const FIXED = { valentine: [2, 14], halloween: [10, 31] };
const FEST_WIN = 2; // 節日當天前後各幾天
// 假季節要用的季節（節日落在哪一季）
const FEST_SEASON = { xmas: 'winter', ny: 'winter', valentine: 'winter', duanwu: 'summer', zhongyuan: 'summer', midautumn: 'autumn', halloween: 'autumn' };
// 測試版：開發者工具「假裝現在是某季」（存在這支手機，值是 spring/summer/autumn/winter/xmas/ny/valentine/duanwu/zhongyuan/midautumn/halloween）
export const FAKE_SEASON = 'little-farm-beta:fake-season';
export const FAKE_LIST = [null, 'spring', 'summer', 'autumn', 'winter', 'xmas', 'ny', 'valentine', 'duanwu', 'zhongyuan', 'midautumn', 'halloween'];
const fake = () => { try { return IS_BETA ? localStorage.getItem(FAKE_SEASON) : null; } catch { return null; } };
const dayNum = (y, m, d) => Math.round(new Date(y, m - 1, d).getTime() / 864e5);
export function seasonOf(d = new Date()) {
  const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate(), today = dayNum(y, m, day);
  const season = m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
  let fest = null;
  if (m === 12 && day <= 26) fest = 'xmas';
  else if (m === 12) fest = 'ny';
  else if (m <= 3) { const [lm, ld] = LNY[y] || [2, 10]; if (today <= dayNum(y, lm, ld) + 14) fest = 'ny'; }
  const fests = fest ? [fest] : [];
  for (const [k, [fm, fd]] of [...Object.entries(FIXED), ...Object.entries(FEST_DAYS[y] || {})]) { const t = dayNum(y, fm, fd); if (Math.abs(today - t) <= FEST_WIN) fests.push(k); }
  return { season, fest: fests[0] || null, fests };
}
export function seasonNow() {
  const f = fake();
  if (f in FEST_SEASON) return { season: FEST_SEASON[f], fest: f, fests: [f] };
  if (f in SEASON_NAME) return { season: f, fest: null, fests: [] };
  return seasonOf();
}
// 季節飾品現在有沒有上架：生日和沒有季節的一直都有
export function inSeason(tag) {
  if (!tag || tag === 'bday') return true;
  const { season, fests } = seasonNow();
  return tag === season || fests.includes(tag);
}
export const seasonLabel = () => { const { season, fests } = seasonNow(); return [SEASON_NAME[season], ...fests.map(k => FEST_NAME[k])].join('・'); };
