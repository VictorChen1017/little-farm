// 6.0 上傳畫稿：圖片 → 中心線向量筆畫（純 JS，不靠任何套件）。只給 js/upload.js 用，按「上傳畫稿」才載入。
// 評估與比較圖：專案資料夾 little-farm-6.0-eval（Victor 12-22 選自寫中心線法；不做真實照片去背；不自動上色）。
// 步驟：估紙色（二次曲面，順便抵銷照片的陰影）→ 墨跡遮罩 → 去雜點 → 分出「塗滿的區塊」和「細線」
//       → 細線抽中心線（Zhang–Suen）→ 串成折線 → 修剪小毛刺 → 平滑＋Douglas–Peucker 精簡 → 遊戲的 stroke op
export function lineart(img, o = {}) {
  const { width: W, height: H, data } = img, N = W * H;
  const T = o.thresh ?? 45, minArea = o.minArea ?? 30, fillR = o.fillR ?? 11, spur = o.spur ?? 6, minLen = o.minLen ?? 12;
  const eps = o.eps ?? 1.2, k = o.scale ?? 0.5, ox = o.ox ?? 0, oy = o.oy ?? 0, mode = o.mode ?? 'guide', fills = o.fills ?? 'outline';
  const t0 = now();

  // 0. 深色底（深色模式的截圖）先反過來：亮的線、暗的紙 → 暗的線、亮的紙
  if (meanL(data) < 100) for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) data[i * 4 + c] = 255 - data[i * 4 + c];
  // 1. 紙色
  const bg = fitPaper(data, W, H);
  const nrm = new Uint8ClampedArray(N * 3), ink = new Uint8Array(N);
  for (let y = 0, i = 0; y < H; y++) {
    const v = y / H - .5;
    const rowc = bg.map(c => [c[0] + c[2] * v + c[5] * v * v, c[1] + c[4] * v, c[3]]); // 這一列的紙色 = a + b·u + c·u²
    for (let x = 0; x < W; x++, i++) {
      const u = x / W - .5; let s = 0;
      for (let c = 0; c < 3; c++) {
        const r = rowc[c], b = r[0] + r[1] * u + r[2] * u * u;
        const n = Math.min(255, data[i * 4 + c] * 255 / Math.max(b, 1));
        nrm[i * 3 + c] = n; s += (255 - n) ** 2;
      }
      const a = data[i * 4 + 3] / 255; // 透明背景 PNG：透明處當紙
      ink[i] = Math.sqrt(s) * a > T ? 1 : 0;
    }
  }
  // 2. 去雜點
  dropSmall(ink, W, H, minArea, o.dropBorder ?? true);
  // 3. 塗滿的區塊 vs 細線
  const dist = chamfer(ink, W, H);
  const core = new Uint8Array(N); for (let i = 0; i < N; i++) core[i] = dist[i] >= fillR * 3 ? 1 : 0;
  const inv = new Uint8Array(N); for (let i = 0; i < N; i++) inv[i] = core[i] ? 0 : 1;
  const dc = chamfer(inv, W, H);
  const fill = new Uint8Array(N), thin = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (ink[i]) { if (dc[i] <= fillR * 3 + 3) fill[i] = 1; else thin[i] = 1; }

  const ops = [];
  const colorOf = path => {
    if (mode === 'guide') return o.ink ?? '#5a4636';
    const rs = [], gs = [], bs = [];
    for (const [x, y] of path) { let best = -1, bi = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const j = yy * W + xx; const s = 765 - nrm[j * 3] - nrm[j * 3 + 1] - nrm[j * 3 + 2]; if (s > best) { best = s; bi = j; } } rs.push(nrm[bi * 3]); gs.push(nrm[bi * 3 + 1]); bs.push(nrm[bi * 3 + 2]); }
    return hex(med(rs), med(gs), med(bs));
  };
  const widthOf = path => {
    if (mode === 'guide') return o.guideW ?? 5;
    let s = 0; for (const [x, y] of path) s += dist[y * W + x]; s = s / path.length / 3 * 2 * k;
    return Math.max(3, Math.min(16, Math.round(s * 1.15 * 2) / 2));
  };
  const emit = (path, color, width, closed) => {
    let p = smooth(path, closed).map(([x, y]) => [x * k + ox, y * k + oy]);
    p = rdp(p, eps);
    if (closed && p.length > 2) p.push(p[0].slice());
    ops.push({ t: 'stroke', l: 'body', color, width, points: p.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10, .8]) });
  };

  // 4. 細線 → 中心線
  const sk = thinZS(thin, W, H);
  const paths = tracePaths(sk, W, H, spur, minLen);
  for (const { pts, closed } of paths) emit(pts, colorOf(pts), widthOf(pts), closed);

  // 5. 塗滿的區塊：只描外框（自動補顏色會從線的縫漏出去，留給玩家自己用油漆桶）
  let nFill = 0;
  if (fills !== 'skip') {
    const lab = new Int32Array(N).fill(-1), comps = [];
    for (let i = 0; i < N; i++) if (fill[i] && lab[i] < 0) {
      const st = [i], px = []; lab[i] = comps.length;
      while (st.length) { const p = st.pop(); px.push(p); const x = p % W, y = (p / W) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const q = yy * W + xx; if (fill[q] && lab[q] < 0) { lab[q] = comps.length; st.push(q); } } }
      comps.push(px);
    }
    for (const px of comps) {
      if (px.length < fillR * fillR * 6) continue;
      nFill++;
      const edge = new Uint8Array(N);
      for (const p of px) { const x = p % W, y = (p / W) | 0; if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || !ink[p - 1] || !ink[p + 1] || !ink[p - W] || !ink[p + W]) edge[p] = 1; }
      const rs = [], gs = [], bs = []; for (let j = 0; j < px.length; j += 7) { const p = px[j]; rs.push(nrm[p * 3]); gs.push(nrm[p * 3 + 1]); bs.push(nrm[p * 3 + 2]); }
      const fr = med(rs), fg = med(gs), fb = med(bs);
      const lineC = mode === 'guide' ? (o.ink ?? '#5a4636') : hex(fr * .85, fg * .85, fb * .85);
      for (const { pts, closed } of tracePaths(thinZS(edge, W, H), W, H, spur, minLen)) emit(pts, mode === 'guide' ? lineC : colorOf(pts), mode === 'guide' ? (o.guideW ?? 5) : 4, closed);
    }
  }
  const t2 = now();
  const pts = ops.reduce((s, op) => s + (op.points?.length || 0), 0);
  return { ops, stats: { strokes: ops.length, fillAreas: nFill, points: pts, ms: Math.round(t2 - t0) } };
}

