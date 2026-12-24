// 四季背景截圖（不用瀏覽器）：用 @napi-rs/canvas 畫每個生態區 × 每個季節，存成 JPG 給人看。
// 用法：NODE_PATH=/opt/node-tools/node_modules node tools/render-seasons.mjs 輸出資料夾
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { createCanvas } = require(process.env.NAPI_CANVAS || '/opt/node-tools/node_modules/@napi-rs/canvas');
import fs from 'fs';
const out = process.argv[2] || '/tmp/seasons'; fs.mkdirSync(out, { recursive: true });
const fn = () => FAKE;
const FAKE = new Proxy(fn, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : k === Symbol.iterator ? function* () { } : FAKE, apply: () => FAKE, construct: () => FAKE, set: () => true, has: () => true });
const store = {};
globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
globalThis.document = new Proxy({ createElement: tag => tag === 'canvas' ? createCanvas(300, 150) : FAKE }, { get: (t, k) => t[k] ?? FAKE });
for (const k of ['window', 'navigator', 'indexedDB', 'Image', 'AudioContext', 'webkitAudioContext', 'matchMedia', 'requestAnimationFrame', 'FontFace', 'HTMLCanvasElement', 'Path2D', 'getComputedStyle', 'addEventListener', 'devicePixelRatio', 'visualViewport', 'screen', 'history', 'caches', 'ResizeObserver', 'Element', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'EventTarget', 'Blob', 'Worker', 'fetch', 'IntersectionObserver', 'MutationObserver']) if (!(k in globalThis)) globalThis[k] = FAKE;
globalThis.location = { pathname: '/little-farm/beta/', hostname: 'localhost', href: 'https://x/little-farm/beta/', search: '' };
globalThis.self = globalThis;
const J = new URL('../js/', import.meta.url).href;
const { S } = await import(J + 'store.js'); S.meta = { bnames: {} };
const { biomeImage } = await import(J + 'farm.js');
const { BIOMES } = await import(J + 'bases.js');
const { FAKE_SEASON } = await import(J + 'season.js');
const pick = (process.argv[3] || 'house,meadow,forest,river,desert,snow').split(',');
for (const se of (process.argv[4] || 'spring,summer,autumn,winter,xmas,ny,valentine,duanwu,zhongyuan,midautumn,halloween').split(',')) {
  localStorage.setItem(FAKE_SEASON, se);
  const W = +(process.env.W || 300), sheet = createCanvas(W * pick.length, 300), sx = sheet.getContext('2d');
  pick.forEach((id, k) => { const i = BIOMES.findIndex(b => b.id === id); sx.drawImage(biomeImage(i, W, 300), k * W, 0); });
  fs.writeFileSync(`${out}/${se}.jpg`, sheet.toBuffer('image/jpeg', 70));
}
console.log('寫好', out);
