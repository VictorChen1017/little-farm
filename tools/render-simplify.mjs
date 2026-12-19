// 精簡筆劃比較圖（不用瀏覽器）：node tools/render-simplify.mjs 輸出資料夾
// 同一隻畫得比較細的貓（描底稿、條紋、塗色），比較「原本／精簡 1 格／精簡 2 格」的樣子和代碼長度。
import { createRequire } from 'module';
import fs from 'fs';
import { fakeIDB } from './fake-idb.mjs';
globalThis.indexedDB = fakeIDB;
const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require(process.env.NAPI_CANVAS || '/opt/node-tools/node_modules/@napi-rs/canvas');
try { GlobalFonts.registerFromPath(new URL('../fonts/iansui-sub.woff2', import.meta.url).pathname, 'Iansui'); } catch { }
const out = process.argv[2] || '/tmp/simplify'; fs.mkdirSync(out, { recursive: true });
const fn = () => FAKE;
const FAKE = new Proxy(fn, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : k === Symbol.iterator ? function* () { } : FAKE, apply: () => FAKE, construct: () => FAKE, set: () => true, has: () => true });
globalThis.document = new Proxy({ createElement: tag => tag === 'canvas' ? createCanvas(300, 150) : FAKE }, { get: (t, k) => t[k] ?? FAKE });
for (const k of ['window', 'navigator', 'localStorage', 'Image', 'AudioContext', 'webkitAudioContext', 'matchMedia', 'requestAnimationFrame', 'FontFace', 'getComputedStyle', 'addEventListener', 'devicePixelRatio', 'visualViewport', 'screen', 'history', 'caches', 'ResizeObserver', 'Element', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'Worker', 'fetch', 'IntersectionObserver', 'MutationObserver']) if (!(k in globalThis)) globalThis[k] = FAKE;
globalThis.location = { pathname: '/little-farm/beta/', hostname: 'localhost', href: 'https://x/', search: '', origin: 'https://x', hash: '' }; globalThis.self = globalThis;
const J = new URL('../js/', import.meta.url).href;
const { S } = await import(J + 'store.js');
const sh = await import(J + 'share.js');
const { QR_MAX } = await import(J + 'sharecard.js');
const { makeLayers, replay, LAYERS } = await import(J + 'render.js');
const { guideOps } = await import(J + 'bases.js');
let seed = 9; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
// 手指畫的線：每 1.5 格一個點、有一點抖
const hand = (pts, step = 1.5) => { const o = []; let jx = 0, jy = 0; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / step)); for (let k = 0; k < n; k++) { jx = jx * .8 + (r() - .5) * .9; jy = jy * .8 + (r() - .5) * .9; o.push([a + (c - a) * k / n + jx, b + (d - b) * k / n + jy, .8]); } } return o; };
const ops = [];
for (let k = 0; k < 14; k++) { const y = 250 + k * 6; ops.push({ t: 'stroke', l: 'body', color: '#f3c98b', width: 14, points: hand([[200, y], [300, y + (r() - .5) * 8]]) }); } // 塗身體
for (const g of guideOps('cat')) ops.push({ t: 'stroke', l: g.l, color: '#4a3b32', width: 7, points: hand(g.points.map(p => [p[0], p[1]])) });
for (let k = 0; k < 5; k++) { const x0 = 215 + k * 16; ops.push({ t: 'stroke', l: 'pat', color: '#c98a4b', width: 5, points: hand([[x0, 248], [x0 + 4, 262], [x0 - 2, 276]]) }); } // 條紋
S.meta = { owner: '小明', bopen: [], badges: [], inv: {} }; S.drawings = new Map([['d1', { id: 'd1', kind: 'creature', base: 'cat', ops }]]);
const c = { id: 'c1', drawingId: 'd1', base: 'cat', name: '虎斑', habitat: 'meadow', outfits: [[], [], []], outfit: 0, traits: [] };
const pts = o => o.reduce((n, op) => n + (op.points?.length || 0), 0);
const cell = 400, sheet = createCanvas(cell * 3, cell + 150), x = sheet.getContext('2d'); x.fillStyle = '#fffaf0'; x.fillRect(0, 0, sheet.width, sheet.height);
const rows = [];
for (const [i, eps] of [0, 1, 2].entries()) {
  const so = sh.simplify(ops, eps);
  S.drawings.get('d1').ops = so; const code = await sh.pack(sh.payload(c, 'a')); S.drawings.get('d1').ops = ops;
  const L = makeLayers(1.15); replay(L, so);
  x.save(); x.translate(i * cell, 0); x.beginPath(); x.rect(0, 0, cell, cell); x.clip(); x.translate(-130 * 1.15, -150 * 1.15);
  for (const l of LAYERS) x.drawImage(L[l].c, 0, 0); x.restore();
  x.fillStyle = '#4a3b32'; x.font = '26px Iansui'; x.textAlign = 'center';
  x.fillText(eps ? `精簡 ${eps} 格` : '原本', i * cell + cell / 2, cell + 40);
  x.font = '20px Iansui'; x.fillText(`${pts(so)} 個點・代碼 ${code.length} 字`, i * cell + cell / 2, cell + 75);
  x.fillText(code.length <= QR_MAX ? '印得出 QR code' : '太長，不印 QR', i * cell + cell / 2, cell + 105);
  rows.push(`${eps ? '精簡 ' + eps + ' 格' : '原本'}：${pts(so)} 點、${code.length} 字`);
}
fs.writeFileSync(`${out}/simplify.png`, sheet.toBuffer('image/png'));
console.log(rows.join('\n'), '\n寫好', `${out}/simplify.png`);