const meanL = d => { let s = 0, n = 0; for (let i = 0; i < d.length; i += 4 * 7) { s += .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; n++; } return n ? s / n : 255; };
const now = () => (globalThis.performance ?? Date).now();
const med = a => { const s = Float64Array.from(a).sort(); return s[s.length >> 1] ?? 0; };
const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

// 紙的顏色 ≈ 位置的二次曲面（RGB 各一組），只拿「夠亮、不太有顏色」的點來擬合，跑兩輪去掉離群點
function fitPaper(d, W, H) {
  const S = [];
  const step = Math.max(2, Math.round(Math.sqrt(W * H / 40000)));
  const Ls = [];
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) { const i = (y * W + x) * 4; if (d[i + 3] < 128) continue; const r = d[i], g = d[i + 1], b = d[i + 2]; Ls.push(.299 * r + .587 * g + .114 * b); S.push([x / W - .5, y / H - .5, r, g, b]); }
  if (!S.length) return [[255, 0, 0, 0, 0, 0], [255, 0, 0, 0, 0, 0], [255, 0, 0, 0, 0, 0]];
  const Lp = med(Ls.slice().sort((a, b) => a - b).slice(Math.floor(Ls.length * .8)));
  let cand = S.filter(([, , r, g, b]) => (.299 * r + .587 * g + .114 * b) > Lp - 45 && Math.max(r, g, b) - Math.min(r, g, b) < 45);
  let coef = null;
  for (let it = 0; it < 2; it++) {
    if (cand.length < 30) return [[255, 0, 0, 0, 0, 0], [255, 0, 0, 0, 0, 0], [255, 0, 0, 0, 0, 0]];
    coef = [0, 1, 2].map(c => lsq(cand.map(s => [[1, s[0], s[1], s[0] * s[0], s[0] * s[1], s[1] * s[1]], s[2 + c]])));
    const ev = (s, c) => coef[c].reduce((a, w, j) => a + w * [1, s[0], s[1], s[0] * s[0], s[0] * s[1], s[1] * s[1]][j], 0);
    cand = cand.filter(s => [0, 1, 2].every(c => Math.abs(ev(s, c) - s[2 + c]) < 22));
  }
  return coef;
}
function lsq(rows) {
  const n = 6, A = Array.from({ length: n }, () => new Float64Array(n + 1));
  for (const [b, y] of rows) for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) A[i][j] += b[i] * b[j]; A[i][n] += b[i] * y; }
  for (let i = 0; i < n; i++) A[i][i] += 1e-6;
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c] / A[c][c]; for (let j = c; j <= n; j++) A[r][j] -= f * A[c][j]; } }
  return Array.from({ length: n }, (_, i) => A[i][n] / A[i][i]);
}
function dropSmall(m, W, H, minArea, border) {
  const seen = new Uint8Array(W * H);
  for (let i = 0; i < m.length; i++) if (m[i] && !seen[i]) {
    const st = [i], px = []; seen[i] = 1;
    while (st.length) { const p = st.pop(); px.push(p); const x = p % W, y = (p / W) | 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const q = yy * W + xx; if (m[q] && !seen[q]) { seen[q] = 1; st.push(q); } } }
    const edgeHit = border && px.some(p => { const x = p % W, y = (p / W) | 0; return x < 2 || y < 2 || x > W - 3 || y > H - 3; });
    if (px.length < minArea || (edgeHit && px.length > W * H * .004)) for (const p of px) m[p] = 0; // 太小的雜點、碰到照片邊緣的大塊（桌面、陰影）
  }
}
// 3-4 chamfer 距離（離最近的「非前景」多遠，單位約 1/3 像素）
function chamfer(m, W, H) {
  const D = new Uint16Array(W * H), INF = 60000;
  for (let i = 0; i < D.length; i++) D[i] = m[i] ? INF : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!D[i]) continue; let v = D[i]; if (x > 0) v = Math.min(v, D[i - 1] + 3); if (y > 0) { v = Math.min(v, D[i - W] + 3); if (x > 0) v = Math.min(v, D[i - W - 1] + 4); if (x < W - 1) v = Math.min(v, D[i - W + 1] + 4); } else v = Math.min(v, 3); D[i] = v; }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!D[i]) continue; let v = D[i]; if (x < W - 1) v = Math.min(v, D[i + 1] + 3); if (y < H - 1) { v = Math.min(v, D[i + W] + 3); if (x < W - 1) v = Math.min(v, D[i + W + 1] + 4); if (x > 0) v = Math.min(v, D[i + W - 1] + 4); } else v = Math.min(v, 3); D[i] = v; }
  return D;
}
// Zhang–Suen 細線化
function thinZS(m0, W, H) {
  const m = Uint8Array.from(m0);
  let list = []; for (let i = 0; i < m.length; i++) if (m[i]) { const x = i % W, y = (i / W) | 0; if (x > 0 && y > 0 && x < W - 1 && y < H - 1) list.push(i); else m[i] = 0; }
  let changed = true;
  while (changed) {
    changed = false;
    for (let pass = 0; pass < 2; pass++) {
      const del = [];
      for (const i of list) {
        if (!m[i]) continue;
        const P2 = m[i - W], P3 = m[i - W + 1], P4 = m[i + 1], P5 = m[i + W + 1], P6 = m[i + W], P7 = m[i + W - 1], P8 = m[i - 1], P9 = m[i - W - 1];
        const B = P2 + P3 + P4 + P5 + P6 + P7 + P8 + P9; if (B < 2 || B > 6) continue;
        const A = (!P2 && P3) + (!P3 && P4) + (!P4 && P5) + (!P5 && P6) + (!P6 && P7) + (!P7 && P8) + (!P8 && P9) + (!P9 && P2); if (A !== 1) continue;
        if (pass === 0 ? (P2 && P4 && P6) || (P4 && P6 && P8) : (P2 && P4 && P8) || (P2 && P6 && P8)) continue;
        del.push(i);
      }
      if (del.length) changed = true;
      for (const i of del) m[i] = 0;
    }
    list = list.filter(i => m[i]);
  }
  // 拿掉樓梯轉角多出來的點，讓每條線只有 8 連通的一條
  for (const i of list) {
    if (!m[i]) continue;
    const N_ = m[i - W], S = m[i + W], E = m[i + 1], Wd = m[i - 1], NE = m[i - W + 1], NW = m[i - W - 1], SE = m[i + W + 1], SW = m[i + W - 1];
    if ((N_ && E && !S && !Wd && !SW) || (E && S && !N_ && !Wd && !NW) || (S && Wd && !N_ && !E && !NE) || (Wd && N_ && !S && !E && !SE)) m[i] = 0;
  }
  return m;
}
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function tracePaths(m, W, H, spur, minLen) {
  const N = W * H, deg = new Uint8Array(N), vis = new Uint8Array(N), out = [];
  const nbs = i => { const x = i % W, y = (i / W) | 0, r = []; for (const [dx, dy] of NB) { const xx = x + dx, yy = y + dy; if (xx >= 0 && yy >= 0 && xx < W && yy < H && m[yy * W + xx]) r.push(yy * W + xx); } return r; };
  for (let i = 0; i < N; i++) if (m[i]) deg[i] = nbs(i).length;
  const pt = i => [i % W, (i / W) | 0];
  const done = new Set();
  for (let p = 0; p < N; p++) {
    if (!m[p] || deg[p] === 2) continue;
    for (const q of nbs(p)) {
      if (deg[q] === 2 && vis[q]) continue;
      if (deg[q] !== 2) { const key = Math.min(p, q) + ',' + Math.max(p, q); if (done.has(key)) continue; done.add(key); }
      const path = [p]; let prev = p, cur = q;
      while (true) {
        path.push(cur);
        if (deg[cur] !== 2) break;
        vis[cur] = 1;
        const nx = nbs(cur).filter(n => n !== prev && !(deg[n] === 2 && vis[n]));
        if (!nx.length) break;
        prev = cur; cur = nx.find(n => Math.abs(n - cur) === 1 || Math.abs(n - cur) === W) ?? nx[0];
      }
      const a = path[0], b = path[path.length - 1];
      const len = path.length;
      if ((deg[a] === 1) !== (deg[b] === 1) && len < spur) continue; // 小毛刺
      if (len < minLen && deg[a] === 1 && deg[b] === 1) continue;
      if (len < 2) continue;
      out.push({ pts: path.map(pt), closed: false, ends: [a, b] });
    }
  }
  for (let p = 0; p < N; p++) if (m[p] && deg[p] === 2 && !vis[p]) { // 封閉的圈
    const path = [p]; vis[p] = 1; let prev = -1, cur = p;
    while (true) { const nx = nbs(cur).filter(n => n !== prev && deg[n] === 2 && !vis[n]); if (!nx.length) break; prev = cur; cur = nx[0]; vis[cur] = 1; path.push(cur); }
    if (path.length >= minLen) out.push({ pts: path.map(pt), closed: true });
  }
  return joinPaths(out, deg, W, H);
}

