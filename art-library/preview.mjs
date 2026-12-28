// 素材庫預覽總表：在 repo 根目錄跑 node art-library/preview.mjs（畫到 art-library/preview.png）；要用別的 checkout 對照就傳 node art-library/preview.mjs <repo 路徑> [輸出檔]
// 每一類第一格是遊戲裡現有的素材（灰字「現有」），用來比對風格是否一致。
import { createRequire } from 'module';
import fs from 'fs';
import { fileURLToPath, pathToFileURL } from 'url';
const require = createRequire(import.meta.url);
const { createCanvas, GlobalFonts } = require(process.env.NAPI_CANVAS || '/opt/node-tools/node_modules/@napi-rs/canvas');
const repo = process.argv[2] || fileURLToPath(new URL('..', import.meta.url)).replace(/[\\/]$/, ''), out = process.argv[3] || fileURLToPath(new URL('./preview.png', import.meta.url));
GlobalFonts.registerFromPath(fs.existsSync('/tmp/Iansui.ttf') ? '/tmp/Iansui.ttf' : repo + '/fonts/iansui-sub.woff2', 'Iansui'); // 完整芫荽：python3 tools/subset-font.py 會下載到 /tmp/Iansui.ttf
for (const f of ['/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc', '/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc']) if (fs.existsSync(f)) GlobalFonts.registerFromPath(f, 'NotoCJK');
const fn = () => FAKE;
const FAKE = new Proxy(fn, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : k === Symbol.iterator ? function* () { } : FAKE, apply: () => FAKE, construct: () => FAKE, set: () => true, has: () => true });
globalThis.document = new Proxy({ createElement: tag => tag === 'canvas' ? createCanvas(300, 150) : FAKE }, { get: (t, k) => t[k] ?? FAKE });
for (const k of ['window', 'navigator', 'localStorage', 'indexedDB', 'Image', 'AudioContext', 'webkitAudioContext', 'matchMedia', 'requestAnimationFrame', 'FontFace', 'getComputedStyle', 'addEventListener', 'devicePixelRatio', 'visualViewport', 'screen', 'history', 'caches', 'ResizeObserver', 'Element', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'Worker', 'fetch', 'IntersectionObserver', 'MutationObserver']) if (!(k in globalThis)) globalThis[k] = FAKE;
globalThis.location = { pathname: '/little-farm/beta/', hostname: 'localhost', href: 'https://x/', search: '' }; globalThis.self = globalThis;
const { sprite } = await import(pathToFileURL(repo + '/js/art.js').href);
const { ACC } = await import(pathToFileURL(repo + '/js/acc.js').href);
const { SPR, ACCX, DECOR_DATA, BG, blob, wline, drawSPR, drawACC } = await import('./assets.js');
const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

const NAMES = { ...Object.fromEntries(Object.entries(DECOR_DATA).map(([k, v]) => [k, v.n])),
  pineapplecake: '鳳梨酥', zongzi: '粽子', mooncake: '月餅', tangyuan: '湯圓', sweetpotato: '烤地瓜', corn: '烤玉米', shavedice: '剉冰', pudding: '布丁', tanghulu: '糖葫蘆', sushi: '鮭魚握壽司',
  dragonboat: '龍舟', sachet: '香包', rabbitlantern: '兔子燈', pomelo: '柚子', ghost: '小幽靈', rose: '玫瑰', kite: '風箏', firecracker: '鞭炮',
  ui_share: '分享', ui_album: '相簿', ui_calendar: '日曆', ui_mappin: '地點', ui_info: '說明', ui_back: '返回', ui_soundon: '聲音開', ui_soundoff: '聲音關', ui_check: '好了', ui_cross: '取消', ui_plus: '新增', ui_bell: '通知',
  fx_sweat: '冒汗', fx_anger: '生氣', fx_question: '疑問', fx_exclaim: '驚嘆', fx_tear: '哭哭', fx_idea: '靈光一閃', fx_heartburst: '愛心爆發', fx_puff: '噗一聲', fx_shy: '害羞',
  mg_bobber: '釣魚浮標', mg_worm: '小蚯蚓', mg_frisbee: '飛盤', mg_shovel: '小鏟子', mg_seedpack: '種子包', mg_egg: '撿雞蛋', mg_snowball: '雪球',
  st_cloudface: '雲朵臉', st_paw: '肉球', st_haha: '對話框', st_banner: '布條', st_cherry: '櫻桃', st_starsmile: '笑笑星' };
