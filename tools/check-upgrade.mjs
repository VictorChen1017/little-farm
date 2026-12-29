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

let cardsMade = 0, tours = 0;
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
    [...document.querySelectorAll('.sheet button')].find(b => b.textContent.includes('分享'))?.click(); await tick();
    // 5.3.5 第一次按「分享／借住」先跳教學小卡：3 頁、每頁 3 個列點，看完才進分享選單
    if (document.querySelector('.tourcard')) {
      // 整張卡片左右滑：往左滑到第 2 頁、往右滑回第 1 頁
      const tc = document.querySelector('.tourcard'), pe = (t, x) => Object.assign(new window.Event(t, { bubbles: true }), { clientX: x, clientY: 300 }), sw = async (x0, x1) => { tc.dispatchEvent(pe('pointerdown', x0)); tc.dispatchEvent(pe('pointerup', x1)); await tick(); };
      const ttl = () => document.querySelector('.tourcard h3')?.textContent || '';
      await sw(300, 150); if (!/^2\./.test(ttl())) fail('教學小卡往左滑沒翻到第 2 頁：' + ttl()); await sw(150, 300); if (!/^1\./.test(ttl())) fail('教學小卡往右滑沒回到第 1 頁：' + ttl());
      for (let p = 0; p < 3; p++) { scan(`圖鑑 ${c.name} 借住教學第 ${p + 1} 頁`); const n = document.querySelectorAll('.tourcard .tc-points li').length, st = document.querySelectorAll('.tourcard .tc-stage > *').length;
        if (n !== 3 || st < 3) fail(`借住教學第 ${p + 1} 頁有 ${n} 個列點、${st} 個動畫元件`); [...document.querySelectorAll('.tourcard button')].find(b => /下一頁|知道了/.test(b.textContent))?.click(); await tick(); }
      if (document.querySelector('.tourcard')) fail('借住教學按「知道了」沒關掉'); if (!S.meta.coach?.lend) fail('借住教學看完沒記下來'); else tours++; }
    scan(`圖鑑 ${c.name} 分享選單`);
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
// 5.3.3 備份：匯出→匯入來回、舊 zip（沒有 game）、比較新的格式、壞檔、設定那一行、提醒卡
{
  console.log('\n== 備份 zip');
  const bk = await import(J + 'backup.js'), { zip } = await import(J + 'zip.js');
  const sheetText = () => [...document.querySelectorAll('.sheet')].map(e => e.textContent).join(' ');
  const clear = () => document.querySelectorAll('.sheet-back').forEach(e => e.remove());
  DATA.clear(); for (const [k, v] of FIX['4.2.x 存檔（布置、生日彩蛋欄位、3×3 連拍）']) DATA.set(k, v); await store.load();
  const out = JSON.parse(await store.exportSave());
  if (out.app !== 'little-farm' || out.v !== store.SAVE_FORMAT || !out.game || !out.at || !Array.isArray(out.rows)) fail('匯出的 save.json 少了 app / v / game / at / rows');
  const before = JSON.stringify([...DATA.entries()].filter(([k]) => k !== 'tmp').sort());
  const zipFile = (name, text) => { const b = zip([{ name: 'save.json', data: new TextEncoder().encode(text) }]); return { name, type: 'application/zip', arrayBuffer: () => b.arrayBuffer() }; };
  const tryImport = async (f, expect) => { clear(); await bk.importBackup(f); await tick(); const t = sheetText();
    if (expect === 'ok') { const ok = [...document.querySelectorAll('.sheet button')].find(b => b.textContent === '匯入'); if (!ok) return fail(`匯入 ${f.name} 沒有確認畫面：${t.slice(0, 60)}`); ok.click(); for (let i = 0; i < 20; i++) await tick(); }
    else if (!t.includes('沒辦法匯入') || !t.includes(expect)) fail(`匯入 ${f.name} 應該說「${expect}」，畫面是：${t.slice(0, 80)}`);
    clear(); };
  DATA.set('c:junk', { id: 'junk' }); await tryImport(zipFile('new.zip', JSON.stringify(out)), 'ok');
  const same = () => { const A = JSON.parse(before), m = DATA.get('meta'); return A.every(([k, v]) => k === 'meta' ? v.owner === m.owner && v.stars <= m.stars && JSON.stringify(v.decor) === JSON.stringify(m.decor) : JSON.stringify(v) === JSON.stringify(DATA.get(k))) && !DATA.has('c:junk'); }; // 匯入後拿到 reborn 成章、lastOpen 會變
  if (!same()) fail('zip 匯出再匯入，資料不一樣'); else console.log('   匯出→匯入 zip 來回一樣');
  const old = { app: 'little-farm', v: 1, rows: out.rows }; DATA.set('c:junk', { id: 'junk' });
  await tryImport({ name: 'old.json', type: 'application/json', text: async () => JSON.stringify(old) }, 'ok');
  if (DATA.has('c:junk')) fail('5.3.2 以前的 v:1 存檔沒有匯入'); else console.log('   舊格式（v:1、沒有 game）匯入 OK');
  const keep = JSON.stringify([...DATA.entries()].sort());
  await tryImport(zipFile('future.zip', JSON.stringify({ ...out, v: store.SAVE_FORMAT + 1, game: '9.0.0' })), '請關掉遊戲再打開');
  await tryImport({ name: 'bad.json', type: '', text: async () => '{nope' }, '讀不懂');
  await tryImport({ name: 'other.json', type: '', text: async () => '{"app":"x","rows":[]}' }, '不是小農場');
  await tryImport({ name: 'v0.json', type: '', text: async () => JSON.stringify({ ...out, v: 'abc' }) }, '看不懂這份存檔的格式');
  await tryImport({ name: 'nosave.zip', type: 'application/zip', arrayBuffer: () => zip([{ name: 'x.txt', data: new Uint8Array(1) }]).arrayBuffer() }, '找不到 save.json');
  if (JSON.stringify([...DATA.entries()].sort()) !== keep) fail('匯入失敗時動到了目前的資料'); else console.log('   看不懂的存檔都有說明，資料沒動');
  // 設定那一行、提醒間隔、提醒卡
  await store.load(); const S = store.S;
  const line = () => bk.backupLine().textContent;
  delete S.meta.backupAt; if (!line().includes('還沒有備份過')) fail('沒備份過的那一行：' + line());
  S.meta.backupAt = Date.now() - 3 * 864e5; if (!/3 天前/.test(line())) fail('上次備份 3 天前：' + line());
  const pk = bk.remindPicker(); if (!/一週/.test(pk.textContent) || !/一個月/.test(pk.textContent) || !/自訂/.test(pk.textContent)) fail('提醒間隔沒有一週／一個月／自訂');
  const pets = S.creatures.filter(store.mine).length;
  for (let i = pets; i < 3; i++) S.creatures.push({ ...S.creatures[0], id: 'x' + i });
  S.meta.firstAt = 1; delete S.meta.backupNagAt; delete S.meta.backupDays; clear();
  // 5.5 沒選過間隔：照裝置建議（這裡是 iPhone Safari → 5 天；加到主畫面 → 一個月）
  if (!/建議（5 天）/.test(bk.remindPicker().textContent)) fail('iPhone Safari 的建議間隔不是 5 天：' + bk.remindPicker().textContent);
  S.meta.backupAt = Date.now() - 4 * 864e5; if (bk.backupNudge()) fail('iPhone Safari 4 天前備份過就提醒了');
  S.meta.backupAt = Date.now() - 6 * 864e5; if (!bk.backupNudge() || !sheetText().includes('要不要備份')) fail('iPhone Safari 6 天沒備份（建議 5 天）沒有提醒'); else console.log('   iPhone Safari 超過 5 天跳出提醒：' + sheetText().replace(/\s+/g, ' ').slice(0, 50));
  { const nav = g.navigator; Object.defineProperty(g, 'navigator', { value: { ...nav, standalone: true }, configurable: true });
    clear(); S.meta.backupNagAt = 0; S.meta.backupAt = Date.now() - 20 * 864e5;
    if (bk.backupNudge()) fail('主畫面版 20 天就提醒（建議一個月）');
    if (!/建議（一個月）/.test(bk.remindPicker().textContent)) fail('主畫面版的建議間隔不是一個月');
    S.meta.backupDays = 7; if (!bk.backupNudge()) fail('自己選了一週，20 天沒提醒（被建議值蓋掉）'); else console.log('   主畫面版建議一個月；自己選過的一週照樣保留');
    Object.defineProperty(g, 'navigator', { value: nav, configurable: true });
    delete S.meta.backupDays; clear(); S.meta.backupNagAt = 0; S.meta.backupAt = Date.now() - 6 * 864e5; bk.backupNudge(); clear(); }
  S.meta.backupAt = Date.now() - 8 * 864e5;
  scan('備份提醒卡'); clear();
  if (bk.backupNudge()) fail('剛提醒過又提醒');
  S.meta.backupNagAt = 0; S.meta.backupDays = 30; if (bk.backupNudge()) fail('設成一個月，8 天就提醒');
  S.meta.backupDays = 5; if (!bk.backupNudge()) fail('自訂 5 天，8 天沒提醒'); clear();
  S.meta.backupNagAt = 0; S.creatures.length = 1; if (bk.backupNudge()) fail('只有 1 隻動物就提醒');
  clear(); ui.go('codex'); await tick(); document.querySelector('.page .btn.round')?.click(); await tick(); document.querySelector('.sheet details.changelog')?.remove(); scan('設定'); // 改版紀錄本來就寫了「反應：undefined」
  { const hs = [...document.querySelectorAll('.sheet .set-h')].map(e => e.textContent).join('、'); if (hs !== '音量、改名、備份') fail('設定分區不對：' + hs);
    const foot = document.querySelector('.sheet .set-foot')?.textContent || ''; if (!/改版紀錄/.test(foot) || !/版本/.test(foot)) fail('改版紀錄沒有和版本號在最下面一列：' + foot); }
  if (!/上次備份：8 天前/.test(sheetText()) || !/提醒備份：每隔/.test(sheetText())) fail('設定裡沒有上次備份／提醒間隔：' + sheetText().slice(0, 120)); else console.log('   設定：' + (sheetText().match(/上次備份[^。]*/) || [''])[0]);
  clear();
}
// 5.4 背包物品分區＋珍藏無限使用
{
  console.log('\n== 背包分類、珍藏');
  const items = await import(J + 'items.js');
  DATA.clear(); for (const [k, v] of FIX['4.2.x 存檔（布置、生日彩蛋欄位、3×3 連拍）']) DATA.set(k, v); await store.load(); const S = store.S;
  S.meta.books = ['geobook']; delete S.meta.inv.geobook; items.restoreOnce(); if (items.count('geobook') !== 1) fail('用掉的書沒有補回來');
  if (!items.isKeep('geobook') || !items.isKeep('geocredit')) fail('兩本書不是無限使用');
  if (!items.isKeep('thesis') || !items.isKeep('yearbook')) fail('主人的碩論、畢業紀念冊不是無限使用');
  if (items.isKeep('starcandy')) fail('一般食物變成無限使用了');
  Object.assign(S.meta.inv, { starcandy: 2, profrec: 1, quartz: 1, amethyst: 1 }); S.meta.custom = [{ id: 'cx1', n: '自創糖', i: 'gift', fx: 'sparkle' }];
  pages.bag.setTab('items'); ui.go('bag'); await tick(); scan('背包物品分區');
  const secs = [...document.querySelectorAll('.item-sec > summary h3')].map(e => e.textContent);
  for (const t of ['食物', '特殊道具', '礦物', '珍藏', '自創']) if (!secs.some(x => x.startsWith(t))) fail('背包物品少了分區 ' + t + '：' + secs.join('、'));
  if ([...document.querySelectorAll('.item-sec')].some(d => !d.hasAttribute('open'))) fail('背包物品分區預設沒有打開');
  const once = [...document.querySelectorAll('.item-sec')].find(d => d.textContent.includes('珍藏')); if (!once?.textContent.includes('∞')) fail('珍藏沒有標 ∞');
  if ([...document.querySelectorAll('#view .chip')].filter(b => b.textContent === '合成').length !== 1) fail('新手任務找「合成」按鈕會找錯');
  console.log('   分區：' + secs.join('、'));
}
// 5.4.5 抓螢火蟲最高紀錄
{
  console.log('\n== 螢火蟲最高紀錄');
  const fly = await import(J + 'firefly.js'); const S = store.S;
  const q = []; const keepRAF = g.requestAnimationFrame; g.requestAnimationFrame = cb => { q.push(cb); return q.length; };
  let now = performance.now();
  const round = async () => {
    S.meta.firefly = null; S.meta.devNight = 1; fly.openFirefly(); await tick();
    const cv = document.querySelector('.fly-cv'); if (!cv) return fail('螢火蟲遊戲沒打開'), '';
    const startText = document.querySelector('.sheet').textContent;
    const ev = (t, x, y) => cv.dispatchEvent(Object.assign(new window.Event(t, { bubbles: true }), { clientX: x, clientY: y, pointerId: 1 }));
    ev('pointerdown', 10, 10);
    for (let i = 0; i < 460 && q.length; i++) { const cb = q.shift(); now += 50; cb(now); const k = i % 40; ev('pointermove', 20 + (k % 8) * 48, 80 + Math.floor(k / 8) * 100 + (i % 3) * 30); }
    ev('pointerup', 0, 0); q.length = 0; await tick();
    return [startText, document.querySelector('.sheet').textContent];
  };
  S.meta.flyBest = 0;
  const [s1, e1] = await round(); const b1 = S.meta.flyBest;
  if (s1.includes('最高紀錄')) fail('沒有紀錄時開始畫面不該顯示最高紀錄');
  if (!b1) fail('抓到螢火蟲後沒記下最高紀錄：' + e1.slice(0, 60)); else if (!e1.includes('第一個紀錄')) fail('第一次玩沒有說是第一個紀錄：' + e1.slice(0, 80));
  scan('螢火蟲結算');
  document.querySelectorAll('.sheet').forEach(e => e.remove());
  S.meta.flyBest = 999; const [s2, e2] = await round();
  if (!s2.includes('最高紀錄：999 隻')) fail('開始畫面沒顯示最高紀錄');
  if (S.meta.flyBest !== 999 || e2.includes('新紀錄')) fail('沒破紀錄卻改了紀錄');
  document.querySelectorAll('.sheet').forEach(e => e.remove());
  S.meta.flyBest = 1; const [, e3] = await round();
  if (S.meta.flyBest > 1 && !e3.includes('新紀錄！之前最多 1 隻')) fail('破紀錄沒有慶祝：' + e3.slice(0, 80));
  const m = e1.match(/抓到 (\d+) 隻/); const n = m ? +m[1] : 0;
  if (n > 18 && !e1.includes(`裝不下的 ${n - 18} 隻會放回沼澤`)) fail('裝不下的沒寫放回沼澤');
  console.log(`   第一局抓到 ${n} 隻，紀錄 ${b1}；破紀錄局 ${S.meta.flyBest}`);
  document.querySelectorAll('.sheet').forEach(e => e.remove()); g.requestAnimationFrame = keepRAF; delete S.meta.devNight; S.meta.firefly = null;
}
// 5.5.0 額外的成就章、iPhone 匯出備份（取消不算備份過）、加到主畫面的提醒
{
  console.log('\n== 5.5 額外成就章、iPhone 備份');
  const bk = await import(J + 'backup.js'), S = store.S;
  const sheetText = () => [...document.querySelectorAll('.sheet')].map(e => e.textContent).join(' ');
  const clear = () => document.querySelectorAll('.sheet-back').forEach(e => e.remove());
  // 成就頁：EXTRA 裡的每一枚都要列在「額外的成就章」那一區（照遊戲的清單比對，成就換位置也不用改這裡）
  clear(); for (const id of ['draw5', 'fix', 'allmap']) if (!S.meta.badges.includes(id)) S.meta.badges.push(id);
  ui.go('codex'); await tick();
  const stats = document.querySelector('.stats')?.textContent || '';
  const btn = [...document.querySelectorAll('button')].find(b => b.textContent.includes('成就章')); btn?.click(); await tick();
  const bt = sheetText();
  const ex = document.querySelector('.extra-ach')?.textContent || '', lost = store.EXTRA.filter(id => !ex.includes(store.BADGES[id]));
  if (!ex.includes('額外的成就章') || lost.length) fail('成就頁看不到額外的成就章：' + (lost.join('、') || bt.slice(-120)));
  else console.log('   成就頁：' + (stats.match(/成就章 \d+\/\d+/) || [''])[0] + `，額外的成就章 ${store.EXTRA.length} 枚都列出來`);
  // 每個成就剛好放在一個地方（階段、額外、隱藏），不會漏掉或重複；換過位置的成就，舊存檔拿到的還在
  const place = [...store.STAGES.flatMap(s => s.ids), ...store.EXTRA, ...Object.keys(store.HIDDEN)];
  const odd = Object.keys(store.BADGES).filter(id => place.filter(x => x === id).length !== 1);
  if (odd.length) fail('成就沒有剛好放在一個地方：' + odd.join('、'));
  if (!S.meta.badges.includes('fix')) fail('舊存檔拿到的「修改過一次畫像」不見了');
  scan('成就頁'); clear();
  // 能分享檔案的手機（iPhone）：取消不記、存下才記
  const nav = g.navigator; let shareResult = 'abort';
  Object.defineProperty(g, 'navigator', { value: { ...nav, canShare: () => true, share: async () => { if (shareResult === 'abort') { const e = new Error('cancel'); e.name = 'AbortError'; throw e; } } }, configurable: true });
  const press = t => [...document.querySelectorAll('.sheet button')].find(b => b.textContent === t)?.click();
  S.meta.backupAt = 1000; let p = bk.exportBackup(); for (let i = 0; i < 10; i++) await tick();
  if (!sheetText().includes('備份檔做好了')) fail('iPhone 匯出沒有出現「備份檔做好了」：' + sheetText().slice(0, 60));
  press('存下備份'); for (let i = 0; i < 5; i++) await tick();
  if (S.meta.backupAt !== 1000) fail('在分享選單按取消，卻記成已備份');
  if (!sheetText().includes('備份檔做好了')) fail('分享選單取消後，卡片不見了（應該留著可以再按）');
  press('先不要'); const r1 = await p;
  if (r1 !== false || S.meta.backupAt !== 1000) fail('按「先不要」卻記成已備份');
  shareResult = 'ok'; p = bk.exportBackup(); for (let i = 0; i < 10; i++) await tick(); press('存下備份'); const r2 = await p;
  if (r2 !== true || !(S.meta.backupAt > 1000)) fail('真的存下了卻沒有記成已備份'); else console.log('   iPhone 匯出：取消不算，存下才記成已備份');
  // 主畫面提醒：Safari 裡有、從主畫面打開沒有
  const hint = bk.homeHint(); if (!hint || !/匯出 zip/.test(hint.textContent) || !/匯入存檔/.test(hint.textContent)) fail('iPhone Safari 沒有加到主畫面、搬存檔的提醒');
  Object.defineProperty(g, 'navigator', { value: { ...nav, standalone: true }, configurable: true });
  if (bk.homeHint()) fail('從主畫面打開還在提醒加到主畫面'); else console.log('   主畫面提醒：Safari 有、主畫面沒有');
  Object.defineProperty(g, 'navigator', { value: nav, configurable: true }); clear();
}
// 5.6.0 畫畫頁「＋底稿線條」整個可以用上一步拿掉、下一步加回來；回到上一版也能上一步
{
  console.log('\n== 5.6 底稿線條的上一步');
  const S = store.S, { BASES } = await import(J + 'bases.js');
  const base = Object.keys(BASES).find(k => BASES[k].shapes?.length > 3);
  const d = { id: 'undo-test', kind: 'creature', base, ops: [{ t: 'stroke', l: 'body', color: '#000', width: 5, points: [[10, 10, 1], [20, 20, 1]] }], history: [[]], rev: 1, createdAt: 1 };
  S.drawings.set(d.id, d); document.querySelectorAll('.sheet-back').forEach(e => e.remove());
  ui.go('editor', { drawingId: d.id, title: '測試', done() { }, back() { } }); await tick();
  const btn = t => [...document.querySelectorAll('button')].find(b => b.textContent.includes(t) || b.title === t);
  const n0 = d.ops.length; btn('＋底稿線條').click(); const n1 = d.ops.length;
  if (n1 <= n0 + 1) fail('＋底稿線條沒有加上多筆線條');
  btn('復原').click(); if (d.ops.length !== n0) fail(`加上底稿後按一次上一步，應該回到 ${n0} 筆，現在 ${d.ops.length} 筆`);
  btn('重做').click(); if (d.ops.length !== n1) fail(`下一步應該加回底稿 ${n1} 筆，現在 ${d.ops.length} 筆`);
  btn('復原').click(); btn('復原').click(); if (d.ops.length !== 0) fail('底稿拿掉後再上一步，原本那一筆沒有拿掉');
  btn('重做').click(); btn('重做').click(); if (d.ops.length !== n1) fail('連按兩次下一步沒有回到加完底稿的樣子');
  btn('回到上一版').click(); await tick(); [...document.querySelectorAll('.sheet button')].find(b => b.textContent === '回到上一版')?.click(); await tick();
  if (d.ops.length !== 0) fail('回到上一版沒有換成上一版');
  btn('復原').click(); if (d.ops.length !== n1) fail('回到上一版後按上一步，沒有回到換之前的樣子');
  if (!bad) console.log(`   底稿 ${n1 - n0} 筆：上一步一次拿掉、下一步一次加回；回到上一版也能上一步`);
  ui.go('farm'); S.drawings.delete(d.id); document.querySelectorAll('.sheet-back').forEach(e => e.remove());
}
// 5.7.0 刪除與放生：底稿在畫畫頁「刪除」，住進農場的動物在圖鑑卡片「放生」，兩種都先確認
{
  console.log('\n== 5.7 刪除底稿、放生');
  const S = store.S, flows = await import(J + 'flows.js');
  const sheets = () => [...document.querySelectorAll('.sheet')].map(e => e.textContent).join(' ');
  const clear = () => document.querySelectorAll('.sheet-back').forEach(e => e.remove());
  const btn = (t, root = document) => [...root.querySelectorAll('button')].find(b => b.textContent.trim() === t || b.textContent.includes(t));
  const pet = S.creatures.find(c => !c.isDraft && !c.guest && !c.away);
  if (!pet) fail('測試存檔裡找不到可以放生的動物');
  else {
    clear(); flows.editCreature(pet); await tick();
    if (btn('刪除')) fail('已經住進農場的動物，修改畫像裡還有刪除按鈕');
    ui.go('codex'); await tick(); S.meta.badges = S.meta.badges.filter(b => b !== 'adopt');
    [...document.querySelectorAll('.card.pick')].find(e => e.textContent.includes(pet.name))?.click(); await tick();
    const rel = btn('放生', document.querySelector('.sheet')); if (!rel) fail('圖鑑卡片沒有放生按鈕'); else {
      rel.click(); await tick();
      if (!sheets().includes(`要放生${pet.name}嗎？`) || !sheets().includes('找不回來')) fail('放生沒有清楚的確認視窗：' + sheets().slice(-100));
      btn('留下牠').click(); await tick(); if (!S.creatures.includes(pet)) fail('按「留下牠」動物卻不見了');
      btn('放生', document.querySelector('.sheet')).click(); await tick(); btn(`放生${pet.name}`).click(); for (let i = 0; i < 5; i++) await tick();
      if (S.creatures.includes(pet)) fail('確認放生後動物還在'); else if (!S.meta.badges.includes('adopt')) fail('放生沒有解開「領養代替購買」');
      else console.log(`   放生 ${pet.name}：有確認視窗、留下牠不會刪、放生後解開隱藏成就`);
    }
  }
  const away = { ...(S.creatures.find(c => !c.isDraft) || {}), id: 'away-t', name: '出門的', away: { k: 'x', at: Date.now() } };
  if (away.drawingId) { S.creatures.push(away); clear(); ui.go('codex'); await tick(); [...document.querySelectorAll('.card.pick')].find(e => e.textContent.includes('出門的'))?.click(); await tick();
    if (btn('放生', document.querySelector('.sheet'))) fail('借住在朋友家的動物也能放生'); S.creatures = S.creatures.filter(c => c !== away); }
  // 底稿：畫畫頁可以刪除，確認視窗說清楚是還沒畫完的底稿
  clear(); const before = S.creatures.length; await flows.newCreature('cat'); await tick();
  const draft = S.creatures.find(c => c.isDraft); const del = btn('刪除這張底稿');
  if (!draft || !del) fail('畫畫頁的底稿沒有「刪除這張底稿」'); else {
    del.click(); await tick(); if (!sheets().includes('還沒畫完') || !sheets().includes('底稿')) fail('刪除底稿的確認沒寫清楚：' + sheets().slice(-80));
    [...document.querySelectorAll('.sheet button')].find(b => b.textContent === '刪除').click(); for (let i = 0; i < 5; i++) await tick();
    if (S.creatures.includes(draft) || S.creatures.length !== before) fail('確認刪除底稿後還在'); else console.log('   底稿：有確認視窗、刪除後清掉');
  }
  clear(); ui.go('farm');
}
// 5.8.0 第一次換季：跳說明卡、解開成就「換季」；第一次打開不算；只跳一次
{
  console.log('\n== 5.8 換季');
  const S = store.S, { seasonNote } = await import(J + 'seasonnote.js');
  const sheets = () => [...document.querySelectorAll('.sheet')].map(e => e.textContent).join(' ');
  const clear = () => document.querySelectorAll('.sheet-back').forEach(e => e.remove());
  clear(); delete S.meta.seKey; delete S.meta.seasonTip; S.meta.badges = S.meta.badges.filter(b => b !== 'season');
  if (seasonNote() || S.meta.badges.includes('season') || !S.meta.seKey) fail('第一次打開就算換季了');
  if (seasonNote()) fail('季節沒變也跳了說明卡');
  S.meta.seKey = 'summer|';
  if (!seasonNote() || !sheets().includes('換季了') || !sheets().includes('真實的時間')) fail('換季沒有跳說明卡：' + sheets().slice(-80));
  else if (!S.meta.badges.includes('season')) fail('換季沒有解開成就「換季」');
  else console.log('   第一次打開不算；換季跳說明卡、解開成就：' + sheets().replace(/\s+/g, ' ').slice(0, 30));
  scan('換季說明卡'); clear();
  S.meta.seKey = 'summer|'; if (seasonNote()) fail('第二次換季又跳說明卡'); clear();
  ui.go('codex'); await tick(); [...document.querySelectorAll('button')].find(b => b.textContent.includes('成就章'))?.click(); await tick();
  if (!sheets().includes('換季')) fail('成就頁看不到「換季」'); clear(); ui.go('farm');
}
const src = fs.readdirSync(new URL('js/', ROOT)).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(new URL('js/' + f, ROOT), 'utf8')).join('\n');
const code = src.split('\n').map(l => l.replace(/\/\/.*$/, '')).join('\n').replace(/Date\.parse\(r\.headers\.get\('Date'\)\)/g, ''); // 伺服器時間標頭是標準格式，可以
if (/Date\.parse\(/.test(code)) fail('程式裡有 Date.parse（iPhone Safari 對 YYYY-M-D 會 NaN）');
if (/new Date\(\s*['"`]/.test(src)) fail('程式裡有 new Date("字串")');
for (const e of errors) fail(e.split('\n')[0]);
console.log(`   分享卡片畫了 ${cardsMade} 張，借住教學小卡跑了 ${tours} 次`); if (!cardsMade || !tours) fail('沒有畫到分享卡片或借住教學');
console.log(bad ? `\n有 ${bad} 個問題` : '\n更新後檢查全部通過'); process.exit(bad ? 1 : 0);
