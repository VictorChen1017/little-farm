// 挑戰模式打獵的命中率（5.7.1）：模擬玩家瞄著紅圈放箭 N 次，比較改前（紅圈在草叢現在的位置、判定半徑 24、只看落點）
// 和改後（半徑 36、最後一段擦到也算）的命中率。5.7.2 起畫面沒有紅圈，改後的玩家是自己預判草叢會跑到哪（模擬成瞄箭飛到時的位置）。
// 玩家：先對準、等草叢經過時放手。誤差有兩種：瞄準位置 σ 像素、放手時間 σt 秒（草叢一秒跑好幾百 px，這個影響最大）。
// 用法：node tools/check-hunt.mjs   （σ=15 時改後命中率低於 50% 就算失敗：又變得射不中了）
import { PRO, proTgt, proShot } from '../js/huntmath.js';
const N = 1000, ST = .06, FROM = [PRO.W / 2, 300 - 34];
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const gauss = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd());
const reach = to => { const r = Math.hypot(to[0] - FROM[0], to[1] - FROM[1]), r2 = Math.max(30, Math.min(270, r)); return [FROM[0] + (to[0] - FROM[0]) / r * r2, FROM[1] + (to[1] - FROM[1]) / r * r2]; };
let bad = 0;
for (const sg of [8, 15, 25]) {
  let oldHit = 0, oldBull = 0, newHit = 0, newBull = 0;
  for (let i = 0; i < N; i++) {
    const t = rnd() * 60, nx = gauss() * sg, ny = gauss() * sg, tr = t + gauss() * ST; // tr：真正放手的時間
    // 改前：瞄草叢現在的位置
    const a0 = proTgt(t), to0 = reach([a0[0] + nx, a0[1] + ny]), fr0 = proTgt(tr + .35), d0 = Math.hypot(to0[0] - fr0[0], to0[1] - fr0[1]);
    if (d0 < 24) { oldHit++; if (d0 < 10) oldBull++; }
    // 改後：瞄紅心（箭飛到時草叢會在的地方）
    const a1 = proTgt(t + PRO.LEAD), r = proShot(tr, FROM, reach([a1[0] + nx, a1[1] + ny]));
    if (r.hit) { newHit++; if (r.d < PRO.BULL_R) newBull++; }
  }
  const pc = n => `${Math.round(n / N * 100)}%`;
  console.log(`瞄準誤差 σ=${sg}px、放手誤差 ${ST * 1000}ms：改前 射中 ${pc(oldHit)}（正中 ${pc(oldBull)}）→ 改後 射中 ${pc(newHit)}（正中 ${pc(newBull)}）`);
  if (sg === 15 && newHit / N < .5) { bad++; console.log('✗ 改後命中率低於 50%'); }
}
console.log(bad ? '有問題' : '打獵命中率檢查通過'); process.exit(bad ? 1 : 0);
