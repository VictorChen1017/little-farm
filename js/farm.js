import { isPal, addBond } from './pals.js';
import { goalEvent } from './goals.js';
import { ensureReq, reqOf, reqEvent, askText, progress, canHand, hand, isItem, goHint } from './request.js';
import { S, saveC, saveMeta, addAff, daily, diary, levelOf, visible, uid, award, curFull, setFull, curMood, addMood, curEnergy, addEnergy } from './store.js';
import { FOODS, food, count, take, give, claim, iconEl, drawIcon, MATS, SPOTS, SPOT_CD, nameOf, COMMON, rollSpot, isKeep } from './items.js';
import { BUSHES, ready, readyCount, openHunt, fmtLeft, netNow } from './hunt.js';
import { fishReady, openFish } from './fish.js';
import { goldReady, openGold } from './gold.js';
import { rockReady, openRock } from './rock.js';
import { fireflyOn, openFirefly } from './firefly.js';
import { biomeReady } from './games.js';
import { bRange, bOpenIdx, bHint, bNeed } from './unlock.js';
import { spriteOf } from './render.js';
import { drawCreature, thumb, ACC } from './acc.js';
import { BASES, BIOMES, TOYS, pick } from './bases.js';
import { h, sheet, toast, blip, go, ib, fontReady, confirmSheet } from './ui.js';
import { applyBiomeNames } from './store.js';
import { band, scene, stopScene } from './sound.js';
import { editCreature } from './flows.js';
import * as db from './db.js';
import * as art from './art.js';
import { openBooth } from './booth.js';
import { moonAge, drawMoon } from './moon.js';
import { isNight, weatherOf } from './weather.js';
import { seasonNow } from './season.js';
import { IS_BETA } from './version.js';
export const FAKE_NIGHT = 'little-farm-beta:fake-night';
import { seasonNote } from './seasonnote.js';
import { rollTable } from './loot.js';
import { farmAPI, coachOnce, coachBusy, hintOnce } from './coach.js';
import { DECOR, DECOR_IDS, DECOR_MAX } from './decor.js';

