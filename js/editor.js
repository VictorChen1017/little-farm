import { S, saveD, award } from './store.js';
import { h, toast, confirmSheet, sheet } from './ui.js';
import { SIZE, makeLayers, replay, drawOp, piece, tail } from './render.js';
import { BASES, guideOps } from './bases.js';
import { el as artEl } from './art.js';

const PALETTE = ['#4a3b32', '#ffffff', '#f6d6a8', '#f2b880', '#e8956b', '#d96c6c', '#f4a7b9', '#c99be0',
  '#9bb7e8', '#7fc8d6', '#9ed39b', '#6fae6a', '#f3e27a', '#c9a27e', '#8c6a4f', '#a9a9a9'];
const SIZES = [4, 10, 22];
const LAYER_NAMES = { limb: '腳與尾巴', body: '身體', pat: '花紋' };
let lastColor = '#4a3b32', lastSize = 10;

// opts: { drawingId, title, done(), back(), del?() }
export function mount(view, opts) {
  const d = S.drawings.get(opts.drawingId);
  const isAcc = d.kind === 'acc';
  const rev0 = d.rev || 0, snap0 = JSON.stringify(d.ops);
  let tool = 'pen', color = lastColor, size = lastSize, layer = 'body', guideOn = !isAcc && !!BASES[d.base]?.shapes.length;
  let redo = [], stroke = null, saveT = 0, raf = 0, dead = false;
  const R = 2, L = makeLayers(R); replay(L, d.ops);
  const N = SIZE * R;

  // 底稿圖
  const guide = document.createElement('canvas'); guide.width = guide.height = N;
  { const G = makeLayers(R); replay(G, guideOps(d.base)); const gx = guide.getContext('2d'); for (const l of ['limb', 'body', 'pat']) gx.drawImage(G[l].c, 0, 0); }

  const cv = h('canvas', { class: 'paper' }); cv.width = cv.height = N;
  const cx = cv.getContext('2d');
  const stage = h('div', { class: 'stage' }, cv);
  const zoomReset = h('button', { class: 'chip zoomreset', onclick: () => { view_.s = 1; view_.tx = view_.ty = 0; applyView(); } }, '↺ 視角');
  stage.append(zoomReset);

  function composite() {
    raf = 0;
    cx.globalAlpha = 1; cx.fillStyle = '#fffdf7'; cx.fillRect(0, 0, N, N);
    if (guideOn) { cx.globalAlpha = 0.22; cx.drawImage(guide, 0, 0); cx.globalAlpha = 1; }
    for (const l of ['limb', 'body', 'pat']) { cx.globalAlpha = isAcc || l === layer ? 1 : 0.85; cx.drawImage(L[l].c, 0, 0); }
    cx.globalAlpha = 1;
  }
  const redraw = () => { raf ||= requestAnimationFrame(composite); };
  function changed() {
    d.rev = (d.rev || 0) + 1;
    clearTimeout(saveT); saveT = setTimeout(() => saveD(d), 400);
    undoB.disabled = !d.ops.length; redoB.disabled = !redo.length;
  }
  const flush = () => { clearTimeout(saveT); return dead || !S.drawings.has(d.id) ? Promise.resolve() : saveD(d); };

  // ---- 視角（雙指縮放平移）
  const view_ = { s: 1, tx: 0, ty: 0 };
  function applyView() {
    view_.s = Math.min(4, Math.max(1, view_.s));
    if (view_.s === 1) view_.tx = view_.ty = 0;
    cv.style.transform = `translate(${view_.tx}px,${view_.ty}px) scale(${view_.s})`;
    zoomReset.style.display = view_.s > 1.01 ? '' : 'none';
  }
  applyView();
  const toLocal = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * SIZE, (e.clientY - r.top) / r.height * SIZE]; };

  const ptrs = new Map(); let pinch = null;
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.size === 1) {
      const [x, y] = toLocal(e);
      if (tool === 'fill') {
        const op = { t: 'fill', l: isAcc ? 'body' : layer, color, x: Math.round(x), y: Math.round(y) };
        d.ops.push(op); redo = []; drawOp(L, op); redraw(); changed();
        return;
      }
      stroke = { t: tool === 'erase' ? 'erase' : 'stroke', l: isAcc ? 'body' : layer, color, width: tool === 'erase' ? size * 1.6 : size, points: [[r1(x), r1(y), e.pointerType === 'pen' ? r2(e.pressure || .5) : .8]], lt: e.timeStamp, lp: .8 };
    } else if (ptrs.size === 2) {
      if (stroke) { stroke = null; replay(L, d.ops); redraw(); }
      const [a, b] = [...ptrs.values()];
      pinch = { d0: Math.hypot(a.x - b.x, a.y - b.y), m0: [(a.x + b.x) / 2, (a.y + b.y) / 2], s0: view_.s, tx0: view_.tx, ty0: view_.ty, t0: e.timeStamp, moved: 0 };
    }
  });
  cv.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      const dd = Math.hypot(a.x - b.x, a.y - b.y), m = [(a.x + b.x) / 2, (a.y + b.y) / 2];
      pinch.moved = Math.max(pinch.moved, Math.abs(dd - pinch.d0) + Math.hypot(m[0] - pinch.m0[0], m[1] - pinch.m0[1]));
      view_.s = pinch.s0 * dd / pinch.d0;
      view_.tx = pinch.tx0 + m[0] - pinch.m0[0]; view_.ty = pinch.ty0 + m[1] - pinch.m0[1];
      applyView(); return;
    }
    if (!stroke) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    const t = L[stroke.l].x;
    for (const ev of (evs.length ? evs : [e])) {
      const [x, y] = toLocal(ev), P = stroke.points, last = P[P.length - 1];
      const dist = Math.hypot(x - last[0], y - last[1]);
      if (dist < 1.5) continue;
      let p;
      if (ev.pointerType === 'pen') p = ev.pressure || .5;
      else { const v = dist / Math.max(1, ev.timeStamp - stroke.lt); p = Math.min(1, Math.max(.35, 1.1 - v * .35)); p = stroke.lp * .6 + p * .4; }
      stroke.lp = p; stroke.lt = ev.timeStamp;
      P.push([r1(x), r1(y), r2(p)]);
      piece(t, stroke, P.length - 1);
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
    if (stroke) {
      tail(L[stroke.l].x, stroke);
      const { lt, lp, ...op } = stroke; d.ops.push(op); stroke = null; redo = [];
      redraw(); changed();
    }
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  function undo() { if (!d.ops.length) return; redo.push(d.ops.pop()); replay(L, d.ops); redraw(); changed(); }
  function redoF() { if (!redo.length) return; const op = redo.pop(); d.ops.push(op); drawOp(L, op); redraw(); changed(); }

  // ---- 工具列
  const undoB = h('button', { class: 'tool', onclick: undo, title: '復原' }, '↶');
  const redoB = h('button', { class: 'tool', onclick: redoF, title: '重做' }, '↷');
  const toolBtns = {};
  const setTool = t => { tool = t; for (const k in toolBtns) toolBtns[k].classList.toggle('on', k === t); };
  const sizeBtns = SIZES.map(sz => h('button', { class: 'tool size' + (sz === size ? ' on' : ''), onclick: ev => { size = lastSize = sz; sizeBtns.forEach(b => b.classList.remove('on')); ev.currentTarget.classList.add('on'); if (tool === 'fill') setTool('pen'); } }, h('i', { style: `width:${4 + sz * .7}px;height:${4 + sz * .7}px` })));
  toolBtns.pen = h('button', { class: 'tool', onclick: () => setTool('pen') }, artEl('pencil', 28));
  toolBtns.erase = h('button', { class: 'tool', onclick: () => setTool('erase') }, artEl('eraser', 28));
  toolBtns.fill = h('button', { class: 'tool', onclick: () => setTool('fill') }, artEl('bucket', 28));
  setTool('pen');

  const swatches = [];
  const setColor = c => { color = lastColor = c; swatches.forEach(s => s.classList.toggle('on', s.dataset.c === c)); picker.value = c; if (tool === 'erase') setTool('pen'); };
  const picker = h('input', { type: 'color', class: 'picker', value: color, oninput: e => setColor(e.target.value) });
  for (const c of PALETTE) { const s = h('button', { class: 'sw', style: `background:${c}`, 'data-c': c, onclick: () => setColor(c) }); swatches.push(s); }
  setColor(color);

  const layerBtns = {};
  const setLayer = l => { layer = l; for (const k in layerBtns) layerBtns[k].classList.toggle('on', k === l); redraw(); };
  const layerRow = isAcc ? null : h('div', { class: 'row scroll' },
    ...['limb', 'body', 'pat'].map(l => layerBtns[l] = h('button', { class: 'chip', onclick: () => setLayer(l) }, LAYER_NAMES[l])),
    BASES[d.base]?.shapes.length ? h('button', { class: 'chip', onclick: e => { guideOn = !guideOn; e.currentTarget.classList.toggle('on', guideOn); redraw(); } }, '底稿') : null,
    BASES[d.base]?.shapes.length ? h('button', { class: 'chip', onclick: applyGuide }, '＋底稿線條') : null,
    d.history?.length ? h('button', { class: 'chip', onclick: rollback }, '回到上一版') : null,
    h('button', { class: 'chip', onclick: help }, '？'));
  if (layerRow) { setLayer('body'); layerRow.querySelectorAll('.chip')[3]?.classList.toggle('on', guideOn); }

  function applyGuide() {
    for (const op of guideOps(d.base)) { d.ops.push(op); drawOp(L, op); }
    redo = []; redraw(); changed();
    toast('已加上底稿線條，可以擦掉或改顏色');
  }
  function rollback() {
    confirmSheet('要回到上一次存的版本嗎？目前的樣子會被取代。', '回到上一版', () => {
      d.ops = d.history.shift(); redo = []; replay(L, d.ops); redraw(); changed(); toast('回到上一版了');
    });
  }
  function help() {
    sheet(h('div', { class: 'help' }, h('h3', {}, '小提示'),
      h('p', {}, '單指畫畫，雙指縮放或移動畫布，雙指點一下＝復原。'),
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
      h('b', {}, opts.title || ''),
      h('button', { class: 'btn primary', onclick: () => leave(opts.done) }, '完成')),
    stage,
    h('div', { class: 'row tools' }, toolBtns.pen, toolBtns.erase, toolBtns.fill, h('span', { class: 'sep' }), ...sizeBtns, h('span', { class: 'sep' }), undoB, redoB),
    h('div', { class: 'row scroll palette' }, ...swatches, picker),
    layerRow,
    opts.del ? h('div', { class: 'row end' }, h('button', { class: 'btn small warn', onclick: () => confirmSheet('確定要刪除嗎？刪掉就找不回來囉。', '刪除', async () => { clearTimeout(saveT); dead = true; opts.del(); }) }, artEl('trash', 20), ' 刪除這張')) : null);
  view.append(root);
  undoB.disabled = !d.ops.length; redoB.disabled = true;
  composite();

  const onHide = () => { if (document.visibilityState === 'hidden') flush(); };
  document.addEventListener('visibilitychange', onHide);
  return { unmount() { document.removeEventListener('visibilitychange', onHide); flush(); cancelAnimationFrame(raf); } };
}
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
