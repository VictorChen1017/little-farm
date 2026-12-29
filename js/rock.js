// 敲石頭找礦物：清清河川（常見）和暖沙石園（稀有）各一處，和淘金一樣每 15 分鐘（網路時間）刷新、不累積。
// 地上 5 顆石頭挑 3 顆；看外觀猜內容（晶洞石→水晶、頁岩→化石、火成岩→黑曜石/硫磺）。
// 點裂縫尾巴發亮的地方敲下去，裂縫會變長，敲 3～5 下裂開。每下都敲準＝完美敲開，多抽一次；敲歪 3 次石頭會碎掉，只剩小石頭。
import { goalEvent } from './goals.js';
import { S, saveMeta, award } from './store.js';
import { bagFly } from './bagfly.js';
import { h, sheet, toast, blip } from './ui.js';
import { claim, nameOf, give } from './items.js';
import { rollTable } from './loot.js';
import { slot, fmtLeft } from './hunt.js';
import { MINERALS, MINERAL_IDS, BOOKS } from './minerals.js';
import { chime } from './sound.js';
import * as art from './art.js';

export const rockReady = b => (S.meta.rock ||= {})[b] !== slot();
const TYPES = { geode: '圓滾滾的晶洞石', shale: '一層層的頁岩', basalt: '黑亮的火成岩' };
const RARE = new Set(MINERALS.filter(m => m.t === 'rare' || m.t === 'tw').map(m => m.id));
// 撿到礦物：記進標本冊，收齊就拿隱藏成就
export function noteMineral(id) {
  if (!MINERAL_IDS.includes(id)) return false;
  const got = (S.meta.minerals ||= []); if (got.includes(id)) return false;
  got.push(id); saveMeta();
  if (MINERAL_IDS.every(m => got.includes(m))) award('geologist');
  checkBooks();
  return true;
}
// 書架：集到 10 種、20 種礦物，各送一本書（舊存檔下次撿到新礦物時補發）
export function checkBooks() {
  const n = (S.meta.minerals || []).length, have = (S.meta.books ||= []);
  for (const b of BOOKS) if (n >= b.at && !have.includes(b.id)) { have.push(b.id); (S.meta.lib ||= {})[b.id] = Date.now(); give(b.id, 1); saveMeta(); chime(); setTimeout(() => toast(`集到 ${b.at} 種礦物！收到了${b.n}，放上圖鑑的書架了`), 1400); }
}
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
// 石頭外形：鋸齒圓，種子固定所以每一幀一樣
function outline(type, seed, R) {
  const r = rng(seed * 97 + 13), n = type === 'basalt' ? 9 : 16, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = type === 'basalt' ? .8 + r() * .25 : .9 + r() * .12; pts.push([Math.cos(a) * R * k, Math.sin(a) * R * k * (type === 'shale' ? .62 : .85)]); }
  return pts;
}
const COL = { geode: ['#b7a99a', '#8f8172'], shale: ['#a9b2b8', '#7d878e'], basalt: ['#5d5a60', '#3d3a40'] };
function drawRock(x, rk, cx, cy, R, T) {
  const pts = outline(rk.type, rk.seed, R), [c1, c2] = COL[rk.type];
  x.save(); x.translate(cx, cy);
  x.fillStyle = 'rgba(74,59,50,.18)'; x.beginPath(); x.ellipse(4, R * .62, R * .9, R * .18, 0, 0, 7); x.fill();
  x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath();
  const g = x.createLinearGradient(0, -R, 0, R); g.addColorStop(0, c1); g.addColorStop(1, c2); x.fillStyle = g; x.fill();
  x.save(); x.clip();
  const r = rng(rk.seed * 7 + 3);
  if (rk.type === 'shale') { x.strokeStyle = 'rgba(60,66,72,.45)'; x.lineWidth = R * .03; for (let k = -3; k <= 3; k++) { x.beginPath(); x.moveTo(-R, k * R * .15); x.quadraticCurveTo(0, k * R * .15 + (r() - .5) * R * .12, R, k * R * .15); x.stroke(); } }
  else if (rk.type === 'geode') { for (let k = 0; k < 18; k++) { x.fillStyle = r() < .5 ? 'rgba(255,255,255,.25)' : 'rgba(74,59,50,.2)'; x.beginPath(); x.arc((r() - .5) * R * 1.6, (r() - .5) * R * 1.3, R * (.02 + r() * .04), 0, 7); x.fill(); } }
  else { x.fillStyle = 'rgba(255,255,255,.18)'; x.beginPath(); x.ellipse(-R * .3, -R * .35, R * .35, R * .12, -.4, 0, 7); x.fill(); }
  x.restore();
  x.strokeStyle = '#4a3b32'; x.lineWidth = Math.max(2, R * .035); x.lineJoin = 'round'; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.stroke();
  x.restore();
}
// 剖面：晶洞石裡面是一圈水晶，其他是淺色斷面
function drawInside(x, rk, R) {
  const [c1] = COL[rk.type];
  x.fillStyle = rk.type === 'basalt' ? '#7a7680' : '#efe6d6'; x.beginPath(); x.ellipse(0, 0, R * .7, R * (rk.type === 'shale' ? .45 : .62), 0, 0, 7); x.fill();
  if (rk.type === 'geode') { const n = 14; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, px = Math.cos(a) * R * .55, py = Math.sin(a) * R * .48;
    x.fillStyle = i % 2 ? '#d8c4ec' : '#f4f0fb'; x.strokeStyle = '#8a74a8'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px * 1.15, py * 1.15); x.lineTo(px * .72 + Math.sin(a) * 6, py * .72 - Math.cos(a) * 6); x.lineTo(px * .72 - Math.sin(a) * 6, py * .72 + Math.cos(a) * 6); x.closePath(); x.fill(); x.stroke(); } }
  else { x.strokeStyle = rk.type === 'shale' ? 'rgba(125,135,142,.5)' : c1; x.lineWidth = 2; for (let k = -2; k <= 2; k++) { x.beginPath(); x.moveTo(-R * .6, k * R * .14); x.lineTo(R * .6, k * R * .14); x.stroke(); } }
}

