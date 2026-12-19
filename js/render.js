// 筆畫資料 → 畫面。所有座標都在 512×512 的邏輯畫布上。
export const SIZE = 512;
export const LAYERS = ['limb', 'body', 'pat']; // 由下到上
export const INK = '#4a3b32';
// 筆刷（op.b）：沒有 b = 圓頭筆（舊存檔都是這種）
// mono 細線、crayon 蠟筆、spray 噴漆、dots 點點、marker 螢光筆、line 直線、oval 圓圈
export const WHOLE = new Set(['marker', 'line', 'oval']); // 整筆一次畫（畫的過程用預覽）
const wid = (op, p) => op.b === 'mono' || op.b === 'line' || op.b === 'oval' ? op.width * .6 : op.b === 'marker' ? op.width * 1.4 : op.width * (0.5 + 0.5 * p);
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const seedOf = (pt, k) => (Math.round(pt[0] * 10) * 73856093) ^ (Math.round(pt[1] * 10) * 19349663) ^ (k * 83492791);

function prep(x, op) {
  x.globalCompositeOperation = op.t === 'erase' ? 'destination-out' : 'source-over';
  x.strokeStyle = x.fillStyle = op.t === 'erase' ? '#000' : op.color;
  x.lineCap = x.lineJoin = 'round';
}
// 蠟筆／噴漆：在 a→b 這段蓋小點（亂數用座標當種子，重播結果一樣）
function grain(x, op, a, b, k) {
  const r = rng(seedOf(b, k)), w = wid(op, b[2]), spray = op.b === 'spray';
  const dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const step = spray ? Math.max(1, w * .3) : 1.2, n = Math.min(1000, Math.max(1, Math.round(dist / step))); // 上限：正常筆劃一段遠小於這個，壞資料不會卡死
  x.globalAlpha = spray ? .55 : .6;
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 1 : i / n, cx = a[0] + (b[0] - a[0]) * t, cy = a[1] + (b[1] - a[1]) * t;
    const m = spray ? 7 : Math.max(3, Math.round(w * .7));
    for (let j = 0; j < m; j++) {
      const ang = r() * 6.283, rad = (spray ? w * 1.1 * Math.sqrt(r()) : w / 2 * r());
      const s = spray ? .5 + r() * .8 : .8 + r() * .9;
      x.fillRect(cx + Math.cos(ang) * rad - s / 2, cy + Math.sin(ang) * rad - s / 2, s, s);
    }
  }
  x.globalAlpha = 1;
}
// 點點筆：沿著線每隔一段距離蓋一個圓
const lens = new WeakMap();
function arcLen(op, k) {
  let L = lens.get(op); if (!L || L.pts !== op.points) { L = { pts: op.points, a: [0] }; lens.set(op, L); }
  const P = op.points, a = L.a;
  for (let i = a.length; i <= k; i++) a.push(a[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return a;
}
function dots(x, op, k) {
  const P = op.points, a = arcLen(op, k), p = P[k - 1], q = P[k];
  const gap = Math.max(3, op.width * 1.7), s0 = a[k - 1], s1 = a[k];
  for (let n = Math.floor(s0 / gap) + 1, lim = n + 400; n * gap <= s1 && n < lim; n++) {
    const t = (n * gap - s0) / ((s1 - s0) || 1), r = wid(op, q[2]) / 2;
    x.beginPath(); x.arc(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, r, 0, 7); x.fill();
  }
}
// 第 k 段（k ≥ 1）：從上一個中點，以 points[k-1] 為控制點，畫到新中點
export function piece(x, op, k) {
  if (WHOLE.has(op.b)) return;
  const P = op.points, a = P[k - 1], b = P[k];
  prep(x, op);
  if (op.b === 'crayon' || op.b === 'spray') return grain(x, op, a, b, k);
  if (op.b === 'dots') return dots(x, op, k);
  const s = k === 1 ? P[0] : mid(P[k - 2], a), e = mid(a, b);
  x.lineWidth = wid(op, a[2]);
  x.beginPath(); x.moveTo(s[0], s[1]); x.quadraticCurveTo(a[0], a[1], e[0], e[1]); x.stroke();
}
export function tail(x, op) {
  const P = op.points, n = P.length;
  prep(x, op);
  if (op.b === 'crayon' || op.b === 'spray') { if (n === 1) grain(x, op, P[0], P[0], 0); return; }
  if (op.b === 'dots' || n === 1) { if (n === 1 || op.b !== 'dots') { x.beginPath(); x.arc(P[0][0], P[0][1], wid(op, P[0][2]) / 2, 0, 7); x.fill(); } return; }
  x.lineWidth = wid(op, P[n - 1][2]);
  if (op.b === 'line') { x.beginPath(); x.moveTo(P[0][0], P[0][1]); x.lineTo(P[n - 1][0], P[n - 1][1]); x.stroke(); return; }
  if (op.b === 'oval') {
    const [x0, y0] = P[0], [x1, y1] = P[n - 1];
    x.beginPath(); x.ellipse((x0 + x1) / 2, (y0 + y1) / 2, Math.max(.5, Math.abs(x1 - x0) / 2), Math.max(.5, Math.abs(y1 - y0) / 2), 0, 0, 7); x.stroke(); return;
  }
  if (op.b === 'marker') {
    x.globalAlpha = .45; x.beginPath(); x.moveTo(P[0][0], P[0][1]);
    for (let k = 1; k < n - 1; k++) { const e = mid(P[k], P[k + 1]); x.quadraticCurveTo(P[k][0], P[k][1], e[0], e[1]); }
    x.lineTo(P[n - 1][0], P[n - 1][1]); x.stroke(); x.globalAlpha = 1; return;
  }
  const s = mid(P[n - 2], P[n - 1]);
  x.beginPath(); x.moveTo(s[0], s[1]); x.lineTo(P[n - 1][0], P[n - 1][1]); x.stroke();
}

export function makeLayers(R) {
  const n = Math.round(SIZE * R), o = {};
  for (const l of LAYERS) {
    const c = document.createElement('canvas'); c.width = c.height = n;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.setTransform(R, 0, 0, R, 0, 0);
    o[l] = { c, x };
  }
  o.R = R;
  return o;
}
export function replay(L, ops) {
  for (const l of LAYERS) { const { c, x } = L[l]; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, c.width, c.height); x.restore(); }
  for (const op of ops) { try { drawOp(L, op); } catch { } } // 5.1：一筆壞掉的資料（例如朋友傳來的代碼）只跳過那一筆，不拖垮整頁
}
export function drawOp(L, op) {
  const t = L[op.l] || L.body;
  if (op.t === 'fill') return fill(L, t, op);
  for (let k = 1; k < op.points.length; k++) piece(t.x, op, k);
  tail(t.x, op);
}

function hex(c) { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function fill(L, t, op) {
  const n = t.c.width, R = L.R;
  const ref = document.createElement('canvas'); ref.width = ref.height = n;
  const rx = ref.getContext('2d', { willReadFrequently: true });
  rx.fillStyle = '#fff'; rx.fillRect(0, 0, n, n);
  for (const l of LAYERS) rx.drawImage(L[l].c, 0, 0);
  const rd = rx.getImageData(0, 0, n, n).data;
  const sx = Math.floor(op.x * R), sy = Math.floor(op.y * R);
  if (sx < 0 || sy < 0 || sx >= n || sy >= n) return;
  const i0 = (sy * n + sx) * 4, r0 = rd[i0], g0 = rd[i0 + 1], b0 = rd[i0 + 2];
  const same = i => Math.abs(rd[i] - r0) + Math.abs(rd[i + 1] - g0) + Math.abs(rd[i + 2] - b0) < 60;
  const mask = new Uint8Array(n * n), stack = [sy * n + sx];
  mask[sy * n + sx] = 1;
  while (stack.length) {
    const p = stack.pop(), x = p % n, y = (p / n) | 0;
    const nb = [x > 0 && p - 1, x < n - 1 && p + 1, y > 0 && p - n, y < n - 1 && p + n];
    for (const q of nb) if (q !== false && !mask[q] && same(q * 4)) { mask[q] = 1; stack.push(q); }
  }
  // 往外擴一點，蓋住線條的半透明邊緣
  const grow = Math.max(1, Math.round(R * 1.5));
  for (let g = 0; g < grow; g++) {
    const add = [];
    for (let p = 0; p < mask.length; p++) if (!mask[p]) {
      const x = p % n;
      if ((x > 0 && mask[p - 1] === 1) || (x < n - 1 && mask[p + 1] === 1) || mask[p - n] === 1 || mask[p + n] === 1) add.push(p);
    }
    for (const p of add) mask[p] = 2;
    for (const p of add) mask[p] = 1;
  }
  const img = t.x.getImageData(0, 0, n, n), d = img.data, [r, g, b] = hex(op.color);
  for (let p = 0; p < mask.length; p++) if (mask[p]) { const i = p * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; }
  t.x.putImageData(img, 0, 0);
}

// 農場用的小圖（裁切後），依 rev 快取
const cache = new Map();
export function spriteOf(d) {
  let s = cache.get(d.id);
  if (s && s.rev === d.rev) return s;
  const R = 0.75, L = makeLayers(R); replay(L, d.ops);
  const n = L.body.c.width, all = document.createElement('canvas'); all.width = all.height = n;
  const ax = all.getContext('2d', { willReadFrequently: true });
  for (const l of LAYERS) ax.drawImage(L[l].c, 0, 0);
  const px = ax.getImageData(0, 0, n, n).data;
  let x0 = n, y0 = n, x1 = -1, y1 = -1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (px[(y * n + x) * 4 + 3] > 20) {
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 < 0) { x0 = y0 = Math.round(n * 0.4); x1 = y1 = Math.round(n * 0.6); }
  x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(n - 1, x1 + 2); y1 = Math.min(n - 1, y1 + 2);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const crop = (...srcs) => { const c = document.createElement('canvas'); c.width = cw; c.height = ch; const x = c.getContext('2d'); for (const s of srcs) x.drawImage(s, -x0, -y0); return c; };
  s = { rev: d.rev, limb: crop(L.limb.c), body: crop(L.body.c, L.pat.c), ox: x0 / R, oy: y0 / R, w: cw / R, h: ch / R };
  s.ax = s.ox + s.w / 2; s.ay = s.oy + s.h;
  cache.set(d.id, s);
  return s;
}
export function drawSprite(x, s, ldx = 0, ldy = 0) {
  x.drawImage(s.limb, s.ox + ldx, s.oy + ldy, s.w, s.h);
  x.drawImage(s.body, s.ox, s.oy, s.w, s.h);
}
