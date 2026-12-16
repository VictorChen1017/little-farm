import { S, saveC, saveMeta, addAff, daily, diary, levelOf, visible, uid, award } from './store.js';
import { spriteOf } from './render.js';
import { drawCreature, thumb } from './acc.js';
import { BASES, BIOMES, SNACKS, TOYS, pick } from './bases.js';
import { h, sheet, toast, blip, go } from './ui.js';
import { editCreature } from './flows.js';
import * as db from './db.js';

let focusId = null, lastCam = 0;
export function focus(id) { focusId = id; }
const PER_BIOME = 12;
const GIFTS = ['一朵小花', '一片漂亮的葉子', '一顆圓圓的小石頭', '一根羽毛', '一個小貝殼', '一顆亮晶晶的種子'];

function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const INK = 'rgba(74,59,50,.75)';
function blob(x, cx, cy, rx, ry, fill, rnd, lw = 2.5, n = 18) {
  const pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, j = 1 + (rnd() - .5) * .12; pts.push([cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j]); }
  x.beginPath();
  for (let i = 0; i <= n; i++) { const p = pts[i % n], q = pts[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; i ? x.quadraticCurveTo(p[0], p[1], m[0], m[1]) : x.moveTo(m[0], m[1]); }
  if (fill) { x.fillStyle = fill; x.fill(); }
  if (lw) { x.lineWidth = lw; x.strokeStyle = INK; x.stroke(); }
}
function wline(x, pts, rnd, lw = 2.5, col = INK) {
  x.lineWidth = lw; x.strokeStyle = col; x.lineCap = x.lineJoin = 'round';
  x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) x.lineTo(p[0] + (rnd() - .5) * 1.5, p[1] + (rnd() - .5) * 1.5);
  x.stroke();
}
function wrect(x, rx, ry, w, hh, fill, rnd) { x.fillStyle = fill; x.fillRect(rx, ry, w, hh); wline(x, [[rx, ry], [rx + w, ry], [rx + w, ry + hh], [rx, ry + hh], [rx, ry]], rnd); }
export function tape(x, cx, cy, w, ang, col) {
  x.save(); x.translate(cx, cy); x.rotate(ang); x.fillStyle = col; x.globalAlpha = .75;
  x.beginPath(); x.moveTo(-w / 2, -9);
  for (let i = 0; i <= 4; i++) x.lineTo(w / 2 + (i % 2 ? 3 : 0), -9 + i * 4.5);
  for (let i = 0; i <= 4; i++) x.lineTo(-w / 2 + (i % 2 ? -3 : 0), 9 - i * 4.5);
  x.fill(); x.globalAlpha = .35; x.strokeStyle = '#fff'; x.lineWidth = 2;
  for (let i = -w / 2 + 6; i < w / 2; i += 10) { x.beginPath(); x.moveTo(i, -8); x.lineTo(i + 6, 8); x.stroke(); }
  x.restore();
}
let noise;
function paper() {
  if (noise) return noise;
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), r = rng(7);
  for (let i = 0; i < 500; i++) { x.fillStyle = r() < .5 ? 'rgba(120,90,60,.07)' : 'rgba(255,255,255,.12)'; x.fillRect(r() * 96, r() * 96, 1 + r() * 1.5, 1 + r() * 1.5); }
  return noise = c;
}
const mix = (a, b) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => (v + B[i]) >> 1)})`; };

function buildBiome(i, BW, H, GT, dpr) {
  const c = document.createElement('canvas'); c.width = Math.ceil(BW * dpr); c.height = Math.ceil(H * dpr);
  const x = c.getContext('2d'); x.scale(dpr, dpr);
  const b = BIOMES[i], rnd = rng(i * 977 + 13), GH = H - GT;
  const sky = x.createLinearGradient(0, 0, 0, GT); sky.addColorStop(0, '#cfe6ee'); sky.addColorStop(1, '#f7efe0');
  x.fillStyle = sky; x.fillRect(0, 0, BW, GT + 30);
  for (let k = 0; k < 3; k++) { const cx = rnd() * BW, cy = GT * (.15 + rnd() * .35); for (let j = 0; j < 3; j++) blob(x, cx + j * 28 - 28, cy + (j === 1 ? -10 : 0), 30, 20, '#fffdf8', rnd, 1.5); }
  // 遠山
  blob(x, BW * .25, GT + 10, BW * .35, GT * .28, b.hill, rnd, 2);
  blob(x, BW * .8, GT + 15, BW * .3, GT * .22, b.hill, rnd, 2);
  // 地面（左右與鄰區混色）
  const prev = BIOMES[i - 1]?.ground || b.ground, next = BIOMES[i + 1]?.ground || b.ground;
  const g = x.createLinearGradient(0, 0, BW, 0);
  g.addColorStop(0, mix(prev, b.ground)); g.addColorStop(.12, b.ground); g.addColorStop(.88, b.ground); g.addColorStop(1, mix(b.ground, next));
  x.beginPath(); x.moveTo(0, GT);
  for (let px = 0; px <= BW; px += 20) x.lineTo(px, GT + Math.sin(px / 40 + i) * 3);
  x.lineTo(BW, H); x.lineTo(0, H); x.closePath(); x.fillStyle = g; x.fill();
  x.lineWidth = 2.5; x.strokeStyle = INK; x.beginPath(); for (let px = 0; px <= BW; px += 20) px ? x.lineTo(px, GT + Math.sin(px / 40 + i) * 3) : x.moveTo(0, GT + Math.sin(i) * 3); x.stroke();
  const gy = f => GT + GH * f;
  const tuft = (tx, ty, col = '#6fae6a') => wline(x, [[tx - 6, ty - 2], [tx - 2, ty + 4], [tx, ty - 8], [tx + 2, ty + 4], [tx + 7, ty - 3]], rnd, 2, col);
  const D = {
    house() {
      const hx = BW * .12, hw = Math.min(200, BW * .32), hh = hw * .62, by = GT + 18;
      wrect(x, hx, by - hh, hw, hh, '#f6e3c4', rnd);
      x.beginPath(); x.moveTo(hx - 16, by - hh); x.lineTo(hx + hw / 2, by - hh - hw * .38); x.lineTo(hx + hw + 16, by - hh); x.closePath(); x.fillStyle = '#d98b6c'; x.fill(); wline(x, [[hx - 16, by - hh], [hx + hw / 2, by - hh - hw * .38], [hx + hw + 16, by - hh], [hx - 16, by - hh]], rnd);
      wrect(x, hx + hw * .58, by - hh * .62, hw * .22, hh * .62, '#b07c5a', rnd);
      wrect(x, hx + hw * .14, by - hh * .72, hw * .26, hh * .34, '#cfe8f3', rnd);
      wline(x, [[hx + hw * .27, by - hh * .72], [hx + hw * .27, by - hh * .38]], rnd); wline(x, [[hx + hw * .14, by - hh * .55], [hx + hw * .4, by - hh * .55]], rnd);
      blob(x, hx + hw * .7, gy(.12), hw * .35, 12, '#e8956b', rnd, 2);
      blob(x, BW * .72, gy(.55), 16, 15, '#f4a7b9', rnd); wline(x, [[BW * .72 - 10, gy(.55) - 6], [BW * .72 + 8, gy(.55) + 8]], rnd, 1.5);
      for (let k = 0; k < 3; k++) { const px = BW * (.55 + k * .12); wrect(x, px - 10, GT - 4, 20, 18, '#c9a27e', rnd); blob(x, px, GT - 12, 12, 10, ['#f4a7b9', '#f3e27a', '#c99be0'][k], rnd, 1.5); }
      for (let k = 0; k < 14; k++) blob(x, rnd() * BW, gy(.2 + rnd() * .75), 2.5, 2, 'rgba(176,124,90,.35)', rnd, 0, 6);
    },
    meadow() {
      for (let px = 10; px < BW; px += 42) wrect(x, px, GT - 30, 8, 38, '#e6c9a0', rnd);
      wline(x, [[0, GT - 20], [BW, GT - 20]], rnd, 4, '#c9a27e'); wline(x, [[0, GT - 6], [BW, GT - 6]], rnd, 4, '#c9a27e');
      for (let k = 0; k < 40; k++) tuft(rnd() * BW, gy(.08 + rnd() * .9));
      for (let k = 0; k < 14; k++) { const fx = rnd() * BW, fy = gy(.1 + rnd() * .85); wline(x, [[fx, fy], [fx, fy - 16]], rnd, 2, '#6fae6a'); blob(x, fx, fy - 20, 7, 7, '#fffdf8', rnd, 1.2, 10); }
      for (let k = 0; k < 30; k++) blob(x, rnd() * BW, gy(.1 + rnd() * .88), 3.5, 3.5, pick(['#f4a7b9', '#f3e27a', '#fff', '#c99be0']), rnd, 0, 8);
    },
    forest() {
      for (let k = 0; k < 6; k++) {
        const tx = BW * (k + .3 + rnd() * .4) / 6, th = 70 + rnd() * 60;
        wrect(x, tx - 9, GT + 6 - th, 18, th, '#9a7356', rnd);
        blob(x, tx, GT - th - 10, 42 + rnd() * 12, 38, '#6fae6a', rnd); blob(x, tx - 22, GT - th + 14, 26, 22, '#7fbf78', rnd); blob(x, tx + 24, GT - th + 10, 26, 22, '#5f9e5c', rnd);
      }
      for (let k = 0; k < 7; k++) { const mx = rnd() * BW, my = gy(.15 + rnd() * .8); wrect(x, mx - 4, my - 10, 8, 12, '#fffdf8', rnd); blob(x, mx, my - 12, 13, 8, '#d96c6c', rnd, 2); blob(x, mx - 4, my - 14, 2, 2, '#fff', rnd, 0, 6); blob(x, mx + 5, my - 12, 2, 2, '#fff', rnd, 0, 6); }
      for (let k = 0; k < 26; k++) blob(x, rnd() * BW, gy(.05 + rnd() * .93), 5, 3, pick(['#e8956b', '#f3d36b', '#c9a27e']), rnd, 0, 8);
      for (let k = 0; k < 20; k++) tuft(rnd() * BW, gy(.1 + rnd() * .88), '#4f8a4c');
    },
    pond() {
      const pcx = BW * .5, pcy = gy(.52), prx = BW * .32, pry = GH * .27;
      blob(x, pcx, pcy, prx + 10, pry + 8, '#d9eccf', rnd, 0); blob(x, pcx, pcy, prx, pry, '#9fd3e0', rnd, 2.5, 24);
      for (let k = 0; k < 4; k++) wline(x, [[pcx - prx * .5 + k * 30, pcy - 10 + k * 12], [pcx - prx * .5 + k * 30 + 26, pcy - 10 + k * 12]], rnd, 2, 'rgba(255,255,255,.8)');
      for (let k = 0; k < 6; k++) { const a = rnd() * 6.28, lx = pcx + Math.cos(a) * prx * .6, ly = pcy + Math.sin(a) * pry * .6; blob(x, lx, ly, 15, 9, '#7fbf78', rnd, 1.8); if (k % 2) blob(x, lx + 4, ly - 4, 5, 5, '#f4a7b9', rnd, 1.2, 8); }
      wrect(x, pcx + prx * .1, pcy - 6, 70, 14, '#b08362', rnd);
      for (let k = 0; k < 10; k++) { const rx = pcx + (k < 5 ? -1 : 1) * (prx + 4 - (k % 5) * 6), ry = pcy - pry * .3 + (k % 5) * 10; wline(x, [[rx, ry], [rx + (rnd() - .5) * 6, ry - 36]], rnd, 2, '#6f9e5a'); blob(x, rx, ry - 38, 3, 8, '#9a7356', rnd, 1, 8); }
      for (let k = 0; k < 18; k++) { const tx = rnd() * BW, ty = gy(.05 + rnd() * .9); if (Math.hypot((tx - pcx) / prx, (ty - pcy) / pry) > 1.15) tuft(tx, ty); }
    },
    desert() {
      for (let k = 0; k < 3; k++) { const cx = BW * (.15 + k * .33), ch = 50 + rnd() * 30; blob(x, cx, GT - ch / 2, 13, ch / 2, '#8cc084', rnd); blob(x, cx - 18, GT - ch * .6, 8, 14, '#8cc084', rnd); blob(x, cx + 18, GT - ch * .7, 8, 14, '#8cc084', rnd); }
      const lx = BW * .85; wline(x, [[lx, GT + 10], [lx, GT - 110], [lx - 40, GT - 110]], rnd, 4);
      const glow = x.createRadialGradient(lx - 40, GT - 90, 5, lx - 40, GT - 60, 110); glow.addColorStop(0, 'rgba(255,210,130,.55)'); glow.addColorStop(1, 'rgba(255,210,130,0)');
      x.fillStyle = glow; x.fillRect(lx - 160, GT - 110, 240, 220);
      blob(x, lx - 40, GT - 100, 16, 12, '#e8956b', rnd);
      for (let k = 0; k < 7; k++) blob(x, rnd() * BW, gy(.12 + rnd() * .8), 26 + rnd() * 18, 10 + rnd() * 6, pick(['#c9c3b8', '#d8d0c2', '#b9b2a6']), rnd);
      for (let k = 0; k < 40; k++) blob(x, rnd() * BW, gy(.05 + rnd() * .93), 1.8, 1.4, 'rgba(180,140,80,.4)', rnd, 0, 6);
    },
  };
  D[b.id]();
  // 告示牌（紙卡＋紙膠帶）
  const sw = 108, sx = BW * .5, sy = Math.max(70, GT * .3);
  x.save(); x.translate(sx + sw / 2, sy + 22); x.rotate(-0.04);
  x.fillStyle = '#fffaf0'; x.shadowColor = 'rgba(0,0,0,.12)'; x.shadowBlur = 6; x.shadowOffsetY = 2; x.fillRect(-sw / 2, -20, sw, 40); x.shadowColor = 'transparent';
  x.fillStyle = '#4a3b32'; x.font = '20px Iansui, "PingFang TC", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b.name, 0, 1);
  x.restore();
  tape(x, sx + 6, sy + 6, 40, -0.6, ['#f4a7b9', '#9bb7e8', '#f3e27a', '#9ed39b', '#f2b880'][i]);
  x.fillStyle = x.createPattern(paper(), 'repeat'); x.fillRect(0, 0, BW, H);
  return c;
}

export function mount(view) {
  const wrap = h('div', { class: 'farm' }), cv = h('canvas', { class: 'farm-cv' });
  const ICONS = ['🏠', '🌼', '🌳', '🪷', '🌵'];
  const chips = BIOMES.map((b, i) => h('button', { class: 'chip ico', title: b.name, onclick: () => flyTo(i * BW + BW / 2 - W / 2) }, ICONS[i]));
  const here = h('span', { class: 'here' });
  const stars = h('span', { class: 'stars' });
  const top = h('div', { class: 'farm-top' }, h('div', { class: 'row' }, ...chips, here), h('div', { class: 'farm-right' }, stars, h('button', { class: 'btn round', onclick: photo, title: '拍照' }, '📷')));
  const resting = h('div', { class: 'resting' });
  wrap.append(cv, top, resting); view.append(wrap);
  const x = cv.getContext('2d');
  let W, H, GT, GB, BW, dpr, bgs = [], cam = lastCam, alive = true, runtime = [], parts = [], toys = [], flyT = null, vel = 0;

  function resize() {
    W = wrap.clientWidth; H = wrap.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    GT = Math.round(H * .42); GB = H - 14; BW = Math.max(Math.round(W * 1.5), 560);
    bgs = [];
    cam = Math.max(0, Math.min(cam, BW * 5 - W));
  }
  resize();
  const ro = new ResizeObserver(() => { const ow = W, oh = H; resize(); if (ow !== W || oh !== H) placeAll(); }); ro.observe(wrap);

  const now0 = Date.now();
  const missYou = S.meta.lastOpen && now0 - S.meta.lastOpen > 2 * 864e5;
  S.meta.lastOpen = now0; saveMeta();
  if (missYou) setTimeout(() => toast('好久不見！大家都好想你 🧡'), 400);

  function biomeIdx(c) { return Math.max(0, BIOMES.findIndex(b => b.id === c.habitat)); }
  function placeAll() {
    const old = new Map(runtime.map(r => [r.c.id, r]));
    runtime = []; let restCount = 0;
    for (let i = 0; i < 5; i++) {
      let list = visible().filter(c => biomeIdx(c) === i);
      if (list.length > PER_BIOME) {
        const keep = list.filter(c => c.id === focusId || old.has(c.id)).slice(0, PER_BIOME);
        const rest = list.filter(c => !keep.includes(c)).sort(() => Math.random() - .5);
        restCount += list.length - PER_BIOME;
        list = keep.concat(rest).slice(0, PER_BIOME);
      }
      for (const c of list) {
        const o = old.get(c.id);
        const fx = .08 + Math.random() * .84, fy = .2 + Math.random() * .75;
        const r = o && biomeIdx(o.c) === i ? o : { c, x: i * BW + fx * BW, y: GT + fy * (GB - GT), state: 'idle', timer: Math.random() * 2, face: Math.random() < .5 ? -1 : 1, t: Math.random() * 9, act: null, happy: 0 };
        r.x = Math.min(Math.max(r.x, i * BW + 40), (i + 1) * BW - 40); r.y = Math.min(Math.max(r.y, GT + 30), GB);
        runtime.push(r);
      }
    }
    resting.textContent = restCount ? `還有 ${restCount} 位朋友在小屋裡休息` : '';
  }
  placeAll();
  if (focusId) { const r = runtime.find(r => r.c.id === focusId); if (r) cam = r.x - W / 2; focusId = null; }
  cam = Math.max(0, Math.min(cam, BW * 5 - W));

  const hour = () => new Date().getHours();
  const night = () => { const hr = hour(); return hr >= 21 || hr < 6; };
  const speed = r => ({ walk: 34, hop: 46, crawl: 11, dash: 120, float: 26 }[r.c.move] || 30) * (r.c.traits?.includes('活潑') ? 1.35 : r.c.traits?.includes('慢條斯理') ? .7 : 1);

  function pickNext(r) {
    const i = biomeIdx(r.c), sleepy = r.c.traits?.includes('愛睡覺');
    if (night() && Math.random() < .8) { r.state = 'sleep'; r.timer = 8 + Math.random() * 10; return; }
    const q = Math.random();
    if (q < (sleepy ? .35 : .5)) {
      r.state = 'walk';
      r.tx = Math.min(Math.max(r.x + (Math.random() - .5) * BW * .6, i * BW + 40), (i + 1) * BW - 40);
      r.ty = GT + 30 + Math.random() * (GB - GT - 30);
    } else if (q < .72) { const a = pick(BASES[r.c.base]?.acts || BASES.blank.acts); r.state = 'act'; r.act = a; r.timer = 2.2; }
    else { r.state = 'rest'; r.timer = (sleepy ? 4 : 2) + Math.random() * 3; }
  }
  function update(r, dt) {
    r.t += dt; r.happy = Math.max(0, r.happy - dt);
    if (r.state === 'walk' || r.state === 'chase') {
      const dx = r.tx - r.x, dy = r.ty - r.y, dist = Math.hypot(dx, dy);
      let sp = speed(r); if (r.c.move === 'dash') sp *= (r.t % 1.2) < .45 ? 1 : 0;
      if (r.state === 'chase') sp = Math.max(sp, 60);
      if (dist < 4) {
        if (r.state === 'chase') { const ty = toys.find(t => t.r === r); toys = toys.filter(t => t.r !== r); if (ty) { r.state = 'act'; r.act = ['jump', ty.e]; r.timer = 1.6; addAff(r.c, 2); burst(r, '💛'); blip(880); return; } }
        r.state = 'idle'; r.timer = .8 + Math.random() * 2; return;
      }
      if (Math.abs(dx) > 2) r.face = dx > 0 ? 1 : -1;
      const st = Math.min(dist, sp * dt); r.x += dx / dist * st; r.y += dy / dist * st;
    } else { r.timer -= dt; if (r.timer <= 0) { r.act = null; if (r.state === 'sleep' && night()) r.timer = 6; else pickNext(r); } }
  }
  function scaleAt(r) {
    const age = (Date.now() - (r.c.arrivedAt || Date.now())) / 864e5;
    return Math.min(H * .3, W * .42) / 512 * (.78 + .32 * (r.y - GT) / (GB - GT)) * (age > 30 ? 1.12 : age > 7 ? 1.06 : 1);
  }
  function drawR(r) {
    const d = S.drawings.get(r.c.drawingId); if (!d) return;
    const s = spriteOf(d), k = scaleAt(r), sx = r.x - cam, sy = r.y;
    if (sx < -200 || sx > W + 200) return;
    const moving = (r.state === 'walk' || r.state === 'chase') && !(r.c.move === 'dash' && (r.t % 1.2) >= .45);
    let yo = 0, rot = 0, scx = 1, scy = 1, ldx = 0, ldy = 0;
    const T = r.t;
    if (moving) {
      if (r.c.move === 'hop') yo = -Math.abs(Math.sin(T * 6)) * 45;
      else if (r.c.move === 'float') yo = -20 - Math.sin(T * 2) * 14;
      else { yo = -Math.abs(Math.sin(T * 9)) * (r.c.move === 'crawl' ? 3 : 9); rot = Math.sin(T * 9) * .03; }
      ldx = Math.sin(T * (r.c.move === 'crawl' ? 4 : 12)) * 7; ldy = Math.abs(Math.cos(T * 12)) * -3;
    } else if (r.state === 'act' && r.act) {
      const p = 1 - r.timer / 2.2, kind = r.act[0];
      if (kind === 'jump') yo = -Math.abs(Math.sin(p * Math.PI * 2)) * 60;
      if (kind === 'wiggle') { rot = Math.sin(T * 14) * .07; ldx = Math.sin(T * 16) * 10; }
      if (kind === 'stretch') { scx = 1 + Math.sin(p * Math.PI) * .12; scy = 1 - Math.sin(p * Math.PI) * .08; }
      if (kind === 'shrink') { scy = 1 - Math.sin(p * Math.PI) * .1; }
      if (kind === 'stand') { scy = 1 + Math.sin(p * Math.PI) * .08; }
      if (kind === 'spin') { scx = Math.cos(p * Math.PI * 4); }
    } else if (r.state === 'sleep') { scy = .94 + Math.sin(T * 1.5) * .015; scx = 1.03; }
    else { scy = 1 + Math.sin(T * 2.2) * .012; if (r.c.move === 'float') yo = -20 - Math.sin(T * 2) * 14; }
    // 影子
    x.fillStyle = 'rgba(74,59,50,.13)'; x.beginPath(); x.ellipse(sx, sy, s.w * k * .38, 6 + s.w * k * .04, 0, 0, 7); x.fill();
    x.save(); x.translate(sx, sy + yo * k); x.rotate(rot); x.scale(r.face * k * scx, k * scy); x.translate(-s.ax, -s.ay);
    drawCreature(x, r.c, s, ldx, ldy);
    x.restore();
    const topY = sy + yo * k - s.h * k * scy;
    r.box = [sx - s.w * k / 2, topY, sx + s.w * k / 2, sy];
    x.font = '18px Iansui, sans-serif'; x.textAlign = 'center';
    if (r.state === 'sleep') { x.fillStyle = '#7f8fb8'; x.fillText('z', sx + 18 + Math.sin(T) * 3, topY - 2 - (T * 8 % 14)); x.fillText('Z', sx + 28, topY - 16 - (T * 6 % 10)); }
    else if (r.state === 'act' && r.act) { bubble(sx, topY - 8, r.act[1]); }
    if (daily(r.c).gift && r.state !== 'sleep') { const gy = topY - 26 + Math.sin(T * 3) * 3; x.font = '24px sans-serif'; x.fillStyle = '#000'; x.fillText('🎁', sx, gy); r.gift = [sx - 16, gy - 24, sx + 16, gy + 4]; } else r.gift = null;
  }
  function bubble(bx, by, text) {
    x.font = '15px Iansui, sans-serif'; const w = x.measureText(text).width + 16;
    x.fillStyle = 'rgba(255,253,247,.95)'; x.strokeStyle = INK; x.lineWidth = 1.5;
    x.beginPath(); x.roundRect(bx - w / 2, by - 24, w, 22, 10); x.fill(); x.stroke();
    x.fillStyle = '#4a3b32'; x.textBaseline = 'middle'; x.fillText(text, bx, by - 12); x.textBaseline = 'alphabetic';
  }
  function burst(r, e, n = 4) { for (let i = 0; i < n; i++) parts.push({ x: r.x + (Math.random() - .5) * 40, y: (r.box?.[1] ?? r.y - 60) + 10, vy: -30 - Math.random() * 30, vx: (Math.random() - .5) * 30, life: 1.4, e }); }

  let last = performance.now();
  function frame(t) {
    if (!alive) return;
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    if (flyT !== null) { cam += (flyT - cam) * Math.min(1, dt * 6); if (Math.abs(flyT - cam) < 1) flyT = null; }
    else if (!drag && Math.abs(vel) > 5) { cam -= vel * dt; vel *= Math.pow(.04, dt); }
    cam = Math.max(0, Math.min(cam, BW * 5 - W)); lastCam = cam;
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const i0 = Math.floor(cam / BW), i1 = Math.min(4, Math.floor((cam + W) / BW));
    for (let i = i0; i <= i1; i++) { bgs[i] ||= buildBiome(i, BW, H, GT, dpr); x.drawImage(bgs[i], Math.round(i * BW - cam), 0, BW, H); }
    for (const r of runtime) update(r, dt);
    x.fillStyle = '#000'; for (const ty of toys) { x.font = '26px sans-serif'; x.textAlign = 'center'; x.fillText(ty.e, ty.x - cam, ty.y); }
    for (const r of [...runtime].sort((a, b) => a.y - b.y)) drawR(r);
    parts = parts.filter(p => (p.life -= dt) > 0);
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; x.fillStyle = '#000'; x.globalAlpha = Math.min(1, p.life); x.font = '22px sans-serif'; x.fillText(p.e, p.x - cam, p.y); }
    x.globalAlpha = 1;
    const hr = hour(), tint = hr >= 21 || hr < 6 ? 'rgba(40,50,110,.32)' : hr >= 19 ? 'rgba(80,70,140,.18)' : hr >= 17 ? 'rgba(240,150,80,.12)' : null;
    if (tint) { x.fillStyle = tint; x.fillRect(0, 0, W, H); }
    const ci = Math.min(4, Math.floor((cam + W / 2) / BW)); chips.forEach((c, i) => c.classList.toggle('on', i === ci)); here.textContent = BIOMES[ci].name;
    stars.textContent = `★ ${S.meta.stars}`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const flyTo = v => { flyT = Math.max(0, Math.min(v, BW * 5 - W)); vel = 0; };

  // ---- 觸控
  let drag = null;
  const hitR = (px, py) => [...runtime].sort((a, b) => b.y - a.y).find(r => r.box && px >= r.box[0] - 6 && px <= r.box[2] + 6 && py >= r.box[1] - 6 && py <= r.box[3] + 6);
  const hitGift = (px, py) => runtime.find(r => r.gift && px >= r.gift[0] && px <= r.gift[2] && py >= r.gift[1] && py <= r.gift[3]);
  cv.addEventListener('pointerdown', e => {
    const rc = cv.getBoundingClientRect(), px = e.clientX - rc.left, py = e.clientY - rc.top;
    cv.setPointerCapture(e.pointerId); flyT = null; vel = 0;
    const g = hitGift(px, py);
    if (g) { claimGift(g); return; }
    const r = hitR(px, py);
    drag = { r, x0: e.clientX, lx: e.clientX, ly: e.clientY, t0: e.timeStamp, dist: 0, petAcc: 0, lt: e.timeStamp };
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly; drag.dist += Math.hypot(dx, dy);
    if (drag.r && drag.dist > 12) {
      drag.petAcc += Math.hypot(dx, dy);
      if (drag.petAcc > 70) { drag.petAcc = 0; burst(drag.r, '💗', 1); blip(700 + Math.random() * 200, .1); drag.r.happy = 3; if (drag.r.state !== 'sleep') { drag.r.state = 'act'; drag.r.act = ['wiggle', '好舒服～']; drag.r.timer = 1.2; } if (addAff(drag.r.c, 1) && !drag.r.c._pet) { drag.r.c._pet = 1; } }
    } else if (!drag.r) { cam -= dx; vel = dx / Math.max(1, e.timeStamp - drag.lt) * 1000; drag.lt = e.timeStamp; }
    drag.lx = e.clientX; drag.ly = e.clientY;
  });
  const up = e => {
    if (!drag) return;
    if (drag.r && drag.dist < 12 && e.timeStamp - drag.t0 < 500) openCard(drag.r);
    if (e.timeStamp - drag.lt > 80) vel = 0;
    drag = null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  function claimGift(r) {
    const n = 1 + levelOf(r.c.affection); daily(r.c).gift = false;
    S.meta.stars += n; const g = pick(GIFTS);
    diary(r.c, `送了你${g}`); saveC(r.c); saveMeta(); burst(r, '⭐', 3); blip(990, .18, 'triangle');
    toast(`${r.c.name} 送你${g}（+${n}★）`);
  }
  function mood(r) {
    if (r.state === 'sleep') return '睡得好香 💤';
    if (r.happy > 0) return '好開心 ♪';
    if (missYou) return '有點想你';
    return ['心情不錯', '好奇地張望', '悠悠哉哉', '在發呆'][Math.floor(r.t / 7) % 4];
  }
  function openCard(r) {
    const c = r.c, b = BASES[c.base] || BASES.blank, lv = levelOf(c.affection);
    const snackRow = h('div', { class: 'row wrap hidden' }, ...[b.fav, ...Object.keys(SNACKS).filter(k => k !== b.fav).slice(0, 2)].map(k =>
      h('button', { class: 'btn', onclick: () => feed(k) }, `${SNACKS[k][0]} ${SNACKS[k][1]}`)));
    const s = sheet(h('div', { class: 'card-c' },
      h('div', { class: 'row' }, thumb(c, 88), h('div', {},
        h('h3', {}, c.name), h('div', { class: 'muted' }, `${b.name}・${mood(r)}`),
        h('div', { class: 'hearts' }, '♥'.repeat(lv) + '♡'.repeat(5 - lv)), h('div', { class: 'muted small' }, c.traits.join('・')))),
      h('div', { class: 'grid4' },
        h('button', { class: 'btn', onclick: () => snackRow.classList.toggle('hidden') }, '🍪 點心'),
        h('button', { class: 'btn', onclick: play }, '⚽ 玩耍'),
        h('button', { class: 'btn', onclick: () => go('wardrobe', c.id) }, '👗 換裝'),
        h('button', { class: 'btn', onclick: () => go('codex', c.id) }, '📖 圖鑑'),
        h('button', { class: 'btn', onclick: () => editCreature(c, ['farm']) }, '✏️ 修改'),
        h('button', { class: 'btn', onclick: move }, '🏡 搬家'),
        h('button', { class: 'btn', onclick: pocket }, '👝 收起來')),
      snackRow,
      h('p', { class: 'muted small' }, '小技巧：在動物身上來回滑動可以摸摸牠')));
    function feed(k) {
      s.close(); const fav = k === b.fav;
      r.state = 'act'; r.act = ['wiggle', SNACKS[k][0] + ' 嚼嚼']; r.timer = 2; r.happy = 4;
      burst(r, fav ? '💖' : '💛', fav ? 5 : 3); blip(fav ? 1040 : 820);
      const g = addAff(c, fav ? 3 : 2);
      if (fav && !c.diary.some(e => e.text.includes('最愛'))) { diary(c, `吃到最愛的${SNACKS[k][1]}，開心得轉圈圈`); saveC(c); }
      if (!g) toast(`${c.name} 今天吃得飽飽的，明天再來吧`);
    }
    function play() {
      s.close(); const i = biomeIdx(c), e = pick(TOYS);
      const t = { e, x: Math.min(Math.max(r.x + (Math.random() < .5 ? -1 : 1) * (80 + Math.random() * 80), i * BW + 40), (i + 1) * BW - 40), y: GT + 40 + Math.random() * (GB - GT - 50), r };
      toys = toys.filter(o => o.r !== r); toys.push(t);
      r.state = 'chase'; r.tx = t.x; r.ty = t.y;
    }
    function move() {
      s.box.querySelector('.card-c').replaceChildren(h('h3', {}, `${c.name} 要搬去哪裡？`), h('div', { class: 'grid4' }, ...BIOMES.map(bm =>
        h('button', { class: 'btn' + (bm.id === c.habitat ? ' on' : ''), onclick: () => {
          c.habitat = bm.id; diary(c, `搬到了${bm.name}`); saveC(c); s.close(); focusId = c.id; placeAll();
          const nr = runtime.find(q => q.c === c); if (nr) flyTo(nr.x - W / 2); else toast(`${bm.name} 太熱鬧了，${c.name} 先在小屋休息`);
        } }, bm.name))));
    }
    function pocket() {
      c.hidden = true; saveC(c); s.close(); placeAll(); toast(`${c.name} 收進口袋了，可以從圖鑑放回農場`);
    }
  }

  async function photo() {
    const k = Math.min(1, 720 / cv.width), t = document.createElement('canvas');
    t.width = cv.width * k; t.height = cv.height * k; t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height);
    const id = uid(); await db.set('p:' + id, { id, at: Date.now(), data: t.toDataURL('image/jpeg', .82) });
    S.meta.album.unshift(id); saveMeta(); award('photo');
    wrap.classList.add('flash'); setTimeout(() => wrap.classList.remove('flash'), 300); blip(1200, .08, 'square');
    toast('拍好了，收進圖鑑的相簿');
  }

  if (!visible().length) {
    const s = sheet(h('div', {}, h('h3', {}, '歡迎來到小農場'), h('p', {}, '這裡還空空的。先去畫一位新朋友，牠會住進適合牠的地方。'),
      h('button', { class: 'btn primary wide', onclick: () => { s.close(); go('draw'); } }, '✏️ 去畫畫')));
  }
  return { unmount() { alive = false; ro.disconnect(); } };
}
