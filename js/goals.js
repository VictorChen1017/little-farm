// 6.3 每日小目標：每天從清單抽 3 個輕任務，完成一個就能在背包領一份小獎勵，3 個都領完再多送星星。
// 隔天換新，沒做完的不會累積。存在 S.meta.goals = { day, list: [{ k, n, got, claimed }], bonus }。
// 各系統做完動作時呼叫 goalEvent('pet') 之類（平衡紀錄見 docs/BALANCE.md）。
import { S, saveMeta, todayStr, award } from './store.js';
import { give, nameOf } from './items.js';
import { toast } from './ui.js';

export const GOALS = {
  pet: { n: 5, t: '摸摸朋友 5 下' },
  gift: { n: 2, t: '收下 2 份動物的小禮物' },
  spot: { n: 1, t: '撿一個發亮的採集點' },
  feed: { n: 1, t: '餵朋友吃一次東西' },
  play: { n: 1, t: '陪朋友玩一次' },
  game: { n: 1, t: '玩一次小遊戲（射箭、釣魚、淘金、敲石頭…）' },
  photo: { n: 1, t: '拍一張照片' },
  care: { n: 2, t: '幫朋友梳毛或哄睡 2 次' },
};
const COMMON = ['twig', 'pebble', 'clay', 'leaf', 'petal', 'rice'];
const PER = 2, BONUS = 5; // 每個目標：常見材料 ×2；三個都領完：5★
const pick = a => a[Math.floor(Math.random() * a.length)];

export function goalsToday() {
  const g = S.meta.goals, day = todayStr();
  if (g?.day === day) return g;
  const keys = Object.keys(GOALS).sort(() => Math.random() - .5).slice(0, 3);
  S.meta.goals = { day, list: keys.map(k => ({ k, n: GOALS[k].n, got: 0, claimed: 0 })), bonus: 0 };
  saveMeta(); return S.meta.goals;
}
export function goalEvent(k, n = 1) {
  if (!S.creatures.length) return;
  const g = goalsToday(), q = g.list.find(x => x.k === k);
  if (!q || q.got >= q.n) return;
  q.got = Math.min(q.n, q.got + n); saveMeta();
  if (q.got >= q.n) toast(`今日小目標完成：${GOALS[k].t}！到背包領獎勵吧`);
}
export function claimGoal(q) {
  const g = goalsToday(); if (q.got < q.n || q.claimed) return;
  const m = pick(COMMON); give(m, PER); q.claimed = 1; let msg = `${nameOf(m)} ×${PER}`;
  if (!g.bonus && g.list.every(x => x.claimed)) { g.bonus = 1; S.meta.stars += BONUS; msg += `，今天的目標全部完成，再送 ${BONUS}★`; }
  award('goal'); saveMeta(); toast(`領到了 ${msg}！`);
}
