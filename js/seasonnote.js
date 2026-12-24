// 5.8 第一次遇到換季（季節或節日換了，含遊戲開著跨日）：跳一張說明卡、解開成就「換季」（額外的成就章）
// 存檔只加欄位：S.meta.seKey（上次看到的季節＋節日，例如 'winter|xmas'）、S.meta.seasonTip（說明卡跳過了）
// 第一次打開遊戲（或剛更新到 5.8、還沒有 seKey）只記下現在的季節，不算換季
import { S, saveMeta, award } from './store.js';
import { h, sheet } from './ui.js';
import { el } from './art.js';
import { seasonNow, seasonLabel } from './season.js';

const keyNow = () => { const { season, fest } = seasonNow(); return season + '|' + (fest || ''); };
const ART = { spring: 'flower', summer: 'sprout', autumn: 'leaf', winter: 'snowflake', xmas: 'gift', ny: 'firework', valentine: 'heartRed', duanwu: 'zongzi', zhongyuan: 'lotuslamp', midautumn: 'mooncake', halloween: 'jackolantern' };
// 回傳 true＝這次有跳說明卡（同一次打開就不再跳別的提醒卡）
export function seasonNote() {
  if (!S.meta) return false;
  const k = keyNow();
  if (!S.meta.seKey) { S.meta.seKey = k; saveMeta(); return false; }
  if (S.meta.seKey === k) return false;
  S.meta.seKey = k; award('season'); saveMeta();
  if (S.meta.seasonTip) return false;
  S.meta.seasonTip = 1; saveMeta();
  const { season, fest } = seasonNow();
  const s = sheet(h('div', { class: 'center' }, el(ART[fest] || ART[season], 56), h('h3', {}, `換季了！現在是${seasonLabel()}`),
    h('p', {}, '小農場的季節會跟著真實的時間變：3～5 月是春天、6～8 月是夏天、9～11 月是秋天、12～2 月是冬天。聖誕節、新年和其他節日還有小布置。'),
    h('p', { class: 'muted small' }, '景色、天氣、雜貨攤的季節飾品和小遊戲都會跟著換，記得回來看看。'),
    h('button', { class: 'btn primary wide', onclick: () => s.close() }, '知道了')));
  return true;
}
