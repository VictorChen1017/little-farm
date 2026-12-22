// 6.0 上傳畫稿：選一張手繪、線稿或繪圖 App 截圖 → 轉成底稿線條 → 變成一隻自由創作的新動物，接著自己上色。
// Victor 12-22 定的：自寫中心線法（js/lineart.js，不靠套件）；細緻度滑桿 粗略／中等／細緻，預設中等（不給超細）；
// 線條預設深棕、可以先換顏色；線條全部放在身體圖層（想分尾巴、花紋讓玩家自己決定）；不做真實照片去背；不自動上色
// （線有縫會漏色，玩家自己補線再用油漆桶）；分享碼變長、卡片放不下 QR 沒關係。
// 這個檔和 lineart.js 只有按「上傳畫稿」才載入，不影響開遊戲的速度；sw.js 也有快取，離線一樣能用。
// 6.0.3：「框選範圍」只轉圖的一部分（背景雜線多的照片）。
// 6.0.2：辨識改成局部找紙色、雙門檻、斷線接回（手繪照片、影子）；原圖存在畫稿 d.ref，畫畫頁淡淡墊著當描圖底圖。
// 第一次使用先跳 3 張教學小卡（範本 js/tourcard.js），上傳畫面標題旁的「?」和設定的「重看教學」可以再看。
import { h, sheet, toast } from './ui.js';
import { lineart } from './lineart.js';
import { makeLayers, replay, LAYERS, INK } from './render.js';
import { tourCards, tourSeen } from './tourcard.js';
import { newCreature } from './flows.js';
import { el } from './art.js';

// 處理解析度（長邊）、Douglas–Peucker 精簡、最短線段（以長邊 1024 為準）；比較圖見專案資料夾 little-farm-6.0-eval
export const LEVELS = [
  { name: '粗略', P: 512, eps: 2.0, ml: 24 },
  { name: '中等', P: 768, eps: 1.2, ml: 12 },
  { name: '細緻', P: 1024, eps: 0.7, ml: 8 },
];
const COLORS = [INK, '#2f2f2f', '#8c6a4f', '#a9a9a9', '#d96c6c', '#f4a7b9', '#9bb7e8', '#6fae6a'];
const MAX_STROKES = 1500; // 再多通常是照片或風景，畫起來會卡、也不好上色

// c：框選範圍（原圖像素 {x, y, w, h}）；沒框就是整張
const full = img => ({ x: 0, y: 0, w: img.width, h: img.height });
export function convert(img, lv, c = full(img)) {
  const cut = c.w < img.width || c.h < img.height; // 框過範圍：邊上的線是使用者要的，不當紙邊、影子拿掉；小範圍放大多一點
  const L = LEVELS[lv], s = Math.min(cut ? 4 : 2, L.P / Math.max(c.w, c.h));
  const w = Math.max(1, Math.round(c.w * s)), hh = Math.max(1, Math.round(c.h * s));
  const cv = document.createElement('canvas'); cv.width = w; cv.height = hh;
  const x = cv.getContext('2d', { willReadFrequently: true });
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, hh); x.drawImage(img, c.x, c.y, c.w, c.h, 0, 0, w, hh); // 透明底的 PNG 當白紙
  const f = Math.max(w, hh) / 1024, K = 512 * .92 / Math.max(w, hh);
  return lineart(x.getImageData(0, 0, w, hh), { dropBorder: !cut, mode: 'guide', ink: INK, guideW: 5, scale: K, ox: (512 - w * K) / 2, oy: (512 - hh * K) / 2,
    eps: L.eps, minLen: Math.round(L.ml * f), spur: Math.max(3, Math.round(6 * f)), fillR: Math.max(4, Math.round(11 * f)), minArea: Math.round(30 * f * f) });
}
const loadImg = file => new Promise((ok, no) => { const url = URL.createObjectURL(file), im = new Image(); im.onload = () => ok({ im, url }); im.onerror = () => { URL.revokeObjectURL(url); no(); }; im.src = url; });
const frame = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 30))); // 先讓「轉換中…」顯示出來

