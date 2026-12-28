// 素材庫第二批預覽：在 repo 根目錄跑 node art-library/preview2.mjs（畫到 art-library/preview2.png）；要用別的 checkout 對照就傳 node art-library/preview2.mjs <repo 路徑> [輸出檔]
import { createRequire } from 'module';
import fs from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require(process.env.NAPI_CANVAS || '/opt/node-tools/node_modules/@napi-rs/canvas');
const repo = process.argv[2] || fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, ''), out = process.argv[3] || fileURLToPath(new URL('./preview2.png', import.meta.url));
GlobalFonts.registerFromPath(fs.existsSync('/tmp/Iansui.ttf') ? '/tmp/Iansui.ttf' : repo + '/fonts/iansui-sub.woff2', 'Iansui'); // 完整芫荽：python3 tools/subset-font.py 會下載到 /tmp/Iansui.ttf
for (const f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', '/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc']) if (fs.existsSync(f)) GlobalFonts.registerFromPath(f, 'NotoCJK');
const fn = () => FAKE;
const FAKE = new Proxy(fn, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : k === Symbol.iterator ? function* () { } : FAKE, apply: () => FAKE, construct: () => FAKE, set: () => true, has: () => true });
globalThis.document = new Proxy({ createElement: tag => tag === 'canvas' ? createCanvas(300, 150) : FAKE }, { get: (t, k) => t[k] ?? FAKE });
for (const k of ['window', 'navigator', 'localStorage', 'indexedDB', 'Image', 'AudioContext', 'webkitAudioContext', 'matchMedia', 'requestAnimationFrame', 'FontFace', 'getComputedStyle', 'addEventListener', 'devicePixelRatio', 'visualViewport', 'screen', 'history', 'caches', 'ResizeObserver', 'Element', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'Worker', 'fetch', 'IntersectionObserver', 'MutationObserver']) if (!(k in globalThis)) globalThis[k] = FAKE;
globalThis.location = { pathname: '/little-farm/beta/', hostname: 'localhost', href: 'https://x/', search: '' }; globalThis.self = globalThis;
const { sprite } = await import(pathToFileURL(repo + '/js/art.js').href);
const { ACC } = await import(pathToFileURL(repo + '/js/acc.js').href);
const { ACCX } = await import('./assets.js');
const A2 = await import('./assets2.js');

