import { S } from './store.js';
import { seasonNow } from './season.js';
// 日夜與天氣：照手機時間。天氣每 2 小時換一次（同一時段大家看到的一樣），偶爾下雨或下雪。
export const hourNow = () => new Date().getHours();
export const isNight = (hr = hourNow()) => hr >= 19 || hr < 6;
const COLD = ['snow', 'taiga'], DRY = ['desert', 'savanna'];
function rnd(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; }
export function weatherOf(biomeId) {
  if (S.meta?.firstAt && Date.now() - S.meta.firstAt < 30 * 60e3) return 'clear'; // 新玩家前 30 分鐘固定好天氣
  const d = new Date(), key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}-${Math.floor(d.getHours() / 2)}`;
  const r = rnd(key), se = seasonNow().season; // 5.1：天氣機率跟著季節變
  if (COLD.includes(biomeId)) return r < { spring: .35, summer: .2, autumn: .4, winter: .6 }[se] ? 'snow' : 'clear';
  if (DRY.includes(biomeId)) return r < (se === 'summer' ? .14 : .08) ? 'rain' : 'clear';
  if (se === 'winter' && r < .05) return 'snow'; // 冬天偶爾寒流下雪
  return r < { spring: .28, summer: .3, autumn: .16, winter: .2 }[se] ? 'rain' : 'clear';
}
export const WEATHER_NAME = { clear: '晴', rain: '下雨', snow: '下雪' };