let focusId = null, lastCam = null;
export function focus(id) { focusId = id; }
let focusB = -1;
export function focusBiome(i) { focusB = typeof i === 'string' ? BIOMES.findIndex(b => b.id === i) : i; }
const PER_BIOME = 12;
const FX_DIARY = { doze: '聽著聽著就睡著了', think: '想起了很久以前的故事', obsess: '看得目不轉睛', proud: '開心得放煙火', cry: '感動得掉眼淚', dizzy: '頭暈了一下下，現在沒事了', explore: '跑去冒險了一大圈', dance: '跳了一整首舞', glow: '把四周都照亮了', psy: '看到了好多彩虹', cold: '吃了冰涼涼的仙人掌冰', eyeroll: '翻了一個大白眼', faint: '等下課等到昏睡過去', drunk: '醉倒睡了一下，醒來沒事了', overwork: '爆肝工作了好一陣子', scared: '被嚇了一大跳', chew: '把它嚼嚼嚼吃掉了', drink: '咕嚕咕嚕喝掉，說很好喝', onsen: '泡了一場溫泉，全身暖呼呼', credit: '開心得原地轉圈放煙火', degree: '和你一起慶祝畢業', grilled: '腦袋一片空白，流了好多汗', stone: '石化了三秒，然後躺平', unsaved: '發現沒存檔，石化之後大哭了一場', party: '和大家一起慶祝畢業', sneeze: '聞了一下就打了個大噴嚏', twirl: '開心得轉了好幾圈' };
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
export const WATER = ['pond', 'river'];
const trib = (x, pts, w, sand, water) => { const go = () => { x.beginPath(); x.moveTo(...pts[0]); if (pts.length >= 3) { x.quadraticCurveTo(...pts[1], ...pts[2]); for (const q of pts.slice(3)) x.lineTo(...q); } else x.lineTo(...pts[1]); }; x.lineCap = 'butt'; if (sand) { go(); x.lineWidth = w + 40; x.strokeStyle = '#efdcae'; x.stroke(); go(); x.lineWidth = w + 22; x.strokeStyle = '#e2cf9e'; x.stroke(); } if (water) { go(); x.lineWidth = w; x.strokeStyle = '#9fd3e0'; x.stroke(); } x.lineCap = 'round'; };
const riverBand = (BW, yf) => [BW * (.32 + .3 * yf), 22 + 78 * yf];
// 5.1 四季：只有小屋、花草原、林間小徑、河川、池塘、沼澤會換季；莽原、沙石園、針葉林、冰原不變
const SEASONAL = ['house', 'meadow', 'forest', 'river', 'pond', 'swamp'];
const seOf = id => SEASONAL.includes(id) ? seasonNow().season : 'summer';
const blend = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const SEA_GROUND = { spring: ['#cfe6b0', .15], autumn: ['#d8c27c', .35], winter: ['#f2f6f8', .6] }, SEA_HILL = { spring: ['#b9dca0', .2], autumn: ['#d9a35a', .4], winter: ['#e9f0f4', .6] };
const SEA_K = { swamp: .45 }; // 沼澤換季淡一點，冬天不要和池塘一樣白
const sGround = (id, col) => { const t = SEA_GROUND[seOf(id)]; return t ? blend(col, t[0], t[1] * (SEA_K[id] || 1)) : col; };
const sHill = (id, col) => { const t = SEA_HILL[seOf(id)]; return t ? blend(col, t[0], t[1] * (SEA_K[id] || 1)) : col; };
// 樹葉、草叢：春天櫻花（樹）／嫩芽（草叢）、夏天照舊、秋天黃葉、冬天枯枝（null）
const LEAF = { spring: ['#f7c6d6', '#f4a7b9', '#fbd9e3'], summer: ['#6fae6a', '#7fbf78', '#5f9e5c'], autumn: ['#e8b04a', '#e8956b', '#d9a441'], winter: null };
const BUSH = { spring: ['#8fca7a', '#a3d68c', '#b8e29e'], summer: ['#5f9e5c', '#6fae6a', '#7fbf78'], autumn: ['#c9973e', '#d9a441', '#e8b04a'], winter: null };
const TUFT = { spring: '#7fc06f', autumn: '#b9a55a', winter: '#a89a7a' };
// 枯枝：一根主幹分幾枝，枝頭積一點雪
function bareTwigs(x, cx, cy, r, rnd, snow = true) {
  x.lineCap = 'round'; x.strokeStyle = '#7a5c44';
  for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * .45 + (rnd() - .5) * .2, len = r * (.7 + rnd() * .35), ex = cx + Math.cos(a) * len, ey = cy + Math.sin(a) * len;
    x.lineWidth = 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(ex, ey); x.stroke();
    const mx = cx + Math.cos(a) * len * .6, my = cy + Math.sin(a) * len * .6; x.lineWidth = 2; x.beginPath(); x.moveTo(mx, my); x.lineTo(mx + Math.cos(a - .6) * len * .3, my + Math.sin(a - .6) * len * .3); x.stroke();
    if (snow) { x.fillStyle = '#fbfdff'; x.beginPath(); x.ellipse(ex, ey - 1, 5, 3, 0, 0, 7); x.fill(); } }
}
const mix = (a, b) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => (v + B[i]) >> 1)})`; };

// 給拍貼機用：畫一張某個生態區的背景圖
export function biomeImage(i, w = 600, hh = 600) { return buildBiome(i, w, hh, Math.round(hh * .42), 1); }
function buildBiome(i, BW, H, GT, dpr) {
  const c = document.createElement('canvas'); c.width = Math.ceil(BW * dpr); c.height = Math.ceil(H * dpr);
  const x = c.getContext('2d'); x.scale(dpr, dpr);
  const b = BIOMES[i], rnd = rng(({ house: 0, meadow: 1, forest: 2, river: 3, pond: 4, desert: 5 }[BIOMES[i].id] ?? 10 + i) * 977 + 13), GH = H - GT;
  const sky = x.createLinearGradient(0, 0, 0, GT); sky.addColorStop(0, '#cfe6ee'); sky.addColorStop(1, '#f7efe0');
  x.fillStyle = sky; x.fillRect(0, 0, BW + 2, GT + 30);
  c.clouds = []; // 6.0.5：記下雲的位置，晚上的月亮避開
  for (let k = 0; k < 3; k++) { const cx = 70 + rnd() * (BW - 170), cy = GT * (.15 + rnd() * .35); c.clouds.push([cx, cy]); for (let j = 0; j < 3; j++) blob(x, cx + j * 28 - 28, cy + (j === 1 ? -10 : 0), 30, 20, '#fffdf8', rnd, 1.5); }
  // 遠山
  const hillY = px => { const g = i * BW + px; return GT - 26 - 22 * Math.sin(g / 230) - 12 * Math.sin(g / 97 + 1); };
  const se = seOf(b.id), hillOf = j => BIOMES[j] ? sHill(BIOMES[j].id, BIOMES[j].hill) : null, bh = hillOf(i);
  const hg = x.createLinearGradient(0, 0, BW, 0), ph = hillOf(i - 1) || bh, nh = hillOf(i + 1) || bh;
  hg.addColorStop(0, mix(ph, bh)); hg.addColorStop(.2, bh); hg.addColorStop(.8, bh); hg.addColorStop(1, mix(bh, nh));
  x.beginPath(); x.moveTo(0, hillY(0)); for (let px = 8; px <= BW + 8; px += 8) x.lineTo(px, hillY(px)); x.lineTo(BW + 8, GT + 20); x.lineTo(0, GT + 20); x.closePath();
  x.fillStyle = hg; x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.beginPath(); x.moveTo(0, hillY(0)); for (let px = 8; px <= BW + 8; px += 8) x.lineTo(px, hillY(px)); x.stroke();
  // 地面（左右與鄰區混色）
  const grOf = j => BIOMES[j] ? sGround(BIOMES[j].id, BIOMES[j].ground) : null, bg = grOf(i), prev = grOf(i - 1) || bg, next = grOf(i + 1) || bg;
  const g = x.createLinearGradient(0, 0, BW, 0);
  g.addColorStop(0, mix(prev, bg)); g.addColorStop(.12, bg); g.addColorStop(.88, bg); g.addColorStop(1, mix(bg, next));
  x.beginPath(); x.moveTo(-10, GT);
  for (let px = 0; px <= BW + 20; px += 20) x.lineTo(px, GT + Math.sin((i * BW + px) / 40) * 3);
  x.lineTo(BW + 20, H); x.lineTo(-10, H); x.closePath(); x.fillStyle = g; x.fill();
  x.lineWidth = 2.5; x.strokeStyle = INK; x.beginPath(); for (let px = 0; px < BW + 20; px += 20) { const q = Math.min(px, BW); q ? x.lineTo(q, GT + Math.sin((i * BW + q) / 40) * 3) : x.moveTo(0, GT + Math.sin(i * BW / 40) * 3); } x.stroke();
  const gy = f => GT + GH * f;
  // 裝飾別跨過左右邊界（不然交界處會被切成一半）
  const inX = (m = 70) => m + rnd() * (BW - 2 * m), clampX = (cx, r) => Math.min(Math.max(cx, r + 8), BW - r - 8);
  const tuft = (tx, ty, col = '#6fae6a') => wline(x, [[tx - 6, ty - 2], [tx - 2, ty + 4], [tx, ty - 8], [tx + 2, ty + 4], [tx + 7, ty - 3]], rnd, 2, TUFT[se] || col);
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
      for (let k = 0; k < 14; k++) blob(x, inX(), gy(.2 + rnd() * .75), 2.5, 2, 'rgba(176,124,90,.35)', rnd, 0, 6);
    },
    meadow() {
      for (let px = 40; px < BW - 40; px += 42) wrect(x, px, GT - 30, 8, 38, '#e6c9a0', rnd);
      wline(x, [[36, GT - 20], [BW - 36, GT - 20]], rnd, 4, '#c9a27e'); wline(x, [[36, GT - 6], [BW - 36, GT - 6]], rnd, 4, '#c9a27e');
      for (let k = 0; k < 40; k++) tuft(rnd() * BW, gy(.08 + rnd() * .9));
      for (let k = 0; k < 14; k++) { const fx = rnd() * BW, fy = gy(.1 + rnd() * .85); wline(x, [[fx, fy], [fx, fy - 16]], rnd, 2, '#6fae6a'); blob(x, fx, fy - 20, 7, 7, '#fffdf8', rnd, 1.2, 10); }
      for (let k = 0; k < 30; k++) blob(x, inX(), gy(.1 + rnd() * .88), 3.5, 3.5, pick(['#f4a7b9', '#f3e27a', '#fff', '#c99be0']), rnd, 0, 8);
    },
    forest() {
      for (let k = 0; k < 6; k++) {
        const tx = 70 + (BW - 140) * (k + .2 + rnd() * .6) / 6, th = 70 + rnd() * 60;
        wrect(x, tx - 9, GT + 6 - th, 18, th, '#9a7356', rnd);
        const lf = LEAF[se], ty = GT - th; // 換季：葉子換色；冬天只畫枯枝（照樣用掉亂數，其他東西位置不變）
        blob(x, tx, ty - 10, 42 + rnd() * 12, 38, lf?.[0], rnd, lf ? 2.5 : 0); blob(x, tx - 22, ty + 14, 26, 22, lf?.[1], rnd, lf ? 2.5 : 0); blob(x, tx + 24, ty + 10, 26, 22, lf?.[2], rnd, lf ? 2.5 : 0);
        if (!lf) bareTwigs(x, tx, ty + 6, 56, rng(k * 17 + 3));
        if (se === 'spring') { const rr = rng(k * 29 + 1); for (let q = 0; q < 5; q++) blob(x, tx + (rr() - .5) * 70, ty - 10 + (rr() - .5) * 50, 6, 4, '#8fca7a', rr, 0, 8); } // 嫩葉
      }
      for (let k = 0; k < 7; k++) { const mx = rnd() * BW, my = gy(.15 + rnd() * .8); wrect(x, mx - 4, my - 10, 8, 12, '#fffdf8', rnd); blob(x, mx, my - 12, 13, 8, '#d96c6c', rnd, 2); blob(x, mx - 4, my - 14, 2, 2, '#fff', rnd, 0, 6); blob(x, mx + 5, my - 12, 2, 2, '#fff', rnd, 0, 6); }
      for (let k = 0; k < 26; k++) blob(x, inX(), gy(.05 + rnd() * .93), 5, 3, pick(['#e8956b', '#f3d36b', '#c9a27e']), rnd, 0, 8);
      for (let k = 0; k < 20; k++) tuft(rnd() * BW, gy(.1 + rnd() * .88), '#4f8a4c');
    },
    river() {
      const pts = []; for (let k = 0; k <= 20; k++) { const yf = k / 20, [cx, hw] = riverBand(BW, yf); pts.push([cx, gy(yf), hw]); }
      const band = (pad, fill) => { x.beginPath(); x.moveTo(pts[0][0] - pts[0][2] - pad, GT - 2); for (const [cx, y, hw] of pts) x.lineTo(cx - hw - pad, y); x.lineTo(pts[20][0] - pts[20][2] - pad, H + 10); x.lineTo(pts[20][0] + pts[20][2] + pad, H + 10); for (let k = 20; k >= 0; k--) x.lineTo(pts[k][0] + pts[k][2] + pad, pts[k][1]); x.lineTo(pts[0][0] + pts[0][2] + pad, GT - 2); x.closePath(); x.fillStyle = fill; x.fill(); };
      const tp = [[riverBand(BW, .42)[0], gy(.42)], [BW * .72, gy(.56)], [BW * .88, gy(.52)], [BW + 30, gy(.52)]]; trib(x, tp, 30, 1, 0);
      band(30, '#efdcae'); band(14, '#e2cf9e');
      for (let k = 0; k < 70; k++) { const yf = rnd() * 1.02, [cx, hw] = riverBand(BW, yf), sd = rnd() < .5 ? -1 : 1; blob(x, cx + sd * (hw + 4 + rnd() * 24), gy(yf), 2 + rnd() * 3.5, 1.6 + rnd() * 2.2, pick(['#c9c3b8', '#b9b2a6', '#d8d0c2', '#a89f92']), rnd, rnd() < .35 ? 1 : 0, 7); }
      trib(x, tp, 30, 0, 1); band(0, '#9fd3e0'); band(-Math.min(10, 4), 'rgba(127,190,214,.35)');
      for (const s of [-1, 1]) wline(x, pts.map(([cx, y, hw]) => [cx + s * hw, y]), rnd, 2.5);
      for (let k = 0; k < 9; k++) { const yf = .12 + k * .1, [cx, hw] = riverBand(BW, yf), y = gy(yf) + rnd() * 6, ox = (rnd() - .5) * hw; wline(x, [[cx + ox - 10 - hw * .15, y], [cx + ox, y - 3], [cx + ox + 10 + hw * .15, y]], rnd, 2, 'rgba(255,255,255,.85)'); }
      for (let k = 0; k < 6; k++) { const yf = .3 + rnd() * .65, [cx, hw] = riverBand(BW, yf), s = k % 2 ? 1 : -1; blob(x, cx + s * (hw - 4), gy(yf), 9 + rnd() * 6, 6, pick(['#c9c3b8', '#b9b2a6', '#d8d0c2']), rnd, 1.6); }
      for (let k = 0; k < 8; k++) { const yf = .2 + rnd() * .75, [cx, hw] = riverBand(BW, yf), s = k % 2 ? 1 : -1, rx = cx + s * (hw + 36 + rnd() * 20), ry = gy(yf); wline(x, [[rx, ry], [rx + (rnd() - .5) * 6, ry - 30]], rnd, 2, '#6f9e5a'); blob(x, rx, ry - 32, 3, 7, '#9a7356', rnd, 1, 8); }
      for (let k = 0; k < 16; k++) { const tx = rnd() * BW, yf = .05 + rnd() * .9, [cx, hw] = riverBand(BW, yf); if (Math.abs(tx - cx) > hw + 40 && !(tx > cx && Math.abs(gy(yf) - gy(.52)) < 45)) tuft(tx, gy(yf)); }
    },
    savanna() {
      const acacia = (tx, ty, s) => { wline(x, [[tx, ty], [tx - 4 * s, ty - 40 * s], [tx - 14 * s, ty - 62 * s]], rnd, 5 * s, '#8a6a4f'); wline(x, [[tx - 4 * s, ty - 40 * s], [tx + 16 * s, ty - 60 * s]], rnd, 4 * s, '#8a6a4f'); blob(x, tx, ty - 66 * s, 62 * s, 14 * s, '#8fae5e', rnd, 2); blob(x, tx - 10 * s, ty - 72 * s, 34 * s, 8 * s, '#a3bf6c', rnd, 0); };
      for (let k = 0; k < 3; k++) acacia(clampX(BW * (.18 + k * .32 + rnd() * .06), 70), GT + 10, .9 + rnd() * .3);
      const wr = 56, wx = clampX(BW * .62, wr + 10), wyy = gy(.62); blob(x, wx, wyy, wr + 8, 18, '#d9c98a', rnd, 0); blob(x, wx, wyy, wr, 14, '#9fc9cf', rnd, 2); wline(x, [[wx - 24, wyy - 3], [wx - 4, wyy - 5]], rnd, 2, 'rgba(255,255,255,.8)');
      const mx = clampX(BW * .2, 30), my = gy(.7); x.beginPath(); x.moveTo(mx - 24, my); x.quadraticCurveTo(mx - 14, my - 50, mx - 4, my - 62); x.quadraticCurveTo(mx + 6, my - 40, mx + 22, my); x.closePath(); x.fillStyle = '#c69a68'; x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke();
      for (let k = 0; k < 45; k++) { const gx = inX(14), gyy = gy(.05 + rnd() * .93); for (let j = -1; j <= 1; j++) wline(x, [[gx + j * 3, gyy], [gx + j * 6 + (rnd() - .5) * 4, gyy - 14 - rnd() * 8]], rnd, 1.6, pick(['#b9a55a', '#a8b35e', '#c9b46a'])); }
      for (let k = 0; k < 6; k++) blob(x, inX(), gy(.15 + rnd() * .8), 10 + rnd() * 6, 7, pick(['#c9c3b8', '#b9b2a6']), rnd, 1.6);
    },
    swamp() {
      for (let k = 0; k < 4; k++) { const prx = 48 + rnd() * 26, px = clampX(BW * (.14 + k * .24 + rnd() * .06), prx + 16), py = gy(.25 + rnd() * .6); blob(x, px, py, prx, 16 + rnd() * 8, '#7fa596', rnd, 2); blob(x, px - 10, py - 3, 24, 6, 'rgba(255,255,255,.18)', rnd, 0); blob(x, px + 14, py + 2, 9, 5, '#7fbf78', rnd, 1.4); }
      const log = (lx, ly) => { x.save(); x.translate(lx, ly); x.rotate(-.12); x.beginPath(); x.roundRect(-46, -10, 92, 20, 10); x.fillStyle = '#7a5c44'; x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke(); x.beginPath(); x.ellipse(46, 0, 6, 10, 0, 0, 7); x.fillStyle = '#b08362'; x.fill(); x.stroke(); blob(x, -10, -10, 14, 5, '#6f9e5a', rnd, 1.2); x.restore(); };
      log(BW * .68, gy(.78));
      for (let k = 0; k < 14; k++) { const rx = rnd() * BW, ry = gy(.1 + rnd() * .85); wline(x, [[rx, ry], [rx + (rnd() - .5) * 8, ry - 40]], rnd, 2, '#5f8a52'); wline(x, [[rx + 4, ry], [rx + 10, ry - 28]], rnd, 1.6, '#6f9e5a'); blob(x, rx, ry - 42, 3, 8, '#8a6a4f', rnd, 1, 8); }
      for (let k = 0; k < 20; k++) tuft(rnd() * BW, gy(.08 + rnd() * .9), '#5f8a52');
      for (let k = 0; k < 6; k++) { const a = .4 * (1 - k / 6), mist = x.createLinearGradient(0, 0, BW, 0); mist.addColorStop(0, 'rgba(255,255,255,0)'); mist.addColorStop(.18, `rgba(255,255,255,${a})`); mist.addColorStop(.82, `rgba(255,255,255,${a})`); mist.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = mist; x.fillRect(0, GT + k * 10, BW, 10); } // 霧：上下、左右都漸淡
    },
    snow() {
      for (let k = 0; k < 5; k++) { const irx = 40 + rnd() * 30, ix = clampX(BW * (.12 + k * .19 + rnd() * .05), irx), iy = gy(.2 + rnd() * .7); blob(x, ix, iy, irx, 12 + rnd() * 6, '#cfe6f0', rnd, 1.8); wline(x, [[ix - 18, iy - 3], [ix + 4, iy - 5]], rnd, 2, 'rgba(255,255,255,.9)'); }
      for (let k = 0; k < 7; k++) blob(x, inX(), gy(.1 + rnd() * .85), 30 + rnd() * 26, 12 + rnd() * 8, '#fbfdff', rnd, 1.6);
      const ix = BW * .78, iy = GT + 26; x.beginPath(); x.arc(ix, iy, 46, Math.PI, 0); x.closePath(); x.fillStyle = '#f7fbfd'; x.fill(); wline(x, [[ix - 46, iy], [ix - 40, iy - 24], [ix - 22, iy - 41], [ix, iy - 46], [ix + 22, iy - 41], [ix + 40, iy - 24], [ix + 46, iy], [ix - 46, iy]], rnd, 2.2);
      for (const r of [16, 30]) wline(x, [[ix - Math.sqrt(46 * 46 - r * r), iy - r], [ix + Math.sqrt(46 * 46 - r * r), iy - r]], rnd, 1.2, 'rgba(120,150,170,.6)');
      x.beginPath(); x.arc(ix + 18, iy, 14, Math.PI, 0); x.fillStyle = '#8aa6b8'; x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke();
      for (let k = 0; k < 40; k++) blob(x, inX(), gy(.03 + rnd() * .95), 1.8, 1.8, 'rgba(160,190,210,.5)', rnd, 0, 6);
      for (let k = 0; k < 5; k++) blob(x, inX(), gy(.15 + rnd() * .8), 10 + rnd() * 6, 7, pick(['#c9c3b8', '#b9b2a6']), rnd, 1.6);
    },
    taiga() {
      const pine = (tx, ty, s) => { wrect(x, tx - 5 * s, ty - 16 * s, 10 * s, 18 * s, '#8a6a4f', rnd); for (let k = 0; k < 3; k++) { const w = (44 - k * 10) * s, top = ty - (40 + k * 26) * s - 30 * s, base = ty - (14 + k * 26) * s; x.beginPath(); x.moveTo(tx - w, base); x.lineTo(tx, top); x.lineTo(tx + w, base); x.closePath(); x.fillStyle = ['#4f8463', '#5b9470', '#68a37c'][k]; x.fill(); wline(x, [[tx - w, base], [tx, top], [tx + w, base], [tx - w, base]], rnd, 2); x.beginPath(); x.moveTo(tx - w * .35, top + (base - top) * .35); x.lineTo(tx, top); x.lineTo(tx + w * .35, top + (base - top) * .35); x.quadraticCurveTo(tx, top + (base - top) * .5, tx - w * .35, top + (base - top) * .35); x.fillStyle = '#fbfdff'; x.fill(); } };
      for (let k = 0; k < 6; k++) pine(60 + (BW - 120) * (k + .2 + rnd() * .6) / 6, GT + 14, .8 + rnd() * .35);
      for (let k = 0; k < 6; k++) blob(x, inX(), gy(.12 + rnd() * .82), 26 + rnd() * 20, 9 + rnd() * 5, '#f4f9fb', rnd, 1.4);
      for (let k = 0; k < 3; k++) pine(BW * (.2 + k * .3 + rnd() * .1), gy(.55 + rnd() * .3), .55);
      for (let k = 0; k < 16; k++) tuft(rnd() * BW, gy(.08 + rnd() * .9), '#4f8463');
    },
    pond() {
      const pcx = BW * .5, pcy = gy(.52), prx = BW * .32, pry = GH * .27;
      blob(x, pcx, pcy, prx + 10, pry + 8, '#d9eccf', rnd, 0); const tq = [[-30, gy(.52)], [pcx - prx + 20, pcy]]; trib(x, tq, 30, 1, 0); trib(x, tq, 30, 0, 1); blob(x, pcx, pcy, prx, pry, se === 'winter' ? '#e4f1f6' : '#9fd3e0', rnd, 2.5, 24); trib(x, [[pcx - prx - 14, pcy], [pcx - prx + 18, pcy]], 30, 0, 1); // 河口：蓋掉池塘外框，讓支流直接流進來
      for (let k = 0; k < 4; k++) wline(x, [[pcx - prx * .5 + k * 30, pcy - 10 + k * 12], [pcx - prx * .5 + k * 30 + 26, pcy - 10 + k * 12]], rnd, 2, 'rgba(255,255,255,.8)');
      for (let k = 0; k < 6; k++) { const a = rnd() * 6.28, lx = pcx + Math.cos(a) * prx * .6, ly = pcy + Math.sin(a) * pry * .6; blob(x, lx, ly, 15, 9, { spring: '#9fd38f', autumn: '#c9a35a', winter: null }[se] || (se === 'winter' ? null : '#7fbf78'), rnd, se === 'winter' ? 0 : 1.8); // 冬天荷葉在冰下看不到
        if (k % 2) { if (se === 'summer') blob(x, lx + 4, ly - 4, 5, 5, '#f4a7b9', rnd, 1.2, 8); // 夏天開花、春天花苞、秋天凋零
          else if (se === 'spring') { blob(x, lx + 4, ly - 6, 3, 5, '#f7c6d6', rnd, 1.2, 8); wline(x, [[lx + 4, ly - 1], [lx + 4, ly - 4]], rnd, 1.6, '#6f9e5a'); }
          else blob(x, lx + 6, ly - 1, 4, 2, se === 'autumn' ? '#a8705a' : null, rnd, se === 'autumn' ? 1 : 0, 8); } }
      if (se === 'winter') { // 冬天：湖面整片結冰，幾道裂紋；釣魚竿下面留一個冰洞（冰上釣魚）
        x.strokeStyle = 'rgba(140,175,195,.75)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(pcx - prx * .6, pcy - pry * .2); x.lineTo(pcx - prx * .35, pcy); x.lineTo(pcx - prx * .1, pcy - pry * .15); x.moveTo(pcx - prx * .35, pcy); x.lineTo(pcx - prx * .3, pcy + pry * .35); x.moveTo(pcx + prx * .5, pcy + pry * .2); x.lineTo(pcx + prx * .65, pcy + pry * .45); x.stroke();
        x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 2; x.beginPath(); x.moveTo(pcx - prx * .2, pcy + pry * .45); x.lineTo(pcx + prx * .05, pcy + pry * .45); x.moveTo(pcx + prx * .3, pcy - pry * .5); x.lineTo(pcx + prx * .45, pcy - pry * .5); x.stroke();
        const hx = pcx + BW * .032 + 72, hy = gy(.52) + 2; x.beginPath(); x.ellipse(hx, hy, 17, 8, 0, 0, 7); x.fillStyle = '#7fbcd2'; x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke();
        x.beginPath(); x.ellipse(hx, hy - 2, 17, 6, 0, Math.PI, 0); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 2.5; x.stroke(); }
      wrect(x, pcx + prx * .1, pcy - 6, 70, 14, '#b08362', rnd);
      for (let k = 0; k < 10; k++) { const rx = pcx + (k < 5 ? -1 : 1) * (prx + 4 - (k % 5) * 6), ry = k < 5 ? pcy - pry * .62 + (k % 5) * 6 : pcy - pry * .3 + (k % 5) * 10; wline(x, [[rx, ry], [rx + (rnd() - .5) * 6, ry - 36]], rnd, 2, '#6f9e5a'); blob(x, rx, ry - 38, 3, 8, '#9a7356', rnd, 1, 8); }
      for (let k = 0; k < 18; k++) { const tx = rnd() * BW, ty = gy(.05 + rnd() * .9); if (Math.hypot((tx - pcx) / prx, (ty - pcy) / pry) > 1.15 && !(tx < pcx && Math.abs(ty - pcy) < 40)) tuft(tx, ty); }
    },
    desert() {
      for (let k = 0; k < 3; k++) { const cx = BW * (.15 + k * .33), ch = 50 + rnd() * 30; blob(x, cx, GT - ch / 2, 13, ch / 2, '#8cc084', rnd); blob(x, cx - 18, GT - ch * .6, 8, 14, '#8cc084', rnd); blob(x, cx + 18, GT - ch * .7, 8, 14, '#8cc084', rnd); }
      const lx = BW * .85; wline(x, [[lx, GT + 10], [lx, GT - 110], [lx - 40, GT - 110]], rnd, 4);
      const glow = x.createRadialGradient(lx - 40, GT - 90, 5, lx - 40, GT - 60, 110); glow.addColorStop(0, 'rgba(255,210,130,.55)'); glow.addColorStop(1, 'rgba(255,210,130,0)');
      x.fillStyle = glow; x.fillRect(lx - 160, GT - 110, 240, 220);
      blob(x, lx - 40, GT - 100, 16, 12, '#e8956b', rnd);
      for (let k = 0; k < 7; k++) blob(x, inX(), gy(.12 + rnd() * .8), 26 + rnd() * 18, 10 + rnd() * 6, pick(['#c9c3b8', '#d8d0c2', '#b9b2a6']), rnd);
      for (let k = 0; k < 40; k++) blob(x, inX(), gy(.05 + rnd() * .93), 1.8, 1.4, 'rgba(180,140,80,.4)', rnd, 0, 6);
    },
  };
  D[b.id]();
  c.glows = seasonDeco(x, b.id, BW, H, GT, gy, rng(i * 131 + 7)) || [];
  // 告示牌（紙卡＋紙膠帶）
  x.font = '20px Iansui, "PingFang TC", sans-serif'; const sw = Math.max(108, x.measureText(b.name).width + 32), sx = BW * .5, sy = Math.max(70, GT * .3);
  x.save(); x.translate(sx + sw / 2, sy + 22); x.rotate(-0.04);
  x.fillStyle = '#fffaf0'; x.shadowColor = 'rgba(0,0,0,.12)'; x.shadowBlur = 6; x.shadowOffsetY = 2; x.fillRect(-sw / 2, -20, sw, 40); x.shadowColor = 'transparent';
  x.fillStyle = '#4a3b32'; x.font = '20px Iansui, "PingFang TC", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b.name, 0, 1);
  x.restore();
  tape(x, sx + 6, sy + 6, 40, -0.6, ['#f4a7b9', '#9bb7e8', '#f3e27a', '#9ed39b', '#f2b880', '#c99be0'][i % 6]);
  x.fillStyle = x.createPattern(paper(), 'repeat'); x.fillRect(0, 0, BW, H);
  return c;
}

// 5.1 四季：在生態區背景上加季節裝飾（另用一組亂數，不影響原本的擺設）
function seasonDeco(x, id, BW, H, GT, gy, rnd) {
  const { fest } = seasonNow(), season = seOf(id), inX = (m = 70) => m + rnd() * (BW - 2 * m);
  if (season === 'spring') for (let k = 0; k < 26; k++) blob(x, inX(), gy(.05 + rnd() * .92), 3.2, 2.2, pick(['#f7c6d6', '#f4a7b9', '#fff3f6']), rnd, 0, 8); // 地上的櫻花瓣
  else if (season === 'autumn') for (let k = 0; k < 30; k++) blob(x, inX(), gy(.05 + rnd() * .92), 4, 2.6, pick(['#e8b04a', '#e8956b', '#d9a441', '#c9a27e']), rnd, 0, 8); // 落葉
  else if (season === 'winter' && !['river', 'pond'].includes(id)) for (let k = 0; k < 9; k++) blob(x, inX(), gy(.1 + rnd() * .85), 18 + rnd() * 20, 6 + rnd() * 5, 'rgba(251,253,255,.92)', rnd, 1.2); // 地面積雪
  // 節日裝飾：只掛在小屋（門口、屋簷）和花草原的柵欄上，其他區域就是一般冬天
  if (!fest) return [];
  const G = []; // 6.5.1 晚上會發亮的點 [x, y, 半徑]（萬聖節南瓜燈），buildBiome 存到 c.glows
  const bulbs = (pts, n) => { for (let k = 0; k < n; k++) { const t = k / (n - 1), seg = t * (pts.length - 1), a = Math.floor(Math.min(seg, pts.length - 2)), f = seg - a, px = pts[a][0] + (pts[a + 1][0] - pts[a][0]) * f, py = pts[a][1] + (pts[a + 1][1] - pts[a][1]) * f;
    blob(x, px, py + 4, 3.5, 4.5, ['#d9534f', '#f3d36b', '#9bb7e8', '#9ed39b'][k % 4], rnd, 1.1, 8); } };
  const pointAt = (pts, t) => { const seg = t * (pts.length - 1), a = Math.floor(Math.min(seg, pts.length - 2)), f = seg - a; return [pts[a][0] + (pts[a + 1][0] - pts[a][0]) * f, pts[a][1] + (pts[a + 1][1] - pts[a][1]) * f]; };
  const along = (pts, n, f) => { for (let i = 0; i < n; i++) f(...pointAt(pts, i / (n - 1)), i); };
  // 6.5.1 萬聖節：jack 南瓜燈（晚上會亮，記在 G）、pumpkin 一般南瓜、pumpkinPatch 一小片南瓜田（藤蔓＋幾顆南瓜，其中一些是南瓜燈）
  const jack = (px, py, z) => { art.draw(x, 'jackolantern', px, py, z); G.push([px, py + z * .05, z]); };
  const pumpkin = (px, py, z) => { blob(x, px, py, z * .5, z * .38, pick(['#f0a35e', '#e8956b', '#f3b46a']), rnd, 2, 14); for (const d of [-.22, .22]) wline(x, [[px + d * z, py - z * .34], [px + d * z * 1.4, py], [px + d * z, py + z * .34]], rnd, 1.4); wline(x, [[px, py - z * .36], [px + z * .08, py - z * .56]], rnd, 3, '#6f9e5a'); };
  const pumpkinPatch = (cx, cy, w, h, n, z) => { wline(x, [[cx - w / 2, cy], [cx - w / 4, cy - h * .3], [cx, cy + h * .1], [cx + w / 4, cy - h * .25], [cx + w / 2, cy]], rnd, 2.2, '#6f9e5a'); for (let k = 0; k < 5; k++) blob(x, cx - w / 2 + rnd() * w, cy - h * .2 + rnd() * h * .4, 7, 4.5, '#7fb06c', rnd, 1.2, 8);
    const pts = []; for (let k = 0; k < n; k++) pts.push([cx - w / 2 + (k + .5) / n * w + (rnd() - .5) * 10, cy - h / 2 + rnd() * h]); pts.sort((a, b) => a[1] - b[1]);
    pts.forEach(([px, py], k) => { const zz = z * (.75 + rnd() * .45); k % 3 === 1 ? jack(px, py - zz * .3, zz) : pumpkin(px, py - zz * .2, zz * .9); }); };
  const accAt = (aid, ax, ay, sc) => { x.save(); x.translate(ax, ay); x.scale(sc, sc); ACC[aid].draw(x); x.restore(); };
  const lantern = (lx, ly, s = 1) => { wline(x, [[lx, ly - 12 * s], [lx, ly - 6 * s]], rnd, 1.4); blob(x, lx, ly + 4 * s, 9 * s, 8 * s, '#e0544c', rnd, 1.4, 12); x.fillStyle = '#f3d36b'; x.fillRect(lx - 4 * s, ly - 5 * s, 8 * s, 2.5 * s); x.fillRect(lx - 4 * s, ly + 11 * s, 8 * s, 2.5 * s); wline(x, [[lx, ly + 13 * s], [lx, ly + 19 * s]], rnd, 1.4, '#e0544c'); };
  if (id === 'house') {
    const hx = BW * .12, hw = Math.min(200, BW * .32), hh = hw * .62, by = GT + 18, dx = hx + hw * .58, dw = hw * .22, dy = by - hh * .62, dh = hh * .62;
    if (fest === 'xmas') {
      bulbs([[hx - 16, by - hh + 2], [hx + hw / 2, by - hh - hw * .38 + 4], [hx + hw + 16, by - hh + 2]], 13); // 屋簷一串燈泡
      x.lineWidth = 5; x.strokeStyle = '#5d9a55'; x.beginPath(); x.arc(dx + dw / 2, dy + dh * .32, dw * .3, 0, 7); x.stroke(); // 門上花圈
      for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; blob(x, dx + dw / 2 + Math.cos(a) * dw * .3, dy + dh * .32 + Math.sin(a) * dw * .3, 2.2, 2.2, '#d9534f', rnd, 0, 6); }
      blob(x, dx + dw / 2, dy + dh * .32 + dw * .3, 4, 3, '#d9534f', rnd, 1, 8);
      const tx = BW * .9, ty = GT + 6; x.beginPath(); x.moveTo(tx, ty - 90); x.lineTo(tx - 30, ty - 10); x.lineTo(tx + 30, ty - 10); x.closePath(); x.fillStyle = '#5d9a55'; x.fill(); x.lineWidth = 2; x.strokeStyle = INK; x.stroke(); wrect(x, tx - 5, ty - 10, 10, 12, '#9a7356', rnd); blob(x, tx, ty - 92, 6, 6, '#f3d36b', rnd, 1.4, 8); for (const [ox, oy, c] of [[-10, -40, '#d9534f'], [10, -55, '#9bb7e8'], [-14, -22, '#f3d36b'], [14, -24, '#d9534f']]) blob(x, tx + ox, ty + oy, 4, 4, c, rnd, 1, 8);
    } else if (fest === 'ny') { // 新年：門兩邊春聯、門上橫批、門中間福字、屋簷下兩盞燈籠
      for (const sx of [dx - 9, dx + dw + 2]) { x.fillStyle = '#e0544c'; x.fillRect(sx, dy + 4, 7, dh * .85); x.lineWidth = 1; x.strokeStyle = INK; x.strokeRect(sx, dy + 4, 7, dh * .85); }
      x.fillStyle = '#e0544c'; x.fillRect(dx - 6, dy - 9, dw + 12, 7); x.strokeRect(dx - 6, dy - 9, dw + 12, 7);
      const fx = dx + dw / 2, fy = dy + dh * .4, r = Math.max(6, dw * .22); x.beginPath(); x.moveTo(fx, fy - r); x.lineTo(fx + r, fy); x.lineTo(fx, fy + r); x.lineTo(fx - r, fy); x.closePath(); x.fillStyle = '#e0544c'; x.fill(); x.stroke();
      x.fillStyle = '#3d2b22'; x.font = `bold ${Math.round(r * 1.1)}px serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('福', fx, fy + .5);
      lantern(hx + hw * .2, by - hh + 14); lantern(hx + hw * .85, by - hh + 14);
    } else { // 6.5 其他節日：小圖放在屋簷、門邊和門前地上（k = 小屋大小）
      const k = hw / 200, eave = [[hx - 16, by - hh + 2], [hx + hw / 2, by - hh - hw * .38 + 4], [hx + hw + 16, by - hh + 2]], sides = [dx - 14 * k, dx + dw + 14 * k];
      if (fest === 'valentine') { along(eave, 11, (px, py, i) => art.draw(x, i % 2 ? 'heart' : 'heartRed', px, py + 8, 15 * k + 6)); art.draw(x, 'heartRed', dx + dw / 2, dy + dh * .3, dw * .55); for (const sx of sides) art.draw(x, 'rose', sx, by - 12 * k, 26 * k + 6); }
      else if (fest === 'duanwu') { for (const t of [.18, .5, .82]) { const [px, py] = pointAt(eave, t); art.draw(x, 'sachet', px, py + 16 * k, 26 * k + 6); } for (const sx of sides) accAt('mugwort', sx, dy + dh * .3, .3 * k + .1); }
      else if (fest === 'zhongyuan') { const tx = hx - 4, tw = 54 * k + 10; wrect(x, tx - tw / 2, by - 22 * k - 4, tw, 6, '#b98a64', rnd); for (const sx of [tx - tw * .4, tx + tw * .4]) wline(x, [[sx, by - 22 * k + 2], [sx, by + 4]], rnd, 2.4); art.draw(x, 'offering', tx, by - 22 * k - 14 * k - 6, 34 * k + 8); for (const sx of sides) art.draw(x, 'lotuslamp', sx, by - 10 * k, 26 * k + 6); }
      else if (fest === 'midautumn') { for (const lx of [hx + hw * .2, hx + hw * .85]) { wline(x, [[lx, by - hh + 2], [lx, by - hh + 10]], rnd, 1.4); art.draw(x, 'rabbitlantern', lx, by - hh + 24 * k + 8, 34 * k + 8); } for (const [ox, oy] of [[-10, 0], [8, 0], [-1, -11]]) art.draw(x, 'pomelo', sides[1] + 10 * k + ox * k, by - 8 * k + oy * k, 22 * k + 6); }
      else if (fest === 'halloween') { for (const sx of sides) jack(sx, by - 10 * k, 28 * k + 6); pumpkinPatch(hx + hw + 30 * k, by + 4, 130 * k + 40, 26 * k + 10, 7, 26 * k + 8); for (const [ox, oy, z] of [[-14, 0, 26], [14, 0, 26], [0, -18, 22]]) jack(hx - 30 * k + ox * k, by - 4 * k + oy * k, z * k + 6); art.draw(x, 'ghost', hx - 20 * k, by - hh * .45, 32 * k + 8); }
    }
  }
  if (id === 'meadow') { // 花草原的柵欄：聖誕沿著上面那條橫木掛燈泡、新年每隔幾根柱子綁紅燈籠
    if (fest === 'xmas') { bulbs([[40, GT - 22], [BW - 40, GT - 22]], Math.max(6, Math.round(BW / 34))); for (let px = 40; px < BW - 40; px += 84) blob(x, px + 4, GT - 32, 6, 4, '#5d9a55', rnd, 1.1, 8); }
    else if (fest === 'ny') for (let px = 82; px < BW - 40; px += 126) lantern(px + 4, GT - 26, .9);
    else { const it = { valentine: ['heartRed', -30, 18], duanwu: ['sachet', -20, 22], zhongyuan: ['lotuslamp', -6, 22], midautumn: ['rabbitlantern', -18, 26], halloween: ['jackolantern', -34, 22] }[fest]; // 6.5 其他節日掛在柱子上
      if (it) for (let px = 82; px < BW - 40; px += 126) { if (fest === 'duanwu' || fest === 'midautumn') wline(x, [[px + 4, GT - 32], [px + 4, GT - 28]], rnd, 1.4); if (fest === 'halloween') jack(px + 4, GT + it[1], it[2]); else art.draw(x, it[0], px + 4, GT + it[1], it[2]); }
      if (fest === 'halloween') { pumpkinPatch(BW * .18, gy(.62), BW * .22, 30, 8, 30); pumpkinPatch(BW * .72, gy(.78), BW * .2, 28, 7, 30); } }
  }

  if (id === 'forest' && fest === 'halloween') { for (let k = 0; k < 5; k++) jack(BW * (.12 + k * .19) + (rnd() - .5) * 30, gy(.08 + rnd() * .12), 24 + rnd() * 8); pumpkinPatch(BW * .5, gy(.7), BW * .25, 26, 6, 28); } // 6.5.1 萬聖節林間小徑路邊也有南瓜燈
  return G;
}

