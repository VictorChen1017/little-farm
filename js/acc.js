import { S } from './store.js';
import { spriteOf, drawSprite, INK } from './render.js';
// 內建飾品：在約 100×100 的區域內、以 (0,0) 為中心繪製
const ln = (x, w = 5) => { x.lineWidth = w; x.strokeStyle = INK; x.lineJoin = x.lineCap = 'round'; };
const shape = (x, col, f) => { x.beginPath(); f(); x.fillStyle = col; x.fill(); ln(x); x.stroke(); };
const ell = (x, cx, cy, rx, ry, r = 0) => x.ellipse(cx, cy, rx, ry, r, 0, 7);
const poly = (x, pts) => { x.moveTo(...pts[0]); for (const p of pts.slice(1)) x.lineTo(...p); x.closePath(); };
function star(x, r, col) { shape(x, col, () => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; p.push([Math.cos(a) * rr, Math.sin(a) * rr]); } poly(x, p); }); }

export const ACC = {
  bow: { name: '蝴蝶結', price: 0, draw(x) { shape(x, '#f4a7b9', () => poly(x, [[0, 0], [-45, -28], [-45, 28]])); shape(x, '#f4a7b9', () => poly(x, [[0, 0], [45, -28], [45, 28]])); shape(x, '#e57f98', () => ell(x, 0, 0, 12, 14)); } },
  flower: { name: '小花', price: 0, draw(x) { for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; shape(x, '#fff3f6', () => ell(x, Math.cos(a) * 24, Math.sin(a) * 24, 18, 18)); } shape(x, '#f3d36b', () => ell(x, 0, 0, 14, 14)); } },
  partyhat: { name: '派對帽', price: 0, season: 'bday', draw(x) { shape(x, '#9bb7e8', () => poly(x, [[0, -55], [-35, 40], [35, 40]])); ln(x, 4); x.strokeStyle = '#f4a7b9'; x.beginPath(); x.moveTo(-14, -12); x.lineTo(20, 0); x.moveTo(-24, 16); x.lineTo(28, 22); x.stroke(); shape(x, '#f3d36b', () => ell(x, 0, -58, 11, 11)); } },
  cake: { name: '小蛋糕', price: 0, season: 'bday', draw(x) { shape(x, '#f6d6a8', () => x.rect(-38, -5, 76, 42)); shape(x, '#fff', () => { x.moveTo(-40, -5); for (let i = 0; i <= 8; i++) x.quadraticCurveTo(-40 + i * 10 - 5, i % 2 ? 12 : -14, -40 + i * 10, -5); x.lineTo(40, -14); x.lineTo(-40, -14); x.closePath(); }); shape(x, '#e8956b', () => x.rect(-4, -40, 8, 26)); shape(x, '#f3d36b', () => ell(x, 0, -48, 6, 9)); shape(x, '#d96c6c', () => ell(x, 0, -20, 7, 7)); } },
  strawhat: { name: '草帽', price: 8, draw(x) { shape(x, '#f0d58c', () => ell(x, 0, 18, 58, 16)); shape(x, '#f0d58c', () => { x.moveTo(-32, 16); x.bezierCurveTo(-32, -40, 32, -40, 32, 16); x.closePath(); }); shape(x, '#d96c6c', () => x.rect(-31, 2, 62, 10)); } },
  scarf: { name: '圍巾', price: 8, draw(x) { shape(x, '#d96c6c', () => { x.moveTo(-55, -12); x.quadraticCurveTo(0, 12, 55, -12); x.lineTo(55, 6); x.quadraticCurveTo(0, 32, -55, 6); x.closePath(); }); shape(x, '#d96c6c', () => poly(x, [[18, 10], [40, 10], [36, 58], [16, 54]])); ln(x, 4); x.strokeStyle = '#fff3e6'; x.beginPath(); x.moveTo(20, 30); x.lineTo(37, 32); x.stroke(); } },
  glasses: { name: '圓眼鏡', price: 6, draw(x) { ln(x, 6); x.beginPath(); ell(x, -24, 0, 19, 19); x.moveTo(24 + 19, 0); ell(x, 24, 0, 19, 19); x.moveTo(-5, -2); x.quadraticCurveTo(0, -8, 5, -2); x.stroke(); x.fillStyle = 'rgba(255,255,255,.35)'; x.fill(); } },
  leaf: { name: '葉子帽', price: 5, draw(x) { shape(x, '#9ed39b', () => { x.moveTo(-45, 10); x.quadraticCurveTo(0, -50, 45, -10); x.quadraticCurveTo(0, 40, -45, 10); }); ln(x, 3); x.beginPath(); x.moveTo(-40, 8); x.quadraticCurveTo(0, -6, 40, -8); x.stroke(); } },
  balloon: { name: '氣球', price: 10, season: 'bday', draw(x) { ln(x, 3); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(14, 30, -14, 60, 0, 95); x.stroke(); shape(x, '#f2b880', () => ell(x, 0, -40, 30, 38)); } },
  crown: { name: '皇冠', price: 15, season: 'bday', draw(x) { shape(x, '#f3d36b', () => poly(x, [[-40, 25], [-44, -25], [-20, 0], [0, -35], [20, 0], [44, -25], [40, 25]])); shape(x, '#d96c6c', () => ell(x, 0, 10, 7, 7)); shape(x, '#9bb7e8', () => ell(x, -24, 12, 5, 5)); shape(x, '#9bb7e8', () => ell(x, 24, 12, 5, 5)); } },
  backpack: { name: '小背包', price: 10, draw(x) { shape(x, '#c9a27e', () => x.roundRect(-35, -35, 70, 75, 18)); shape(x, '#e8956b', () => x.roundRect(-35, -35, 70, 32, [18, 18, 6, 6])); shape(x, '#f3d36b', () => ell(x, 0, -2, 6, 6)); } },
  star: { name: '星星髮夾', price: 5, draw(x) { star(x, 32, '#f3e27a'); } },
  ribbon: { name: '格紋領結', price: 6, draw(x) { shape(x, '#9bb7e8', () => poly(x, [[0, 0], [-38, -20], [-38, 20]])); shape(x, '#9bb7e8', () => poly(x, [[0, 0], [38, -20], [38, 20]])); shape(x, '#7f9fd6', () => ell(x, 0, 0, 9, 11)); } },
  heartpin: { name: '愛心貼紙', price: 4, draw(x) { shape(x, '#f4a7b9', () => { x.moveTo(0, 30); x.bezierCurveTo(-50, -5, -25, -45, 0, -18); x.bezierCurveTo(25, -45, 50, -5, 0, 30); }); } },
  vine: { name: '附生植物', price: null, draw(x) { ln(x, 5); x.strokeStyle = '#6f9e5a'; x.beginPath(); x.moveTo(-55, -10); x.bezierCurveTo(-20, 20, 20, -30, 55, 0); x.stroke(); for (const [px, py, d] of [[-40, 0, 30], [-10, 0, 45], [20, -8, 25], [45, -2, 40]]) { ln(x, 3); x.strokeStyle = '#6f9e5a'; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 6, py + d / 2, px, py + d); x.stroke(); shape(x, '#9ed39b', () => ell(x, px, py + d, 8, 5, .5)); } } },
  gradcap: { name: '學士帽', price: null, draw(x) { shape(x, '#3d3a40', () => x.rect(-24, -6, 48, 24)); shape(x, '#3d3a40', () => poly(x, [[0, -30], [-58, -10], [0, 8], [58, -10]])); ln(x, 3); x.strokeStyle = '#f3d36b'; x.beginPath(); x.moveTo(0, -11); x.lineTo(40, -4); x.lineTo(40, 26); x.stroke(); shape(x, '#f3d36b', () => ell(x, 40, 30, 5, 7)); } },
  flowercrown: { name: '花圈', price: null, draw(x) { ln(x, 5); x.strokeStyle = '#6f9e5a'; x.beginPath(); ell(x, 0, 0, 52, 18); x.stroke(); for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6, px = Math.cos(a) * 50, py = Math.sin(a) * 16; shape(x, ['#f4a7b9', '#fff3f6', '#f3e27a', '#c99be0'][i % 4], () => ell(x, px, py, 11, 11)); shape(x, '#f3d36b', () => ell(x, px, py, 4, 4)); } } },
  necklace: { name: '石頭項鍊', price: null, draw(x) { ln(x, 3); x.beginPath(); x.moveTo(-48, -22); x.quadraticCurveTo(0, 40, 48, -22); x.stroke(); for (const [px, py, c] of [[-30, 6, '#c9c3b8'], [-12, 16, '#b9b2a6'], [12, 16, '#d8d0c2'], [30, 6, '#c9c3b8']]) shape(x, c, () => ell(x, px, py, 8, 7)); shape(x, '#9bb7e8', () => ell(x, 0, 22, 11, 12)); } },
  featherpin: { name: '羽毛髮夾', price: null, draw(x) { shape(x, '#fffaf0', () => { x.moveTo(-10, 40); x.quadraticCurveTo(-30, -10, 10, -50); x.quadraticCurveTo(26, -6, -10, 40); }); ln(x, 3); x.beginPath(); x.moveTo(-10, 40); x.quadraticCurveTo(-2, 0, 8, -44); x.stroke(); shape(x, '#e8956b', () => x.roundRect(-22, 28, 26, 10, 4)); } },
  knitcap: { name: '毛線帽', price: null, draw(x) { shape(x, '#e57f98', () => { x.moveTo(-42, 18); x.bezierCurveTo(-42, -46, 42, -46, 42, 18); x.closePath(); }); shape(x, '#fff3f6', () => x.roundRect(-46, 8, 92, 20, 8)); shape(x, '#fff3f6', () => ell(x, 0, -38, 12, 12)); ln(x, 3); x.beginPath(); for (const px of [-20, 0, 20]) { x.moveTo(px, -24); x.lineTo(px, 6); } x.stroke(); } },
  pottery: { name: '陶器', price: null, draw(x) { shape(x, '#c87f5a', () => { x.moveTo(-14, -40); x.lineTo(14, -40); x.quadraticCurveTo(10, -26, 30, -8); x.quadraticCurveTo(48, 20, 22, 40); x.lineTo(-22, 40); x.quadraticCurveTo(-48, 20, -30, -8); x.quadraticCurveTo(-10, -26, -14, -40); }); ln(x, 3); x.strokeStyle = '#f6e3c4'; x.beginPath(); x.moveTo(-30, 6); x.quadraticCurveTo(0, 16, 30, 6); x.stroke(); } },
  // 季節飾品（雜貨攤用小星星買）
  santahat: { name: '聖誕帽', price: 20, season: 'xmas', draw(x) { shape(x, '#d9534f', () => { x.moveTo(-42, 18); x.quadraticCurveTo(-30, -40, 10, -44); x.quadraticCurveTo(40, -46, 48, -10); x.quadraticCurveTo(26, -24, 34, 18); x.closePath(); }); shape(x, '#fffaf0', () => x.roundRect(-48, 10, 90, 20, 10)); shape(x, '#fffaf0', () => ell(x, 50, -10, 11, 11)); } },
  antler: { name: '麋鹿角', price: 18, season: 'xmas', draw(x) { x.lineCap = 'round'; for (const sd of [-1, 1]) { ln(x, 11); x.beginPath(); x.moveTo(sd * 18, 30); x.quadraticCurveTo(sd * 22, -10, sd * 40, -40); x.moveTo(sd * 24, 0); x.lineTo(sd * 48, -8); x.moveTo(sd * 31, -22); x.lineTo(sd * 22, -44); x.stroke(); x.strokeStyle = '#b07a52'; x.lineWidth = 6; x.stroke(); } } },
  xmasbell: { name: '聖誕鈴鐺', price: 12, season: 'xmas', draw(x) { for (const sd of [-1, 1]) shape(x, '#f3d36b', () => { x.moveTo(sd * 18 - 20, 20); x.quadraticCurveTo(sd * 18 - 20, -26, sd * 18, -26); x.quadraticCurveTo(sd * 18 + 20, -26, sd * 18 + 20, 20); x.closePath(); }); shape(x, '#d9534f', () => { x.moveTo(-10, -30); x.quadraticCurveTo(-34, -48, -30, -26); x.closePath(); x.moveTo(10, -30); x.quadraticCurveTo(34, -48, 30, -26); x.closePath(); }); shape(x, '#6f9e5a', () => ell(x, 0, -30, 9, 7)); } },
  holly: { name: '冬青葉', price: 10, season: 'xmas', draw(x) { for (const sd of [-1, 1]) shape(x, '#5d9a55', () => { x.moveTo(0, 0); x.quadraticCurveTo(sd * 20, -24, sd * 50, -14); x.lineTo(sd * 40, -4); x.lineTo(sd * 48, 6); x.quadraticCurveTo(sd * 22, 18, 0, 0); }); for (const [cx, cy] of [[-8, -6], [8, -6], [0, 8]]) shape(x, '#d9534f', () => ell(x, cx, cy, 9, 9)); } },
  redpacket: { name: '紅包', price: 12, season: 'ny', draw(x) { shape(x, '#d9534f', () => x.roundRect(-28, -40, 56, 80, 6)); shape(x, '#c2403c', () => { x.moveTo(-28, -40); x.lineTo(0, -12); x.lineTo(28, -40); x.closePath(); }); shape(x, '#f3d36b', () => ell(x, 0, -12, 10, 10)); x.fillStyle = '#f3d36b'; x.font = 'bold 26px serif'; x.textAlign = 'center'; x.fillText('福', 0, 28); } },
  lantern: { name: '小燈籠', price: 18, season: 'ny', draw(x) { ln(x, 4); x.beginPath(); x.moveTo(0, -55); x.lineTo(0, -40); x.stroke(); shape(x, '#f3d36b', () => x.rect(-16, -44, 32, 8)); shape(x, '#e0544c', () => ell(x, 0, -6, 38, 32)); ln(x, 3); x.beginPath(); ell(x, 0, -6, 16, 32); x.stroke(); shape(x, '#f3d36b', () => x.rect(-16, 24, 32, 8)); ln(x, 4); x.strokeStyle = '#e0544c'; x.beginPath(); for (const d of [-8, 0, 8]) { x.moveTo(d, 32); x.lineTo(d, 54); } x.stroke(); } },
  fu: { name: '春聯福字', price: 15, season: 'ny', draw(x) { shape(x, '#e0544c', () => poly(x, [[0, -46], [46, 0], [0, 46], [-46, 0]])); x.fillStyle = '#3d2b22'; x.font = 'bold 44px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('福', 0, 3); } },
  liondance: { name: '舞獅頭', price: 28, season: 'ny', draw(x) { shape(x, '#e0544c', () => { x.moveTo(-50, 20); x.quadraticCurveTo(-54, -44, 0, -48); x.quadraticCurveTo(54, -44, 50, 20); x.quadraticCurveTo(0, 34, -50, 20); }); shape(x, '#f3d36b', () => { x.moveTo(-50, 14); x.quadraticCurveTo(0, 30, 50, 14); x.lineTo(50, 24); x.quadraticCurveTo(0, 40, -50, 24); x.closePath(); }); for (const sd of [-1, 1]) { shape(x, '#fffaf0', () => ell(x, sd * 18, -14, 12, 10)); shape(x, '#3d2b22', () => ell(x, sd * 18, -12, 5, 5)); } shape(x, '#f3d36b', () => ell(x, 0, -46, 10, 8)); shape(x, '#6fb2d9', () => ell(x, 0, 4, 9, 6)); } },
  sakura: { name: '櫻花髮飾', price: 12, season: 'spring', draw(x) { for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; shape(x, '#f7c6d6', () => { x.save(); x.translate(Math.cos(a) * 20, Math.sin(a) * 20); x.rotate(a + Math.PI / 2); x.moveTo(0, 18); x.quadraticCurveTo(-18, 0, -6, -16); x.lineTo(0, -10); x.lineTo(6, -16); x.quadraticCurveTo(18, 0, 0, 18); x.restore(); }); } shape(x, '#f3d36b', () => ell(x, 0, 0, 8, 8)); } },
  butterfly: { name: '蝴蝶', price: 15, season: 'spring', draw(x) { for (const sd of [-1, 1]) { shape(x, '#9bb7e8', () => ell(x, sd * 24, -14, 24, 20, sd * .4)); shape(x, '#f4a7b9', () => ell(x, sd * 18, 18, 15, 13, -sd * .4)); } shape(x, '#5a4a3f', () => ell(x, 0, 2, 6, 26)); ln(x, 3); x.beginPath(); x.moveTo(-3, -22); x.quadraticCurveTo(-10, -40, -18, -44); x.moveTo(3, -22); x.quadraticCurveTo(10, -40, 18, -44); x.stroke(); } },
  umbrella: { name: '小雨傘', price: 18, season: 'spring', draw(x) { shape(x, '#9fd3e0', () => { x.moveTo(-50, 0); x.quadraticCurveTo(-50, -46, 0, -48); x.quadraticCurveTo(50, -46, 50, 0); x.quadraticCurveTo(34, -10, 25, 0); x.quadraticCurveTo(12, -10, 0, 0); x.quadraticCurveTo(-12, -10, -25, 0); x.quadraticCurveTo(-34, -10, -50, 0); }); ln(x, 5); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, 44); x.quadraticCurveTo(0, 54, -10, 50); x.stroke(); } },
  tulip: { name: '鬱金香', price: 10, season: 'spring', draw(x) { ln(x, 5); x.strokeStyle = '#6f9e5a'; x.beginPath(); x.moveTo(0, 50); x.lineTo(0, 0); x.stroke(); shape(x, '#9ed39b', () => { x.moveTo(0, 40); x.quadraticCurveTo(-30, 20, -24, 0); x.quadraticCurveTo(-6, 14, 0, 40); }); shape(x, '#f0a35e', () => { x.moveTo(-20, -4); x.lineTo(-22, -40); x.lineTo(-8, -26); x.lineTo(0, -44); x.lineTo(8, -26); x.lineTo(22, -40); x.lineTo(20, -4); x.quadraticCurveTo(0, 10, -20, -4); }); } },
};
export const SEASONS = { xmas: '聖誕', ny: '新年', spring: '春天', bday: '生日' };
export const ACC_ORDER = Object.keys(ACC);