const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const { SCENES, BIOMES2, WEAR, WEAR_GROUPS, OUTFITS, doll, FX2, ANIM, drawFX, drawAnim, drawWear, FEST, drawFEST } = A2;
const B1 = await import('./assets.js');
const W = 1240, PAD = 30, F = px => `${px}px Iansui, NotoCJK, sans-serif`;
const FXN = { fx_stareyes: '星星眼', fx_hearteyes: '愛心眼', fx_blacklines: '無言黑線', fx_shock: '嚇一跳', fx_snot: '鼻涕泡泡', fx_notes: '哼歌', fx_thunder: '大震驚', fx_raincloud: '烏雲罩頂', fx_flowerpop: '開心開花', fx_cold: '好冷', fx_sunny: '好心情', fx_hungry: '肚子餓', fx_dots: '……', fx_exq: '咦！？', fx_heartbreak: '心碎', fx_twinkle: '閃亮亮', fx_whoosh: '咻一聲跑走', fx_fire: '幹勁滿滿', fx_sweatlines: '緊張' };
const SC_W = 575, SC_H = 290, TW = 132, TH = 138, ICON = 92;
const wearRows = WEAR_GROUPS.flatMap(([g, tags]) => tags.map(([t, n]) => [g, t, n, Object.entries(WEAR).filter(([, v]) => (v.style || v.season) === t)])).filter(r => r[3].length);
const fxIds = Object.keys(FX2), anims = Object.keys(ANIM), FR = 6;
let H = 120 + 60 + 4 * (SC_H + 44) + 70 + 30;
const rowsOf = n => Math.ceil(n / 8);
for (const g of WEAR_GROUPS) H += 40 + rowsOf(wearRows.filter(r => r[0] === g[0]).reduce((a, r) => a + r[3].length, 0) + wearRows.filter(r => r[0] === g[0]).length) * TH;
H += 50 + Math.ceil(OUTFITS.length / 6) * 250 + 70 + Math.ceil(fxIds.length / 9) * TH + 50 + anims.length * 112 + 40;
const FESTS = [['情人節', [['b1', 'rose', '玫瑰'], ['w', 'angelwings']]], ['端午節', [['b1', 'dragonboat', '龍舟'], ['b1', 'sachet', '香包'], ['b1', 'zongzi', '粽子'], ['w', 'wucaisheng'], ['w', 'sachetneck'], ['w', 'mugwort']]], ['中元節', [['f', 'waterlantern', '放水燈'], ['f', 'lotuslamp', '蓮花燈'], ['f', 'offering', '普渡供品籃']]], ['中秋節', [['b1', 'rabbitlantern', '兔子燈'], ['b1', 'pomelo', '柚子'], ['b1', 'mooncake', '月餅'], ['w', 'bunnyband']]], ['萬聖節', [['b1', 'ghost', '小幽靈'], ['w', 'batwings'], ['w', 'pumpkincloak']]]];
H += 70 + FESTS.length * TH + 30;
const cv = createCanvas(W, H), x = cv.getContext('2d');
x.fillStyle = '#f6efe2'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(140,110,80,.07)'; for (let a = 0; a < W; a += 7) for (let b = 0; b < H; b += 7) x.fillRect(a, b, 1, 1);
x.fillStyle = '#4a3b32'; x.font = F(34); x.fillText('小農場素材庫・第二批樣品', PAD, 56);
x.font = F(18); x.fillStyle = '#8c7a6b'; x.fillText('新生態系場景、各種風格和季節節日的服飾、更多表情特效。都還沒放進遊戲。', PAD, 88);
let y = 120;
const title = t => { x.textAlign = 'left'; x.font = F(26); x.fillStyle = '#4a3b32'; x.fillText(t, PAD, y + 34); x.fillStyle = '#f3e27a'; x.globalAlpha = .6; x.fillRect(PAD, y + 38, x.measureText(t).width, 8); x.globalAlpha = 1; y += 60; };
const card = (px, py, w, h, dash) => { x.save(); x.fillStyle = '#fffaf0'; x.strokeStyle = '#d9c7ad'; x.lineWidth = 2; if (dash) x.setLineDash([6, 5]); x.beginPath(); x.roundRect(px, py, w, h, 14); x.fill(); x.stroke(); x.restore(); };
const label = (t, cx, cy, px = 17, col = '#4a3b32') => { x.textAlign = 'center'; x.font = F(px); x.fillStyle = col; x.fillText(t, cx, cy); };
// 1 場景
title('1　新的生態系（林相＋住在那裡的小生物）');
BIOMES2.forEach((b, k) => {
  const px = PAD + (k % 2) * (SC_W + 30), py = y + Math.floor(k / 2) * (SC_H + 44);
  x.textAlign = 'left'; x.font = F(20); x.fillStyle = '#4a3b32'; x.fillText(`${k + 1}. ${b.name}`, px + 4, py + 22);
  x.save(); x.translate(px, py + 32); x.beginPath(); x.roundRect(0, 0, SC_W, SC_H - 34, 14); x.clip();
  const marks = SCENES[b.id](x, SC_W, SC_H - 34, rng(k * 31 + 5)) || [];
  x.font = F(14); for (const [t, a, bb] of marks) { const tw = x.measureText(t).width + 10; x.fillStyle = 'rgba(255,250,240,.85)'; x.fillRect(a - tw / 2, bb - 14, tw, 19); x.fillStyle = '#4a3b32'; x.textAlign = 'center'; x.fillText(t, a, bb); }
  x.restore(); x.lineWidth = 2; x.strokeStyle = '#d9c7ad'; x.beginPath(); x.roundRect(px, py + 32, SC_W, SC_H - 34, 14); x.stroke();
});
y += 4 * (SC_H + 44) + 10;
// 2 服飾
title('2　服飾（依風格、季節、節日分）');
const COLS = 8;
for (const [g] of WEAR_GROUPS) {
  x.textAlign = 'left'; x.font = F(21); x.fillStyle = '#8c7a6b'; x.fillText('・' + g, PAD, y + 22); y += 34;
  let k = 0;
  for (const [, , n, items] of wearRows.filter(r => r[0] === g)) {
    const at = () => [PAD - 6 + (k % COLS) * (TW + 14), y + Math.floor(k / COLS) * TH];
    let [px, py] = at(); x.save(); x.fillStyle = '#f3e27a'; x.globalAlpha = .55; x.beginPath(); x.roundRect(px + 6, py + 4, TW - 12, TH - 12, 14); x.fill(); x.restore(); label(n, px + TW / 2, py + TH / 2 + 4, 26); k++;
    for (const [id, v] of items) { [px, py] = at(); card(px + 6, py + 4, TW - 12, TH - 12); drawWear(x, id, px + TW / 2, py + 56, ICON); label(v.name, px + TW / 2, py + TH - 18); k++; }
  }
  y += Math.ceil(k / COLS) * TH + 6;
}
title('　穿搭示範（新服飾＋現有飾品一起搭）');
const OW = 190;
OUTFITS.forEach(([n, items], k) => {
  const px = PAD + (k % 6) * (OW + 8), py = y + Math.floor(k / 6) * 250; card(px, py, OW, 236);
  x.save(); x.translate(px + OW / 2 - 85, py + 6); x.scale(.85, .85);
  const drawIt = ([id, ix, iy, s]) => { x.save(); x.translate(ix, iy); x.scale(s, s); if (id.startsWith('acc:')) ACC[id.slice(4)].draw(x); else if (id.startsWith('b1:')) ACCX[id.slice(3)].draw(x); else WEAR[id].draw(x); x.restore(); };
  const back = new Set(['angelwings', 'batwings']);
  items.filter(i => back.has(i[0])).forEach(drawIt); doll(x); items.filter(i => !back.has(i[0])).forEach(drawIt);
  x.restore(); label(n, px + OW / 2, py + 224, 18);
});
y += Math.ceil(OUTFITS.length / 6) * 250 + 10;
// 3 表情特效
title('3　表情、特效（第二批）');
fxIds.forEach((id, k) => { const px = PAD - 6 + (k % 9) * TW, py = y + Math.floor(k / 9) * TH; card(px + 6, py + 4, TW - 12, TH - 12); drawFX(x, id, px + TW / 2, py + 56, ICON); label(FXN[id] || id, px + TW / 2, py + TH - 18); });
y += Math.ceil(fxIds.length / 9) * TH;
x.textAlign = 'left'; x.font = F(21); x.fillStyle = '#8c7a6b'; x.fillText('・會動的特效（一輪拆成 6 格）', PAD, y + 26); y += 40;
anims.forEach((id, k) => { const py = y + k * 112; card(PAD, py, W - PAD * 2, 100); x.textAlign = 'left'; x.font = F(19); x.fillStyle = '#4a3b32'; x.fillText(ANIM[id].name, PAD + 20, py + 56); for (let f = 0; f < FR; f++) { const cx = PAD + 260 + f * 150; drawAnim(x, id, f / FR, cx, py + 50, 80); if (f < FR - 1) { x.fillStyle = '#d9c7ad'; x.font = F(18); x.textAlign = 'center'; x.fillText('›', cx + 75, py + 56); } } });
y += anims.length * 112;
y += 20; title('4　之後可以加的節日（先保留空間，還沒進季節表）');
FESTS.forEach(([n, items], k) => { const py = y + k * TH; x.save(); x.fillStyle = '#f3e27a'; x.globalAlpha = .55; x.beginPath(); x.roundRect(PAD, py + 4, TW - 12, TH - 12, 14); x.fill(); x.restore(); label(n, PAD + (TW - 12) / 2, py + TH / 2 + 4, 24);
  items.forEach(([t, id, nm], j) => { const px = PAD - 6 + (j + 1) * (TW + 14); card(px + 6, py + 4, TW - 12, TH - 12); if (t === 'w') { drawWear(x, id, px + TW / 2, py + 56, ICON); nm = WEAR[id].name; } else if (t === 'f') drawFEST(x, id, px + TW / 2, py + 56, ICON); else B1.drawSPR(x, id, px + TW / 2, py + 56, ICON); label(nm, px + TW / 2, py + TH - 18); }); });
y += FESTS.length * TH;
fs.writeFileSync(out, cv.toBuffer('image/png')); console.log('寫好', out, W, H, 'used', y);