// 5.1 四項屬性：肚子、心情、精神三條，愛心另外顯示
// 6.4.1 摸摸的樣子依動物種類：數值、次數都一樣，只換名稱和特效
const PET_STYLE = {
  fur: { n: '梳梳毛', fx: 'sparkle', say: ['好舒服～', '毛變得蓬蓬的！'] },
  shell: { n: '擦擦殼', fx: 'sparkle', say: ['亮晶晶～', '殼好乾淨！'] },
  water: { n: '潑潑水', fx: 'drop', say: ['好涼～', '再潑一下！'] },
  feather: { n: '順順羽毛', fx: 'feather', say: ['羽毛好整齊～', '輕飄飄的！'] },
  wing: { n: '碰碰翅膀', fx: 'sparkle', say: ['翅膀閃閃的～', '好輕喔！'] },
  scale: { n: '拍拍背', fx: 'heart', say: ['嘿嘿～', '好癢喔！'] },
  any: { n: '摸摸', fx: 'heart', say: ['好舒服～', '再摸一下！'] },
};
const PET_KIND = { cat: 'fur', dog: 'fur', rabbit: 'fur', deer: 'fur', bear: 'fur', polarbear: 'fur', zebra: 'fur', giraffe: 'fur', antelope: 'fur',
  turtle: 'shell', beetle: 'shell', salmon: 'water', tilapia: 'water', cod: 'water', seal: 'water', hippo: 'water',
  penguin: 'feather', dragonfly: 'wing', gecko: 'scale', newt: 'scale', frog: 'scale', snake: 'scale' };
