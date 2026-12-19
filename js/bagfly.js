// 小遊戲拿到的東西：從拿到的地方跳出來 → 在中間亮相約半秒 → 飛進背包（5.1 從釣魚抽出來，所有小遊戲共用）
// 5.2：背包平常不畫，有東西要飛進去才淡入、收完淡出；位置由各小遊戲挑空的角落（右下角有蓄力條、罐子的就換位置）
import { drawIcon, food, MATS } from './items.js';
import * as art from './art.js';
import { blip } from './sound.js';

export function bagFly(W, H, bag = 'br') {
  let flies = [], bagT = 0, show = 0;
  const BG = [bag[1] === 'l' ? 28 : W - 28, bag[0] === 't' ? 28 : H - 28], CY = H * .38, ease = v => 1 - (1 - v) * (1 - v);
  return {
    // raw：掉落 [{ id, n } 或 { bp }]；at：從畫面哪裡跳出來
    add(raw, at = [W / 2, H / 2]) { for (const r of raw) if (r) flies.push({ ic: r.bp ? 'scroll' : food(r.id)?.i || MATS[r.id]?.[0] || r.id, t: -flies.filter(q => !q.done).length * .55, at }); },
    draw(x, dt) {
      if (bagT > 0) bagT -= dt;
      show = flies.some(q => q.t > -.2) ? Math.min(1, show + dt * 4) : Math.max(0, show - dt * 2.5); // 有東西要飛才出現
      if (show > 0) { x.save(); x.globalAlpha = show; art.draw(x, 'backpack', BG[0], BG[1] - (bagT > 0 ? Math.sin(bagT * 20) * 4 : 0), 30 * (bagT > 0 ? 1.15 : 1)); x.restore(); }
      for (const q of flies) {
        q.t += dt; if (q.t < 0) continue;
        let px, py, sz; const [ax, ay] = q.at;
        if (q.t < .25) { const e = ease(q.t / .25); px = ax + (W / 2 - ax) * e; py = ay + (CY - ay) * e - Math.sin(e * Math.PI) * 30; sz = 18 + 40 * e; }
        else if (q.t < .8) { px = W / 2; py = CY + Math.sin((q.t - .25) * 12) * 3; sz = 58;
          const gl = x.createRadialGradient(px, py, 4, px, py, 46); gl.addColorStop(0, 'rgba(255,250,220,.95)'); gl.addColorStop(1, 'rgba(255,250,220,0)'); x.fillStyle = gl; x.fillRect(px - 46, py - 46, 92, 92);
          art.draw(x, 'sparkle', px + 30, py - 24 + Math.sin(q.t * 10) * 3, 14); art.draw(x, 'sparkle', px - 32, py + 16, 10); }
        else { const e = Math.min(1, (q.t - .8) / .4), k = e * e; px = W / 2 + (BG[0] - W / 2) * k; py = CY + (BG[1] - CY) * k - Math.sin(e * Math.PI) * 24; sz = 58 - 42 * e; if (e >= 1 && !q.done) { q.done = 1; bagT = .3; blip(880, .08, 'triangle'); } }
        if (!q.done) drawIcon(x, q.ic, px, py, sz);
      }
      flies = flies.filter(q => !q.done);
    },
    // 結算畫面要等東西都飛進背包：回傳要等幾毫秒
    wait: (min = 300) => flies.length ? 1300 + (flies.length - 1) * 550 : min,
    busy: () => show > 0, // 背包還在淡出也要繼續重畫
  };
}