export function uploadSheet() {
  if (!tourSeen('upload')) return uploadTour(() => uploadSheet());
  let img = null, url = '', lv = 1, color = INK, busy = false, showSrc = false;
  let crop = null, cropping = false, sel = null, drag = null; // 6.0.3 框選範圍：crop 用來轉換、sel 是框的時候畫在圖上的框（都是原圖像素）
  const cache = [];
  const area = () => crop || full(img);
  const fit = c => { const K = N * .92 / Math.max(c.w, c.h); return { K, ox: (N - c.w * K) / 2, oy: (N - c.h * K) / 2 }; };
  const N = 512, cv = h('canvas', { class: 'up-prev', role: 'img', 'aria-label': '轉換預覽' }); cv.width = cv.height = N;
  const cx = cv.getContext('2d');
  const empty = h('div', { class: 'up-empty' }, el('paper', 44), h('span', { class: 'muted small' }, '還沒選圖'));
  const status = h('p', { class: 'muted small center up-status' }, '手繪拍照、線稿、繪圖 App 截圖都可以，白底或淺色紙最清楚。');
  const range = h('input', { type: 'range', min: 0, max: 2, step: 1, value: lv, class: 'up-range', oninput: () => { lv = +range.value; syncLv(); run(); } });
  const lvNames = h('div', { class: 'up-lv' }, ...LEVELS.map((L, i) => h('button', { class: 'linkbtn', onclick: () => { lv = i; range.value = i; syncLv(); run(); } }, L.name)));
  const syncLv = () => [...lvNames.children].forEach((b, i) => b.classList.toggle('on', i === lv));
  const sws = COLORS.map(c => h('button', { class: 'sw' + (c === color ? ' on' : ''), style: `background:${c}`, onclick: () => { color = c; sws.forEach(s => s.classList.toggle('on', s === sws[COLORS.indexOf(c)])); draw(); } }));
  const srcBtn = h('button', { class: 'chip hidden', onclick: () => { showSrc = !showSrc; srcBtn.classList.toggle('on', showSrc); draw(); } }, '疊原圖');
  const cropBtn = h('button', { class: 'chip hidden', onclick: () => cropping ? endCrop(true) : startCrop() }, '框選範圍');
  const wholeBtn = h('button', { class: 'chip hidden', onclick: () => { sel = null; if (cropping) draw(); else { crop = null; cache.length = 0; syncCrop(); run(); } } }, '整張');
  const syncCrop = () => { cropBtn.textContent = cropping ? '框好了' : '框選範圍'; cropBtn.classList.toggle('on', cropping); wholeBtn.classList.toggle('hidden', !img || (!cropping && !crop)); cv.classList.toggle('cropping', cropping); };
  function startCrop() { cropping = true; sel = crop ? { ...crop } : null; useBtn.disabled = true; status.textContent = '用手指在圖上拖一個框，框住要轉的部分，再按「框好了」。'; syncCrop(); draw(); }
  function endCrop(apply) {
    cropping = false;
    if (apply && sel && sel.w > img.width * .05 && sel.h > img.height * .05) { crop = { ...sel }; cache.length = 0; }
    syncCrop(); run();
  }
  const imgPt = e => { const r = cv.getBoundingClientRect(), { K, ox, oy } = fit(full(img)), px = (e.clientX - r.left) * N / r.width, py = (e.clientY - r.top) * N / r.height;
    return [Math.max(0, Math.min(img.width, (px - ox) / K)), Math.max(0, Math.min(img.height, (py - oy) / K))]; };
  cv.addEventListener('pointerdown', e => { if (!cropping) return; e.preventDefault(); cv.setPointerCapture?.(e.pointerId); drag = imgPt(e); sel = { x: drag[0], y: drag[1], w: 0, h: 0 }; draw(); });
  cv.addEventListener('pointermove', e => { if (!cropping || !drag) return; e.preventDefault(); const [x, y] = imgPt(e); sel = { x: Math.min(x, drag[0]), y: Math.min(y, drag[1]), w: Math.abs(x - drag[0]), h: Math.abs(y - drag[1]) }; draw(); });
  const up = () => { drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const pickIn = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
    const f = pickIn.files?.[0]; pickIn.value = ''; if (!f) return;
    try { const r = await loadImg(f); if (url) URL.revokeObjectURL(url); ({ im: img, url } = r); cache.length = 0; crop = sel = null; cropping = false; syncCrop(); pickBtn.textContent = '換一張'; run(); }
    catch { status.textContent = '讀不了這張圖，換一張試試（相片或截圖都可以）。'; }
  } });
  const pickBtn = h('button', { class: 'btn grow', onclick: () => pickIn.click() }, '選一張圖');
  const useBtn = h('button', { class: 'btn primary wide', disabled: true, onclick: use }, '用這張開始畫');
  const ops = () => (cache[lv]?.ops || []).map(o => ({ ...o, color }));

  function draw() {
    const r = cache[lv];
    empty.classList.toggle('hidden', !!img); cv.classList.toggle('hidden', !img); srcBtn.classList.toggle('hidden', !img || cropping); cropBtn.classList.toggle('hidden', !img);
    if (!img) return;
    cx.globalAlpha = 1; cx.fillStyle = '#fffdf7'; cx.fillRect(0, 0, N, N);
    if (cropping) { // 框的時候：整張原圖，框外面調暗
      const { K, ox, oy } = fit(full(img)); cx.drawImage(img, ox, oy, img.width * K, img.height * K);
      if (sel && sel.w > 2 && sel.h > 2) {
        const x = ox + sel.x * K, y = oy + sel.y * K, w = sel.w * K, hh = sel.h * K;
        cx.fillStyle = 'rgba(74,59,50,.45)'; cx.beginPath(); cx.rect(0, 0, N, N); cx.rect(x, y, w, hh); cx.fill('evenodd');
        cx.setLineDash([10, 7]); cx.lineWidth = 4; cx.strokeStyle = '#fffaf0'; cx.strokeRect(x, y, w, hh); cx.setLineDash([]);
      }
      return;
    }
    const c = area();
    if (showSrc) { const { K, ox, oy } = fit(c); cx.globalAlpha = .3; cx.drawImage(img, c.x, c.y, c.w, c.h, ox, oy, c.w * K, c.h * K); cx.globalAlpha = 1; }
    if (r) { const L = makeLayers(1); replay(L, ops()); for (const l of LAYERS) cx.drawImage(L[l].c, 0, 0); }
  }
  async function run() {
    if (!img || busy || cropping) return;
    if (!cache[lv]) {
      busy = true; useBtn.disabled = true; status.textContent = '轉換中…'; await frame();
      try { cache[lv] = convert(img, lv, area()); } catch (e) { console.error(e); cache[lv] = { ops: [], stats: { strokes: 0 } }; }
      busy = false;
      if (+range.value !== lv) return run(); // 轉的時候又拉了滑桿
    }
    const n = cache[lv].ops.length;
    useBtn.disabled = !n || n > MAX_STROKES;
    status.textContent = !n ? '這張圖找不到線條。換一張線條比較清楚的圖試試。'
      : n > MAX_STROKES ? `線條太多了（${n} 筆），比較像照片或風景。試試「粗略」，或換一張手繪圖。`
      : `轉出 ${n} 筆線條。滑桿往左比較簡單，往右比較細${crop ? '' : '；背景雜線多的話，可以「框選範圍」只轉要的部分'}。`;
    draw();
  }
  async function use() {
    const o = ops(); if (!o.length) return;
    let ref = ''; // 原圖縮成 512 見方、跟線條對齊，存成描圖底圖
    try { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#fffdf7'; x.fillRect(0, 0, 512, 512);
      const a = area(), { K, ox, oy } = fit(a); x.drawImage(img, a.x, a.y, a.w, a.h, ox, oy, a.w * K, a.h * K); ref = c.toDataURL('image/jpeg', .72); } catch { }
    s.close();
    await newCreature('blank', o, { batch: o.length, ref, tip: '原圖淡淡地墊在下面：沒抓到的線照著補、多的擦掉，「原圖」可以開關。線條都在身體圖層，用油漆桶上色。' });
  }
  const s = sheet(h('div', { class: 'upbox' },
    h('div', { class: 'row between' }, h('h3', {}, '上傳畫稿'), h('button', { class: 'qbtn', onclick: () => uploadTour(), title: '怎麼用' }, '?')),
    h('div', { class: 'up-stage' }, empty, cv), status,
    h('div', { class: 'up-row' }, h('span', { class: 'small' }, '細緻度'), h('div', { class: 'grow' }, range, lvNames)),
    h('div', { class: 'up-row' }, h('span', { class: 'small' }, '線條顏色'), h('div', { class: 'row scroll grow' }, ...sws)),
    h('div', { class: 'row wrap' }, pickIn, pickBtn, cropBtn, wholeBtn, srcBtn),
    useBtn), { onClose: () => { if (url) URL.revokeObjectURL(url); } });
  syncLv(); draw();
  return s;
}