export const petStyle = c => PET_STYLE[PET_KIND[c.base]] || PET_STYLE.any;
// 6.3 數值的實際效果，寫在小卡上
export function effLine(c, fl = curFull(c)) {
  const on = [fl >= 70 && '吃飽飽：禮物多送一份材料', curMood(c) >= 80 && '心情很好：親密度加得更多', curEnergy(c) >= 70 && '精神很好：更常跳來跳去'].filter(Boolean);
  return h('div', { class: 'muted small eff' }, on.length ? on.join('\n') : '肚子、心情、精神高的時候，會有小好處喔');
}
export function statBars(c, fl = curFull(c)) {
  const bar = (n, v) => h('div', { class: 'small' }, n + ' ', h('span', { class: 'bar' }, h('i', { style: `width:${Math.round(v)}%` })));
  return [bar('肚子', fl), bar('心情', curMood(c)), bar('精神', curEnergy(c))];
}
export function renameBiome(i, after) {
  const b = BIOMES[i], inp = h('input', { class: 'input', maxlength: 8, value: b.name, placeholder: b.def });
  const done = v => { S.meta.bnames ||= {}; if (v && v !== b.def) { S.meta.bnames[b.id] = v; award('bname'); } else delete S.meta.bnames[b.id]; applyBiomeNames(); saveMeta(); s.close(); toast(`這裡現在叫「${b.name}」`); after?.(); };
  const s = sheet(h('div', {}, h('h3', {}, '幫這一區取名字'), h('p', { class: 'muted small' }, `原本叫「${b.def}」，最多 8 個字。`), inp,
    h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => done('') }, '改回原名'), h('button', { class: 'btn primary', onclick: () => done(inp.value.trim()) }, '就叫這個'))));
  setTimeout(() => inp.focus(), 50);
}
export function mount(view) {
  ensureReq();
  const wrap = h('div', { class: 'farm' }), cv = h('canvas', { class: 'farm-cv' });
  const ICON = { snow: 'snowflake', taiga: 'pine', house: 'house', meadow: 'flower', forest: 'tree', swamp: 'reedicon', river: 'river', pond: 'lotus', savanna: 'acacia', desert: 'cactus' }, ICONS = BIOMES.map(b => ICON[b.id] || 'flower'), NB = BIOMES.length, FI = BIOMES.findIndex(b => b.id === 'forest');
  const curB = () => Math.max(0, Math.min(NB - 1, Math.floor((cam + W / 2) / BW)));
  const goB = i => { i = Math.max(0, Math.min(NB - 1, i)); if (!bOpenIdx(i)) lockToast(i); flyTo(i * BW + BW / 2 - W / 2); };
  const lockToast = i => { if (BIOMES[i].id === 'swamp') (S.meta.gf ||= {}).lockSeen = 1; ltoast(i); };
  const ltoast = i => toast(`「${BIOMES[i].name}」還是新地圖，${bHint(BIOMES[i].id)}`);
  // 鏡頭只能在打開的生態區裡移動，邊緣可以稍微看到下一張新地圖
  function clampCam(v) { const [lo, hi] = bRange(), pk = Math.min(W * .3, 130); return Math.max(lo * BW - (lo > 0 ? pk : 0), Math.min(v, (hi + 1) * BW - W + (hi < NB - 1 ? pk : 0))); }
  // 上方導覽：◀ 目前區域 ▶，點中間打開地圖選單（區域再多也不會擠在一起）
  const hereIco = h('span', { class: 'nav-ico' }), hereName = h('span', {});
  const here = h('button', { class: 'nav-here', title: '打開地圖', onclick: openMap }, hereIco, hereName, h('span', { class: 'nav-map' }, '▾'));
  const prev = h('button', { class: 'nav-arrow', title: '往左', onclick: () => goB(curB() - 1) }, '‹'), next = h('button', { class: 'nav-arrow', title: '往右', onclick: () => goB(curB() + 1) }, '›');
  function openMap() {
    const ci = curB();
    const s = sheet(h('div', {}, h('h3', {}, '農場地圖'), h('p', { class: 'muted small' }, '越往右越溫暖，點一下就能過去。'),
      h('div', { class: 'map-grid' }, ...BIOMES.map((b, i) => bOpenIdx(i) ? h('button', { class: 'map-cell' + (i === ci ? ' on' : '') + (biomeReady(b.id) ? ' alert' : ''), onclick: () => { s.close(); goB(i); } },
        art.el(ICONS[i], 30), h('span', {}, b.name)) : h('button', { class: 'map-cell locked', onclick: () => lockToast(i) }, art.el('lock', 30), h('span', {}, '新地圖', h('small', { class: 'muted' }, `再畫 ${Math.max(1, bNeed(b.id))} 隻動物`))))),
      h('button', { class: 'btn wide', onclick: () => { s.close(); renameBiome(ci, () => { bgs = []; }); } }, `幫「${BIOMES[ci].name}」改名`)));
  }
  const stars = h('span', { class: 'stars' });
  // 拍貼機入口（相機選單、玩耍選單）：沒買時顯示鎖頭，點了先問要不要免費試用（共 2 次）
  const boothLocked = () => !S.meta.booth;
  const boothLabel = () => boothLocked() ? ib('lock', '拍貼機') : ib('booth', '拍貼機');
  function enterBooth(opts) {
    if (S.meta.booth) return openBooth(opts);
    const left = 2 - (S.meta.boothTrial || 0);
    if (left <= 0) return boothInfo();
    const s = sheet(h('div', {}, h('h3', {}, '拍貼機（還沒解鎖）'), h('p', {}, `挑幾隻動物一起拍拍貼照！可以先試拍 ${left} 次，喜歡再到雜貨攤買一台（30★）。`),
      h('div', { class: 'row' }, h('button', { class: 'btn grow', onclick: () => { s.close(); go('bag'); } }, '去雜貨攤'),
        h('button', { class: 'btn primary grow', onclick: () => { s.close(); openBooth(opts); } }, `要試試看嗎！（還剩 ${left} 次）`))));
  }
  function boothInfo() {
    const s = sheet(h('div', {}, h('h3', {}, '拍貼機'), h('p', {}, '試拍次數用完了。拍貼機（30★）和相紙在「背包 → 雜貨攤 → 特別道具」。'),
      h('button', { class: 'btn primary wide', onclick: () => { s.close(); go('bag'); } }, '去雜貨攤')));
  }
  const decoBtn = h('button', { class: 'btn deco-btn', onclick: () => decoStart(), title: '布置農場' }, art.el('dc_pot', 24), h('span', {}, '布置'));
  const top = h('div', { class: 'farm-top' }, h('div', { class: 'nav' }, prev, here, next), h('div', { class: 'farm-right' }, stars, h('button', { class: 'btn round', onclick: camMenu, title: '拍照' }, art.el('camera', 28))));
  const resting = h('div', { class: 'resting' }), dtray = h('div', { class: 'decor-tray hidden' });
  wrap.append(cv, top, resting, decoBtn, dtray); view.append(wrap);
  const x = cv.getContext('2d');
  let W, H, GT, GB, BW, dpr, bgs = [], cam = lastCam, alive = true, runtime = [], parts = [], toys = [], flyT = null, vel = 0;
  // 5.5 遊戲開著過了換季或節日的那一天（例如 12/26 → 12/27 聖誕換新年），每分鐘看一次，換了就重畫背景
  const seKey = () => { const q = seasonNow(); return q.season + (q.fest || ''); }; let seNow = seKey(), seT = 0;

  function resize() {
    W = wrap.clientWidth; H = wrap.clientHeight; dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = W * dpr; cv.height = H * dpr;
    GT = Math.round(H * .42); GB = H - 14; BW = Math.max(Math.round(W * 1.5), 560);
    bgs = [];
    cam = clampCam(cam);
  }
  resize();
  fontReady(BIOMES.map(b => b.name).join('') + '新地圖再畫隻0123456789', '20px Iansui').then(() => { bgs = []; });
  // 6.0.6：第一次打開、網路慢的時候字體可能晚好幾秒才到，到了就把畫在背景上的地名重畫一次（不用重新整理）
  const onFont = () => { if (!alive) return document.fonts?.removeEventListener?.('loadingdone', onFont); bgs = []; };
  document.fonts?.addEventListener?.('loadingdone', onFont);
  if (lastCam == null) cam = BIOMES.findIndex(b => b.id === 'house') * BW + BW / 2 - W / 2;
  const ro = new ResizeObserver(() => { const ow = W, oh = H; resize(); if (ow !== W || oh !== H) placeAll(); }); ro.observe(wrap);

  const now0 = Date.now();
  const missYou = S.meta.lastOpen && now0 - S.meta.lastOpen > 2 * 864e5;
  S.meta.lastOpen = now0; saveMeta();
  if (missYou) setTimeout(() => toast('好久不見！大家都好想你'), 400);

  function biomeIdx(c) { return Math.max(0, BIOMES.findIndex(b => b.id === c.habitat)); }
  function placeAll() {
    const old = new Map(runtime.map(r => [r.c.id, r]));
    runtime = []; let restCount = 0;
    for (let i = 0; i < NB; i++) {
      let list = visible().filter(c => biomeIdx(c) === i);
      if (list.length > PER_BIOME) {
        const keep = list.filter(c => c.id === focusId || old.has(c.id)).slice(0, PER_BIOME);
        const rest = list.filter(c => !keep.includes(c)).sort(() => Math.random() - .5);
        restCount += list.length - PER_BIOME;
        list = keep.concat(rest).slice(0, PER_BIOME);
      }
      for (const c of list) {
        const o = old.get(c.id);
        const r = o && biomeIdx(o.c) === i ? o : { c, x: 0, y: 0, fresh: 1, state: 'idle', timer: Math.random() * 2, face: Math.random() < .5 ? -1 : 1, t: Math.random() * 9, act: null, happy: 0 };
        if (r.fresh) { r.fresh = 0; [r.x, r.y] = spot(r); }
        r.x = Math.min(Math.max(r.x, i * BW + 40), (i + 1) * BW - 40); r.y = Math.min(Math.max(r.y, GT + 30), GB);
        runtime.push(r);
      }
    }
    resting.textContent = restCount ? `還有 ${restCount} 位朋友在小屋裡休息` : '';
  }
  placeAll();
  if (focusId) { const r = runtime.find(r => r.c.id === focusId); if (r) cam = r.x - W / 2; focusId = null; }
  if (focusB >= 0) { cam = focusB * BW + BW / 2 - W / 2; focusB = -1; }
  cam = clampCam(cam);

  const hour = () => { try { if (IS_BETA && localStorage.getItem(FAKE_NIGHT)) return 22; } catch { } return new Date().getHours(); }; // 6.5.1 測試版可以假裝現在是晚上
  const night = () => hour() < 6; // 動物睡覺時間：半夜 12 點到早上 6 點（Victor 3.9）
  const speed = r => ({ walk: 34, hop: 46, crawl: 11, dash: 120, float: 26, swim: 30, slither: 22 }[r.c.move] || 30) * (r.boostT > 0 ? 3 : 1) * (r.c.traits?.includes('活潑') ? 1.35 : r.c.traits?.includes('慢條斯理') ? .7 : 1);

  function isSwim(r) { return r.c.move === 'swim' && (r.c.habitat === 'pond' || r.c.habitat === 'river'); }
  function spot(r) {
    const i = biomeIdx(r.c), river = r.c.habitat === 'river';
    if (isSwim(r) && river) { const y = GT + 34 + Math.random() * (GB - GT - 40), [cx, hw] = riverAt(y); return [i * BW + cx + (Math.random() - .5) * hw * 1.3, y]; }
    if (isSwim(r)) { const a = Math.random() * 6.28, q = Math.sqrt(Math.random()); return [i * BW + BW * .5 + Math.cos(a) * BW * .22 * q, GT + (H - GT) * .52 + Math.sin(a) * (H - GT) * .17 * q]; }
    let px = 40 + Math.random() * (BW - 80); const py = GT + 30 + Math.random() * (GB - GT - 30);
    if (river) { const [cx, hw] = riverAt(py); if (Math.abs(px - cx) < hw + 34) px = px < cx ? Math.max(30, cx - hw - 40 - Math.random() * 40) : Math.min(BW - 30, cx + hw + 40 + Math.random() * 40); }
    return [i * BW + px, py];
  }
  function riverAt(y) { return riverBand(BW, (y - GT) / (H - GT)); }
  function pickNext(r) {
    if (r.boostT > 0) { r.state = 'walk'; [r.tx, r.ty] = spot(r); return; }
    const i = biomeIdx(r.c), sleepy = r.c.traits?.includes('愛睡覺');
    if (night() && Math.random() < .8) {
      // 6.4 好朋友晚上會走過去靠在一起睡
      const p = !r.slept && runtime.find(o => o !== r && o.c.habitat === r.c.habitat && isPal(r.c, o.c) && Math.hypot(o.x - r.x, o.y - r.y) > 60);
      if (p) { r.slept = 1; r.state = 'walk'; r.tx = p.x + (p.x > r.x ? -50 : 50); r.ty = p.y; r.after = 'sleep'; return; }
      r.state = 'sleep'; r.timer = 8 + Math.random() * 10; return;
    }
    if ((S.meta.decor || []).some(d => d.b === r.c.habitat) && !daily(r.c).decor) { daily(r.c).decor = 1; addMood(r.c, 6); saveC(r.c); } // 5.1 住的地方有布置，一天加一次心情
    if (curEnergy(r.c) < 62 && Math.random() < .25) { r.state = 'sleep'; r.timer = 7 + Math.random() * 6; r.doze = 1; addEnergy(r.c, 6); saveC(r.c); return; } // 5.1 累了白天打個盹，睡一下補精神
    // 6.4 同一區的動物偶爾會跑去找別人玩；已經是好朋友的更常互相找（原本要親密度 3 級以上才會）
    const mr = Math.random();
    if (mr < .22) {
      const cands = runtime.filter(o => o !== r && o.c.habitat === r.c.habitat && o.state !== 'sleep' && !o.meet && Math.hypot(o.x - r.x, o.y - r.y) < BW * .6);
      const f = cands.find(o => isPal(r.c, o.c)) || (mr < .09 ? cands[0] : null);
      if (f) { r.meet = f; r.state = 'walk'; r.tx = f.x + (f.x > r.x ? -46 : 46); r.ty = f.y; return; }
    }
    const q = Math.random();
    if (q < (sleepy ? .35 : .5)) {
      r.state = 'walk';
      [r.tx, r.ty] = spot(r);
    } else if (q < (curEnergy(r.c) >= 70 ? .85 : .72)) { const a = pick(BASES[r.c.base]?.acts || BASES.blank.acts); r.state = 'act'; r.act = a; r.timer = 2.2; }
    else { r.state = 'rest'; r.timer = (sleepy ? 4 : 2) + Math.random() * 3; }
  }
  function update(r, dt) {
    r.t += dt; r.happy = Math.max(0, r.happy - dt);
    for (const k of ['boostT', 'glowT', 'dizzyT']) if (r[k] > 0) r[k] -= dt;
    if (r.state === 'walk' || r.state === 'chase') {
      const dx = r.tx - r.x, dy = r.ty - r.y, dist = Math.hypot(dx, dy);
      let sp = speed(r); if (r.c.move === 'dash') sp *= (r.t % 1.2) < .45 ? 1 : 0;
      if (r.state === 'chase') sp = Math.max(sp, 60);
      if (dist < 4) {
        if (r.state === 'chase') { const ty = toys.find(t => t.r === r); toys = toys.filter(t => t.r !== r); if (ty) { r.state = 'act'; r.act = ['jump', '好好玩！', ty.e]; r.timer = r.actDur = 1.6; addAff(r.c, 2); burst(r, 'heartYellow'); blip(880); return; } }
        if (r.after === 'sleep') { r.after = null; r.state = 'sleep'; r.timer = 10 + Math.random() * 10; return; } // 6.4 走到好朋友旁邊睡
        if (Array.isArray(r.after)) { r.state = 'act'; r.act = r.after; r.after = null; r.timer = r.actDur = 2; return; }
        if (r.meet) { const f = r.meet; r.meet = null; if (f.state !== 'sleep') {
          const was = isPal(r.c, f.c), nowPal = addBond(r.c, f.c);
          if (was) { // 6.4 好朋友：一起跑一段，到了再一起跳
            const [tx, ty] = spot(r); r.state = 'walk'; r.tx = tx; r.ty = ty; r.boostT = 2; r.after = ['jump', '追到你了！', 'heartRed'];
            f.state = 'walk'; f.tx = tx + 44; f.ty = ty; f.boostT = 2; f.after = ['jump', '好好玩！', 'heartRed'];
            burst(r, 'heartRed', 2); blip(990, .12); note(r, pick(['追我呀～', '一起跑！', '好朋友！'])); return;
          }
          for (const o of [r, f]) { o.state = 'act'; o.act = ['jump', nowPal ? '好朋友！' : '一起玩！', 'heartRed']; o.timer = o.actDur = 2.4; burst(o, 'heartRed', 3); }
          blip(990, .12); note(r, `${r.c.name} 和 ${f.c.name} 玩在一起`);
          for (const [a, b] of [[r, f], [f, r]]) { const dl = daily(a.c); if (!(dl.played || []).includes(b.c.id)) { dl.played = [...(dl.played || []), b.c.id]; diary(a.c, `和${b.c.name}一起玩了好久`); saveC(a.c); } }
          return; } }
        r.state = 'idle'; r.timer = .8 + Math.random() * 2; return;
      }
      if (Math.abs(dx) > 2) r.face = dx > 0 ? 1 : -1;
      const st = Math.min(dist, sp * dt); r.x += dx / dist * st; r.y += dy / dist * st;
    } else { r.timer -= dt; if (r.timer <= 0) { const nx = r.chain?.shift(); if (nx && r.state === 'act') { r.act = nx; r.timer = r.actDur = nx[3]; if (nx[4]) burst(r, nx[4], 6); return; } r.chain = null; r.act = null; if (r.state === 'sleep' && night() && !r.doze) r.timer = 6; else if (r.state === 'sleep') { r.doze = 0; pickNext(r); } else pickNext(r); } }
  }
  function scaleAt(r) {
    const age = (Date.now() - (r.c.arrivedAt || Date.now())) / 864e5;
    return Math.min(H * .3, W * .42) / 512 * (.78 + .32 * (r.y - GT) / (GB - GT)) * (age > 30 ? 1.12 : age > 7 ? 1.06 : 1);
  }
  // 彩虹色：先把整隻動物畫到暫存畫布，再蓋一層會流動的彩虹漸層（只蓋在動物身上）
  let rbc = null;
  function rainbowOf(c, s, ldx, ldy, T, stone) { // stone：石化，改蓋一層石頭灰
    if (!rbc) { rbc = document.createElement('canvas'); rbc.width = rbc.height = 512; }
    const t = rbc.getContext('2d'); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, 512, 512);
    drawCreature(t, c, s, ldx, ldy);
    const g = t.createLinearGradient(s.ox, 0, s.ox + s.w, 0), o = (T * .5) % 1;
    for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `hsla(${((i / 6 + o) * 360) % 360},90%,62%,.55)`);
    t.globalCompositeOperation = 'source-atop'; t.fillStyle = stone ? 'rgba(158,153,146,.85)' : g; t.fillRect(0, 0, 512, 512); t.globalCompositeOperation = 'source-over';
    return rbc;
  }
  function drawR(r) {
    const d = S.drawings.get(r.c.drawingId); if (!d) return;
    const s = spriteOf(d), k = scaleAt(r), sx = r.x - cam, sy = r.y;
    if (sx < -200 || sx > W + 200) return;
    const moving = (r.state === 'walk' || r.state === 'chase') && !(r.c.move === 'dash' && (r.t % 1.2) >= .45);
    let yo = 0, rot = 0, scx = 1, scy = 1, ldx = 0, ldy = 0, alpha = 1, spinC = 0, rainbow = false, stone = false;
    const T = r.t;
    if (moving) {
      if (r.c.move === 'hop') yo = -Math.abs(Math.sin(T * 6)) * 45;
      else if (r.c.move === 'float') yo = -20 - Math.sin(T * 2) * 14;
      else if (r.c.move === 'swim') { yo = Math.sin(T * 3) * 4; rot = Math.sin(T * 5) * .06; }
      else if (r.c.move === 'slither') { rot = Math.sin(T * 5) * .05; scx = 1 + Math.sin(T * 10) * .05; scy = 1 - Math.sin(T * 10) * .04; } // 5.4.4 蜿蜒：身體左右扭、一伸一縮，貼地不跳
      else { yo = -Math.abs(Math.sin(T * 9)) * (r.c.move === 'crawl' ? 3 : 9); rot = Math.sin(T * 9) * .03; }
      ldx = Math.sin(T * (r.c.move === 'crawl' ? 4 : r.c.move === 'slither' ? 10 : 12)) * 7; ldy = r.c.move === 'slither' ? 0 : Math.abs(Math.cos(T * 12)) * -3;
    } else if (r.state === 'act' && r.act) {
      const p = 1 - r.timer / (r.actDur || 2.2), kind = r.act[0];
      if (kind === 'jump') yo = -Math.abs(Math.sin(p * Math.PI * 2)) * 60;
      if (kind === 'dance') { rot = Math.sin(T * 8) * .14; yo = -Math.abs(Math.sin(T * 8)) * 25; ldx = Math.sin(T * 16) * 10; }
      if (kind === 'wiggle') { rot = Math.sin(T * 14) * .07; ldx = Math.sin(T * 16) * 10; }
      if (kind === 'stretch') { scx = 1 + Math.sin(p * Math.PI) * .12; scy = 1 - Math.sin(p * Math.PI) * .08; }
      if (kind === 'shrink') { scy = 1 - Math.sin(p * Math.PI) * .1; }
      if (kind === 'stand') { scy = 1 + Math.sin(p * Math.PI) * .08; }
      if (kind === 'spin') { scx = Math.cos(p * Math.PI * 4); }
      const bell = Math.sin(Math.min(1, p * 1.25) * Math.PI); // 前段慢慢變化、最後回復
      if (kind === 'sneeze') { if (p < .55) { scy = 1 + p * .14; rot = -p * .12; } else { const q = (p - .55) / .45; rot = .12 * Math.sin(q * Math.PI) * (1 - q); scx = 1 + .12 * (1 - q); scy = 1 - .1 * (1 - q); } }
      if (kind === 'grow') { scx = scy = 1 + bell * .4; }
      if (kind === 'tiny') { scx = scy = 1 - bell * .45; }
      if (kind === 'blush') { scy = 1 - Math.sin(p * Math.PI) * .06; rot = Math.sin(T * 5) * .04; }
      if (kind === 'twirl') { spinC = p * Math.PI * 2 * r.face; yo = -Math.sin(p * Math.PI) * 20; }
      if (kind === 'hop') yo = -Math.abs(Math.sin(p * Math.PI * 3)) * 140;
      if (kind === 'vanish') alpha = 1 - bell * .92;
      if (kind === 'rainbow') { rainbow = true; rot = Math.sin(T * 6) * .05; }
      if (kind === 'freeze') ldx = Math.sin(T * 40) * 2;
      if (kind === 'stone') stone = true;
      if (kind === 'flat') { const q = Math.min(1, p * 6, (1 - p) * 6); scy = 1 - q * .45; scx = 1 + q * .15; }
      if (kind === 'sing') { rot = Math.sin(T * 3) * .08; scy = 1 + Math.sin(T * 6) * .04; }
      if (kind === 'burp') { const q = Math.min(1, p * 4); scx = 1 + Math.sin(q * Math.PI) * .14; scy = 1 - Math.sin(q * Math.PI) * .1; }
      if (kind === 'fire') { rot = -.06 + Math.sin(T * 30) * .015; scx = 1 + Math.sin(p * Math.PI) * .05; }
      if (kind === 'float') { yo = -bell * 110 - Math.sin(T * 2.5) * 10 * bell; rot = Math.sin(T * 1.6) * .08 * bell; }
    } else if (r.state === 'sleep') { scy = .94 + Math.sin(T * 1.5) * .015; scx = 1.03; }
    else { scy = 1 + Math.sin(T * 2.2) * .012; if (r.c.move === 'float') yo = -20 - Math.sin(T * 2) * 14; }
    if (r.dizzyT > 0) rot += Math.sin(T * 6) * .2;
    // 影子
    x.fillStyle = isSwim(r) ? 'rgba(255,255,255,.35)' : 'rgba(74,59,50,.13)'; x.beginPath(); x.ellipse(sx, sy, s.w * k * .38, 6 + s.w * k * .04, 0, 0, 7); x.fill();
    x.save(); x.globalAlpha = alpha; x.translate(sx, sy + yo * k);
    if (spinC) { const cy = s.h * k * scy / 2; x.translate(0, -cy); x.rotate(spinC); x.translate(0, cy); }
    x.rotate(rot); x.scale(r.face * k * scx, k * scy); x.translate(-s.ax, -s.ay);
    if (rainbow || stone) x.drawImage(rainbowOf(r.c, s, ldx, ldy, T, stone), 0, 0); else drawCreature(x, r.c, s, ldx, ldy);
    x.restore();
    const topY = sy + yo * k - s.h * k * scy;
    r.box = [sx - s.w * k / 2, topY, sx + s.w * k / 2, sy];
    x.textAlign = 'center';
    if (r.state === 'sleep') { const f = (T * .7) % 1; x.globalAlpha = 1 - f; art.draw(x, 'zz', sx + 22 + Math.sin(T * 2) * 4, topY - f * 26, 26); x.globalAlpha = 1; }
    else if (r.state === 'act' && r.act) { bubble(sx, topY - 8, r.act[1], r.act[2]); }
    if (r.dizzyT > 0) art.draw(x, 'dizzy', sx + Math.cos(T * 4) * 18, topY + 2 + Math.sin(T * 4) * 4, 24);
    if (r.boostT > 0 && r.runHat) art.draw(x, r.runHat, sx, topY + 4, r.runHat === 'strawhat' ? 40 : 26);
    if (r.fx === 'dance' && r.state === 'act' && Math.random() < dtNow * 2) burst(r, 'note', 1);
    if (r.fx === 'onsen' && r.state === 'act' && Math.random() < dtNow * 4) burst(r, 'steam', 1);
    if (r.state === 'act' && r.act) {
      const kd = r.act[0], fr = Math.random() < dtNow * 3;
      if (kd === 'sing' && fr) burst(r, 'note', 1);
      if (kd === 'burp' && Math.random() < dtNow * 5) parts.push({ x: r.x + r.face * s.w * k * .3, y: topY + s.h * k * scy * .3, vy: -40 - Math.random() * 30, vx: (Math.random() - .5) * 20, life: 1.6, e: 'bubble' });
      if (kd === 'fire' && Math.random() < dtNow * 9) parts.push({ x: r.x + r.face * s.w * k * .5, y: topY + s.h * k * scy * .35, vy: -10 - Math.random() * 15, vx: r.face * (70 + Math.random() * 50), life: .7, e: 'flame' });
      if (kd === 'freeze' && Math.random() < dtNow * 8) burst(r, 'drop', 1);
      if (kd === 'blush') art.draw(x, 'blush', sx + r.face * s.w * k * .12, topY + s.h * k * scy * .3, 40);
      if (kd === 'sneeze' && r.timer < r.actDur * .45 && !r.sneezed) { r.sneezed = 1; burst(r, 'drop', 5); blip(700, .15); }
    }
    if (r.pops?.length) { x.save(); x.font = 'bold 15px Iansui, sans-serif'; x.textAlign = 'center'; r.pops = r.pops.filter(p => (p.t -= dtNow) > 0); r.pops.forEach((p, j) => { x.globalAlpha = Math.min(1, p.t * 1.5); x.lineWidth = 3; x.strokeStyle = '#fffaf0'; const py = topY - 62 - (1.6 - p.t) * 22 - j * 18, px = sx; x.strokeText(p.text, px, py); x.fillStyle = '#c0613f'; x.fillText(p.text, px, py); }); x.restore(); }
    if (r.noteT > 0) { r.noteT -= dtNow; x.globalAlpha = Math.min(1, r.noteT * 2); bubble(sx, topY - 44 - (3.2 - r.noteT) * 6, r.note); x.globalAlpha = 1; }
    // 還沒收過第一份禮物（新手）時，睡著也會冒出禮物，晚上開始玩不會卡住
    if (!daily(r.c).gift && reqOf(r.c.id)) art.draw(x, 'letter', sx, topY - 30 + Math.sin(T * 2.4) * 2, 24); // 6.2 有小委託：頭上一封小信
    if (daily(r.c).gift && (r.state !== 'sleep' || !S.meta.badges.includes('gift'))) { const gy = topY - 24 + Math.sin(T * 3) * 3; art.draw(x, 'gift', sx, gy - 10, 30); r.gift = [sx - 18, gy - 30, sx + 18, gy + 6]; } else r.gift = null;
  }
  const BUSH_X = [.22, .52, .8], bushPos = j => [FI * BW + BW * BUSH_X[j], GT + (GB - GT) * (j === 1 ? .32 : .62)];
  // 池塘碼頭：釣魚點
  const PI_ = BIOMES.findIndex(b => b.id === 'pond'); let fishHit = null;
  function drawFishing(T) {
    const wx = PI_ * BW + BW * .5 + BW * .032 + 62, wy = GT + (H - GT) * .52 - 4, sx = wx - cam; fishHit = null;
    if (sx < -60 || sx > W + 60) return;
    const on = fishReady(); art.draw(x, 'rod', sx, wy - 22, 34);
    if (on) { art.draw(x, 'alert', sx + 14, wy - 52 + Math.sin(T * 4) * 3, 20); art.draw(x, 'sparkle', sx - 16, wy - 40 + Math.sin(T * 5) * 2, 12); }
    fishHit = [sx - 30, wy - 64, sx + 30, wy + 6];
  }
  // 河邊淘金點（河道左岸）
  const RI_ = BIOMES.findIndex(b => b.id === 'river'); let goldHit = null;
  function drawGold(T) {
    const yf = .78, [cx, hw] = riverBand(BW, yf), wx = RI_ * BW + cx - hw - 26, wy = GT + (H - GT) * yf, sx = wx - cam; goldHit = null;
    if (sx < -60 || sx > W + 60) return;
    art.draw(x, 'goldpan', sx, wy - 8, 48);
    if (goldReady()) { art.draw(x, 'alert', sx + 16, wy - 44 + Math.sin(T * 4) * 3, 20); art.draw(x, 'sparkle', sx - 20, wy - 30 + Math.sin(T * 5) * 2, 12); }
    goldHit = [sx - 30, wy - 50, sx + 30, wy + 12];
  }
  // 敲石頭：河川右岸一堆、暖沙石園一堆（沙石園出稀有礦物）
  const DI_ = BIOMES.findIndex(b => b.id === 'desert'); let rockHits = [];
  const rockPos = b => { if (b === 'river') { const yf = .44, [cx, hw] = riverBand(BW, yf); return [RI_ * BW + cx + hw + 44, GT + (H - GT) * yf]; } return [DI_ * BW + BW * .8, GT + (H - GT) * .74]; };
  function drawRocks(T) {
    rockHits = [];
    for (const b of ['river', 'desert']) {
      const [wx, wy] = rockPos(b), sx = wx - cam; if (sx < -60 || sx > W + 60) continue;
      art.draw(x, 'rockpile', sx, wy - 10, 50);
      if (rockReady(b)) { art.draw(x, 'alert', sx + 18, wy - 48 + Math.sin(T * 4) * 3, 20); art.draw(x, 'sparkle', sx - 20, wy - 30 + Math.sin(T * 5) * 2, 12); }
      rockHits.push([b, sx - 30, wy - 44, sx + 30, wy + 12]);
    }
  }
  // 抓螢火蟲：霧霧沼澤，晚上才有螢光和驚嘆號
  const SW_ = BIOMES.findIndex(b => b.id === 'swamp'); let flyHit = null;
  const flyPos = () => [SW_ * BW + BW * .28, GT + (H - GT) * .7];
  function drawFlyNet(T) {
    const [wx, wy] = flyPos(), sx = wx - cam; flyHit = null; if (sx < -60 || sx > W + 60) return;
    const on = fireflyOn(); x.globalAlpha = on ? 1 : .6; art.draw(x, 'net', sx, wy - 10, 40); x.globalAlpha = 1;
    if (on) { for (let k = 0; k < 4; k++) { const a = T * .8 + k * 1.7, gx = sx + Math.cos(a) * 26, gy = wy - 34 + Math.sin(a * 1.3) * 12; if (Math.sin(T * 2.4 + k * 2) > -.1) { x.fillStyle = 'rgba(220,255,140,.9)'; x.beginPath(); x.arc(gx, gy, 2.5, 0, 7); x.fill(); x.fillStyle = 'rgba(220,255,140,.25)'; x.beginPath(); x.arc(gx, gy, 8, 0, 7); x.fill(); } }
      art.draw(x, 'alert', sx + 16, wy - 50 + Math.sin(T * 4) * 3, 20); }
    flyHit = [sx - 28, wy - 40, sx + 28, wy + 10];
  }
  let bushHit = [];
  function drawBushes(T) {
    bushHit = [];
    for (let j = 0; j < BUSHES; j++) {
      const [bx, by] = bushPos(j), sx = bx - cam; if (sx < -80 || sx > W + 80) continue;
      const on = ready(j), sh = on ? Math.sin(T * 18 + j) * 3 * (Math.sin(T * 2 + j * 2) > .2 ? 1 : 0) : 0, rnd = rng(j + 5);
      const bc = BUSH[seOf('forest')]; // 打獵草叢跟著林間小徑換季：春天嫩綠、秋天黃、冬天枯枝
      if (bc) { blob(x, sx - 26 + sh, by - 22, 30, 24, bc[0], rnd); blob(x, sx + 24 - sh, by - 20, 28, 22, bc[1], rnd); blob(x, sx + sh, by - 36, 32, 26, bc[2], rnd);
        if (seOf('forest') === 'spring') for (const [dx, dy] of [[-18, -40], [6, -52], [22, -30]]) { x.fillStyle = '#fffdf0'; x.beginPath(); x.arc(sx + dx + sh, by + dy, 3, 0, 7); x.fill(); } }
      else { x.save(); x.translate(sh, 0); bareTwigs(x, sx - 14, by - 4, 34, rng(j + 9)); bareTwigs(x, sx + 16, by - 4, 30, rng(j + 19)); x.restore(); blob(x, sx, by - 4, 34, 6, '#fbfdff', rnd, 1.4); }
      if (on) art.draw(x, 'alert', sx, by - 76 + Math.sin(T * 4) * 3, 30);
      bushHit.push([j, sx - 55, by - 70, sx + 55, by]);
    }
  }
  S.meta.picks ||= {};
  let spotHit = [], pops = [];
  // 採集點每次長出來都換個位置：用上次採集的時間當種子，同一輪位置固定
  const spotPos = sp => {
    const seed = S.meta.picks[sp.id] || 0, r = rng(Math.floor(seed / 1000) * 31 + sp.biome * 7 + 1), a = sp.area;
    if (!seed) return [sp.biome * BW + BW * sp.fx, GT + (H - GT) * sp.fy];
    if (a === 'bank') { const yf = .3 + r() * .6, [cx, hw] = riverBand(BW, yf), side = r() < .5 ? -1 : 1; return [sp.biome * BW + cx + side * (hw + 24 + r() * 20), GT + (H - GT) * yf]; }
    return [sp.biome * BW + BW * (a[0] + r() * (a[1] - a[0])), GT + (H - GT) * (a[2] + r() * (a[3] - a[2]))];
  };
  const spotReady = sp => netNow() - (S.meta.picks[sp.id] || 0) >= SPOT_CD;
  function drawSpots(T) {
    spotHit = [];
    for (const sp of SPOTS) {
      const [wx, wy] = spotPos(sp), sx = wx - cam; if (sx < -60 || sx > W + 60) continue;
      const on = spotReady(sp), bob = on ? Math.sin(T * 3 + sp.biome) * 2 : 0;
      if (on) { // 可採集：呼吸光暈＋繞圈小星光
        const pr = 30 + Math.sin(T * 2.5) * 5, gl = x.createRadialGradient(sx, wy - 14, 4, sx, wy - 14, pr);
        gl.addColorStop(0, 'rgba(255,240,170,.8)'); gl.addColorStop(1, 'rgba(255,240,170,0)'); x.fillStyle = gl; x.fillRect(sx - pr, wy - 14 - pr, pr * 2, pr * 2);
      }
      x.fillStyle = 'rgba(74,59,50,.12)'; x.beginPath(); x.ellipse(sx, wy + 2, 18, 5, 0, 0, 7); x.fill();
      x.globalAlpha = on ? 1 : .35; art.draw(x, sp.art, sx, wy - 16 + bob, on ? 40 + Math.sin(T * 2.5) * 2 : 34); x.globalAlpha = 1;
      if (on) for (let k = 0; k < 3; k++) { const a = T * 1.6 + k * 2.09; x.globalAlpha = .6 + .4 * Math.sin(T * 4 + k); art.draw(x, 'sparkle', sx + Math.cos(a) * 26, wy - 16 + Math.sin(a) * 18, 12 + 4 * Math.sin(T * 3 + k)); x.globalAlpha = 1; }
      if (on) art.draw(x, 'sparkle', sx + 18, wy - 36 + Math.sin(T * 5) * 3, 16);
      if (on) spotHit.push([sp, sx - 26, wy - 40, sx + 26, wy + 6]);
    }
    pops = pops.filter(q => (q.l -= 1 / 60) > 0);
    for (const q of pops) { const k = 1 - q.l; x.globalAlpha = Math.min(1, q.l * 2); art.draw(x, q.a, q.x - cam, q.y - k * 50, 34); x.globalAlpha = 1; }
  }
  function pickSpot(sp) {
    if (!spotReady(sp)) return;
    const [wx, wy] = spotPos(sp), got = rollSpot(sp.id), [{ id }, mm] = got, m = mm?.id, mn = mm?.n; S.meta.picks[sp.id] = netNow(); for (const g of got) give(g.id, g.n);
    pops.push({ a: food(id)?.i || id, x: wx, y: wy - 30, l: 1.2 }, { a: MATS[m][0], x: wx + 26, y: wy - 20, l: 1.2 });
    // 晚上才撿得到的東西
    let extra = '';
    if (isNight() && BIOMES[sp.biome].id === 'forest' && Math.random() < .6) { give('ginkgo', 1); pops.push({ a: 'ginkgo', x: wx + 4, y: wy - 40, l: 1.4 }); extra += '，還有一片銀杏'; }
    if (isNight() && Math.random() < .5) { const [n] = rollTable('night'); give(n.id, n.n); pops.push({ a: food(n.id)?.i || n.id, x: wx - 26, y: wy - 24, l: 1.4 }); extra = `，夜裡還發現了${nameOf(n.id)}`; award('night'); }
    award('spot'); goalEvent('spot'); blip(880, .12, 'triangle'); toast(`撿到了${nameOf(id)}，還有${nameOf(m)} ×${mn}${extra}！`);
  }
  function bubble(bx, by, text, icon) {
    x.font = '15px Iansui, sans-serif'; const tw = x.measureText(text).width, iw = icon ? 22 : 0, w = tw + 16 + iw;
    bx = Math.min(Math.max(bx, w / 2 + 6), W - w / 2 - 6);
    x.fillStyle = 'rgba(255,253,247,.95)'; x.strokeStyle = INK; x.lineWidth = 1.5;
    x.beginPath(); x.roundRect(bx - w / 2, by - 26, w, 24, 11); x.fill(); x.stroke();
    if (icon) art.draw(x, icon, bx - w / 2 + 8 + iw / 2, by - 14, 20);
    x.fillStyle = '#4a3b32'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(text, bx + iw / 2, by - 13); x.textBaseline = 'alphabetic';
  }
  function burst(r, e, n = 4) { for (let i = 0; i < n; i++) parts.push({ x: r.x + (Math.random() - .5) * 40, y: (r.box?.[1] ?? r.y - 60) + 10, vy: -30 - Math.random() * 30, vx: (Math.random() - .5) * 30, life: 1.4, e }); }

  let last = performance.now(), dtNow = 0;
  let lastCi = -1;
  // ---- 夜空、螢火蟲、雨、雪
  const STARS = Array.from({ length: 40 }, (_, k) => [((k * 97) % 100) / 100, ((k * 53) % 100) / 100, 1 + (k % 3) * .6]);
  let drops = [];
  // 6.0.5 月亮：照真實月相畫；位置挑一個離雲最遠的地方（雲畫在背景圖裡，月亮畫在上面會壓到）
  const moonAt = []; let moonA = moonAge(), moonT = 0;
  function moonSpot(i) {
    const cl = bgs[i]?.clouds; if (cl && moonAt[i]?.cl === cl) return moonAt[i].p; // 換尺寸會重畫背景，雲換了就重找
    const R = 17, y = Math.max(R + 14, GT * .2);
    let best = null, bd = -1;
    for (const fx of [.78, .6, .9, .4, .22, .1]) { const mx = BW * fx;
      const d = Math.min(1e9, ...(cl || []).map(([cx, cy]) => Math.max(Math.abs(mx - cx) - 58 - R, Math.abs(y - cy) - 30 - R)));
      if (d > 8) { best = [mx, y]; break; } if (d > bd) { bd = d; best = [mx, y]; } }
    if (cl) moonAt[i] = { cl, p: best };
    return best;
  }
  // 6.5.1 中元節晚上，清清河川的河面上會有水燈慢慢往下游漂
  let festGlow = [];
  function drawWaterLanterns(T, i0, i1) {
    for (let i = i0; i <= i1; i++) { if (BIOMES[i].id !== 'river') continue; const bx = i * BW - cam;
      for (let k = 0; k < 9; k++) { const u = (k / 9 + T * .008) % 1, yf = .04 + u * .96, [cx, hw] = riverBand(BW, yf), z = 16 + yf * 24;
        const lx = bx + cx + Math.sin(k * 2.39) * .42 * hw + Math.sin(T * .6 + k) * 4, ly = GT + (H - GT) * yf + Math.sin(T * 1.3 + k) * 1.5;
        x.globalAlpha = Math.min(1, u / .08, (1 - u) / .06); x.fillStyle = 'rgba(255,236,150,.25)'; x.beginPath(); x.ellipse(lx, ly + z * .32, z * .7, z * .14, 0, 0, 7); x.fill(); art.draw(x, 'waterlantern', lx, ly, z); x.globalAlpha = 1;
        festGlow.push([lx, ly - z * .05, z, 'rgba(255,214,120,', .5 * Math.min(1, u / .08, (1 - u) / .06)]); } }
  }
  function drawSkyFx(T, i0, i1, dt) {
    const hr = hour(), nightNow = hr >= 20 || hr < 6;
    if (T - moonT > 600) { moonT = T; moonA = moonAge(); }
    if (nightNow) {
      const sg = x.createLinearGradient(0, 0, 0, GT + 30); sg.addColorStop(0, 'rgba(28,36,84,.62)'); sg.addColorStop(1, 'rgba(28,36,84,0)'); x.fillStyle = sg; x.fillRect(0, 0, W, GT + 30);
      for (let i = i0; i <= i1; i++) { const bx = i * BW - cam;
        for (const [fx, fy, r] of STARS) { x.globalAlpha = .5 + .5 * Math.sin(T * 2 + fx * 40); x.fillStyle = '#fffbe0'; x.beginPath(); x.arc(bx + fx * BW, 8 + fy * (GT - 20), r, 0, 7); x.fill(); }
        x.globalAlpha = 1;
        if (i % 3 === 2) { const [mx, my] = moonSpot(i); drawMoon(x, bx + mx, my, 17, moonA); }
        if (!['snow', 'desert'].includes(BIOMES[i].id)) for (let k = 0; k < 7; k++) { const fx = bx + ((k * 131 + T * 9 * (k % 2 ? 1 : -1)) % BW + BW) % BW, fy = GT + (GB - GT) * (.2 + ((k * 37) % 60) / 100) + Math.sin(T * 1.5 + k) * 14;
          x.globalAlpha = .4 + .6 * Math.abs(Math.sin(T * 2.4 + k)); const g = x.createRadialGradient(fx, fy, 0, fx, fy, 9); g.addColorStop(0, 'rgba(255,250,170,1)'); g.addColorStop(1, 'rgba(255,250,170,0)'); x.fillStyle = g; x.fillRect(fx - 9, fy - 9, 18, 18); }
        x.globalAlpha = 1; }
    }
    { const se = seasonNow().season; if (se === 'spring' || se === 'autumn') for (let i = i0; i <= i1; i++) { if (!SEASONAL.includes(BIOMES[i].id)) continue; // 5.1 春天飄花瓣、秋天飄落葉（莽原、沙石園、針葉林、冰原不飄）
      const bx = i * BW - cam; x.fillStyle = se === 'spring' ? 'rgba(244,167,185,.85)' : 'rgba(232,149,107,.85)';
      for (let k = 0; k < 10; k++) { const px = bx + ((k * 151 + T * 18 + Math.sin(T * .8 + k) * 30) % BW + BW) % BW, py = ((k * 71 + T * (22 + k % 3 * 6)) % (H + 20)) - 10;
        x.save(); x.translate(px, py); x.rotate(T * 1.3 + k); x.beginPath(); x.ellipse(0, 0, se === 'spring' ? 4 : 5, se === 'spring' ? 2.6 : 3, 0, 0, 7); x.fill(); x.restore(); } } }
    for (let i = i0; i <= i1; i++) { const w = weatherOf(BIOMES[i].id); if (w === 'clear') continue;
      const bx = Math.max(0, i * BW - cam), ex = Math.min(W, (i + 1) * BW - cam), n = w === 'rain' ? 70 : 45;
      for (let k = 0; k < n; k++) { const sx = bx + ((k * 173.3 + (w === 'snow' ? Math.sin(T + k) * 20 : 0)) % Math.max(1, ex - bx)), sp = w === 'rain' ? 420 : 40, sy = ((k * 89.7 + T * sp) % (H + 20)) - 10;
        if (w === 'rain') { x.strokeStyle = 'rgba(120,150,190,.55)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx - 3, sy + 12); x.stroke(); }
        else { x.fillStyle = '#ffffff'; x.strokeStyle = 'rgba(120,145,175,.7)'; x.lineWidth = 1; x.beginPath(); x.arc(sx, sy, 2.2 + (k % 3), 0, 7); x.fill(); x.stroke(); } }
      x.fillStyle = w === 'rain' ? 'rgba(110,130,160,.10)' : 'rgba(150,170,200,.08)'; x.fillRect(bx, 0, ex - bx, H); }
  }
  function frame(t) {
    if (!alive) return;
    if (t - seT > 60e3) { seT = t; const k = seKey(); if (k !== seNow) { seNow = k; bgs = []; if (!coachBusy()) seasonNote(); } }
    const dt = dtNow = Math.min(.05, (t - last) / 1000); last = t;
    if (flyT !== null) { cam += (flyT - cam) * Math.min(1, dt * 6); if (Math.abs(flyT - cam) < 1) flyT = null; }
    else if (!drag && Math.abs(vel) > 5) { cam -= vel * dt; vel *= Math.pow(.04, dt); }
    cam = clampCam(cam); lastCam = cam;
    { const bid = BIOMES[curB()].id; scene(bid, isNight(), weatherOf(bid) === 'rain'); }
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const i0 = Math.floor(cam / BW), i1 = Math.min(NB - 1, Math.floor((cam + W) / BW));
    x.fillStyle = '#e8e0cf'; x.fillRect(0, 0, W, H);
    for (let i = i0; i <= i1; i++) { bgs[i] ||= buildBiome(i, BW, H, GT, dpr); x.drawImage(bgs[i], Math.round(i * BW - cam), 0, BW + 1, H); }
    const dusk = hour() >= 18 || hour() < 6, fest = seasonNow().fest; festGlow = [];
    if (dusk && fest === 'zhongyuan') drawWaterLanterns(t / 1000, i0, i1);
    drawBushes(t / 1000); drawFishing(t / 1000); drawGold(t / 1000); drawRocks(t / 1000); drawFlyNet(t / 1000); drawSpots(t / 1000);
    autoCoach();
    if (!coachBusy()) for (const r of runtime) update(r, dt); // 引導進行中動物先停下來，聚光框才不會追著跑、抖動
    for (const ty of toys) art.draw(x, ty.e, ty.x - cam, ty.y - 12, 28);
    // 布置小物和動物一起按前後排序畫；平貼地面的（石板路、野餐墊）先畫在最底下
    lamps = []; const dl = decoList();
    for (const d of dl) if (DECOR[d.id].flat) drawDecor(d);
    for (const [, o] of [...runtime.map(r => [r.y, r]), ...dl.filter(d => !DECOR[d.id].flat).map(d => [dPos(d)[1], d])].sort((a, b) => a[0] - b[0])) o.c ? drawR(o) : drawDecor(o);
    parts = parts.filter(p => (p.life -= dt) > 0);
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; x.globalAlpha = Math.min(1, p.life); art.draw(x, p.e, p.x - cam, p.y, 22); }
    x.globalAlpha = 1;
    drawSkyFx(t / 1000, i0, i1, dt);
    const hr = hour(), tint = hr >= 21 || hr < 6 ? 'rgba(40,50,110,.32)' : hr >= 19 ? 'rgba(80,70,140,.18)' : hr >= 17 ? 'rgba(240,150,80,.12)' : null;
    if (tint) { x.fillStyle = tint; x.fillRect(0, 0, W, H); }
    if (dusk) { // 6.5.1 節日的燈：萬聖節南瓜燈、中元節河邊水燈，晚上才亮
      const T = t / 1000; if (fest === 'halloween') for (let i = i0; i <= i1; i++) for (const [gx, gy, z] of bgs[i]?.glows || []) festGlow.push([i * BW - cam + gx, gy, z, 'rgba(255,160,60,', .55 + .12 * Math.sin(T * 3 + gx)]);
      for (const [gx, gy, z, col, a] of festGlow) { const rr = z * 1.4, g = x.createRadialGradient(gx, gy, 1, gx, gy, rr); g.addColorStop(0, col + a + ')'); g.addColorStop(1, col + '0)'); x.fillStyle = g; x.fillRect(gx - rr, gy - rr, rr * 2, rr * 2);
        const c = x.createRadialGradient(gx, gy, 0, gx, gy, z * .32); c.addColorStop(0, 'rgba(255,238,170,' + (a + .25) + ')'); c.addColorStop(1, 'rgba(255,238,170,0)'); x.fillStyle = c; x.fillRect(gx - z * .32, gy - z * .32, z * .64, z * .64); } }
    if (hr >= 18 || hr < 6) for (const [lx, ly, z] of lamps) { const rr = z * .7, g = x.createRadialGradient(lx, ly, 2, lx, ly, rr); g.addColorStop(0, 'rgba(255,236,160,.7)'); g.addColorStop(1, 'rgba(255,236,160,0)'); x.fillStyle = g; x.fillRect(lx - rr, ly - rr, rr * 2, rr * 2); }
    drawLocks(i0, i1);
    for (const r of runtime) if (r.glowT > 0 && r.box) { const gx = (r.box[0] + r.box[2]) / 2, gy = (r.box[1] + r.box[3]) / 2, rr = 140, g = x.createRadialGradient(gx, gy, 10, gx, gy, rr); g.addColorStop(0, 'rgba(255,236,160,.55)'); g.addColorStop(1, 'rgba(255,236,160,0)'); x.fillStyle = g; x.fillRect(gx - rr, gy - rr, rr * 2, rr * 2); }
    const ci = curB(); if (ci !== lastCi || hereName.textContent !== BIOMES[ci].name) { lastCi = ci; hereIco.replaceChildren(art.el(ICONS[ci], 22)); hereName.textContent = BIOMES[ci].name; hereName.style.fontSize = BIOMES[ci].name.length > 5 ? '12.5px' : ''; prev.disabled = ci === 0; next.disabled = ci === NB - 1; renderTray(); } here.classList.toggle('alert', BIOMES.some((b, i) => i !== ci && biomeReady(b.id)));
    stars.textContent = `★ ${S.meta.stars}`;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  // 還沒打開的生態區：蓋一層紙霧，交界處漸層過去，並立一張「新地圖」牌子
  function drawLocks(i0, i1) {
    const [lo, hi] = bRange();
    for (let i = i0; i <= i1; i++) { if (i >= lo && i <= hi) continue;
      const L = i * BW - cam, right = i > hi, g = x.createLinearGradient(right ? L : L + BW, 0, right ? L + 90 : L + BW - 90, 0);
      g.addColorStop(0, 'rgba(246,239,226,0)'); g.addColorStop(1, 'rgba(246,239,226,.82)'); x.fillStyle = g; x.fillRect(L, 0, BW, H);
      if ((right && i === hi + 1) || (!right && i === lo - 1)) {
        const cw = 96, cx = right ? L + 10 : L + BW - 10 - cw, cy = H * .3;
        x.save(); x.translate(cx + cw / 2, cy + 34); x.rotate(right ? -.04 : .04); x.fillStyle = '#fffaf0'; x.shadowColor = 'rgba(0,0,0,.15)'; x.shadowBlur = 6; x.fillRect(-cw / 2, -34, cw, 68); x.shadowColor = 'transparent';
        x.strokeStyle = '#4a3b32'; x.lineWidth = 1.5; x.strokeRect(-cw / 2, -34, cw, 68); art.draw(x, 'lock', 0, -14, 22);
        x.fillStyle = '#4a3b32'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '15px Iansui, sans-serif'; x.fillText('新地圖', 0, 8);
        x.font = '12px Iansui, sans-serif'; x.fillStyle = '#8c7a6b'; x.fillText(`再畫 ${Math.max(1, bNeedI(i))} 隻`, 0, 24); x.restore();  } }
  }
  const bNeedI = i => bNeed(BIOMES[i].id);
  const flyTo = v => { flyT = clampCam(v); vel = 0; };

  // ---- 布置模式（4.3）：右下角「布置」進入，下方收納盤；擺出去的小物存在 S.meta.decor
  S.meta.decor ??= [];
  let deco = false, dsel = null, lamps = [];
  const U = () => Math.min(H * .3, W * .42) / 140;
  const dBi = d => BIOMES.findIndex(b => b.id === d.b);
  const dPos = d => [dBi(d) * BW + d.x * BW, GT + d.y * (H - GT)];
  const dSize = d => DECOR[d.id].sz * U() * (d.s || 1) * (.78 + .32 * d.y);
  const clampX = v => Math.max(.04, Math.min(.96, v)), clampY = v => Math.max(.03, Math.min((GB - GT) / (H - GT), v));
  const decoList = () => S.meta.decor.filter(d => DECOR[d.id] && dBi(d) >= 0);
  // 圖畫在 art.js 的 -20..20 格子裡，底部約在 18，sprite 實際是 48 格寬
  function dBox(d) { const [wx, wy] = dPos(d), z = dSize(d), sx = wx - cam; return [sx - z * .43, wy - z * .84, sx + z * .43, wy + z * .05]; }
  function drawDecor(d) {
    const [wx, wy] = dPos(d), z = dSize(d), sx = wx - cam; if (sx < -z || sx > W + z) return;
    if (!DECOR[d.id].flat) { x.fillStyle = 'rgba(74,59,50,.12)'; x.beginPath(); x.ellipse(sx, wy + z * .02, z * .34, z * .06, 0, 0, 7); x.fill(); }
    x.save(); x.translate(sx, wy - z * .375); if (d.f < 0) x.scale(-1, 1); x.drawImage(art.sprite(d.id, 256), -z / 2, -z / 2, z, z); x.restore();
    if (d.id === 'dc_lamp') lamps.push([sx, wy - z * .65, z]);
    if (deco && d === dsel) { const b = dBox(d); x.save(); x.setLineDash([6, 5]); x.strokeStyle = '#e5738f'; x.lineWidth = 2; x.beginPath(); x.roundRect(b[0] - 4, b[1] - 4, b[2] - b[0] + 8, b[3] - b[1] + 8, 10); x.stroke(); x.restore(); }
  }
  // 點擊判定：畫在最上面的先算
  const hitDecor = (px, py) => { const dl = decoList(), up = [...dl.filter(d => !DECOR[d.id].flat).sort((a, b) => b.y - a.y), ...dl.filter(d => DECOR[d.id].flat).reverse()];
    return up.find(d => { const b = dBox(d); return px >= b[0] - 4 && px <= b[2] + 4 && py >= b[1] - 4 && py <= b[3] + 4; }); };
  function decoStart() {
    if (coachBusy()) return;
    deco = true; dsel = null; wrap.classList.add('decorating'); dtray.classList.remove('hidden'); renderTray();
    if (!S.meta.gf?.decor) { (S.meta.gf ||= {}).decor = 1; saveMeta(); toast('點下面的小物擺出來，再拖著移動'); }
  }
  function decoEnd() { deco = false; dsel = null; wrap.classList.remove('decorating'); dtray.classList.add('hidden'); saveMeta(); }
  const toShop = async () => { decoEnd(); const b = await import('./bag.js'); b.setTab('shop'); go('bag'); };
  function renderTray() {
    if (!deco) return;
    const ci = curB(), n = S.meta.decor.filter(d => d.b === BIOMES[ci].id).length;
    if (dsel) {
      const act = (t, fn) => h('button', { class: 'btn small', onclick: fn }, t);
      dtray.replaceChildren(h('div', { class: 'row between' }, h('b', {}, nameOf(dsel.id)), h('button', { class: 'btn small primary', onclick: () => { dsel = null; renderTray(); } }, '好了')),
        h('div', { class: 'decor-acts' }, act('翻面', () => { dsel.f = -(dsel.f || 1); saveMeta(); }), act('縮小', () => dResize(1 / 1.2)), act('放大', () => dResize(1.2)),
          act('收回', () => { S.meta.decor = S.meta.decor.filter(d => d !== dsel); give(dsel.id, 1); dsel = null; renderTray(); })));
      return;
    }
    const own = DECOR_IDS.filter(id => count(id) > 0);
    dtray.replaceChildren(h('div', { class: 'row between' }, h('b', {}, `布置「${BIOMES[ci].name}」${n}/${DECOR_MAX}`), h('button', { class: 'btn small primary', onclick: decoEnd }, '完成')),
      own.length ? h('div', { class: 'decor-list' }, ...own.map(id => h('button', { class: 'acc', onclick: () => place(id) }, iconEl(id, 38), h('span', {}, nameOf(id)), h('span', { class: 'muted small' }, `×${count(id)}`))))
        : h('div', { class: 'row' }, h('span', { class: 'muted small grow' }, '還沒有布置小物。雜貨攤有賣，也能用材料合成。'), h('button', { class: 'btn small', onclick: toShop }, '去雜貨攤')),
      h('div', { class: 'muted small' }, '拖著小物移動，點一下可以翻面、換大小。'));
  }
  function dResize(k) { dsel.s = Math.max(.6, Math.min(1.8, Math.round((dsel.s || 1) * k * 100) / 100)); saveMeta(); }
  function place(id) {
    const ci = curB(), bid = BIOMES[ci].id;
    if (!bOpenIdx(ci)) return lockToast(ci);
    if (S.meta.decor.filter(d => d.b === bid).length >= DECOR_MAX) return toast(`每一區最多擺 ${DECOR_MAX} 個，先收回一些再擺吧`);
    if (count(id) <= 0) return;
    take(id, 1);
    const d = { id, b: bid, x: clampX((cam + W / 2 - ci * BW) / BW), y: .45, s: 1, f: 1 };
    S.meta.decor.push(d); award('decor'); dsel = d; saveMeta(); blip(880, .1, 'triangle'); renderTray();
  }

  // ---- 觸控
  let drag = null;
  const hitR = (px, py) => [...runtime].sort((a, b) => b.y - a.y).find(r => r.box && px >= r.box[0] - 6 && px <= r.box[2] + 6 && py >= r.box[1] - 6 && py <= r.box[3] + 6);
  const hitGift = (px, py) => runtime.find(r => r.gift && px >= r.gift[0] && px <= r.gift[2] && py >= r.gift[1] && py <= r.gift[3]);
  cv.addEventListener('pointerdown', e => {
    const rc = cv.getBoundingClientRect(), px = e.clientX - rc.left, py = e.clientY - rc.top;
    cv.setPointerCapture(e.pointerId); flyT = null; vel = 0;
    if (deco) { // 布置中：動物、禮物、採集點都不會被點到；點小物＝選取並可拖動，點空地＝滑動畫面
      const d = hitDecor(px, py); if (d && d !== dsel) { dsel = d; renderTray(); }
      drag = { deco: d || null, r: null, x0: e.clientX, lx: e.clientX, ly: e.clientY, t0: e.timeStamp, dist: 0, petAcc: 0, lt: e.timeStamp }; return;
    }
    const g = hitGift(px, py);
    const tb = Math.floor((px + cam) / BW); if (!bOpenIdx(tb)) { drag = { lockI: tb, r: null, x0: e.clientX, lx: e.clientX, ly: e.clientY, t0: e.timeStamp, dist: 0, petAcc: 0, lt: e.timeStamp }; return; }
    if (g) { claimGift(g); return; } // 禮物優先：禮物飄在採集點旁邊時不會誤撿到採集點
    const spH = !hitR(px, py) && spotHit.find(b => px >= b[1] && px <= b[3] && py >= b[2] && py <= b[4]);
    if (spH) { pickSpot(spH[0]); return; }
    const bh = bushHit.find(b => px >= b[1] && px <= b[3] && py >= b[2] && py <= b[4]);
    if (bh && !hitR(px, py)) { openHunt(bh[0]); return; }
    const rkH = !hitR(px, py) && rockHits.find(b => px >= b[1] && px <= b[3] && py >= b[2] && py <= b[4]);
    if (rkH) { openRock(rkH[0]); return; }
    if (flyHit && px >= flyHit[0] && px <= flyHit[2] && py >= flyHit[1] && py <= flyHit[3] && !hitR(px, py)) { openFirefly(); return; }
    if (goldHit && px >= goldHit[0] && px <= goldHit[2] && py >= goldHit[1] && py <= goldHit[3] && !hitR(px, py)) { openGold(); return; }
    if (fishHit && px >= fishHit[0] && px <= fishHit[2] && py >= fishHit[1] && py <= fishHit[3] && !hitR(px, py)) { openFish(); return; }
    const r = hitR(px, py);
    drag = { r, x0: e.clientX, lx: e.clientX, ly: e.clientY, t0: e.timeStamp, dist: 0, petAcc: 0, lt: e.timeStamp };
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly; drag.dist += Math.hypot(dx, dy);
    if (drag.deco) { drag.deco.x = clampX(drag.deco.x + dx / BW); drag.deco.y = clampY(drag.deco.y + dy / (H - GT)); }
    else if (drag.r && drag.dist > 12) {
      drag.petAcc += Math.hypot(dx, dy);
      if (drag.petAcc > 70) { drag.petAcc = 0; petOnce(drag.r); }
    } else if (!drag.r) { cam -= dx; vel = dx / Math.max(1, e.timeStamp - drag.lt) * 1000; drag.lt = e.timeStamp; }
    drag.lx = e.clientX; drag.ly = e.clientY;
  });
  const up = e => {
    if (!drag) return;
    if (deco) { if (drag.deco) saveMeta(); else if (drag.dist < 12 && dsel) { dsel = null; renderTray(); } if (drag.deco || e.timeStamp - drag.lt > 80) vel = 0; drag = null; return; }
    if (drag.r && drag.dist < 12 && e.timeStamp - drag.t0 < 500) openCard(drag.r);
    if (drag.lockI != null && drag.dist < 12) lockToast(drag.lockI);
    if (e.timeStamp - drag.lt > 80) vel = 0;
    drag = null;
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  function note(r, text) { r.note = text; r.noteT = 3.2; }
  // 6.3.1 摸摸：在動物身上滑動，和小卡「玩耍」裡的「摸摸」是同一個動作、同一套規則。
  // 每一下：親密度 +1（每日上限照舊）；心情 +2，每隻每天最多從摸摸拿到 12 點心情。
  // 名稱和特效依動物種類變化（Victor：有些動物沒有毛），數值和次數都一樣；自創、上傳的用通用「摸摸」
  function petOnce(r, long) {
    const c = r.c, st = petStyle(c); burst(r, st.fx, long ? 3 : 1); blip(700 + Math.random() * 200, .1); r.happy = 3;
    if (r.state !== 'sleep') { r.state = 'act'; r.act = ['wiggle', pick(st.say), st.fx]; r.timer = r.actDur = long ? 2 : 1.2; }
    if (addAff(c, 1) && !c._pet) c._pet = 1;
    const dl = daily(c); if ((dl.petMood || 0) < 12) { dl.petMood = (dl.petMood || 0) + 2; addMood(c, 2); pop(r, '＋2 心情'); }
    saveC(c); reqEvent('pet', c); goalEvent('pet');
  }
  function pop(r, text) { (r.pops ||= []).push({ text, t: 1.6 }); } // 6.3 飄出「＋12 心情」
  function claimGift(r) {
    const n = 1 + levelOf(r.c.affection); daily(r.c).gift = false;
    S.meta.stars += n; const g = pick(GIFTS), m = pick(COMMON); give(m, 1);
    const fullB = curFull(r.c) >= 70, m2 = fullB ? pick(COMMON) : null; if (m2) give(m2, 1); // 6.3 肚子飽飽：禮物多一份材料
    goalEvent('gift'); award('gift'); diary(r.c, `送了你${g}`); saveC(r.c); saveMeta(); burst(r, 'star', 3); blip(990, .18, 'triangle');
    note(r, `${r.c.name} 送你${g}（+${n}★，${MATS[m][1]} ×1${m2 ? `，吃飽飽多送${MATS[m2][1]} ×1` : ''}）`);
  }
  function mood(r) {
    if (r.state === 'sleep') return '睡得好香';
    if (r.happy > 0) return '好開心 ♪';
    if (missYou) return '有點想你';
    if (curFull(r.c) < 25) return '肚子有點餓';
    if (curEnergy(r.c) < 62) return '有點睏';
    if (curMood(r.c) < 60) return '有點無聊';
    return ['心情不錯', '好奇地張望', '悠悠哉哉', '在發呆'][Math.floor(r.t / 7) % 4];
  }
  const FX = {
    sparkle: ['jump', '甜甜的！', 2.2, 'sparkle', 'star'], yum: ['wiggle', '好好吃！', 2.2, 'heartYellow', 'heart'], full: ['stretch', '飽飽了～', 2.2, 'heartYellow', 'millet'],
    pond: ['jump', '好吃！', 2.2, 'heartGreen', 'lotus'], dance: ['dance', '啦啦啦～', 5, 'note', 'note'], think: ['stand', '想起很久以前的故事…', 5, 'thought', 'thought'],
    obsess: ['wiggle', '亮晶晶…', 5, 'coin', 'coin'], glow: ['stand', '照亮你！', 2.5, 'sparkle', 'torch'], dig: ['jump', '叩叩叩！', 2.2, 'pebble', 'hammer'],
    proud: ['spin', '考上了！', 3, 'firework', 'cap'], cry: ['shrink', '嗚嗚好感動', 4, 'drop', 'drop'], dizzy: ['wiggle', '頭暈暈…', 4, 'dizzy', 'dizzy'],
    eyeroll: ['stand', '…（翻白眼）', 3.5, 'eyeroll', 'eyeroll'], happy: ['jump', '好可愛！抱抱！', 3, 'heartRed', 'cookerdoll'], chew: ['wiggle', '嚼嚼嚼…', 4, 'resmap', 'resmap'],
    drink: ['stretch', '咕嚕咕嚕，好喝！', 2.5, 'drop', 'creekwater'],
    grilled: ['freeze', '呃…這個嘛…', 3.5, 'drop', 'drop'], stone: ['stone', '…', 3, 'paper', 'delay'], party: ['spin', '畢業快樂！', 3, 'firework', 'yearbook'],
    unsaved: ['stand', '有存檔…吧？', 2.5, 'thought', 'labpc'],
    degree: ['spin', '碩士畢業！', 3, 'firework', 'cap'],
    credit: ['spin', '學分到手！', 3, 'firework', 'geocredit'],
    onsen: ['stretch', '泡溫泉～好舒服', 5, 'steam', 'hokutolite'],
    scared: ['shrink', '有蛇！好可怕！', 3, 'drop', 'georyu'],
    cold: ['shrink', '好冰！好好吃！', 2.5, 'sparkle', 'cactusice'], psy: ['dance', '世界在轉圈圈～', 5, 'rainbow', 'rainbow'],
    // 自創道具可選的反應（整隻動物一起動，任何畫法都適用）
    sneeze: ['sneeze', '哈…哈啾！', 2.6, 'drop', 'drop'], grow: ['grow', '變大了！', 3.5, 'sparkle', 'star'], tiny: ['tiny', '咦？變小了', 3.5, 'sparkle', 'sparkle'],
    blush: ['blush', '好害羞…', 3.5, 'heart', 'heart'], twirl: ['twirl', '轉圈圈～', 2.4, 'sparkle', 'star'], hop: ['hop', '跳高高！', 3, 'star', 'star'],
    vanish: ['vanish', '看不到我～', 4, 'sparkle', 'sparkle'], rainbow: ['rainbow', '變成彩虹色了！', 5, 'rainbow', 'rainbow'], sing: ['sing', '啦～啦啦～♪', 5, 'note', 'note'],
    burp: ['burp', '嗝！', 3, 'bubble', 'bubble'], fire: ['fire', '呼～噴小火！', 3, 'flame', 'flame'], float: ['float', '飄起來了～', 5, 'sparkle', 'sparkle'],
  };
  // 分成幾段的反應：第一段在 FX，後面接著演 [動作, 台詞, 圖示, 秒數, 噴出的小圖]
  const FX_CHAIN = { stone: [['flat', '…躺平了', 'zz', 4]], unsaved: [['stone', '…', 'labpc', 2.5], ['shrink', '嗚哇啊啊我的論文！', 'drop', 4, 'drop']] };
  function react(r, fx, fav) {
    r.chain = FX_CHAIN[fx]?.map(a => [...a]) || null;
    r.fx = fx; r.happy = 4; r.sneezed = 0;
    if (fx === 'forget') { // 遺忘汁：回憶先藏進 c.amn，之後的新回憶照常累積
      const c = r.c; if (!c.amn) { c.amn = { aff: c.affection, diary: c.diary, letters: c.letters }; c.affection = 0; c.diary = []; c.letters = []; }
      diary(c, '喝了遺忘汁。咦…你是誰？'); saveC(c); r.dizzyT = 4; r.state = 'act'; r.act = ['wiggle', '咦…你是誰？', 'thought']; r.timer = r.actDur = 3; burst(r, 'thought', 3); blip(300, .4); note(r, `${c.name} 好像忘記你了…`); return;
    }
    if (fx === 'recall') { // 記憶藥水：藏起來的回憶和這段期間的回憶合在一起
      const c = r.c; r.state = 'act'; r.timer = r.actDur = 3;
      if (c.amn) { c.affection += c.amn.aff; c.diary = [...c.diary, ...c.amn.diary]; c.letters = [...c.letters, ...c.amn.letters]; delete c.amn; diary(c, '喝了記憶藥水，全部都想起來了！'); saveC(c); r.act = ['jump', '想起來了！', 'heartRed']; burst(r, 'heartRed', 8); note(r, `${c.name} 全部都想起來了！`); }
      else { r.act = ['jump', '腦袋好清楚！', 'sparkle']; burst(r, 'sparkle', 4); }
      blip(1040); return;
    }
    if (fx === 'doze') { r.state = 'sleep'; r.timer = 9; r.doze = 1; note(r, `${r.c.name} 聽著聽著就打起瞌睡了`); blip(300, .3); return; }
    if (fx === 'faint') { r.state = 'sleep'; r.timer = 12; r.doze = 1; note(r, `${r.c.name} 等下課等到昏睡過去了…`); blip(260, .4); return; }
    if (fx === 'drunk') { r.dizzyT = 4; r.state = 'sleep'; r.timer = 10; r.doze = 1; note(r, `${r.c.name} 醉倒了…嗝～`); blip(240, .4); return; }
    if (fx === 'overwork') { r.boostT = 8; r.runHat = null; r.state = 'walk'; [r.tx, r.ty] = spot(r); burst(r, 'drop', 5); note(r, `${r.c.name} 開始爆肝工作！`); blip(900); return; }
    if (fx === 'explore') { r.runHat = 'strawhat'; r.boostT = 10; r.state = 'walk'; [r.tx, r.ty] = spot(r); note(r, `${r.c.name} 戴上草帽，出發冒險！`); blip(1100); return; }
    const [kind, msg, dur, em, ic] = FX[fx] || FX.yum;
    r.state = 'act'; r.act = [kind, fav ? '最愛這個！' : fx === 'pond' && !WATER.includes(r.c.habitat) ? '嗯…還可以' : msg, fav ? 'heartRed' : ic]; r.timer = r.actDur = dur;
    burst(r, fav ? 'heartRed' : em, fx === 'proud' ? 8 : 4); if (fx === 'dance' && kind === 'dance') band('dance'); else blip(fav ? 1040 : 820);
    if (fx === 'party') { // 附近醒著的朋友一起轉圈放煙火
      band('dance');
      for (const o of runtime) if (o !== r && o.c.habitat === r.c.habitat && o.state !== 'sleep') { o.fx = fx; o.happy = 4; o.after = o.meet = null; o.state = 'act'; o.act = ['spin', '恭喜！', 'cap']; o.timer = o.actDur = 3; burst(o, 'firework', 3); burst(o, 'confetti', 2); }
    }
    if (fx === 'glow') r.glowT = 15;
    if (fx === 'dizzy' || fx === 'psy') r.dizzyT = fx === 'psy' ? 5 : 8;
    if (fx === 'proud' || fx === 'credit' || fx === 'degree' || fx === 'party') burst(r, 'confetti', 4);
    if (fx === 'dig') { const dl = daily(r.c); if (!dl.dug) { dl.dug = 1; const m = pick(['pebble', 'clay', 'pebble']); give(m); note(r, `${r.c.name} 挖到了${MATS[m][1]}！`); } else toast('今天已經挖過囉'); }
  }
  let giveTab = 'all';
  const QUIRK_FX = ['forget', 'recall', 'doze', 'think', 'obsess', 'glow', 'dig', 'dance', 'explore', 'proud', 'cry', 'dizzy', 'psy', 'eyeroll', 'faint', 'chew', 'drunk', 'overwork', 'scared', 'drink', 'happy', 'degree', 'grilled', 'stone', 'party', 'unsaved'];
  function openCard(r) {
    const c = r.c, b = BASES[c.base] || BASES.blank, lv = levelOf(c.affection), fl = curFull(c);
    const s = sheet(h('div', { class: 'card-c' },
      h('div', { class: 'row' }, thumb(c, 88), h('div', {},
        h('h3', {}, c.name), h('div', { class: 'muted' }, `${b.name}・${mood(r)}`),
        h('div', { class: 'hearts' }, '♥'.repeat(lv) + '♡'.repeat(5 - lv)),
        ...statBars(c, fl), effLine(c, fl))),
      reqBox(),
      h('div', { class: 'grid4', 'data-coach': 'pet-grid' },
        h('button', { class: 'btn', 'data-coach': 'pet-give', onclick: () => giveMenu() }, ...ib('cookie', '給牠')),
        h('button', { class: 'btn', 'data-coach': 'pet-play', onclick: playMenu }, ...ib('ball', '玩耍')),
        h('button', { class: 'btn', onclick: letter }, ...ib('letter', '寫卡片')),
        h('button', { class: 'btn', 'data-coach': 'pet-dress', onclick: () => go('wardrobe', c.id) }, ...ib('dress', '換裝')),
        h('button', { class: 'btn', onclick: () => go('codex', c.id) }, ...ib('book', '圖鑑')),
        h('button', { class: 'btn', onclick: () => editCreature(c, ['farm']) }, ...ib('pencil', '修改')),
        h('button', { class: 'btn', 'data-coach': 'pet-move', onclick: move }, ...ib('house', '搬家')),
        h('button', { class: 'btn', onclick: pocket }, ...ib('pouch', '收起來'))),
      h('p', { class: 'muted small', 'data-coach': 'pet-tip' }, '小技巧：在動物身上來回滑動，就能摸摸牠')));
    (S.meta.gf ||= {}).card = 1; coachOnce('pet');
    function reqBox() { // 6.2 小委託
      const q = reqOf(c.id); if (!q) return null;
      return h('div', { class: 'card req-card' }, h('b', {}, '小委託'), h('p', { class: 'small' }, `「${askText(q, c)}」`),
        h('div', { class: 'row between' }, h('span', { class: 'muted small' }, progress(q) || goHint[q.kind] || ''),
          isItem(q) ? h('button', { class: 'btn small' + (canHand(q) ? ' primary' : ''), disabled: !canHand(q), onclick: () => { if (hand(q)) { s.close(); r.state = 'act'; r.act = ['jump', '謝謝你！', 'heart']; r.timer = r.actDur = 2.4; burst(r, 'heart', 4); } } }, '交給牠') : null));
    }
    function giveMenu() {
      const QUIRK = QUIRK_FX; void ['doze', 'think', 'obsess', 'glow', 'dig', 'dance', 'explore', 'proud', 'cry', 'dizzy', 'psy', 'eyeroll', 'faint', 'chew', 'drunk', 'overwork', 'scared', 'drink', 'happy'];
      const cat = k => !FOODS[k] ? 'custom' : QUIRK.includes(FOODS[k].fx) ? 'fun' : 'food';
      const all = [...Object.keys(FOODS).filter(k => count(k)), ...S.meta.custom.map(x => x.id)];
      const ids = (giveTab === 'all' ? all : all.filter(k => cat(k) === giveTab)).sort((p, q) => (q === b.fav) - (p === b.fav));
      const tabs = h('div', { class: 'row wrap' }, ...[['all', '全部'], ['food', '食物'], ['fun', '特殊道具'], ['custom', '自創']].map(([k, n]) =>
        h('button', { class: 'chip' + (giveTab === k ? ' on' : ''), onclick: () => { giveTab = k; giveMenu(); } }, `${n} ${k === 'all' ? all.length : all.filter(x => cat(x) === k).length}`)));
      s.box.lastChild.replaceChildren(h('h3', {}, `要給 ${c.name} 什麼呢？`), all.length ? tabs : null,
        ids.length ? h('div', { class: 'tray' }, ...ids.map(k => h('button', { class: 'acc' + (k === b.fav ? ' fav' : ''), onclick: () => { s.close(); FOODS[k]?.fx === 'forget' && !c.amn ? confirmSheet(`喝了遺忘汁，${c.name} 會忘記你們的回憶（親密度、日記、卡片）。要繼續嗎？\n喝記憶藥水就能找回來。`, '讓牠喝', () => feed(k)) : feed(k); } },
          iconEl(k, 40), h('span', {}, food(k).n), h('span', { class: 'muted small' }, FOODS[k] && !isKeep(k) ? `×${count(k)}` : '∞'))))
          : all.length ? h('p', { class: 'muted' }, '這一類現在沒有東西。') : h('p', { class: 'muted' }, `背包空空的。林間小徑的草叢 ${readyCount() ? '正在沙沙作響' : fmtLeft() + ' 後會有動靜'}，去打獵吧！`));
    }
    function feed(k) {
      const f = food(k), fav = k === b.fav, now = curFull(c);
      const nope = f.meat && c.diet === 'herb' ? '我不吃肉啦…' : c.diet === 'aqua' && (f.meat || (f.plant && !f.aqua)) ? '這不是水裡的東西…' : '';
      if (nope) { r.state = 'act'; r.act = ['wiggle', nope]; r.timer = r.actDur = 2; note(r, `${c.name} 聞了一下就把頭轉開了`); return; }
      const fun = !FOODS[k] || QUIRK_FX.includes(f.fx) || !!f.mineral; // 5.1：反應型道具不佔肚子，吃飽也能玩
      // 反應型道具吃飽也能給；還有空間時照樣填肚子
      if (!fun && f.full > 0 && now >= 95) { r.state = 'act'; r.act = ['shrink', '吃不下了～']; r.timer = r.actDur = 1.8; return; }
      if (FOODS[k] && !isKeep(k)) take(k);
      award('feed'); goalEvent('feed'); if (QUIRK_FX.includes(f.fx)) award('quirk');
      if (f.full && (!fun || now < 95)) setFull(c, f.fx === 'full' ? 100 : now + f.full);
      if (fun) addMood(c, 12);
      react(r, f.fx, fav);
      if (f.fx !== 'party') for (const o of runtime) if (o !== r && o.c.habitat === c.habitat && o.state !== 'sleep' && isPal(c, o.c)) { o.state = 'walk'; o.tx = r.x + (o.x > r.x ? 52 : -52); o.ty = r.y; o.after = ['wiggle', '我也要～']; } // 6.4 好朋友湊過來
      const meh = f.plant && c.diet === 'carn' && !fav; if (meh) r.act = ['shrink', '嗯…還好啦', r.act[2]];
      let aff = meh ? 0 : f.aff + (fav ? 1 : 0); if (f.fx === 'pond') aff += WATER.includes(c.habitat) ? 3 : 0;
      const g = addAff(c, aff);
      if (fav && !c.diary.some(e => e.text.includes('最愛'))) diary(c, `吃到最愛的${f.n}，開心得轉圈圈`);
      else if (!FOODS[k] || f.mineral || ['degree', 'grilled', 'stone', 'party', 'unsaved', 'doze', 'think', 'obsess', 'proud', 'cry', 'dizzy', 'explore', 'eyeroll', 'faint', 'drunk', 'overwork', 'scared', 'chew'].includes(f.fx)) diary(c, `收到了「${f.n}」，${FX_DIARY[f.fx] || '很開心'}`);
      saveC(c);
      if (g === 0 && aff > 0) toast(`${c.name} 今天已經很滿足了，親密度明天再加`);
    }
    function letter() {
      const ta = h('textarea', { class: 'input letter', maxlength: 300, placeholder: `想對 ${c.name} 說什麼呢？` });
      s.box.lastChild.replaceChildren(h('h3', {}, `寫給 ${c.name} 的卡片`), ta, h('button', { class: 'btn primary wide', onclick: () => {
        const t = ta.value.trim(); if (!t) return ta.focus();
        c.letters ||= []; c.letters.unshift({ t: Date.now(), text: t });
        const dl = daily(c); if (!dl.letter) { dl.letter = 1; addAff(c, 3); }
        diary(c, '收到了你寫的卡片，偷偷收進小窩'); saveC(c); award('letter'); s.close(); reqEvent('letter', c);
        r.state = 'act'; r.act = ['jump', '謝謝你！', 'letter']; r.timer = r.actDur = 2.4; burst(r, 'letter', 3); blip(880);
      } }, '寄出'));
      ta.focus();
    }
    function playMenu() {
      s.box.lastChild.replaceChildren(h('h3', {}, `要和 ${c.name} 玩什麼？`), h('div', { class: 'row' },
        h('button', { class: 'btn grow', onclick: play }, ...ib('ball', '互動')),
        h('button', { class: 'btn primary grow', onclick: () => { s.close(); enterBooth({ withId: c.id, cur: curB(), biomeImg: biomeImage }); } }, ...boothLabel())),
        h('div', { class: 'grid4 two' },
          h('button', { class: 'btn', onclick: () => { s.close(); petOnce(r, true); } }, ...ib(petStyle(c).fx, petStyle(c).n)),
          h('button', { class: 'btn', onclick: lull }, ...ib('zz', '哄睡')),
          h('button', { class: 'btn', onclick: call }, ...ib('note', '叫名字'))),
        h('p', { class: 'muted small' }, `${petStyle(c).n}（也可以在牠身上滑動）加心情；哄睡加精神，晚上加倍。`));
    }
    // 6.3 新互動：數值看得到變化（飄字）；哄睡每天前兩次給完整效果，之後只剩一點點
    function lull() {
      s.close(); const dl = daily(c), nt = hour() >= 19 || hour() < 6; dl.lull = (dl.lull || 0) + 1; const v = (dl.lull <= 2 ? 15 : 3) * (nt ? 2 : 1);
      if (curEnergy(c) >= 97) { r.state = 'act'; r.act = ['wiggle', '我還不睏～']; r.timer = r.actDur = 1.8; return; }
      addEnergy(c, v); saveC(c); goalEvent('care'); award('care'); r.state = 'sleep'; r.timer = 6 + Math.random() * 4; r.doze = 1; burst(r, 'zz', 2);
      pop(r, `＋${v} 精神`);
    }
    function call() {
      s.close(); const dl = daily(c); let v = 0; if (!dl.call) { dl.call = 1; v = 3; addMood(c, v); saveC(c); }
      r.state = 'act'; r.act = ['jump', '我在這！', 'heart']; r.timer = r.actDur = 2; burst(r, 'heart', 2); blip(990, .12, 'triangle');
      if (v) pop(r, `＋${v} 心情`);
    }
    function play() {
      s.close(); award('play'); addMood(c, 10); saveC(c); reqEvent('play', c); goalEvent('play'); pop(r, '＋10 心情'); const i = biomeIdx(c), e = pick(TOYS);
      const t = { e, x: Math.min(Math.max(r.x + (Math.random() < .5 ? -1 : 1) * (80 + Math.random() * 80), i * BW + 40), (i + 1) * BW - 40), y: GT + 40 + Math.random() * (GB - GT - 50), r };
      toys = toys.filter(o => o.r !== r); toys.push(t);
      r.state = 'chase'; r.tx = t.x; r.ty = t.y;
    }
    function move() {
      s.box.querySelector('.card-c').replaceChildren(h('h3', {}, `${c.name} 要搬去哪裡？`), h('div', { class: 'grid4' }, ...BIOMES.map((bm, bi) => !bOpenIdx(bi)
        ? h('button', { class: 'btn locked', 'data-coach': 'mv-' + bm.id, onclick: () => lockToast(bi) }, ...ib('lock', bm.name, 18))
        : h('button', { class: 'btn' + (bm.id === c.habitat ? ' on' : ''), 'data-coach': 'mv-' + bm.id, onclick: () => {
          if (bm.id !== c.habitat) (S.meta.gf ||= {}).moved = 1;
          c.habitat = bm.id; diary(c, `搬到了${bm.name}`); saveC(c); s.close(); focusId = c.id; placeAll();
          const nr = runtime.find(q => q.c === c); if (nr) flyTo(nr.x - W / 2); else toast(`${bm.name} 太熱鬧了，${c.name} 先在小屋休息`);
        } }, bm.name))));
    }
    function pocket() {
      c.hidden = true; saveC(c); s.close(); placeAll(); toast(`${c.name} 收進口袋了，可以從圖鑑放回農場`);
    }
  }

  function camMenu() {
    const s = sheet(h('div', {}, h('h3', {}, '要拍什麼呢？'), h('div', { class: 'row' },
      h('button', { class: 'btn grow', onclick: () => { s.close(); setTimeout(photo, 350); } }, ...ib('camera', '拍下這一區')),
      h('button', { class: 'btn grow' + (boothLocked() ? '' : ' primary'), onclick: () => { s.close(); enterBooth({ cur: curB(), biomeImg: biomeImage }); } }, ...boothLabel()))));
  }
  async function photo() {
    const k = Math.min(1, 720 / cv.width), t = document.createElement('canvas');
    t.width = cv.width * k; t.height = cv.height * k; t.getContext('2d').drawImage(cv, 0, 0, t.width, t.height);
    const id = uid(); await db.set('p:' + id, { id, at: Date.now(), biome: BIOMES[Math.min(NB - 1, Math.floor((cam + W / 2) / BW))].name, data: t.toDataURL('image/jpeg', .82) });
    S.meta.album.unshift(id); saveMeta(); award('photo'); goalEvent('photo');
    wrap.classList.add('flash'); setTimeout(() => wrap.classList.remove('flash'), 300); blip(1200, .08, 'square');
    toast('拍好了，收進圖鑑的相簿');
  }

  if (!visible().length && S.meta.tut && S.meta.guide === 'done') {
    const s = sheet(h('div', {}, h('h3', {}, '歡迎來到小農場'), h('p', {}, '這裡還空空的，先去畫一位新朋友吧！'),
      h('button', { class: 'btn primary wide', onclick: () => { s.close(); go('draw'); } }, ...ib('pencil', '去畫畫'))));
  }
  // 重點引導：農場畫在 canvas 上，所以把採集點／草叢／碼頭／淘金盤的位置換算成螢幕座標給 coach.js
  const RI2 = BIOMES.findIndex(b => b.id === 'river'), PI2 = BIOMES.findIndex(b => b.id === 'pond');
  const HIT = { spot: () => spotHit[0]?.slice(1), bush: () => (bushHit.find(b => ready(b[0])) || bushHit[0])?.slice(1), fish: () => fishHit, gold: () => goldHit, rock: () => rockHits.find(b => b[0] === 'river')?.slice(1), firefly: () => flyHit };
  const onScreen = b => b && b[0] + b[2] > 40 && b[0] + b[2] < W * 2 - 40 && bOpenIdx(Math.floor(((b[0] + b[2]) / 2 + cam) / BW));
  function autoCoach() {
    if (deco) return;
    const m = S.meta.coach || {}; if (m.spot && m.hunt && m.fish && m.gold && m.rock && m.firefly) return;
    const gi = S.meta.guide, guiding = gi != null && gi !== 'done'; // 新手主線進行中：採集由主線自己帶，打獵只在射箭那一步出現
    if (!S.meta.tut || coachBusy() || drag || flyT !== null || document.querySelector('.sheet-back')) return;
    if (!m.spot && !guiding && onScreen(HIT.spot())) return coachOnce('spot');
    if (!m.hunt && (!guiding || gi === 6) && bushHit.some(b => ready(b[0])) && onScreen(HIT.bush())) return coachOnce('hunt');
    if (!m.fish && fishReady() && onScreen(fishHit)) return hintOnce('fish', '欸，注意閃亮的東西！');
    if (!m.gold && goldReady() && onScreen(goldHit)) return hintOnce('gold', '欸，注意閃亮的東西！');
    if (!m.firefly && fireflyOn() && onScreen(flyHit)) return hintOnce('firefly', '欸，沼澤那邊有東西在發光！');
    if (!m.rock && rockReady('river') && onScreen(HIT.rock())) return hintOnce('rock', '欸，河邊好像有奇怪的石頭！');
  }
  const WX = {
    spot: () => { const rs = SPOTS.filter(sp => bOpenIdx(sp.biome) && spotReady(sp)), sp = rs.find(q => q.biome === curB()) || rs[0]; return sp ? spotPos(sp)[0] : null; },
    bush: () => bushPos(0)[0], fish: () => PI2 * BW + BW * .5 + BW * .032 + 62,
    gold: () => { const [cx, hw] = riverBand(BW, .78); return RI2 * BW + cx - hw - 26; },
    rock: () => rockPos('river')[0],
    firefly: () => flyPos()[0],
  };
  Object.assign(farmAPI, {
    rect: k => { const b = HIT[k]?.(); if (!b) return null; const rc = cv.getBoundingClientRect(); return { left: rc.left + b[0], top: rc.top + b[1], right: rc.left + b[2], bottom: rc.top + b[3], width: b[2] - b[0], height: b[3] - b[1], getBoundingClientRect: null }; },
    reveal: k => { const wx = WX[k]?.(); if (wx != null) flyTo(wx - W / 2); return new Promise(r => setTimeout(r, 650)); },
    can: k => k === 'spot' || bOpenIdx(k === 'hunt' ? FI : k === 'fish' ? PI2 : k === 'firefly' ? SW_ : RI2),
    openPet: () => { const r = runtime.find(q => { const sx = q.x - cam; return sx > 0 && sx < W; }) || runtime[0]; if (r) { flyTo(r.x - W / 2); openCard(r); } },
    booth: () => enterBooth({ cur: curB(), biomeImg: biomeImage }),
    cur: () => curB(), bi: id => BIOMES.findIndex(b => b.id === id),
    petRect: gift => { const rc = cv.getBoundingClientRect(), r = runtime.find(q => (gift ? q.gift : q.box) && q.x - cam > 30 && q.x - cam < W - 30), b = r && (gift ? r.gift : r.box); return b ? { left: rc.left + b[0], top: rc.top + b[1], right: rc.left + b[2], bottom: rc.top + b[3], width: b[2] - b[0], height: b[3] - b[1] } : null; },
    showPet: () => { const r = runtime.find(q => q.x - cam > 30 && q.x - cam < W - 30) || runtime[0]; if (r) flyTo(r.x - W / 2); },
    canvas: () => cv,
  });
  return { unmount() { alive = false; ro.disconnect(); stopScene(); document.fonts?.removeEventListener?.('loadingdone', onFont); } };
}