const pre = p => Object.keys(SPR).filter(k => k.startsWith(p));
const SECTIONS = [
  ['1　布置小物（擺在農場上）', { t: 'art', id: 'dc_bench', n: '長椅' }, pre('dc_').map(id => ({ t: 'spr', id }))],
  ['2　飾品（戴在動物身上）', { t: 'acc', id: 'strawhat', n: '草帽' }, Object.keys(ACCX).map(id => ({ t: 'accx', id, n: ACCX[id].name }))],
  ['3　食物（台灣味、節令點心）', { t: 'art', id: 'onigiri', n: '飯糰' }, ['pineapplecake', 'zongzi', 'mooncake', 'tangyuan', 'sweetpotato', 'corn', 'shavedice', 'pudding', 'tanghulu', 'sushi'].map(id => ({ t: 'spr', id }))],
  ['4　季節、節日', { t: 'acc', id: 'lantern', n: '小燈籠' }, ['dragonboat', 'sachet', 'rabbitlantern', 'pomelo', 'ghost', 'rose', 'kite', 'firecracker'].map(id => ({ t: 'spr', id }))],
  ['5　背景元素（生態區場景）', null, 'scene'],
  ['6　介面圖示', { t: 'art', id: 'gear', n: '設定' }, pre('ui_').map(id => ({ t: 'spr', id }))],
  ['7　表情、特效（冒在動物頭上）', { t: 'art', id: 'dizzy', n: '頭暈' }, pre('fx_').map(id => ({ t: 'spr', id }))],
  ['8　小遊戲道具', { t: 'art', id: 'rod', n: '釣竿' }, pre('mg_').map(id => ({ t: 'spr', id }))],
  ['9　拍貼貼紙', { t: 'art', id: 'gift', n: '禮物' }, pre('st_').map(id => ({ t: 'spr', id }))],
];
const W = 1240, COLS = 9, TW = 132, TH = 138, PAD = 30, ICON = 92;
let H = 110; for (const [, ref, items] of SECTIONS) H += 52 + (items === 'scene' ? 300 : Math.ceil((items.length + (ref ? 1 : 0)) / COLS) * TH) + 14;
const cv = createCanvas(W, H), x = cv.getContext('2d');
x.fillStyle = '#f6efe2'; x.fillRect(0, 0, W, H);
x.fillStyle = 'rgba(140,110,80,.07)'; for (let a = 0; a < W; a += 7) for (let b = 0; b < H; b += 7) x.fillRect(a, b, 1, 1);
const F = (px, bold) => `${bold ? 'bold ' : ''}${px}px Iansui, NotoCJK, sans-serif`;
x.fillStyle = '#4a3b32'; x.font = F(34); x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText('小農場素材庫・第一批樣品', PAD, 56);
x.font = F(18); x.fillStyle = '#8c7a6b'; x.fillText('每一類第一格（虛線框）是遊戲裡現有的素材，拿來對照畫風；其餘都是新畫的樣品，還沒放進遊戲。', PAD, 88);
let y = 110;
function tile(px, py, it, ref) {
  x.save(); x.fillStyle = '#fffaf0'; x.strokeStyle = ref ? '#b9a68f' : '#d9c7ad'; x.lineWidth = 2; if (ref) x.setLineDash([6, 5]);
  x.beginPath(); x.roundRect(px + 6, py + 4, TW - 12, TH - 12, 14); x.fill(); x.stroke(); x.restore();
  const cx = px + TW / 2, cy = py + 56;
  if (it.t === 'spr') drawSPR(x, it.id, cx, cy, ICON);
  else if (it.t === 'art') x.drawImage(sprite(it.id, ICON * 2), cx - ICON / 2, cy - ICON / 2, ICON, ICON);
  else if (it.t === 'acc') { x.save(); x.translate(cx, cy); x.scale(ICON / 130, ICON / 130); ACC[it.id].draw(x); x.restore(); }
  else drawACC(x, it.id, cx, cy, ICON);
  x.textAlign = 'center'; x.font = F(17); x.fillStyle = ref ? '#8c7a6b' : '#4a3b32'; x.fillText((it.n || NAMES[it.id] || it.id) + (ref ? '（現有）' : ''), cx, py + TH - 18);
}
function scene(px, py, w, h) {
  const r = rng(7), GT = py + h * .5;
  x.save(); x.beginPath(); x.roundRect(px, py, w, h, 16); x.clip();
  const g = x.createLinearGradient(0, py, 0, GT); g.addColorStop(0, '#cfe6f2'); g.addColorStop(1, '#eef6f4'); x.fillStyle = g; x.fillRect(px, py, w, h);
  BG.farHills(x, px + 260, GT + 6, 1.3, r); BG.farHills(x, px + 820, GT + 10, 1.1, r, '#b9d4bc');
  BG.windmill(x, px + 980, GT + 4, .9, r);
  x.fillStyle = '#bfe0a2'; x.fillRect(px, GT, w, h); blob(x, px + w / 2, GT + 4, w * .62, 18, '#bfe0a2', r, 0, 30);
  BG.puffCloud(x, px + 180, py + 58, 1, r); BG.puffCloud(x, px + 640, py + 44, .75, r);
  BG.birds(x, px + 420, py + 60, 1.2, r); BG.balloon(x, px + 800, py + 70, .9, r);
  BG.roundTree(x, px + 110, GT + 70, 1.15, r); BG.berryBush(x, px + 330, GT + 74, 1, r);
  BG.rocks(x, px + 560, GT + 100, 1, r); BG.wildflowers(x, px + 700, GT + 90, 1.1, r); BG.puddle(x, px + 890, GT + 108, 1.1, r);
  BG.roundTree(x, px + 1080, GT + 84, .95, r, '#9fd08f');
  x.restore(); x.lineWidth = 2; x.strokeStyle = '#d9c7ad'; x.beginPath(); x.roundRect(px, py, w, h, 16); x.stroke();
  x.font = F(15); x.fillStyle = '#4a3b32'; x.textAlign = 'center';
  for (const [t, a, b] of [['遠山', 260, GT - 18], ['風車', 980, GT - 64], ['蓬蓬雲', 180, py + 98], ['小鳥', 420, py + 92], ['熱氣球', 800, py + 128], ['圓樹', 110, GT + 92], ['果子樹叢', 330, GT + 96], ['石頭堆', 560, GT + 124], ['野花', 700, GT + 112], ['水窪', 890, GT + 132]]) { x.save(); x.fillStyle = 'rgba(255,250,240,.8)'; const tw = x.measureText(t).width + 10; x.fillRect(px + a - tw / 2, b - 15, tw, 20); x.restore(); x.fillText(t, px + a, b); }
}
for (const [title, ref, items] of SECTIONS) {
  x.textAlign = 'left'; x.font = F(24); x.fillStyle = '#4a3b32'; x.fillText(title, PAD, y + 34);
  x.fillStyle = '#f3e27a'; x.globalAlpha = .6; x.fillRect(PAD, y + 38, x.measureText(title).width, 8); x.globalAlpha = 1;
  y += 52;
  if (items === 'scene') { scene(PAD, y, W - PAD * 2, 286); y += 300 + 14; continue; }
  const all = ref ? [{ ...ref, ref: 1 }, ...items] : items;
  all.forEach((it, k) => tile(PAD - 6 + (k % COLS) * TW, y + Math.floor(k / COLS) * TH, it, it.ref));
  y += Math.ceil(all.length / COLS) * TH + 14;
}
fs.writeFileSync(out, cv.toBuffer('image/png')); console.log('寫好', out, W, H);
