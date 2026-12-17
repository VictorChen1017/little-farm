// 自繪的手繪風小素材（取代 emoji）。每個都畫在約 -20..20 的方格裡。
import { ACC } from './acc.js';
const INK = '#4a3b32';
let seed = 1; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const jit = v => v + (rnd() - .5) * 1.2;
function path(x, pts, close) { x.beginPath(); x.moveTo(jit(pts[0][0]), jit(pts[0][1])); for (const p of pts.slice(1)) x.lineTo(jit(p[0]), jit(p[1])); if (close) x.closePath(); }
function paint(x, fill, lw = 2) { if (fill) { x.fillStyle = fill; x.fill(); } x.lineWidth = lw; x.strokeStyle = INK; x.lineJoin = x.lineCap = 'round'; x.stroke(); }
const E = (x, cx, cy, rx, ry, r = 0) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, r, 0, 7); };
function heart(x, c) { x.beginPath(); x.moveTo(0, 14); x.bezierCurveTo(-24, -2, -12, -22, 0, -8); x.bezierCurveTo(12, -22, 24, -2, 0, 14); paint(x, c); }
function star(x, c, r = 17, k = .45) { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * k : r; p.push([Math.cos(a) * rr, Math.sin(a) * rr]); } path(x, p, 1); paint(x, c); }
const A = {
  heart: x => heart(x, '#f4a7b9'), heartRed: x => heart(x, '#e5738f'), heartYellow: x => heart(x, '#f3d36b'), heartGreen: x => heart(x, '#9ed39b'),
  star: x => star(x, '#f3e27a'),
  sparkle: x => { x.beginPath(); x.moveTo(0, -18); x.quadraticCurveTo(3, -3, 18, 0); x.quadraticCurveTo(3, 3, 0, 18); x.quadraticCurveTo(-3, 3, -18, 0); x.quadraticCurveTo(-3, -3, 0, -18); paint(x, '#fff3a8', 1.6); },
  note: x => { E(x, -6, 10, 7, 5, -.4); paint(x, INK); path(x, [[0, 9], [0, -16], [11, -10], [11, -4], [0, -9]]); paint(x, null, 2.5); },
  dizzy: x => { x.beginPath(); for (let t = 0; t < 14; t += .2) { const r = t * 1.2; x.lineTo(Math.cos(t) * r, Math.sin(t) * r); } paint(x, null, 2.4); x.strokeStyle = '#c99be0'; x.lineWidth = 1.2; x.stroke(); },
  gift: x => { path(x, [[-14, -4], [14, -4], [14, 15], [-14, 15]], 1); paint(x, '#f4a7b9'); path(x, [[-16, -10], [16, -10], [16, -3], [-16, -3]], 1); paint(x, '#f6c1cf'); path(x, [[0, -10], [0, 15]]); paint(x, null, 4); x.strokeStyle = '#f3d36b'; x.lineWidth = 2; x.stroke(); E(x, -6, -14, 6, 4, .5); paint(x, '#f3d36b'); E(x, 6, -14, 6, 4, -.5); paint(x, '#f3d36b'); },
  alert: x => { x.beginPath(); x.roundRect(-11, -20, 22, 30, 9); x.moveTo(-3, 10); x.lineTo(0, 17); x.lineTo(4, 10); paint(x, '#fffaf0'); path(x, [[0, -13], [0, 0]]); paint(x, null, 3.5); E(x, 0, 5, 1.8, 1.8); paint(x, INK); },
  letter: x => { path(x, [[-17, -11], [17, -11], [17, 12], [-17, 12]], 1); paint(x, '#fffaf0'); path(x, [[-17, -11], [0, 3], [17, -11]]); paint(x, null); x.save(); x.translate(0, 3); x.scale(.4, .4); heart(x, '#e5738f'); x.restore(); },
  drop: x => { x.beginPath(); x.moveTo(0, -16); x.bezierCurveTo(4, -6, 12, 0, 12, 7); x.arc(0, 7, 12, 0, Math.PI); x.bezierCurveTo(-12, 0, -4, -6, 0, -16); paint(x, '#9fd3e0'); },
  firework: x => { const cs = ['#f4a7b9', '#f3d36b', '#9bb7e8', '#9ed39b']; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; x.beginPath(); x.moveTo(Math.cos(a) * 5, Math.sin(a) * 5); x.lineTo(Math.cos(a) * 18, Math.sin(a) * 18); x.lineWidth = 3; x.strokeStyle = cs[i % 4]; x.lineCap = 'round'; x.stroke(); } },
  confetti: x => { const cs = ['#f4a7b9', '#f3d36b', '#9bb7e8']; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i); x.fillStyle = cs[i % 3]; x.fillRect(6 + i, -2, 7, 4); x.restore(); } },
  pebble: x => { E(x, 0, 3, 15, 10, .1); paint(x, '#c9c3b8'); E(x, -4, 0, 4, 2); x.fillStyle = 'rgba(255,255,255,.6)'; x.fill(); },
  thought: x => { for (const [cx, cy, r] of [[-8, -4, 9], [4, -8, 10], [10, 2, 8], [-2, 4, 8]]) { E(x, cx, cy, r, r * .85); paint(x, '#fffaf0', 1.6); } E(x, -12, 12, 3, 3); paint(x, '#fffaf0', 1.4); },
  coin: x => { E(x, 0, 0, 15, 15); paint(x, '#f3d36b'); E(x, 0, 0, 9, 9); paint(x, null, 1.4); },
  torch: x => { path(x, [[-14, -5], [6, -5], [6, 5], [-14, 5]], 1); paint(x, '#9bb7e8'); path(x, [[6, -8], [13, -10], [13, 10], [6, 8]], 1); paint(x, '#fffaf0'); },
  cap: x => { x.save(); x.scale(.35, .35); ACC.gradcap.draw(x); x.restore(); },
  strawhat: x => { x.save(); x.scale(.38, .38); ACC.strawhat.draw(x); x.restore(); },
  zz: x => { x.font = '20px Iansui, sans-serif'; x.fillStyle = '#7f8fb8'; x.textAlign = 'center'; x.fillText('z', -4, 4); x.font = '14px Iansui'; x.fillText('z', 8, -6); },
  ball: x => { E(x, 0, 0, 14, 14); paint(x, '#fffaf0'); x.beginPath(); x.arc(0, 0, 14, -.6, .6); x.arc(0, 0, 14, Math.PI - .6, Math.PI + .6); x.fillStyle = '#e8956b'; x.fill(); E(x, 0, 0, 14, 14); paint(x, null); },
  yarn: x => { E(x, 0, 0, 14, 14); paint(x, '#f4a7b9'); for (const r of [-.6, 0, .6]) { x.beginPath(); x.ellipse(0, 0, 14, 5, r, 0, 7); x.lineWidth = 1.2; x.strokeStyle = '#e5738f'; x.stroke(); } path(x, [[12, 7], [20, 14], [16, 18]]); paint(x, null, 1.5); },
  leaf: x => { x.beginPath(); x.moveTo(-16, 8); x.quadraticCurveTo(0, -22, 16, -8); x.quadraticCurveTo(0, 18, -16, 8); paint(x, '#9ed39b'); path(x, [[-14, 7], [14, -7]]); paint(x, null, 1.2); },
  arrow: x => { path(x, [[-16, 8], [12, -6]]); paint(x, null, 2.5); path(x, [[12, -6], [6, -8], [8, -2]], 1); paint(x, INK, 1); path(x, [[-16, 8], [-20, 3], [-12, 6], [-18, 12]], 1); paint(x, '#f4a7b9', 1); },
  house: x => { path(x, [[-13, -2], [13, -2], [13, 14], [-13, 14]], 1); paint(x, '#f6e3c4'); path(x, [[-17, -1], [0, -16], [17, -1]], 1); paint(x, '#d98b6c'); path(x, [[3, 14], [3, 4], [9, 4], [9, 14]]); paint(x, '#b07c5a', 1.5); },
  flower: x => { for (let i = 0; i < 5; i++) { const a = i * 1.2566; E(x, Math.cos(a) * 9, Math.sin(a) * 9, 7, 7); paint(x, '#fffaf0', 1.5); } E(x, 0, 0, 6, 6); paint(x, '#f3d36b', 1.5); },
  tree: x => { path(x, [[-3, 4], [3, 4], [3, 18], [-3, 18]], 1); paint(x, '#9a7356', 1.5); E(x, 0, -5, 15, 13); paint(x, '#6fae6a'); E(x, -6, -2, 6, 5); x.fillStyle = 'rgba(255,255,255,.25)'; x.fill(); },
  lotus: x => { E(x, 0, 10, 17, 6); paint(x, '#7fbf78', 1.5); for (const [a, c] of [[-.6, '#f6c1cf'], [.6, '#f6c1cf'], [0, '#f4a7b9']]) { x.save(); x.rotate(a); E(x, 0, -4, 6, 12); paint(x, c, 1.5); x.restore(); } },
  river: x => { x.beginPath(); x.moveTo(-6, -17); x.quadraticCurveTo(-14, -2, -2, 6); x.quadraticCurveTo(8, 12, 4, 17); x.lineTo(16, 17); x.quadraticCurveTo(18, 6, 8, 0); x.quadraticCurveTo(0, -8, 4, -17); x.closePath(); paint(x, '#8ec9dc'); for (const [a, b] of [[-4, -8], [4, 6]]) { x.beginPath(); x.moveTo(a - 3, b); x.quadraticCurveTo(a, b - 3, a + 4, b); x.strokeStyle = '#fff'; x.lineWidth = 1.6; x.stroke(); } },
  reedicon: x => { for (const [a, h] of [[-7, 16], [0, 20], [7, 14]]) { path(x, [[a, 17], [a + 1, 17 - h * 1.4]]); paint(x, null, 2); x.beginPath(); x.roundRect(a - 2.5, 17 - h * 1.4 - 2, 5, 11, 2.5); paint(x, '#8a6a4f', 1.4); } E(x, 0, 17, 15, 3.5); paint(x, '#7fa596', 1.4); },
  acacia: x => { path(x, [[0, 17], [-2, 2], [-8, -6]]); paint(x, null, 3); x.strokeStyle = '#8a6a4f'; x.lineWidth = 2.2; x.stroke(); path(x, [[-2, 2], [7, -6]]); x.stroke(); E(x, 0, -9, 17, 6); paint(x, '#8fae5e', 1.8); },
  snowflake: x => { for (let k = 0; k < 3; k++) { x.save(); x.rotate(k * Math.PI / 3); path(x, [[0, -16], [0, 16]]); paint(x, null, 2.4); for (const sy of [-1, 1]) { path(x, [[-5, sy * 10], [0, sy * 6], [5, sy * 10]]); paint(x, null, 1.8); } x.restore(); } E(x, 0, 0, 3, 3); paint(x, '#cfe6f0', 1.4); },
  pine: x => { x.beginPath(); x.roundRect(-3, 8, 6, 9, 1); paint(x, '#8a6a4f', 1.6); for (let k = 0; k < 3; k++) { const w = 15 - k * 3.5, b = 10 - k * 8, t = b - 12; path(x, [[-w, b], [0, t], [w, b]], 1); paint(x, ['#4f8463', '#5b9470', '#68a37c'][k], 1.8); } path(x, [[-3, -13], [0, -18], [3, -13]], 1); paint(x, '#fbfdff', 1.2); },
  pinecone: x => { E(x, 0, 2, 10, 15); paint(x, '#a5754f'); for (let r = -10; r <= 12; r += 5) { x.beginPath(); x.moveTo(-9 + Math.abs(r) * .25, r); x.quadraticCurveTo(0, r + 4, 9 - Math.abs(r) * .25, r); x.lineWidth = 1.4; x.strokeStyle = '#4a3b32'; x.stroke(); } path(x, [[0, -13], [0, -18]]); paint(x, null, 2); },
  frostberry: x => { for (const [a, b] of [[-6, 4], [6, 4], [0, -5]]) { E(x, a, b, 7, 7); paint(x, '#9b7fd1', 1.6); E(x, a - 2, b - 2, 2.2, 2.2); x.fillStyle = '#fff'; x.fill(); } path(x, [[0, -12], [3, -18]]); paint(x, null, 1.6); },
  snowcone: x => { path(x, [[-11, 0], [11, 0], [5, 17], [-5, 17]], 1); paint(x, '#cfe6f0'); x.beginPath(); x.moveTo(-13, 0); x.quadraticCurveTo(-14, -16, 0, -16); x.quadraticCurveTo(14, -16, 13, 0); x.closePath(); paint(x, '#fbfdff'); x.beginPath(); x.moveTo(-8, -10); x.quadraticCurveTo(0, -4, 9, -11); x.lineWidth = 3; x.strokeStyle = '#e5738f'; x.stroke(); },
  icefish: x => { x.beginPath(); x.moveTo(-14, 0); x.quadraticCurveTo(0, -11, 12, 0); x.quadraticCurveTo(0, 11, -14, 0); paint(x, '#cfe6f0'); path(x, [[-12, 0], [-20, -7], [-19, 7]], 1); paint(x, '#cfe6f0'); E(x, 6, -2, 1.6, 1.6); paint(x, INK, 1); path(x, [[-4, -5], [-2, 5]]); paint(x, null, 1); path(x, [[1, -6], [3, 5]]); paint(x, null, 1); },
  cactus: x => { x.beginPath(); x.roundRect(-5, -16, 10, 32, 5); paint(x, '#8cc084'); x.beginPath(); x.roundRect(-14, -6, 7, 12, 3.5); paint(x, '#8cc084'); x.beginPath(); x.roundRect(7, -10, 7, 12, 3.5); paint(x, '#8cc084'); },
  camera: x => { x.beginPath(); x.roundRect(-16, -9, 32, 22, 5); paint(x, '#fffaf0'); path(x, [[-6, -9], [-3, -14], [5, -14], [8, -9]]); paint(x, '#fffaf0'); E(x, 0, 2, 7, 7); paint(x, '#9bb7e8'); },
  hand: x => { x.beginPath(); x.roundRect(-4, -18, 8, 20, 4); paint(x, '#fbe3cc'); x.beginPath(); x.roundRect(-12, -2, 24, 18, 8); paint(x, '#fbe3cc'); },
  bush: x => { for (const [cx, cy, r, c] of [[-9, 4, 11, '#5f9e5c'], [9, 4, 11, '#6fae6a'], [0, -5, 12, '#7fbf78']]) { E(x, cx, cy, r, r * .85); paint(x, c, 1.6); } },
  twig: x => { path(x, [[-16, 10], [14, -8]]); paint(x, null, 5); x.strokeStyle = '#9a7356'; x.lineWidth = 3; x.stroke(); path(x, [[0, 2], [4, -10]]); paint(x, null, 2); },
  hammer: x => { // 地質錘（尖頭岩石錘、藍色握把）
    x.save(); x.rotate(.5);
    x.beginPath(); x.roundRect(-3.5, -8, 7, 28, 3.5); paint(x, '#3f5fae'); for (let k = 0; k < 4; k++) { E(x, -1, 4 + k * 4, .9, .9); x.fillStyle = '#25407e'; x.fill(); E(x, 1.6, 6 + k * 4, .9, .9); x.fill(); }
    x.beginPath(); x.moveTo(-5, -14); x.lineTo(7, -14); x.lineTo(7, -7); x.lineTo(-5, -7); x.quadraticCurveTo(-14, -6, -21, 4); x.quadraticCurveTo(-15, -11, -5, -14); x.closePath(); paint(x, '#cfd3d8', 1.8);
    x.beginPath(); x.moveTo(-3, -12.5); x.lineTo(5, -12.5); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.2; x.stroke(); x.restore(); },
  box: x => { path(x, [[-15, -12], [15, -12], [15, 14], [-15, 14]], 1); paint(x, '#c9a27e'); path(x, [[-15, -4], [15, -4]]); paint(x, null, 1.5); x.save(); x.translate(0, 5); x.scale(.35, .35); heart(x, '#f4a7b9'); x.restore(); },
  sprout: x => { path(x, [[0, 16], [0, -2]]); paint(x, null, 2.5); x.strokeStyle = '#6fae6a'; x.lineWidth = 1.5; x.stroke(); x.beginPath(); x.moveTo(0, -2); x.quadraticCurveTo(-16, -6, -14, -16); x.quadraticCurveTo(-2, -14, 0, -2); paint(x, '#9ed39b', 1.6); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(16, -2, 15, -12); x.quadraticCurveTo(3, -12, 0, 0); paint(x, '#9ed39b', 1.6); },
  millet: x => { path(x, [[-2, 18], [0, -16]]); paint(x, null, 2); for (let i = 0; i < 7; i++) { const y = -14 + i * 4.5; E(x, -4, y, 4.5, 3, -.5); paint(x, '#f0c75e', 1.2); E(x, 4, y + 2, 4.5, 3, .5); paint(x, '#f0c75e', 1.2); } },
  abai: x => { // 阿拜：月桃葉包小米，棉繩綁著，切面看得到小米和肉
    x.beginPath(); x.moveTo(-18, -8); x.lineTo(8, -12); x.lineTo(14, 8); x.lineTo(-14, 12); x.closePath(); paint(x, '#8a8f5a', 1.8);
    for (const t of [-.6, -.2, .2]) { const ax = -18 + (8 + 18) * (t + .7) / 1.4, ay = -8 - 4 * (t + .7) / 1.4; path(x, [[ax, ay], [ax + 4, ay + 21]]); x.strokeStyle = '#fff6e6'; x.lineWidth = 2.4; x.stroke(); }
    E(x, 11, -2, 8, 11, -.25); paint(x, '#6f7a45', 1.8); E(x, 11, -2, 6, 8.6, -.25); paint(x, '#f2d27a', 1.2);
    for (let k = 0; k < 9; k++) { E(x, 8 + (k % 3) * 2.6, -8 + Math.floor(k / 3) * 4.5, .9, .9); x.fillStyle = '#fff0b8'; x.fill(); } E(x, 12, 0, 2.4, 3.6, .4); x.fillStyle = '#e9a0a0'; x.fill(); },
  meatSteak: x => { E(x, 0, 2, 16, 12, -.2); paint(x, '#c45a5a'); x.beginPath(); x.ellipse(0, 2, 11, 7, -.2, .3, 2.6); x.strokeStyle = '#f4e6d4'; x.lineWidth = 3; x.stroke(); E(x, 7, -3, 3, 3); paint(x, '#fff3dc', 1.4); },
  meatLeg: x => { path(x, [[6, 6], [14, 14]]); paint(x, null, 6); x.strokeStyle = '#fff3dc'; x.lineWidth = 3.5; x.stroke(); E(x, 15, 15, 3, 3); paint(x, '#fff3dc', 1.4); E(x, -3, -3, 12, 10, .7); paint(x, '#b5543f'); E(x, -6, -6, 4, 2.5, .7); x.fillStyle = 'rgba(255,255,255,.35)'; x.fill(); },
  meatRibs: x => { x.beginPath(); x.roundRect(-15, -9, 30, 18, 6); paint(x, '#c86a55'); for (let k = -1; k <= 1; k++) { path(x, [[k * 9, -13], [k * 9, 13]]); x.strokeStyle = '#fff3dc'; x.lineWidth = 3; x.stroke(); x.strokeStyle = INK; x.lineWidth = 1; x.stroke(); } },
  meatSmall: x => { path(x, [[-14, 12], [10, -12]]); paint(x, null, 2); x.strokeStyle = '#c9a27e'; x.lineWidth = 2.5; x.stroke(); for (const [a, b] of [[-6, 4], [1, -3], [7, -9]]) { x.beginPath(); x.roundRect(a - 5, b - 4, 10, 8, 3); paint(x, '#b9573f', 1.6); } },
  // 物品
  fish: x => { x.beginPath(); x.moveTo(-14, 0); x.quadraticCurveTo(0, -12, 12, 0); x.quadraticCurveTo(0, 12, -14, 0); paint(x, '#b9c6d6'); path(x, [[-12, 0], [-20, -7], [-19, 7]], 1); paint(x, '#b9c6d6'); E(x, 6, -2, 1.6, 1.6); paint(x, INK, 1); },
  bone: x => { path(x, [[-10, -3], [10, -3], [10, 3], [-10, 3]], 1); paint(x, '#fff3dc'); for (const [a, b] of [[-12, -5], [-12, 5], [12, -5], [12, 5]]) { E(x, a, b, 5, 5); paint(x, '#fff3dc'); } path(x, [[-10, -2], [10, -2], [10, 2], [-10, 2]], 1); x.fillStyle = '#fff3dc'; x.fill(); },
  carrot: x => { path(x, [[-6, -8], [6, -8], [0, 18]], 1); paint(x, '#f2a05b'); path(x, [[-1, -9], [-6, -18]]); paint(x, null, 2.5); x.strokeStyle = '#6fae6a'; x.stroke(); path(x, [[1, -9], [5, -18]]); paint(x, null, 2.5); x.strokeStyle = '#6fae6a'; x.stroke(); path(x, [[-3, 0], [1, 0]]); paint(x, null, 1.2); },
  veg: x => { for (const [a, c] of [[-.5, '#7fbf78'], [.5, '#7fbf78'], [0, '#9ed39b']]) { x.save(); x.rotate(a); x.beginPath(); x.moveTo(0, 14); x.quadraticCurveTo(-12, -4, 0, -16); x.quadraticCurveTo(12, -4, 0, 14); paint(x, c, 1.6); x.restore(); } path(x, [[0, 14], [0, -10]]); paint(x, null, 1.2); },
  bug: x => { E(x, 2, 2, 11, 6, -.2); paint(x, '#a8b86a'); E(x, -11, -1, 4, 4); paint(x, '#a8b86a'); path(x, [[-13, -4], [-18, -14]]); paint(x, null, 1.2); path(x, [[4, 7], [10, 15], [16, 12]]); paint(x, null, 1.5); },
  shrimp: x => { x.beginPath(); x.arc(0, 0, 12, -2.4, 1.6); x.lineWidth = 9; x.strokeStyle = INK; x.lineCap = 'round'; x.stroke(); x.lineWidth = 6.5; x.strokeStyle = '#f2a08a'; x.stroke(); path(x, [[-8, -10], [-18, -16]]); paint(x, null, 1.2); },
  berry: x => { x.beginPath(); x.moveTo(0, 16); x.bezierCurveTo(-16, 4, -14, -10, 0, -8); x.bezierCurveTo(14, -10, 16, 4, 0, 16); paint(x, '#e5738f'); path(x, [[-6, -9], [0, -15], [6, -9]]); paint(x, '#7fbf78', 1.5); for (const [a, b] of [[-5, -1], [4, 0], [0, 6]]) { E(x, a, b, 1, 1.5); x.fillStyle = '#fff3a8'; x.fill(); } },
  eggcake: x => { for (const [a, b] of [[-8, 2], [8, 2], [0, -6]]) { E(x, a, b, 9, 8); paint(x, '#f3c972'); } },
  lotusroot: x => { E(x, 0, 0, 16, 11); paint(x, '#f3e6d0'); for (const [a, b] of [[-7, -2], [0, -4], [7, -2], [-4, 4], [4, 4], [0, 0]]) { E(x, a, b, 2.2, 2.2); paint(x, '#fff', 1); } },
  waterlettuce: x => { E(x, 0, 10, 16, 4); x.fillStyle = 'rgba(159,211,224,.8)'; x.fill(); for (let i = 0; i < 5; i++) { x.save(); x.rotate(-1.2 + i * .6); x.beginPath(); x.moveTo(0, 6); x.quadraticCurveTo(-7, -6, 0, -14); x.quadraticCurveTo(7, -6, 0, 6); paint(x, '#9ed39b', 1.4); x.restore(); } },
  snail: x => { E(x, 0, 10, 16, 4); paint(x, '#c9b597', 1.5); x.beginPath(); for (let t = 0; t < 12; t += .3) { const r = 13 - t; x.lineTo(2 + Math.cos(t) * r, Math.sin(t) * r); } E(x, 2, 0, 13, 13); paint(x, '#d9a37a'); x.beginPath(); for (let t = 0; t < 12; t += .3) { const r = 12 - t; x.lineTo(2 + Math.cos(t) * r, Math.sin(t) * r); } paint(x, null, 1.4); path(x, [[-12, 6], [-16, -6]]); paint(x, null, 1.4); },
  headphones: x => { x.beginPath(); x.arc(0, 2, 14, Math.PI, 0); paint(x, null, 3.5); x.beginPath(); x.roundRect(-18, 0, 8, 14, 3); paint(x, '#9bb7e8'); x.beginPath(); x.roundRect(10, 0, 8, 14, 3); paint(x, '#9bb7e8'); },
  ticket: x => { x.save(); x.rotate(-.2); path(x, [[-17, -9], [17, -9], [17, -3], [14, 0], [17, 3], [17, 9], [-17, 9], [-17, 3], [-14, 0], [-17, -3]], 1); paint(x, '#f4a7b9'); x.setLineDash([2, 3]); path(x, [[7, -8], [7, 8]]); paint(x, null, 1); x.setLineDash([]); x.save(); x.translate(-4, 0); x.scale(.3, .3); star(x, '#fff3a8'); x.restore(); x.restore(); },
  scroll: x => { path(x, [[-12, -14], [12, -14], [12, 14], [-12, 14]], 1); paint(x, '#f6e3c4'); for (const y of [-6, 0, 6]) { path(x, [[-7, y], [7, y]]); paint(x, null, 1.2); } E(x, -12, -14, 3, 3); paint(x, '#e6c9a0', 1.2); E(x, 12, 14, 3, 3); paint(x, '#e6c9a0', 1.2); },
  mic: x => { x.beginPath(); x.roundRect(-7, -17, 14, 18, 7); paint(x, '#a9a9a9'); path(x, [[0, 1], [0, 16]]); paint(x, null, 3); path(x, [[-7, 16], [7, 16]]); paint(x, null, 2.5); },
  radio: x => { x.beginPath(); x.roundRect(-16, -8, 32, 20, 4); paint(x, '#e8956b'); E(x, -7, 2, 5, 5); paint(x, '#fffaf0', 1.4); path(x, [[3, -1], [12, -1]]); paint(x, null, 1.2); path(x, [[3, 4], [12, 4]]); paint(x, null, 1.2); path(x, [[8, -8], [14, -18]]); paint(x, null, 1.8); },
  paper: x => { path(x, [[-12, -16], [6, -16], [12, -10], [12, 16], [-12, 16]], 1); paint(x, '#fffaf0'); for (const y of [-6, -1, 4]) { path(x, [[-7, y], [7, y]]); paint(x, null, 1.1); } E(x, 4, 11, 4, 4); paint(x, '#d96c6c', 1.2); },
  film: x => { x.beginPath(); x.roundRect(-16, -11, 32, 22, 3); paint(x, '#5b5560'); for (let i = -12; i <= 12; i += 6) { x.fillStyle = '#fffaf0'; x.fillRect(i - 1.5, -9, 3, 3); x.fillRect(i - 1.5, 6, 3, 3); } x.fillStyle = '#9bb7e8'; x.fillRect(-10, -4, 20, 8); },
  clay: x => { E(x, 0, 4, 16, 10); paint(x, '#c87f5a'); E(x, -4, 0, 5, 2); x.fillStyle = 'rgba(255,255,255,.3)'; x.fill(); },
  petal: x => { for (let i = 0; i < 2; i++) { x.save(); x.translate(i * 9 - 4, i * 5 - 2); x.rotate(i - .4); x.beginPath(); x.moveTo(0, 10); x.quadraticCurveTo(-10, 0, -3, -10); x.lineTo(0, -6); x.lineTo(3, -10); x.quadraticCurveTo(10, 0, 0, 10); paint(x, '#f6c1cf', 1.5); x.restore(); } },
  feather: x => { x.save(); x.rotate(.6); x.beginPath(); x.moveTo(0, -18); x.quadraticCurveTo(10, -4, 0, 14); x.quadraticCurveTo(-10, -4, 0, -18); paint(x, '#fffaf0', 1.5); path(x, [[0, -16], [0, 18]]); paint(x, null, 1.4); x.restore(); },
  rice: x => { E(x, 0, 6, 15, 9); paint(x, '#c9a27e'); for (const [a, b] of [[-6, 0], [0, -3], [6, 0], [-2, 3], [4, 3], [-8, 4]]) { E(x, a, b, 3, 2, .4); paint(x, '#fffaf0', 1); } },
  bean: x => { for (const [a, b, r] of [[-6, 2, .3], [5, -2, -.4], [2, 8, .1]]) { E(x, a, b, 7, 5, r); paint(x, '#a8434a', 1.5); } },
  goldflake: x => { for (const [a, b, r] of [[-8, 3, 7], [6, -5, 6], [8, 8, 5], [-3, -10, 4.5]]) { path(x, [[a - r, b], [a, b - r], [a + r * .8, b + r * .3], [a - r * .2, b + r]], 1); paint(x, '#f2cf4a', 1.2); } },
  nugget: x => { path(x, [[-12, 4], [-8, -8], [2, -11], [11, -4], [12, 6], [2, 11], [-9, 10]], 1); paint(x, '#e8b938', 2); path(x, [[-5, -4], [1, -7], [5, -3]]); x.strokeStyle = '#fff3b8'; x.lineWidth = 2; x.stroke(); },
  goldpan: x => { E(x, 0, 4, 16, 8); paint(x, '#8f8a84', 2); E(x, 0, 5, 11, 5); paint(x, '#6f6a64', 1); for (const [a, b] of [[-4, 4], [3, 6], [5, 3]]) { E(x, a, b, 1.8, 1.8); paint(x, '#f2cf4a', .8); } },
  honey: x => { x.beginPath(); x.roundRect(-12, -8, 24, 22, 6); paint(x, '#f3c24a'); path(x, [[-13, -10], [13, -10], [13, -5], [-13, -5]], 1); paint(x, '#c9a27e', 1.4); path(x, [[-12, 0], [-6, 0], [-6, 6]]); paint(x, null, 1.2); },
  cloth: x => { path(x, [[-14, -12], [14, -14], [16, 12], [-12, 14]], 1); paint(x, '#9bb7e8'); x.setLineDash([2, 2]); path(x, [[-10, -8], [11, -10], [12, 9], [-8, 10]], 1); paint(x, null, 1); x.setLineDash([]); },
  // 自創飼料
  onigiri: x => { path(x, [[0, -16], [16, 12], [-16, 12]], 1); paint(x, '#fffaf0'); path(x, [[-7, 4], [7, 4], [7, 12], [-7, 12]], 1); paint(x, '#3d3a40', 1.4); },
  donut: x => { E(x, 0, 0, 16, 14); paint(x, '#e8b07a'); E(x, 0, -1, 13, 11); paint(x, '#f4a7b9', 1.4); E(x, 0, 0, 5, 4); paint(x, '#fffaf0', 1.6); },
  boba: x => { path(x, [[-11, -8], [11, -8], [8, 18], [-8, 18]], 1); paint(x, '#e6c9a0'); path(x, [[4, -8], [8, -20]]); paint(x, null, 3); for (const [a, b] of [[-4, 12], [2, 14], [-1, 9], [5, 10]]) { E(x, a, b, 2.2, 2.2); paint(x, '#4a3b32', 1); } },
  choco: x => { x.beginPath(); x.roundRect(-12, -16, 24, 32, 2); paint(x, '#8c5a3c'); for (const y of [-6, 4]) { path(x, [[-12, y], [12, y]]); paint(x, null, 1.2); } path(x, [[0, -16], [0, 16]]); paint(x, null, 1.2); },
  pizza: x => { path(x, [[-14, -12], [14, -12], [0, 18]], 1); paint(x, '#f3d36b'); path(x, [[-15, -14], [15, -14], [14, -9], [-14, -9]], 1); paint(x, '#d9a06b', 1.4); E(x, -3, -3, 3, 3); paint(x, '#d96c6c', 1); E(x, 4, 3, 3, 3); paint(x, '#d96c6c', 1); },
  chili: x => { x.beginPath(); x.moveTo(-10, -10); x.quadraticCurveTo(16, -12, 12, 16); x.quadraticCurveTo(0, 0, -10, -4); x.closePath(); paint(x, '#d9534f'); path(x, [[-10, -7], [-16, -14]]); paint(x, null, 2.5); x.strokeStyle = '#6fae6a'; x.stroke(); },
  mushroom: x => { path(x, [[-5, 0], [5, 0], [6, 14], [-6, 14]], 1); paint(x, '#fffaf0'); x.beginPath(); x.moveTo(-16, 2); x.quadraticCurveTo(0, -24, 16, 2); x.closePath(); paint(x, '#d96c6c'); E(x, -5, -6, 2.5, 2.5); x.fillStyle = '#fff'; x.fill(); E(x, 6, -4, 2, 2); x.fill(); },
  gem: x => { path(x, [[-14, -6], [-7, -14], [7, -14], [14, -6], [0, 16]], 1); paint(x, '#9fd3e0'); path(x, [[-14, -6], [14, -6]]); paint(x, null, 1.2); path(x, [[-7, -14], [-3, -6], [0, 16], [3, -6], [7, -14]]); paint(x, null, 1.1); },
  book: x => { path(x, [[-16, -12], [0, -9], [16, -12], [16, 13], [0, 16], [-16, 13]], 1); paint(x, '#fffaf0'); path(x, [[0, -9], [0, 16]]); paint(x, null, 1.4); path(x, [[-16, -12], [-16, 13], [0, 16], [0, -9]], 1); x.fillStyle = 'rgba(155,183,232,.5)'; x.fill(); },
  bear: x => { E(x, -10, -10, 5, 5); paint(x, '#c9a27e'); E(x, 10, -10, 5, 5); paint(x, '#c9a27e'); E(x, 0, 2, 14, 13); paint(x, '#c9a27e'); E(x, 0, 6, 6, 4); paint(x, '#f6e3c4', 1.2); E(x, -5, -1, 1.5, 1.5); paint(x, INK, 1); E(x, 5, -1, 1.5, 1.5); paint(x, INK, 1); },
  rainbow: x => { ['#d96c6c', '#f3d36b', '#9ed39b', '#9bb7e8'].forEach((c, i) => { x.beginPath(); x.arc(0, 10, 16 - i * 3.5, Math.PI, 0); x.lineWidth = 3.5; x.strokeStyle = c; x.stroke(); }); E(x, -14, 11, 5, 3); paint(x, '#fffaf0', 1.2); E(x, 14, 11, 5, 3); paint(x, '#fffaf0', 1.2); },
  // 介面
  pencil: x => { x.save(); x.rotate(.8); x.beginPath(); x.rect(-4, -16, 8, 24); paint(x, '#f3d36b'); path(x, [[-4, 8], [4, 8], [0, 17]], 1); paint(x, '#f6e3c4'); x.beginPath(); x.rect(-4, -19, 8, 4); paint(x, '#f4a7b9'); x.restore(); },
  eraser: x => { x.save(); x.rotate(-.4); x.beginPath(); x.roundRect(-14, -7, 28, 14, 3); paint(x, '#f4a7b9'); x.beginPath(); x.rect(2, -7, 12, 14); paint(x, '#9bb7e8'); x.restore(); },
  bucket: x => { path(x, [[-12, -6], [12, -6], [9, 16], [-9, 16]], 1); paint(x, '#9bb7e8'); x.beginPath(); x.arc(0, -6, 12, Math.PI, 0); paint(x, null, 1.8); x.beginPath(); x.moveTo(-12, -6); x.quadraticCurveTo(-18, 4, -14, 10); paint(x, null, 3); x.strokeStyle = '#e8956b'; x.lineWidth = 2; x.stroke(); },
  trash: x => { path(x, [[-11, -8], [11, -8], [9, 16], [-9, 16]], 1); paint(x, '#e6dccb'); path(x, [[-14, -10], [14, -10]]); paint(x, null, 2.5); path(x, [[-4, -10], [-4, -14], [4, -14], [4, -10]]); paint(x, null, 1.6); for (const a of [-4, 0, 4]) { path(x, [[a, -3], [a, 11]]); paint(x, null, 1.2); } },
  dice: x => { x.beginPath(); x.roundRect(-14, -14, 28, 28, 6); paint(x, '#fffaf0'); for (const [a, b] of [[-6, -6], [6, 6], [0, 0]]) { E(x, a, b, 2.4, 2.4); x.fillStyle = a ? INK : '#d96c6c'; x.fill(); } },
  gear: x => { x.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 11 : 16; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); paint(x, '#c9c3b8'); E(x, 0, 0, 5, 5); paint(x, '#fffaf0', 1.5); },
  medal: x => { path(x, [[-8, -18], [-2, -2], [2, -2], [8, -18]]); paint(x, null, 3); x.strokeStyle = '#9bb7e8'; x.lineWidth = 2; x.stroke(); E(x, 0, 6, 10, 10); paint(x, '#f3d36b'); x.save(); x.translate(0, 6); x.scale(.35, .35); star(x, '#fff3a8'); x.restore(); },
  magnifier: x => { E(x, -4, -4, 10, 10); paint(x, 'rgba(159,211,224,.5)', 2.5); path(x, [[4, 4], [15, 15]]); paint(x, null, 4); },
  pouch: x => { x.beginPath(); x.moveTo(-8, -8); x.quadraticCurveTo(-18, 14, 0, 15); x.quadraticCurveTo(18, 14, 8, -8); x.closePath(); paint(x, '#e6c9a0'); path(x, [[-9, -8], [9, -8]]); paint(x, null, 2.2); x.strokeStyle = '#d96c6c'; x.lineWidth = 1.5; x.stroke(); },
  cookie: x => { E(x, 0, 0, 15, 15); paint(x, '#e0b07a'); for (const [a, b] of [[-5, -5], [5, -2], [-2, 6], [6, 7]]) { E(x, a, b, 2, 2); x.fillStyle = '#6b4a35'; x.fill(); } },
  dress: x => { path(x, [[-6, -16], [6, -16], [8, -6], [16, 16], [-16, 16], [-8, -6]], 1); paint(x, '#9fd3e0'); path(x, [[-8, -6], [8, -6]]); paint(x, null, 1.4); },
  backpack: x => { x.beginPath(); x.roundRect(-13, -12, 26, 28, 8); paint(x, '#e8956b'); x.beginPath(); x.roundRect(-8, 2, 16, 10, 3); paint(x, '#f2b880', 1.4); x.beginPath(); x.arc(0, -12, 6, Math.PI, 0); paint(x, null, 2); },
  lock: x => { x.beginPath(); x.arc(0, -4, 8, Math.PI, 0); paint(x, null, 3); x.beginPath(); x.roundRect(-12, -4, 24, 18, 4); paint(x, '#f3d36b'); E(x, 0, 4, 2, 3); paint(x, INK, 1); },
  butterfly: x => { for (const s of [-1, 1]) { E(x, s * 8, -5, 8, 9, s * .4); paint(x, '#c99be0', 1.5); E(x, s * 7, 7, 6, 6); paint(x, '#f4a7b9', 1.5); } path(x, [[0, -10], [0, 12]]); paint(x, null, 2.5); },
  vine: x => { x.save(); x.scale(.32, .32); ACC.vine.draw(x); x.restore(); },
  gradcap: x => { x.save(); x.scale(.35, .35); ACC.gradcap.draw(x); x.restore(); },
  flowercrown: x => { x.save(); x.scale(.33, .33); ACC.flowercrown.draw(x); x.restore(); },
  necklace: x => { x.save(); x.scale(.34, .34); ACC.necklace.draw(x); x.restore(); },
  featherpin: x => { x.save(); x.scale(.34, .34); ACC.featherpin.draw(x); x.restore(); },
  knitcap: x => { x.save(); x.scale(.34, .34); ACC.knitcap.draw(x); x.restore(); },
  mochi: x => { E(x, 0, 6, 15, 10); paint(x, '#fffaf0'); E(x, 0, 0, 11, 8); paint(x, '#fdf6ee', 1.4); E(x, -4, -2, 2.5, 1.5); x.fillStyle = 'rgba(244,167,185,.7)'; x.fill(); },
  salad: x => { x.beginPath(); x.moveTo(-17, -2); x.quadraticCurveTo(0, 22, 17, -2); x.closePath(); paint(x, '#fffaf0'); for (const [a, b, c] of [[-8, -5, '#7fbf78'], [6, -6, '#9ed39b'], [0, -9, '#e8956b'], [-2, -3, '#7fbf78']]) { E(x, a, b, 6, 4); paint(x, c, 1.2); } },
  fishsoup: x => { x.beginPath(); x.moveTo(-17, -4); x.quadraticCurveTo(0, 22, 17, -4); x.closePath(); paint(x, '#f6e3c4'); E(x, 0, -4, 17, 4); paint(x, '#cfe6f0', 1.4); E(x, -5, -4, 5, 2); paint(x, '#b9c6d6', 1); E(x, 6, -4, 3, 1.5); paint(x, '#7fbf78', 1); for (const k of [-6, 0, 6]) { path(x, [[k, -10], [k + 2, -16]]); x.strokeStyle = 'rgba(74,59,50,.4)'; x.lineWidth = 1.4; x.stroke(); } },
  jam: x => { x.beginPath(); x.roundRect(-11, -8, 22, 24, 4); paint(x, '#c4486a'); x.beginPath(); x.roundRect(-13, -14, 26, 8, 3); paint(x, '#f6e3c4'); x.beginPath(); x.roundRect(-7, 0, 14, 9, 2); paint(x, '#fffaf0', 1); },
  skewer: x => { path(x, [[-16, 14], [14, -14]]); paint(x, null, 2); x.strokeStyle = '#c9a27e'; x.lineWidth = 2.5; x.stroke(); for (const [a, b] of [[-7, 5], [1, -2], [8, -9]]) { x.beginPath(); x.moveTo(a - 6, b + 2); x.quadraticCurveTo(a, b - 9, a + 6, b + 2); x.closePath(); paint(x, '#b5543f', 1.4); } },
  rod: x => { path(x, [[-14, 16], [12, -16]]); paint(x, null, 2.5); x.strokeStyle = '#8a6a4f'; x.lineWidth = 3; x.stroke(); x.beginPath(); x.moveTo(12, -16); x.quadraticCurveTo(18, 0, 14, 10); x.strokeStyle = 'rgba(74,59,50,.6)'; x.lineWidth = 1.2; x.stroke(); E(x, 14, 12, 3.5, 3.5); paint(x, '#e5738f', 1.2); },
  pottery: x => { x.save(); x.scale(.38, .38); ACC.pottery.draw(x); x.restore(); },
  jar: x => { x.beginPath(); x.roundRect(-13, -10, 26, 26, 7); paint(x, 'rgba(220,236,240,.85)'); x.beginPath(); x.roundRect(-11, -16, 22, 7, 2); paint(x, '#d98b6c'); for (const [a, b] of [[-5, 4], [4, 8], [0, 11], [6, 1]]) { E(x, a, b, 4, 4); paint(x, '#e0b07a', 1); } },
  cactusflower: x => { x.beginPath(); x.roundRect(-6, -2, 12, 18, 6); paint(x, '#8cc084'); for (let i = 0; i < 6; i++) { x.save(); x.translate(0, -6); x.rotate(i * 1.047); E(x, 0, -6, 4, 7); paint(x, '#f4a7b9', 1.4); x.restore(); } E(x, 0, -6, 3, 3); paint(x, '#f3d36b', 1); },
  cactusice: x => { path(x, [[-12, -4], [12, -4], [5, 16], [-5, 16]], 1); paint(x, '#f6e3c4'); x.beginPath(); x.moveTo(-13, -4); x.quadraticCurveTo(-14, -18, 0, -18); x.quadraticCurveTo(14, -18, 13, -4); x.closePath(); paint(x, '#d77bb8'); E(x, -3, -12, 3, 2); x.fillStyle = 'rgba(255,255,255,.6)'; x.fill(); },
  desertrose: x => { for (const [a, r, c] of [[-.9, 10, '#e2c3a3'], [.9, 10, '#e2c3a3'], [0, 12, '#d9b08c'], [-.4, 8, '#ecd3b8'], [.4, 8, '#ecd3b8']]) { x.save(); x.rotate(a); E(x, 0, -6, r * .5, r); paint(x, c, 1.4); x.restore(); } E(x, 0, 6, 14, 5); paint(x, '#c9b597', 1.4); },
  magicmush: x => { path(x, [[-5, 0], [5, 0], [6, 14], [-6, 14]], 1); paint(x, '#fffaf0'); x.beginPath(); x.moveTo(-16, 2); x.quadraticCurveTo(0, -24, 16, 2); x.closePath(); paint(x, '#c99be0'); for (const [a, b, c] of [[-6, -6, '#9fd3e0'], [5, -8, '#f3e27a'], [1, -2, '#f4a7b9']]) { E(x, a, b, 2.6, 2.6); x.fillStyle = c; x.fill(); } },
};
const cache = new Map();
export function sprite(name, px = 48) {
  const k = name + px; let c = cache.get(k); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d');
  x.translate(px / 2, px / 2); x.scale(px / 48, px / 48); seed = name.length * 97 + 7; (A[name] || A.sparkle)(x);
  cache.set(k, c); return c;
}
export function draw(x, name, cx, cy, size = 24) { x.drawImage(sprite(name, Math.round(size * 2)), cx - size / 2, cy - size / 2, size, size); }
export function el(name, size = 32, cls = '') { const s = sprite(name, size * 2), c = document.createElement('canvas'); c.width = c.height = size * 2; c.style.width = c.style.height = size + 'px'; c.className = 'art ' + cls; c.getContext('2d').drawImage(s, 0, 0); return c; }
export const has = n => n in A;
