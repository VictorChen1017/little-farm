// 更新後檢查（不用真瀏覽器）：用 linkedom 假 DOM ＋ @napi-rs/canvas ＋ 假 IndexedDB，
// 載入幾個舊存檔，打開各頁和背包每個分頁、圖鑑每隻動物、拍貼機，找畫面上的 undefined / NaN / null 和程式錯誤。
// 用法：LINKEDOM=/某處/node_modules/linkedom node tools/check-upgrade.mjs
//   （linkedom 用 npm install linkedom 裝在任何地方，用 LINKEDOM 指過去；@napi-rs/canvas 預設找 /opt/node-tools/node_modules）
import { createRequire } from 'module';
import fs from 'fs';
import { fakeIDB, DATA } from './fake-idb.mjs';
const require = createRequire(import.meta.url);
const { parseHTML } = require(process.env.LINKEDOM || 'linkedom');
const { createCanvas } = require(process.env.NAPI_CANVAS || '/opt/node-tools/node_modules/@napi-rs/canvas');
const ROOT = new URL('../', import.meta.url);
const { window, document } = parseHTML(fs.readFileSync(new URL('index.html', ROOT), 'utf8'));
const errors = [];
const g = globalThis;
Object.assign(g, { window, document, HTMLElement: window.HTMLElement, Element: window.Element, Node: window.Node, Event: window.Event, CustomEvent: window.CustomEvent });
const ls = new Map(); g.localStorage = { getItem: k => ls.get(k) ?? null, setItem: (k, v) => ls.set(k, String(v)), removeItem: k => ls.delete(k) };
g.location = { pathname: '/little-farm/beta/', hostname: 'localhost', href: 'https://x/little-farm/beta/', search: '', hash: '', origin: 'https://x', protocol: 'http:' };
g.history = { replaceState() { } };
Object.defineProperty(g, 'navigator', { value: { userAgent: 'iPhone', platform: 'iPhone', maxTouchPoints: 5, onLine: true, clipboard: { writeText: async () => { } } }, configurable: true });
g.indexedDB = fakeIDB; g.devicePixelRatio = 2; g.innerWidth = 390; g.innerHeight = 844;
g.requestAnimationFrame = () => 0; g.cancelAnimationFrame = () => { };
g.matchMedia = () => ({ matches: false, addEventListener() { }, removeEventListener() { } });
g.ResizeObserver = class { observe() { } disconnect() { } unobserve() { } };
g.IntersectionObserver = g.ResizeObserver;
g.AudioContext = undefined; g.webkitAudioContext = undefined;
g.Image = class { set src(v) { setTimeout(() => this.onload?.(), 0); } };
g.visualViewport = null; g.addEventListener = () => { }; g.removeEventListener = () => { };
document.fonts = { load: async () => [], ready: Promise.resolve(), check: () => true };
g.getComputedStyle = () => ({ getPropertyValue: () => '' });
// canvas：每個 <canvas> 背後放一張 napi canvas
const CP = window.HTMLCanvasElement?.prototype || Object.getPrototypeOf(document.createElement('canvas'));
const real = el => { const w = +el.getAttribute('width') || el._w || 300, hgt = +el.getAttribute('height') || el._h || 150; if (!el._c || el._c.width !== w || el._c.height !== hgt) el._c = createCanvas(w, hgt); return el._c; };
for (const k of ['width', 'height']) Object.defineProperty(CP, k, { get() { return +this.getAttribute(k) || (k === 'width' ? 300 : 150); }, set(v) { this.setAttribute(k, String(Math.round(v))); }, configurable: true });
CP.getContext = function () { const c = real(this); const x = c.getContext('2d'); x.canvas = this; return x; };
CP.toDataURL = function (...a) { return real(this).toDataURL(...a); };
CP.toBlob = function (cb, type) { cb(new Blob([real(this).toBuffer(type || 'image/png')], { type: type || 'image/png' })); };
CP.getBoundingClientRect = function () { return { left: 0, top: 0, width: 390, height: 600, right: 390, bottom: 600 }; };
const origDraw = Object.getPrototypeOf(createCanvas(1, 1).getContext('2d')).drawImage;
Object.getPrototypeOf(createCanvas(1, 1).getContext('2d')).drawImage = function (img, ...a) { if (img && img._c) img = img._c; if (img && img.tagName && !img._c) return; return origDraw.call(this, img, ...a); };
const origCE = document.createElement.bind(document);
document.createElement = tag => origCE(tag);
process.on('unhandledRejection', e => errors.push('unhandled: ' + (e?.stack || e)));
const origErr = console.error; console.error = (...a) => { errors.push('console.error: ' + a.map(x => x?.stack || x).join(' ')); };

