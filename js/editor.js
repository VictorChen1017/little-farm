import { S, saveD, award } from './store.js';
import { h, toast, confirmSheet, sheet } from './ui.js';
import { SIZE, makeLayers, replay, drawOp, piece, tail, WHOLE } from './render.js';
import { BASES, guideOps } from './bases.js';
import { el as artEl } from './art.js';

const PALETTE = ['#4a3b32', '#ffffff', '#f6d6a8', '#f2b880', '#e8956b', '#d96c6c', '#f4a7b9', '#c99be0',
  '#9bb7e8', '#7fc8d6', '#9ed39b', '#6fae6a', '#f3e27a', '#c9a27e', '#8c6a4f', '#a9a9a9'];
const SIZES = [2, 4, 10, 22];
// 進階筆刷（沒選就是圓頭筆 pen）
const BRUSHES = [['pen', '圓頭筆'], ['mono', '細線'], ['crayon', '蠟筆'], ['spray', '噴漆'], ['dots', '點點'], ['marker', '螢光筆'], ['line', '直線'], ['oval', '圓圈']];
const MAXZ = 6;
let lastBrush = 'pen', brushOpen = false;
function brushPreview(b) {
  const c = document.createElement('canvas'); c.width = 112; c.height = 48; const x = c.getContext('2d');
  const pts = b === 'line' ? [[14, 36, .8], [98, 12, .8]] : b === 'oval' ? [[24, 8, .8], [88, 40, .8]]
    : Array.from({ length: 30 }, (_, i) => [12 + i * 3.1, 24 + Math.sin(i / 4.5) * 12, .8]);
  const op = { t: 'stroke', color: '#4a3b32', width: b === 'dots' ? 5 : 8, points: pts }; if (b !== 'pen') op.b = b;
  for (let k = 1; k < pts.length; k++) piece(x, op, k); tail(x, op);
  return c;
}
const LAYER_NAMES = { limb: '腳與尾巴', body: '身體', pat: '花紋' };
let lastColor = '#4a3b32', lastSize = 10;