// 在交叉點把「方向接得上」的線段接回一條，避免一筆被切成很多小段
function joinPaths(paths, deg, W, H) {
  const cl = new Map(); let nc = 0;
  const isNode = i => deg[i] >= 3;
  for (const p of paths) for (const e of p.ends || []) if (isNode(e) && !cl.has(e)) {
    const st = [e]; cl.set(e, nc);
    while (st.length) { const c = st.pop(), x = c % W, y = (c / W) | 0; for (const [dx, dy] of NB) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const q = yy * W + xx; if (isNode(q) && !cl.has(q)) { cl.set(q, nc); st.push(q); } } }
    nc++;
  }
  const keep = paths.filter(p => !(p.ends && p.pts.length < 5 && isNode(p.ends[0]) && isNode(p.ends[1]) && cl.get(p.ends[0]) === cl.get(p.ends[1])));
  const inc = new Map(); // cluster → [[pathIdx, end(0|1), dir]]
  keep.forEach((p, i) => (p.ends || []).forEach((e, j) => {
    if (!isNode(e)) return;
    const n = p.pts.length, a = j ? p.pts[n - 1] : p.pts[0], b = j ? p.pts[Math.max(0, n - 7)] : p.pts[Math.min(n - 1, 6)];
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const c = cl.get(e); if (!inc.has(c)) inc.set(c, []); inc.get(c).push([i, j, dx / L, dy / L]);
  }));
  const link = keep.map(() => [null, null]);
  for (const list of inc.values()) {
    const pairs = [];
    for (let u = 0; u < list.length; u++) for (let v = u + 1; v < list.length; v++) if (list[u][0] !== list[v][0]) pairs.push([list[u][2] * list[v][2] + list[u][3] * list[v][3], u, v]);
    pairs.sort((a, b) => a[0] - b[0]);
    const used = new Set();
    for (const [dot, u, v] of pairs) { if (dot > -0.5) break; if (used.has(u) || used.has(v)) continue; used.add(u); used.add(v); const A = list[u], B = list[v]; link[A[0]][A[1]] = [B[0], B[1]]; link[B[0]][B[1]] = [A[0], A[1]]; }
  }
  const seen = new Uint8Array(keep.length), out = [];
  const walk = (i, fromEnd) => { // 從 path i 的 fromEnd 端進來，往另一端走
    const pts = []; let cur = i, ent = fromEnd;
    while (cur != null && !seen[cur]) { seen[cur] = 1; const p = keep[cur].pts; pts.push(...(ent === 0 ? p : p.slice().reverse())); const nx = link[cur][1 - ent]; if (!nx) break; [cur, ent] = nx; }
    return pts;
  };
  keep.forEach((p, i) => { if (seen[i]) return; if (!link[i][0]) out.push({ pts: walk(i, 0), closed: p.closed }); else if (!link[i][1]) out.push({ pts: walk(i, 1), closed: false }); });
  keep.forEach((p, i) => { if (!seen[i]) out.push({ pts: walk(i, 0), closed: true }); }); // 接成一圈的
  return out;
}
function smooth(p, closed) {
  if (p.length < 5) return p;
  const n = p.length, r = [];
  for (let i = 0; i < n; i++) {
    if (!closed && (i === 0 || i === n - 1)) { r.push(p[i]); continue; }
    let sx = 0, sy = 0, c = 0;
    for (let j = -2; j <= 2; j++) { let k = i + j; if (closed) k = (k + n) % n; else if (k < 0 || k >= n) continue; sx += p[k][0]; sy += p[k][1]; c++; }
    r.push([sx / c, sy / c]);
  }
  return r;
}
function rdp(pts, eps) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
  while (st.length) {
    const [a, b] = st.pop(), [ax, ay] = pts[a], [bx, by] = pts[b], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1; let md = 0, mi = -1;
    for (let i = a + 1; i < b; i++) { const d = L > 1e-6 ? Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / L : Math.hypot(pts[i][0] - ax, pts[i][1] - ay); if (d > md) { md = d; mi = i; } }
    if (md > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