const J = new URL('js/', ROOT).href;
const store = await import(J + 'store.js');
const ui = await import(J + 'ui.js');
const pages = {}; for (const p of ['farm', 'draw', 'codex', 'wardrobe', 'editor', 'bag']) pages[p] = await import(J + p + '.js');
ui.registerPages(pages);
const { FILMS } = await import(J + 'items.js');
const share = await import(J + 'share.js');
const { BIOMES } = await import(J + 'bases.js');
const { weatherOf } = await import(J + 'weather.js');

let cardsMade = 0;
const BAD = /undefined|NaN|\bnull\b|\[object /;
let bad = 0; const fail = (m) => { bad++; console.log('✗', m); };
const text = () => document.body.textContent.replace(/\s+/g, ' ');
const scan = (where) => { const t = text(), m = t.match(BAD); if (m) fail(`${where}：畫面出現「${t.slice(Math.max(0, m.index - 30), m.index + 30)}」`); };
const tick = () => new Promise(r => setTimeout(r, 30));
let clicks = 0; const clickAll = async (sel, where, filter = () => true) => { const btns = [...document.querySelectorAll(sel)].filter(filter); clicks += btns.length; for (const b of btns) { try { b.click(); await tick(); scan(`${where}「${b.textContent.trim().slice(0, 12)}」`); } catch (e) { fail(`${where} 點「${b.textContent.trim()}」出錯：${e.message}`); } } };

const drawing = id => ({ id, kind: 'creature', base: 'cat', ops: [{ t: 'pen', color: '#f4a7b9', width: 12, layer: 'body', points: [[200, 200, .5], [260, 240, .6], [300, 300, .7]] }] });
const FIX = {
  '很舊的存檔（1.x，缺很多欄位）': [['meta', { v: 1, stars: 12, owned: ['bow'], badges: ['first'], album: [], sound: true, owner: '阿明', inv: { carrot: 2, undefined: 1 }, seenMajor: 3 }],
    ['c:a1', { id: 'a1', drawingId: 'd1', base: 'cat', isDraft: false, name: '咪咪', habitat: 'house', move: 'walk', affection: 12, outfits: [[{ a: 'bow', x: 0, y: -40 }], [], []], outfit: 0 }], ['d:d1', drawing('d1')]],
  '4.2.x 存檔（布置、生日彩蛋欄位、3×3 連拍）': [['meta', { v: 1, stars: 80, owned: ['bow', 'flower', 'partyhat', 'cake', 'santahat'], badges: ['first', 'feed'], album: [], sound: true, owner: '小華', tut: 1, guide: 'done', firstAt: 1, seenVer: '4.2', vip: 1, spSeen: 2026, boothGrid: 4, booth: 1,
    inv: { starcandy: 3, film_dot: 2, film_grid: 1, dc_fence: 1 }, bps: [], custom: [], hunt: { slot: -1, done: [] }, decor: [{ id: 'dc_lamp', b: 'house', x: .5, y: .5, s: 1, f: 1 }], bopen: ['house', 'meadow', 'forest'] }],
    ['c:b1', { id: 'b1', drawingId: 'd2', base: 'cat', isDraft: false, name: '小黑', habitat: 'meadow', move: 'walk', diet: 'meat', traits: ['愛睡', '貪吃'], affection: 35, full: 50, fullAt: Date.now(), letters: [], createdAt: 1, arrivedAt: 1, outfits: [[], [], []], outfit: 0, diary: [{ t: Date.now(), text: '來到了花草原' }], daily: null, hidden: false }], ['d:d2', drawing('d2')]],
};
for (const [label, rows] of Object.entries(FIX)) {
  console.log(`\n== ${label}`);
  DATA.clear(); for (const [k, v] of rows) DATA.set(k, v);
  try { await store.load(); } catch (e) { fail('load 出錯：' + e.message); continue; }
  const S = store.S;
  if (Object.keys(S.meta.inv).some(k => ['undefined', 'null', ''].includes(k))) fail('背包還有 undefined 物品');
  for (const c of S.creatures) for (const k of ['diary', 'traits', 'name', 'arrivedAt', 'full']) if (c[k] == null) fail(`動物 ${c.name} 缺 ${k}`);
  for (const b of BIOMES) if (!['clear', 'rain', 'snow'].includes(weatherOf(b.id))) fail('天氣 ' + b.id);
  for (const p of ['draw', 'codex', 'wardrobe', 'bag']) { try { ui.go(p); await tick(); scan(`頁面 ${p}`); console.log(`   頁面 ${p}：${text().length} 字`); } catch (e) { fail(`頁面 ${p} 出錯：${e.message}`); } }
  // 背包每個分頁＋雜貨攤每個季節分頁
  const bag = pages.bag, TABS = ['items', 'mats', 'craft', 'shop', 'custom'];
  for (const t of TABS) { bag.setTab(t); ui.go('bag'); await tick(); scan(`背包分頁 ${t}`); if (t === 'shop') { if (!/飾品櫃/.test(text())) fail('雜貨攤沒有飾品櫃'); console.log(`   雜貨攤：${(text().match(/現在是[^，]*/) || ['?'])[0]}`); await clickAll('.page button.chip', '雜貨攤分頁'); } }
  // 圖鑑每隻動物的詳情、分享選單
  ui.go('codex'); await tick();
  for (const c of S.creatures) { try { document.querySelectorAll('.sheet-back').forEach(e => e.remove()); [...document.querySelectorAll('.card.pick')].find(b => b.textContent.includes(c.name))?.click(); await tick(); scan(`圖鑑 ${c.name} 詳情`);
    [...document.querySelectorAll('.sheet button')].find(b => b.textContent.includes('分享'))?.click(); await tick(); scan(`圖鑑 ${c.name} 分享選單`);
    // 5.3.0 分享卡片：按「產生分享代碼」，等卡片畫好
    const gen = [...document.querySelectorAll('.sheet button')].find(b => b.textContent.includes('產生分享代碼'));
    if (gen) { gen.click(); for (let i = 0; i < 60 && ![...document.querySelectorAll('.sheet button')].some(b => b.textContent === '存到相簿') && !document.querySelector('details.drawer[open]'); i++) await tick();
      scan(`圖鑑 ${c.name} 分享卡片`); cardsMade++; if (![...document.querySelectorAll('.sheet button')].some(b => b.textContent === '存到相簿')) fail(`圖鑑 ${c.name} 分享卡片沒畫出來`); if (!document.querySelector('.share-card canvas')) fail(`圖鑑 ${c.name} 分享畫面沒有角色預覽`); } } catch (e) { fail(`圖鑑 ${c.name} 出錯：${e.message}`); } }
  document.querySelectorAll('.sheet-back').forEach(e => e.remove());
  [...document.querySelectorAll('button')].find(b => b.textContent.includes('朋友的代碼'))?.click(); await tick(); scan('朋友的代碼');
  if (!['掃描卡片', '從相簿選卡片'].every(t => [...document.querySelectorAll('.sheet button')].some(b => b.textContent.includes(t)))) fail('朋友的代碼沒有掃描按鈕');
  document.querySelectorAll('.sheet-back').forEach(e => e.remove());
  // 農場頁（只掛上去、不跑動畫）
  try { ui.go('farm'); await tick(); scan('農場'); } catch (e) { fail('農場出錯：' + e.message); }
  // 拍貼機：連拍格數、每種相紙
  try { const { openBooth } = await import(J + 'booth.js'); openBooth({}); await tick(); const t = text();
    if (/3×3|4×4/.test(t)) fail('拍貼機還有 3×3 或 4×4'); scan('拍貼機');
    if (S.meta.booth) for (const f of FILMS) if (!t.includes((await import(J + 'items.js')).nameOf(f).replace('相紙', '').trim())) fail('拍貼機相紙列表少了 ' + f); } catch (e) { fail('拍貼機出錯：' + e.message); }
  document.querySelectorAll('.sheet-back').forEach(e => e.remove());
  // 更新說明卡
  try { const { whatsNew } = await import(J + 'devtools.js'); const before = S.meta.seenVer; whatsNew(); await tick(); scan(`更新說明卡（原本看過 ${before}）`); console.log(`   更新卡：${before} → ${S.meta.seenVer}，卡片 ${document.querySelectorAll('.sheet .card').length} 項`); } catch (e) { fail('更新說明卡出錯：' + e.message); }
  document.querySelectorAll('.sheet-back').forEach(e => e.remove());
  console.log(`   ${label} 跑完，點了 ${clicks} 個分頁按鈕`);
}
const src = fs.readdirSync(new URL('js/', ROOT)).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(new URL('js/' + f, ROOT), 'utf8')).join('\n');
const code = src.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n').replace(/Date\.parse\(r\.headers\.get\('Date'\)\)/g, ''); // 伺服器時間標頭是標準格式，可以
if (/Date\.parse\(/.test(code)) fail('程式裡有 Date.parse（iPhone Safari 對 YYYY-M-D 會 NaN）');
if (/new Date\(\s*['"`]/.test(src)) fail('程式裡有 new Date("字串")');
for (const e of errors) fail(e.split('\n')[0]);
console.log(`   分享卡片畫了 ${cardsMade} 張`);
console.log(bad ? `\n有 ${bad} 個問題` : '\n更新後檢查全部通過'); process.exit(bad ? 1 : 0);