// opts: { drawingId, title, done(), back(), del?(), delAsk?（確認視窗的說明）, delLabel?（按鈕字） }
export function mount(view, opts) {
  const d = S.drawings.get(opts.drawingId);
  const isAcc = d.kind === 'acc' || d.kind === 'item'; // 飾品、自創道具：單一圖層、沒有底稿
  const rev0 = d.rev || 0, snap0 = JSON.stringify(d.ops);
  // 6.0.2 上傳畫稿的原圖（d.ref，只存在自己的存檔、不跟著分享）：淡淡地墊在下面當描圖底圖，跟底稿共用一個開關
  const hasRef = !isAcc && typeof d.ref === 'string' && d.ref.startsWith('data:image/');
  let tool = 'pen', brush = lastBrush, color = lastColor, size = lastSize, layer = 'body', guideOn = !isAcc && !opts.guideOff && (!!BASES[d.base]?.shapes.length || hasRef);
  // 上一步／下一步：一般一筆就是一步；「＋底稿線條」一次加很多筆、「回到上一版」整張換掉，這兩種記在 acts，整個動作一起還原（5.6）
  // acts 的 end = 做完時 d.ops 的長度，對得上才代表它在最上面；redo 裡放 { ops: [...] } 或 { replace: 換上的 ops }
  let redo = [], acts = [], stroke = null, saveT = 0, raf = 0, dead = false;
  const R = 2, L = makeLayers(R); replay(L, d.ops);
  const N = SIZE * R;

  // 底稿圖
  const guide = document.createElement('canvas'); guide.width = guide.height = N;
  { const G = makeLayers(R); replay(G, guideOps(d.base)); const gx = guide.getContext('2d'); for (const l of ['limb', 'body', 'pat']) gx.drawImage(G[l].c, 0, 0); }
  if (hasRef) { const im = new Image(); im.onload = () => { const gx = guide.getContext('2d'); gx.globalCompositeOperation = 'destination-over'; gx.drawImage(im, 0, 0, N, N); gx.globalCompositeOperation = 'source-over'; redraw(); }; im.src = d.ref; }

  const live = document.createElement('canvas'); live.width = live.height = N;
  const lx = live.getContext('2d'); lx.setTransform(R, 0, 0, R, 0, 0);
  const cv = h('canvas', { class: 'paper' }); cv.width = cv.height = N;
  const cx = cv.getContext('2d');
  const stage = h('div', { class: 'stage' }, cv);
  const zoomCenter = f => { const r = stage.getBoundingClientRect(); zoomAt(r.left + r.width / 2, r.top + r.height / 2, view_.s * f); };
  const zoomReset = h('button', { class: 'zbtn', onclick: () => { view_.s = 1; view_.tx = view_.ty = 0; applyView(); } }, '↺');
  stage.append(h('div', { class: 'zoombar' },
    h('button', { class: 'zbtn', onclick: () => zoomCenter(1.5) }, '＋'),
    h('button', { class: 'zbtn', onclick: () => zoomCenter(1 / 1.5) }, '－'), zoomReset));

  function composite() {
    raf = 0;
    cx.globalAlpha = 1; cx.fillStyle = '#fffdf7'; cx.fillRect(0, 0, N, N);
    if (guideOn) { cx.globalAlpha = hasRef ? 0.3 : 0.22; cx.drawImage(guide, 0, 0); cx.globalAlpha = 1; }
    for (const l of ['limb', 'body', 'pat']) { cx.globalAlpha = isAcc || l === layer ? 1 : 0.85; cx.drawImage(L[l].c, 0, 0); }
    cx.globalAlpha = 1;
    if (stroke && WHOLE.has(stroke.b)) {
      lx.save(); lx.setTransform(1, 0, 0, 1, 0, 0); lx.clearRect(0, 0, N, N); lx.restore();
      tail(lx, stroke); cx.drawImage(live, 0, 0);
    }
  }
  const redraw = () => { raf ||= requestAnimationFrame(composite); };
  function changed() {
    d.rev = (d.rev || 0) + 1;
    clearTimeout(saveT); saveT = setTimeout(() => saveD(d), 400);
    undoB.disabled = !d.ops.length && !acts.length; redoB.disabled = !redo.length;
  }
  const flush = () => { clearTimeout(saveT); return dead || !S.drawings.has(d.id) ? Promise.resolve() : saveD(d); };

  // ---- 視角（雙指縮放平移）
  const view_ = { s: 1, tx: 0, ty: 0 };
  // 畫布沒變形時的位置（transform-origin 在左上角）
  const origin = () => { const r = cv.getBoundingClientRect(); return [r.left - view_.tx, r.top - view_.ty]; };
  function applyView() {
    view_.s = Math.min(MAXZ, Math.max(1, view_.s));
    if (view_.s <= 1.001) { view_.s = 1; view_.tx = view_.ty = 0; }
    else { // 至少留四分之一張畫布在框裡
      const W = cv.offsetWidth, H = cv.offsetHeight, s = view_.s;
      view_.tx = Math.min(W * .25, Math.max(W * .75 - W * s, view_.tx));
      view_.ty = Math.min(H * .25, Math.max(H * .75 - H * s, view_.ty));
    }
    cv.style.transform = `translate(${view_.tx}px,${view_.ty}px) scale(${view_.s})`;
    zoomReset.style.visibility = view_.s > 1 ? '' : 'hidden';
  }
  // 以螢幕上 (px,py) 為中心縮放到 s
  function zoomAt(px, py, s) {
    const [ox, oy] = origin(), lxp = (px - ox - view_.tx) / view_.s, lyp = (py - oy - view_.ty) / view_.s;
    view_.s = Math.min(MAXZ, Math.max(1, s));
    view_.tx = px - ox - lxp * view_.s; view_.ty = py - oy - lyp * view_.s;
    applyView();
  }
  applyView();
  stage.addEventListener('wheel', e => { e.preventDefault(); zoomAt(e.clientX, e.clientY, view_.s * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); }, { passive: false });
  const toLocal = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * SIZE, (e.clientY - r.top) / r.height * SIZE]; };

  // 單指：依工具畫畫／填色／移動畫布（手）；雙指：任何工具都是縮放＋移動，不會畫到線
  const ptrs = new Map(); let pinch = null, pan = null, pendFill = null;
  stage.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    try { stage.setPointerCapture(e.pointerId); } catch {}
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) {
      if (pinch) return; // 雙指放開一根又按回去：還在縮放中，不畫
      if (tool === 'hand') { pan = { x: e.clientX, y: e.clientY, tx: view_.tx, ty: view_.ty }; stage.classList.add('grabbing'); return; }
      const [x, y] = toLocal(e);
      if (tool === 'fill') { // 放開時才填，避免雙指縮放時誤填
        pendFill = { t: 'fill', l: isAcc ? 'body' : layer, color, x: Math.round(x), y: Math.round(y) };
        return;
      }
      stroke = { t: tool === 'erase' ? 'erase' : 'stroke', ...(tool === 'pen' && brush !== 'pen' ? { b: brush } : {}), l: isAcc ? 'body' : layer, color, width: tool === 'erase' ? size * 1.6 : size, points: [[r1(x), r1(y), e.pointerType === 'pen' ? r2(e.pressure || .5) : .8]], lt: e.timeStamp, lp: .8 };
    } else if (ptrs.size === 2) {
      if (stroke) { stroke = null; replay(L, d.ops); redraw(); }
      pan = null; pendFill = null; stage.classList.remove('grabbing');
      const [a, b] = [...ptrs.values()], [ox, oy] = origin(), m0 = [(a.x + b.x) / 2, (a.y + b.y) / 2];
      pinch = { d0: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)), m0, ox, oy, l0: [(m0[0] - ox - view_.tx) / view_.s, (m0[1] - oy - view_.ty) / view_.s], s0: view_.s, t0: e.timeStamp, moved: 0 };
    }
  });
  stage.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      const dd = Math.hypot(a.x - b.x, a.y - b.y), m = [(a.x + b.x) / 2, (a.y + b.y) / 2];
      pinch.moved = Math.max(pinch.moved, Math.abs(dd - pinch.d0) + Math.hypot(m[0] - pinch.m0[0], m[1] - pinch.m0[1]));
      view_.s = Math.min(MAXZ, Math.max(1, pinch.s0 * dd / pinch.d0));
      view_.tx = m[0] - pinch.ox - pinch.l0[0] * view_.s; view_.ty = m[1] - pinch.oy - pinch.l0[1] * view_.s;
      applyView(); return;
    }
    if (pan) { view_.tx = pan.tx + e.clientX - pan.x; view_.ty = pan.ty + e.clientY - pan.y; applyView(); return; }
    if (!stroke) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    const t = L[stroke.l].x;
    if (stroke.b === 'line' || stroke.b === 'oval') { // 形狀：只記起點和目前的終點
      const [x, y] = toLocal(e); stroke.points[1] = [r1(x), r1(y), .8]; redraw(); return;
    }
    for (const ev of (evs.length ? evs : [e])) {
      const [x, y] = toLocal(ev), P = stroke.points, last = P[P.length - 1];
      const dist = Math.hypot(x - last[0], y - last[1]);
      if (dist < 1.5) continue;
      let p;
      if (ev.pointerType === 'pen') p = ev.pressure || .5;
      else { const v = dist / Math.max(1, ev.timeStamp - stroke.lt); p = Math.min(1, Math.max(.35, 1.1 - v * .35)); p = stroke.lp * .6 + p * .4; }
      stroke.lp = p; stroke.lt = ev.timeStamp;
      P.push([r1(x), r1(y), r2(p)]);
      if (!WHOLE.has(stroke.b)) piece(t, stroke, P.length - 1);
    }
    redraw();
  });
  const up = e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (pinch) {
      if (ptrs.size === 0) { if (e.timeStamp - pinch.t0 < 300 && pinch.moved < 20) undo(); pinch = null; }
      return;
    }
    if (pan) { pan = null; stage.classList.remove('grabbing'); return; }
    if (pendFill) {
      const op = pendFill; pendFill = null;
      if (e.type === 'pointerup') { d.ops.push(op); redo = []; drawOp(L, op); redraw(); changed(); }
      return;
    }
    if (stroke) {
      tail(L[stroke.l].x, stroke);
      const { lt, lp, ...op } = stroke; d.ops.push(op); stroke = null; redo = [];
      redraw(); changed();
    }
  };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);

  function undo() {
    const a = acts.at(-1);
    if (a && a.end === d.ops.length) { acts.pop(); if (a.prev) { redo.push({ replace: d.ops }); d.ops = a.prev; } else redo.push({ ops: d.ops.splice(d.ops.length - a.n) }); }
    else if (d.ops.length) redo.push({ ops: [d.ops.pop()] }); else return;
    replay(L, d.ops); redraw(); changed();
  }
  function redoF() {
    const r = redo.pop(); if (!r) return;
    if (r.replace) { acts.push({ prev: d.ops, end: r.replace.length }); d.ops = r.replace; replay(L, d.ops); }
    else { d.ops.push(...r.ops); if (r.ops.length > 1) acts.push({ n: r.ops.length, end: d.ops.length }); for (const op of r.ops) drawOp(L, op); }
    redraw(); changed();
  }

  // ---- 工具列
  const undoB = h('button', { class: 'tool', onclick: undo, title: '復原' }, '↶');
  const redoB = h('button', { class: 'tool', onclick: redoF, title: '重做' }, '↷');
  const toolBtns = {};
  const setTool = t => { tool = t; for (const k in toolBtns) toolBtns[k].classList.toggle('on', k === t); stage.classList.toggle('hand', t === 'hand'); syncBrushRow(); };
  const sizeBtns = SIZES.map(sz => h('button', { class: 'tool size' + (sz === size ? ' on' : ''), onclick: ev => { size = lastSize = sz; sizeBtns.forEach(b => b.classList.remove('on')); ev.currentTarget.classList.add('on'); if (tool === 'fill' || tool === 'hand') setTool('pen'); } }, h('i', { style: `width:${4 + sz * .7}px;height:${4 + sz * .7}px` })));
  toolBtns.pen = h('button', { class: 'tool', onclick: () => setTool('pen') }, artEl('pencil', 28));
  // 進階筆刷：可摺疊的一排
  const brushBtns = {};
  const brushToggle = h('button', { class: 'chip brushtoggle', onclick: () => { brushOpen = !brushOpen; if (tool !== 'pen') setTool('pen'); syncBrushRow(); } });
  const brushList = h('div', { class: 'row scroll brushes' }, ...BRUSHES.map(([b, name]) => brushBtns[b] = h('button', { class: 'brush', onclick: () => setBrush(b) }, brushPreview(b), h('span', {}, name))));
  function setBrush(b) { brush = lastBrush = b; for (const k in brushBtns) brushBtns[k].classList.toggle('on', k === b); if (tool !== 'pen') setTool('pen'); syncBrushRow(); }
  function syncBrushRow() {
    const name = BRUSHES.find(x => x[0] === brush)[1];
    brushToggle.textContent = (brushOpen ? '▾ ' : '▸ ') + '筆刷：' + name;
    brushToggle.classList.toggle('on', brush !== 'pen');
    brushList.style.display = brushOpen ? '' : 'none';
  }
  setBrush(brush);
  toolBtns.erase = h('button', { class: 'tool', onclick: () => setTool('erase') }, artEl('eraser', 28));
  toolBtns.fill = h('button', { class: 'tool', onclick: () => setTool('fill') }, artEl('bucket', 28));
  toolBtns.hand = h('button', { class: 'tool', title: '移動畫布', onclick: () => setTool('hand') }, artEl('palm', 28));
  setTool('pen');

  const swatches = [];
  const setColor = c => { color = lastColor = c; swatches.forEach(s => s.classList.toggle('on', s.dataset.c === c)); picker.value = c; if (tool === 'erase' || tool === 'hand') setTool('pen'); };
  const picker = h('input', { type: 'color', class: 'picker', value: color, oninput: e => setColor(e.target.value) });
  for (const c of PALETTE) { const s = h('button', { class: 'sw', style: `background:${c}`, 'data-c': c, onclick: () => setColor(c) }); swatches.push(s); }
  setColor(color);

  const layerBtns = {};
  const setLayer = l => { layer = l; for (const k in layerBtns) layerBtns[k].classList.toggle('on', k === l); redraw(); };
  const layerRow = isAcc ? null : h('div', { class: 'row scroll layers' },
    ...['limb', 'body', 'pat'].map(l => layerBtns[l] = h('button', { class: 'chip', onclick: () => setLayer(l) }, LAYER_NAMES[l])),
    BASES[d.base]?.shapes.length || hasRef ? h('button', { class: 'chip', onclick: e => { guideOn = !guideOn; e.currentTarget.classList.toggle('on', guideOn); redraw(); } }, hasRef ? '原圖' : '底稿') : null,
    d.history?.length ? h('button', { class: 'chip', onclick: rollback }, '回到上一版') : null);
  if (layerRow) { setLayer('body'); layerRow.querySelectorAll('.chip')[3]?.classList.toggle('on', guideOn); }

  function applyGuide() {
    const ops = guideOps(d.base); for (const op of ops) { d.ops.push(op); drawOp(L, op); }
    if (ops.length) acts.push({ n: ops.length, end: d.ops.length });
    redo = []; redraw(); changed();
    toast('已加上底稿線條，可以擦掉、改顏色，或按上一步整個拿掉');
  }
  function rollback() {
    confirmSheet('要回到上一次存的版本嗎？目前的樣子會被取代。', '回到上一版', () => {
      const prev = d.ops; d.ops = d.history.shift(); acts.push({ prev, end: d.ops.length }); redo = []; replay(L, d.ops); redraw(); changed(); toast('回到上一版了');
    });
  }
  function help() {
    sheet(h('div', { class: 'help' }, h('h3', {}, '小提示'),
      h('p', {}, '想畫細節時，用兩根手指捏開放大、兩指一起拖就能移動畫布（任何工具都可以，不會畫到線）；兩指點一下＝復原。'),
      h('p', {}, '選工具列的「手」，單指拖曳就能移動畫布，不會畫到。畫布角落的 ＋ － ↺ 也能縮放、回到原大小。'),
      h('p', {}, '點「筆刷」可以打開進階筆刷：細線、蠟筆、噴漆、點點、螢光筆、直線、圓圈，放大後配最細的尺寸畫細節。'),
      h('p', {}, '「腳與尾巴」圖層在農場裡會擺動，讓動物走路更生動。'),
      h('p', {}, '油漆桶會填滿線條圍起來的區域。所有東西都隨時存好，之後也能再回來修改。')));
  }

  async function leave(fn) {
    await flush();
    const now = JSON.stringify(d.ops);
    if ((d.rev || 0) !== rev0 && now !== snap0 && JSON.parse(snap0).length) {
      d.history = [JSON.parse(snap0), ...(d.history || [])].slice(0, 3); await saveD(d);
      if (!isAcc) award('fix');
    }
    fn();
  }

  const root = h('div', { class: 'editor' },
    h('header', { class: 'ed-head' },
      h('button', { class: 'btn ghost', onclick: () => leave(opts.back) }, '‹ 先存起來'),
      h('div', { class: 'ed-title' }, h('b', {}, opts.title || ''), h('button', { class: 'qbtn', onclick: help, title: '小提示' }, '?')),
      h('button', { class: 'btn primary', 'data-coach': 'ed-done', onclick: () => leave(opts.done) }, '完成')),
    stage,
    h('div', { class: 'row tools' }, toolBtns.pen, toolBtns.erase, toolBtns.fill, toolBtns.hand, h('span', { class: 'sep' }), ...sizeBtns, h('span', { class: 'sep' }), undoB, redoB),
    h('div', { class: 'row scroll palette' }, ...swatches, picker),
    h('div', { class: 'row brushbar between' }, brushToggle, !isAcc && BASES[d.base]?.shapes.length ? h('button', { class: 'chip brushtoggle', onclick: applyGuide }, '＋底稿線條') : null), brushList,
    layerRow,
    opts.del ? h('div', { class: 'row end' }, h('button', { class: 'btn small warn', onclick: () => confirmSheet(opts.delAsk || '確定要刪除嗎？刪掉就找不回來囉。', '刪除', async () => { clearTimeout(saveT); dead = true; opts.del(); }) }, artEl('trash', 20), ' ' + (opts.delLabel || '刪除這張'))) : null);
  view.append(root);
  if (opts.batch > 0 && opts.batch <= d.ops.length) acts.push({ n: opts.batch, end: d.ops.length }); // 6.0 上傳畫稿：轉好的線條按一次上一步整個拿掉
  undoB.disabled = !d.ops.length && !acts.length; redoB.disabled = true;
  composite();
  if (opts.tip) toast(opts.tip);

  const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
  document.addEventListener('visibilitychange', onHide);
  return { unmount() { document.removeEventListener('visibilitychange', onHide); flush(); cancelAnimationFrame(raf); } };
}
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
