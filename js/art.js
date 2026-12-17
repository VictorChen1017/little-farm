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
  cactus: x => { x.beginPath(); x.roundRect(-5, -16, 10, 32, 5); paint(x, '#8cc084'); x.beginPath(); x.roundRect(-14, -6, 7, 12, 3.5); paint(x, '#8cc084'); x.beginPath(); x.roundRect(7, -10, 7, 12, 3.5); paint(x, '#8cc084'); },
  camera: x => { x.beginPath(); x.roundRect(-16, -9, 32, 22, 5); paint(x, '#fffaf0'); path(x, [[-6, -9], [-3, -14], [5, -14], [8, -9]]); paint(x, '#fffaf0'); E(x, 0, 2, 7, 7); paint(x, '#9bb7e8'); },
  hand: x => { x.beginPath(); x.roundRect(-4, -18, 8, 20, 4); paint(x, '#fbe3cc'); x.beginPath(); x.roundRect(-12, -2, 24, 18, 8); paint(x, '#fbe3cc'); },
  bush: x => { for (const [cx, cy, r, c] of [[-9, 4, 11, '#5f9e5c'], [9, 4, 11, '#6fae6a'], [0, -5, 12, '#7fbf78']]) { E(x, cx, cy, r, r * .85); paint(x, c, 1.6); } },
  twig: x => { path(x, [[-16, 10], [14, -8]]); paint(x, null, 5); x.strokeStyle = '#9a7356'; x.lineWidth = 3; x.stroke(); path(x, [[0, 2], [4, -10]]); paint(x, null, 2); },
  hammer: x => { path(x, [[-12, 14], [6, -4]]); paint(x, null, 5); x.strokeStyle = '#c9a27e'; x.lineWidth = 3; x.stroke(); x.save(); x.translate(8, -8); x.rotate(-.8); x.beginPath(); x.roundRect(-12, -5, 24, 10, 2); paint(x, '#a9a9a9'); x.restore(); },
  box: x => { path(x, [[-15, -12], [15, -12], [15, 14], [-15, 14]], 1); paint(x, '#c9a27e'); path(x, [[-15, -4], [15, -4]]); paint(x, null, 1.5); x.save(); x.translate(0, 5); x.scale(.35, .35); heart(x, '#f4a7b9'); x.restore(); },
  sprout: x => { path(x, [[0, 16], [0, -2]]); paint(x, null, 2.5); x.strokeStyle = '#6fae6a'; x.lineWidth = 1.5; x.stroke(); x.beginPath(); x.moveTo(0, -2); x.quadraticCurveTo(-16, -6, -14, -16); x.quadraticCurveTo(-2, -14, 0, -2); paint(x, '#9ed39b', 1.6); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(16, -2, 15, -12); x.quadraticCurveTo(3, -12, 0, 0); paint(x, '#9ed39b', 1.6); },
  millet: x => { path(x, [[-2, 18], [0, -16]]); paint(x, null, 2); for (let i = 0; i < 7; i++) { const y = -14 + i * 4.5; E(x, -4, y, 4.5, 3, -.5); paint(x, '#f0c75e', 1.2); E(x, 4, y + 2, 4.5, 3, .5); paint(x, '#f0c75e', 1.2); } },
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
