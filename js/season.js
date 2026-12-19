// 四季與節日（5.1）：照手機日期（台灣）。只用數字建 Date，不用 Date.parse（iPhone Safari 會 NaN）。
// 3～5 月春、6～8 月夏、9～11 月秋、12～2 月冬；節日：聖誕 12/1～12/26、新年 12/27～農曆正月十五。
import { IS_BETA } from './version.js';
export const SEASON_NAME = { spring: '春天', summer: '夏天', autumn: '秋天', winter: '冬天' };
export const FEST_NAME = { xmas: '聖誕節', ny: '新年' };
// 農曆正月初一 [月, 日]；表外的年份用 2/10 估
const LNY = { 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8] };
// 測試版：開發者工具「假裝現在是某季」（存在這支手機，值是 spring/summer/autumn/winter/xmas/ny）
export const FAKE_SEASON = 'little-farm-beta:fake-season';
const fake = () => { try { return IS_BETA ? localStorage.getItem(FAKE_SEASON) : null; } catch { return null; } };
const dayNum = (y, m, d) => Math.round(new Date(y, m - 1, d).getTime() / 864e5);
export function seasonOf(d = new Date()) {
  const y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate();
  const season = m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';
  let fest = null;
  if (m === 12 && day <= 26) fest = 'xmas';
  else if (m === 12) fest = 'ny';
  else if (m <= 3) { const [lm, ld] = LNY[y] || [2, 10]; if (dayNum(y, m, day) <= dayNum(y, lm, ld) + 14) fest = 'ny'; }
  return { season, fest };
}
export function seasonNow() {
  const f = fake();
  if (f === 'xmas' || f === 'ny') return { season: 'winter', fest: f };
  if (f in SEASON_NAME) return { season: f, fest: null };
  return seasonOf();
}
// 季節飾品現在有沒有上架：生日和沒有季節的一直都有
export function inSeason(tag) {
  if (!tag || tag === 'bday') return true;
  const { season, fest } = seasonNow();
  return tag === season || tag === fest;
}
export const seasonLabel = () => { const { season, fest } = seasonNow(); return fest ? `${SEASON_NAME[season]}・${FEST_NAME[fest]}` : SEASON_NAME[season]; };