export function drawItem(x, it) {
  x.save(); x.translate(it.x, it.y); x.rotate(it.r || 0); x.scale(it.s || 1, it.s || 1);
  if (it.a.startsWith('d:')) {
    const d = S.drawings.get(it.a.slice(2));
    if (d) { const s = spriteOf(d), k = 110 / Math.max(s.w, s.h, 1); x.scale(k, k); x.translate(-(s.ox + s.w / 2), -(s.oy + s.h / 2)); drawSprite(x, s); }
  } else ACC[it.a]?.draw(x);
  x.restore();
}
// 在 512 座標系畫出整隻生物（含裝扮）
export function drawCreature(x, c, s, ldx = 0, ldy = 0) {
  drawSprite(x, s, ldx, ldy);
  for (const it of c.outfits?.[c.outfit || 0] || []) drawItem(x, it);
}
// 縮圖
export function thumb(c, size = 96) {
  const cv = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = cv.height = size * dpr; cv.style.width = cv.style.height = size + 'px';
  const d = S.drawings.get(c.drawingId); if (!d) return cv;
  const s = spriteOf(d), x = cv.getContext('2d'), m = Math.max(s.w, s.h) * 1.15, k = size * dpr / m;
  x.translate(size * dpr / 2, size * dpr / 2); x.scale(k, k); x.translate(-(s.ox + s.w / 2), -(s.oy + s.h / 2));
  drawCreature(x, c, s);
  return cv;
}