// ---- 教學小卡：3 頁，每頁一段循環小動畫（CSS，class 前綴 up-）＋三個列點 ----
const doodle = cls => { // 一隻手繪小兔子當範例圖（SVG 線條）
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('class', 'up-doodle ' + cls);
  for (const [d, k] of [['M30 62 Q28 40 50 38 Q72 40 70 62 Q68 82 50 82 Q32 82 30 62', 'b'], ['M40 40 Q34 14 42 12 Q50 14 46 39', 'b'], ['M60 40 Q66 14 58 12 Q50 14 54 39', 'b'],
    ['M42 58 l0 3', 'd'], ['M58 58 l0 3', 'd'], ['M46 68 Q50 72 54 68', 'd'], ['M36 64 l-8 -2 M36 68 l-8 2 M64 64 l8 -2 M64 68 l8 2', 'x']]) {
    const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('class', 'up-ln ' + k); svg.append(p);
  }
  return svg;
};
const tile = (cls, label, ...kids) => h('div', { class: 'up-tile ' + cls }, ...kids, h('span', {}, label));
const finger = cls => h('div', { class: 'lt-finger ' + cls }, el('hand', 30));
const PAGES = [
  { title: '1. 選一張畫', points: ['手繪拍照、線稿、繪圖 App 截圖都可以', '白底或淺色紙最清楚；風景和真實照片轉不好', '背景雜線多，用「框選範圍」只框要的部分'],
    stage: () => [tile('up-t1', '手繪拍照', doodle('pencil')), tile('up-t2', '線稿', doodle('ink')), tile('up-t3', '截圖', doodle('color')),
      h('div', { class: 'up-arrow' }, '↓'), h('div', { class: 'up-paper' }, doodle('trace'))] },
  { title: '2. 調整細緻度和顏色', points: ['滑桿往左線條比較少，往右比較細', '大部分的圖用「中等」最好看', '線條預設深棕色，也可以先換一個顏色'],
    stage: () => [h('div', { class: 'up-paper up-p2' }, doodle('lv')), h('div', { class: 'up-slider' }, h('i', { class: 'up-knob' })), h('div', { class: 'up-lvtext' }, h('span', {}, '粗略'), h('span', {}, '中等'), h('span', {}, '細緻')), finger('up-f2')] },
  { title: '3. 變成新朋友，自己上色', points: ['原圖會淡淡地墊在下面，沒抓到的線照著補畫、多的雜線擦掉', '線條都在身體圖層；想讓尾巴、花紋分開動，可以擦掉換圖層重畫', '線有缺口先補起來再用油漆桶上色；油漆桶點線條能換線的顏色'],
    stage: () => [h('div', { class: 'up-paper up-p3' }, h('i', { class: 'up-fill' }), doodle('done')), h('div', { class: 'up-bucket' }, el('bucket', 30)), finger('up-f3')] },
];
export const uploadTour = done => tourCards({ key: 'upload', subtitle: '上傳畫稿怎麼用', pages: PAGES }, done);