export function openRock(biome, after) {
  if (!rockReady(biome)) return toast(`石頭還沒滾下來，${fmtLeft()} 後再來`);
  const W = 320, H = 300, cv = h('canvas', { class: 'hunt-cv rock-cv', style: 'aspect-ratio: 320 / 300; touch-action: none' }), dpr = 2; cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d'); x.scale(dpr, dpr);
  const info = h('p', { class: 'muted small' }, '挑一顆石頭，敲裂縫尾巴發亮的地方。每下都敲準就能多拿一樣！晶洞石常有水晶，頁岩藏著化石，火成岩有黑曜石。');
  const ty = Object.keys(TYPES), ground = biome === 'desert' ? ['#f0dca8', '#e2c48c'] : ['#cfe3d0', '#b5cfb8'];
  const rocks = Array.from({ length: 5 }, (_, i) => ({ type: ty[(i + Math.floor(Math.random() * 3)) % 3], seed: 1 + Math.floor(Math.random() * 9999), x: 50 + i * 55, y: i % 2 ? 210 : 160, used: false }));
  let left = 3, cur = null, state = 'choose', t = 0, last = performance.now(), alive = true, got = [], chips = [], swing = null, perfects = 0;
  const CX = W / 2, CY = 150, R = 95, fx = bagFly(W, H, 'tr'); // 5.1 敲到的東西飛進背包
  const s = sheet(h('div', { class: 'center' }, h('h3', {}, biome === 'desert' ? '沙石園敲石頭' : '河邊敲石頭'), cv, info), { onClose: () => { alive = false; } });
  function pick(rk) {
    rk.used = true; const r = rng(rk.seed + 5), need = 3 + Math.floor(r() * 3), pts = [];
    // 裂縫從上往下，左右歪來歪去
    for (let k = 0; k <= need; k++) { const fy = -R * .8 + k / need * R * 1.6; pts.push([(r() - .5) * R * .7 * (k && k < need ? 1 : .4), fy]); }
    cur = { rk, need, pts, hits: 0, miss: 0, open: 0, loot: [] }; state = 'crack'; blip(520, .08);
  }
  function hit(mx, my) {
    const c = cur, [tx, ty2] = c.pts[c.hits + 1], dx = mx - CX, dy = my - CY;
    swing = { x: mx, y: my, t: .25 };
    const good = Math.hypot(dx - tx, dy - ty2) < 26;
    for (let k = 0; k < 6; k++) chips.push({ x: mx, y: my, vx: (Math.random() - .5) * 160, vy: -60 - Math.random() * 120, life: .6, c: COL[c.rk.type][k % 2] });
    if (!good) { c.miss++; blip(240, .07, 'square'); if (c.miss >= 3) return crumble(); toast(`敲歪了（${c.miss}/3）`); }
    else blip(660 + c.hits * 120, .1, 'triangle');
    c.hits++;
    if (c.hits >= c.need) split();
  }
  function roll() {
    const l = rollTable(`rock:${biome}:${cur.rk.type}`)[0];
    if (l.id === 'loupe' && S.meta.owned?.includes('loupe')) l.id = 'notebook';
    return l;
  }
  function split() {
    const c = cur; c.loot = [roll()]; if (!c.miss) { c.loot.push(roll()); perfects++; toast('完美敲開！多拿一樣'); }
    state = 'open'; chime();
    fx.add(c.loot, [CX, CY]);
    const msgs = c.loot.map(l => { const fresh = noteMineral(l.id); got.push(claim(l)); return fresh ? `新礦物！${nameOf(l.id)}` : null; }).filter(Boolean);
    if (msgs.length) setTimeout(() => toast(msgs.join('、') + '，記進標本冊了'), 600);
    if (c.loot.some(l => RARE.has(l.id))) setTimeout(() => blip(1320, .2, 'triangle'), 300);
    setTimeout(next, Math.max(1700, fx.wait()));
  }
  function crumble() {
    state = 'crumble'; const l = { id: 'pebble', n: 1 + Math.floor(Math.random() * 2) }; cur.loot = [l]; fx.add([l], [CX, CY]); got.push(claim(l)); blip(200, .2, 'square');
    toast('石頭碎掉了…撿到一些小石頭'); setTimeout(next, 1300);
  }
  function next() {
    if (!alive) return;
    cur = null;
    if (--left > 0) { state = 'choose'; return; }
    state = 'done'; S.meta.rock[biome] = slot(); saveMeta(); award('rock'); goalEvent('game');
    s.box.lastChild.replaceChildren(h('h3', {}, perfects ? `收工！完美敲開 ${perfects} 次` : '收工！'), h('ul', { class: 'loot' }, ...got.map(g => h('li', {}, g))),
      h('p', { class: 'muted small' }, `礦物可以賣掉、合成飾品，或拿給動物看，也會記在圖鑑的「礦物標本冊」。${fmtLeft()} 後又會有新的石頭。`),
      h('button', { class: 'btn primary wide', onclick: () => { s.close(); after?.(); } }, '收下'));
  }
  function frame(now) {
    if (!alive || state === 'done') return; const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, ground[0]); g.addColorStop(1, ground[1]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = '#4a3b32'; x.font = '15px Iansui, sans-serif'; x.textAlign = 'center';
    if (state === 'choose') {
      x.fillText(`挑一顆石頭（還可以敲 ${left} 顆）`, W / 2, 30);
      for (const rk of rocks) { if (rk.used) continue; drawRock(x, rk, rk.x, rk.y + Math.sin(t * 2 + rk.seed) * 1.5, 24, t); }
      x.font = '12px Iansui, sans-serif'; x.fillStyle = '#8c7a6b'; x.fillText('晶洞石：圓滾滾　頁岩：扁扁一層層　火成岩：黑亮有稜角', W / 2, 280);
    } else if (cur) {
      const c = cur, rk = c.rk;
      x.fillText(state === 'crack' ? `${TYPES[rk.type]}：再敲 ${c.need - c.hits} 下` : state === 'open' ? (c.miss ? '敲開了！' : '完美敲開！') : '碎掉了…', W / 2, 30);
      if (state === 'open') {
        c.open = Math.min(1, c.open + dt * 2.5); const d = c.open * 46;
        for (const sd of [-1, 1]) { x.save(); x.beginPath(); x.rect(sd < 0 ? 0 : CX, 0, W / 2, H); x.clip(); x.translate(sd * d, 0); drawRock(x, rk, CX, CY, R, t); x.translate(CX, CY); drawInside(x, rk, R); x.restore(); }
        c.loot.forEach((l, i) => { const ox = (i - (c.loot.length - 1) / 2) * 52, s2 = 26 + c.open * 22; art.draw(x, l.id, CX + ox, CY - c.open * 6, s2); if (Math.sin(t * 6 + i) > .2) art.draw(x, 'sparkle', CX + ox + 20, CY - 26, 14); });
        x.font = '14px Iansui, sans-serif'; x.fillStyle = '#4a3b32'; x.fillText(c.loot.map(l => nameOf(l.id)).join('、'), W / 2, CY + R * .95);
      } else if (state === 'crumble') {
        for (let k = 0; k < 7; k++) art.draw(x, 'pebble', CX - 90 + k * 30, CY + 20 + (k % 2) * 18, 40);
      } else {
        const shake = swing ? Math.sin(t * 80) * 2 : 0;
        drawRock(x, rk, CX + shake, CY, R, t);
        // 裂縫
        x.save(); x.translate(CX + shake, CY); x.strokeStyle = '#2f2a26'; x.lineWidth = 3; x.lineCap = x.lineJoin = 'round'; x.beginPath();
        c.pts.slice(0, c.hits + 1).forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke();
        const [tx, ty2] = c.pts[c.hits + 1], pr = 14 + Math.sin(t * 6) * 3;
        x.setLineDash([4, 4]); x.strokeStyle = 'rgba(47,42,38,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(...c.pts[c.hits]); x.lineTo(tx, ty2); x.stroke(); x.setLineDash([]);
        x.fillStyle = 'rgba(255,240,170,.55)'; x.beginPath(); x.arc(tx, ty2, pr, 0, 7); x.fill(); x.strokeStyle = '#f3d36b'; x.lineWidth = 2; x.stroke();
        x.restore();
      }
    }
    chips = chips.filter(p => (p.life -= dt) > 0);
    for (const p of chips) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; x.fillStyle = p.c; x.globalAlpha = Math.min(1, p.life * 2); x.fillRect(p.x - 3, p.y - 3, 6, 5); }
    x.globalAlpha = 1;
    if (swing) { swing.t -= dt; const a = -1.2 + (1 - swing.t / .25) * 1.4; x.save(); x.translate(swing.x + 18, swing.y - 18); x.rotate(a); art.draw(x, 'hammer', 0, 0, 44); x.restore(); if (swing.t <= 0) swing = null; }
    fx.draw(x, dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  cv._st = () => ({ state, cur, CX, CY }); // 測試用
  const pos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; };
  cv.addEventListener('pointerdown', e => {
    const [mx, my] = pos(e);
    if (state === 'choose') { const rk = rocks.find(r => !r.used && Math.hypot(mx - r.x, my - r.y) < 32); if (rk) pick(rk); return; }
    if (state !== 'crack') return;
    if (Math.hypot((mx - CX) / R, (my - CY) / (R * .85)) > 1.15) return; // 點到石頭外面不算
    hit(mx, my);
  });
}
