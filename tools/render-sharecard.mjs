// 寵物卡片截圖（不用瀏覽器）：node tools/render-sharecard.mjs 輸出資料夾
// 用 @napi-rs/canvas 畫三張卡片（短代碼印 QR、太長不印、回寄卡），再用 jsQR 從圖裡讀回代碼，確認掃得到。
import { createRequire } from 'module';
import fs from 'fs';
import { fakeIDB } from './fake-idb.mjs';
globalThis.indexedDB = fakeIDB;
const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require(process.env.NAPI_CANVAS || '/opt/node-tools/node_modules/@napi-rs/canvas');
try { GlobalFonts.registerFromPath(new URL('../fonts/iansui-sub.woff2', import.meta.url).pathname, 'Iansui'); } catch { }
const out = process.argv[2] || '/tmp/sharecard'; fs.mkdirSync(out, { recursive: true });
const fn = () => FAKE;
const FAKE = new Proxy(fn, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : k === Symbol.iterator ? function* () { } : FAKE, apply: () => FAKE, construct: () => FAKE, set: () => true, has: () => true });
globalThis.document = new Proxy({ createElement: tag => tag === 'canvas' ? createCanvas(300, 150) : FAKE }, { get: (t, k) => t[k] ?? FAKE });
for (const k of ['window', 'navigator', 'localStorage', 'Image', 'AudioContext', 'webkitAudioContext', 'matchMedia', 'requestAnimationFrame', 'FontFace', 'getComputedStyle', 'addEventListener', 'devicePixelRatio', 'visualViewport', 'screen', 'history', 'caches', 'ResizeObserver', 'Element', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'Worker', 'fetch', 'IntersectionObserver', 'MutationObserver']) if (!(k in globalThis)) globalThis[k] = FAKE;
globalThis.location = { pathname: '/little-farm/beta/', hostname: 'localhost', href: 'https://x/', search: '', origin: 'https://x', hash: '' }; globalThis.self = globalThis;
const J = new URL('../js/', import.meta.url).href;
const { S } = await import(J + 'store.js');
const sh = await import(J + 'share.js');
const { drawShareCard, makeQR, drawQR, QR_MAX } = await import(J + 'sharecard.js');
const { guideOps } = await import(J + 'bases.js');
const jsQR = (await import(J + 'vendor/jsqr.js')).default;
// 簡單的貓（照底稿描）和畫很細的貓（每段描三次、很多花紋）
let seed = 5; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const trace = (pts, step) => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = pts[i], [c, d] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / step)); for (let k = 0; k < n; k++) o.push([a + (c - a) * k / n + (r() - .5), b + (d - b) * k / n + (r() - .5), .8]); } return o; };
const cat = (step, times) => [...guideOps('cat').flatMap(g => Array.from({ length: times }, () => ({ ...g, color: '#4a3b32', width: 8, points: trace(g.points, step) })))];
let bad = 0;
async function one(file, ops, kind, owner) {
  S.meta = { owner, bopen: ['house', 'meadow'], badges: [], inv: {} };
  S.drawings = new Map([['d1', { id: 'd1', kind: 'creature', base: 'cat', ops }]]);
  const c = { id: 'c1', drawingId: 'd1', base: 'cat', name: '麻糬', habitat: 'meadow', outfits: [[], [], []], outfit: 0, traits: [], diary: [], guest: kind === 'r' ? { k: 'K', src: 'c0', at: 0, aff0: 0 } : undefined };
  const code = kind === 'r' ? await sh.returnCode({ ...c, affection: 5 }) : await sh.pack(sh.payload(c, kind, 'K'));
  const cv = createCanvas(1200, 2160), x = cv.getContext('2d'); x.scale(2, 2);
  const qr = drawShareCard(x, c, kind, code);
  fs.writeFileSync(`${out}/${file}.png`, cv.toBuffer('image/png'));
  // 縮成 LINE 常見的 1280 高再讀一次（壓縮過的卡片）
  const small = createCanvas(711, 1280); small.getContext('2d').drawImage(cv, 0, 0, 711, 1280);
  const jpg = small.toBuffer('image/jpeg', 70);
  const { loadImage } = require(process.env.NAPI_CANVAS || '/opt/node-tools/node_modules/@napi-rs/canvas'), im = await loadImage(jpg);
  const back = createCanvas(711, 1280); back.getContext('2d').drawImage(im, 0, 0);
  const read = (cvs) => jsQR(cvs.getContext('2d').getImageData(0, 0, cvs.width, cvs.height).data, cvs.width, cvs.height)?.data;
  // 和遊戲的「從相簿選卡片」一樣：原尺寸讀不到就縮小再讀
  const scaled = hh => { const c2 = createCanvas(Math.round(hh / 1.8), hh); c2.getContext('2d').drawImage(cv, 0, 0, c2.width, c2.height); return read(c2); };
  const full = read(cv) || scaled(1200) || scaled(800), line = read(back);
  const ok = qr ? full === code && line === code : !full;
  console.log(ok ? '✓' : '✗', file, `代碼 ${code.length} 字`, qr ? `印了 QR；原圖${full === code ? '讀得到' : '讀不到'}、縮成 711×1280 JPEG ${line === code ? '讀得到' : '讀不到'}` : '太長沒印 QR');
  if (!ok) bad++;
}
await one('card-simple', cat(6, 1), 'a', '小明');
for (const st of (process.env.PROBE ? [1.8, 1.7, 1.6, 1.5, 1.4, 1.3, 1.2] : [2.4, 1.9])) await one('card-step' + st, cat(st, 1), 'a', '小明');
await one('card-long', cat(1.2, 3), 'l', '小明');
await one('card-return', cat(6, 1), 'r', '小華');
// 每種長度的 QR 都要讀得到：和卡片一樣的畫法（圓點、主題色角、中間 logo），原尺寸和縮成 LINE 大小的 JPEG 各讀一次
// （qrcode-generator 第 23 版 jsQR 讀不出來，makeQR 會跳過）
{ const miss = [], { loadImage } = require(process.env.NAPI_CANVAS || '/opt/node-tools/node_modules/@napi-rs/canvas');
  const read = c2 => jsQR(c2.getContext('2d').getImageData(0, 0, c2.width, c2.height).data, c2.width, c2.height)?.data;
  for (let len = 100; len <= QR_MAX; len += 37) {
    let code = 'LF2.'; for (let i = 0; i < len - 4; i++) code += 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'[(i * 7919 + len * 31) % 64];
    const q = makeQR(code), cv = createCanvas(1000, 1000), x = cv.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, 1000, 1000); drawQR(x, q, 30, 30, 940);
    const sm = createCanvas(590, 590); sm.getContext('2d').drawImage(cv, 0, 0, 590, 590);
    const im = await loadImage(sm.toBuffer('image/jpeg', 70)), back = createCanvas(590, 590); back.getContext('2d').drawImage(im, 0, 0);
    const a = read(cv) === code, b = read(back) === code;
    if (!a || !b) miss.push(`${len} 字（第 ${(q.getModuleCount() - 17) / 4} 版${a ? '' : '、原圖'}${b ? '' : '、縮小'}讀不到）`);
  }
  console.log(miss.length ? '✗' : '✓', `100～${QR_MAX} 字的 QR 都讀得到`, miss.join('、')); if (miss.length) bad++; }
console.log(bad ? `有 ${bad} 張沒過` : '卡片全部通過', '→', out); process.exit(bad ? 1 : 0);
