// 相紙外框截圖（不用瀏覽器）：node tools/render-films.mjs 輸出資料夾
// 用 @napi-rs/canvas 畫 10 種相紙＋商店圖示，拼成一張 JPG。照片範圍塗淺灰，代表動物照片會出現的地方。
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require(process.env.NAPI_CANVAS || '/opt/node-tools/node_modules/@napi-rs/canvas');
const font = new URL('../fonts/iansui-sub.woff2', import.meta.url).pathname; try { GlobalFonts.registerFromPath(font, 'Iansui'); } catch { }
const out = process.argv[2] || '/tmp/films'; fs.mkdirSync(out, { recursive: true });
const fn = () => FAKE;
const FAKE = new Proxy(fn, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : k === Symbol.iterator ? function* () { } : FAKE, apply: () => FAKE, construct: () => FAKE, set: () => true, has: () => true });
globalThis.document = new Proxy({ createElement: tag => tag === 'canvas' ? createCanvas(300, 150) : FAKE }, { get: (t, k) => t[k] ?? FAKE });
for (const k of ['window', 'navigator', 'localStorage', 'indexedDB', 'Image', 'AudioContext', 'webkitAudioContext', 'matchMedia', 'requestAnimationFrame', 'FontFace', 'getComputedStyle', 'addEventListener', 'devicePixelRatio', 'visualViewport', 'screen', 'history', 'caches', 'ResizeObserver', 'Element', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'Worker', 'fetch', 'IntersectionObserver', 'MutationObserver']) if (!(k in globalThis)) globalThis[k] = FAKE;
globalThis.location = { pathname: '/little-farm/beta/', hostname: 'localhost', href: 'https://x/', search: '' }; globalThis.self = globalThis;
const J = new URL('../js/', import.meta.url).href;
const { frameCanvas, IN } = await import(J + 'booth.js');
const { FILMS, nameOf } = await import(J + 'items.js');
const { draw: art } = await import(J + 'art.js').then(m => ({ draw: m.drawArt || m.draw || null }));
const cols = 5, rows = Math.ceil(FILMS.length / cols), cw = 300, ch = 380 + 40;
const sheet = createCanvas(cols * cw, rows * ch), x = sheet.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, sheet.width, sheet.height);
FILMS.forEach((id, k) => {
  const f = frameCanvas(id, '咪咪、小黑', '小明', '2026.12.19'), px = (k % cols) * cw, py = Math.floor(k / cols) * ch;
  x.fillStyle = '#d8d8d8'; const [ix, iy, iw, ih] = IN; x.fillRect(px + ix / 2, py + iy / 2, iw / 2, ih / 2);
  x.drawImage(f, px, py, 300, 380); x.fillStyle = '#333'; x.font = '20px Iansui'; x.fillText(`${k + 1}. ${nameOf(id)}`, px + 10, py + 405);
});
fs.writeFileSync(`${out}/films.jpg`, sheet.toBuffer('image/jpeg', 75)); console.log('寫好', `${out}/films.jpg`);
