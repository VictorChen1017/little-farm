// 特別的日子：只在指定的兩天、只對拿到專屬連結的那一位玩家出現一次。
// 公開的程式碼裡只放雜湊值，不放日期和連結碼本身。
import { S, saveMeta, visible } from './store.js';
import { h, sheet, blip } from './ui.js';
import { el } from './art.js';
import { thumb } from './acc.js';

const KEY = '45316ea69aecac7e', DAYS = ['969df1bfc31b761c', '2c110d9e851a9866'];
async function hs(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16); }

// 從專屬連結進來時記住這台裝置（連結碼不會留在網址列）
export async function claimKey() {
  try {
    const u = new URL(location.href), k = u.searchParams.get('k'); if (!k) return;
    if (await hs('lf-k:' + k) === KEY) { S.meta.vip = 1; saveMeta(); }
    u.searchParams.delete('k'); history.replaceState(null, '', u.pathname + u.search + u.hash);
  } catch { }
}
export async function checkSpecial() {
  try {
    if (!S.meta.vip || !crypto.subtle) return;
    const d = new Date(), y = d.getFullYear(), md = String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    if (S.meta.spSeen === y) return;
    if (!DAYS.includes(await hs('lf-d:' + md))) return;
    S.meta.spSeen = y; S.meta.stars += 30; saveMeta(); showSpecial();
  } catch { }
}
export function showSpecial(preview) {
  const W = 320, H = 200, cv = h('canvas', { class: 'hunt-cv', style: 'aspect-ratio: 320 / 200' }); cv.width = W * 2; cv.height = H * 2;
  const x = cv.getContext('2d'); x.scale(2, 2);
  const cs = visible().slice(0, 8).map(c => { try { return thumb(c, 80); } catch { return null; } }).filter(Boolean);
  const bits = Array.from({ length: 50 }, () => ({ x: Math.random() * W, y: -Math.random() * H, v: 30 + Math.random() * 50, r: Math.random() * 6, c: ['#f4a7b9', '#f3d36b', '#9bb7e8', '#9ed39b'][Math.random() * 4 | 0] }));
  let alive = true, t = 0, last = performance.now();
  function frame(now) {
    if (!alive) return; const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    x.fillStyle = '#fff6e6'; x.fillRect(0, 0, W, H);
    // 蛋糕
    x.save(); x.translate(W / 2, H - 70); x.scale(1.6, 1.6);
    x.fillStyle = '#f6d6a8'; x.strokeStyle = '#4a3b32'; x.lineWidth = 2; x.beginPath(); x.roundRect(-30, -10, 60, 30, 4); x.fill(); x.stroke();
    x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(-32, -16, 64, 10, 5); x.fill(); x.stroke();
    for (const cx of [-14, 0, 14]) { x.fillStyle = '#9bb7e8'; x.fillRect(cx - 2, -30, 4, 14); x.strokeRect(cx - 2, -30, 4, 14); x.fillStyle = '#f3c24a'; x.beginPath(); x.ellipse(cx, -34 + Math.sin(t * 12 + cx) * .8, 3, 5, 0, 0, 7); x.fill(); }
    x.restore();
    cs.forEach((c, i) => { const n = cs.length, a = Math.PI * (i + .5) / n, px = W / 2 - Math.cos(a) * 130, py = H - 40 - Math.sin(a) * 60 - Math.abs(Math.sin(t * 5 + i)) * 10; x.drawImage(c, px - 22, py - 22, 44, 44); });
    for (const b of bits) { b.y += b.v * dt; b.r += dt * 4; if (b.y > H) b.y = -10; x.save(); x.translate(b.x, b.y); x.rotate(b.r); x.fillStyle = b.c; x.fillRect(-4, -2, 8, 4); x.restore(); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame); blip(880, .15); setTimeout(() => blip(1100, .2), 180); setTimeout(() => blip(1320, .3), 360);
  const s = sheet(h('div', { class: 'center' }, h('h3', {}, '生日快樂！'), cv,
    h('p', {}, `${S.meta.owner || '農場主人'}，今天是特別的日子。農場裡的大家偷偷準備了蛋糕，想跟你說：謝謝你畫出了我們，生日快樂！`),
    h('p', { class: 'muted small' }, preview ? '（預覽：不會送星星，也不會記錄已看過）' : '大家湊了 30 顆小星星送給你 ★'),
    h('button', { class: 'btn primary wide', onclick: () => s.close() }, '謝謝大家！')), { onClose: () => { alive = false; } });
}
