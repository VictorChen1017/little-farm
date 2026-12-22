import { reqEvent } from './request.js';
import { S, saveC, saveMeta, award, daily, addMood } from './store.js';
import { h, go, toast, confirmSheet, blip, ib } from './ui.js';
import { ACC, ACC_ORDER, drawItem, drawCreature, thumb } from './acc.js';
import { spriteOf, makeLayers, replay, LAYERS } from './render.js';
import { newAcc, editAcc } from './flows.js';
import { coachOnce } from './coach.js';

export function mount(view, cid) {
  const c = S.creatures.find(x => x.id === cid && !x.isDraft && !x.away);
  if (!c) return chooser(view);
  const d = S.drawings.get(c.drawingId), s = spriteOf(d);
  const outfit = () => c.outfits[c.outfit || 0];
  let sel = -1;
  const SZ = 512, cv = h('canvas', { class: 'ward-cv' }); cv.width = cv.height = 1024;
  const x = cv.getContext('2d');
  const k = 300 / Math.max(s.w, s.h, 1), T = { k, tx: 256 - (s.ox + s.w / 2) * k, ty: 280 - (s.oy + s.h / 2) * k };
  function draw() {
    x.setTransform(2, 0, 0, 2, 0, 0); x.fillStyle = '#fffaf0'; x.fillRect(0, 0, SZ, SZ);
    x.save(); x.translate(T.tx, T.ty); x.scale(T.k, T.k); drawCreature(x, c, s);
    const it = outfit()[sel];
    if (it) { x.translate(it.x, it.y); x.rotate(it.r || 0); x.setLineDash([8, 6]); x.strokeStyle = '#e8956b'; x.lineWidth = 3 / T.k; const r = 60 * (it.s || 1); x.strokeRect(-r, -r, r * 2, r * 2); }
    x.restore();
    sizeR.disabled = rotR.disabled = !it; front.disabled = del.disabled = !it;
    if (it) { sizeR.value = it.s; rotR.value = it.r || 0; }
  }
  const save = () => { const dl = daily(c); if (!dl.dress) { dl.dress = 1; addMood(c, 8); } saveC(c); }; // 5.1 換裝一天一次加心情
  const loc = e => { const r = cv.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width * SZ, py = (e.clientY - r.top) / r.height * SZ; return [(px - T.tx) / T.k, (py - T.ty) / T.k]; };
  let dragging = null;
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId);
    const [px, py] = loc(e), o = outfit();
    sel = -1;
    for (let i = o.length - 1; i >= 0; i--) if (Math.hypot(px - o[i].x, py - o[i].y) < 65 * (o[i].s || 1)) { sel = i; break; }
    if (sel >= 0) dragging = { dx: o[sel].x - px, dy: o[sel].y - py };
    draw();
  });
  cv.addEventListener('pointermove', e => { if (!dragging) return; const [px, py] = loc(e), it = outfit()[sel]; it.x = Math.round(px + dragging.dx); it.y = Math.round(py + dragging.dy); draw(); });
  const up = () => { if (dragging) { dragging = null; save(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  const sizeR = h('input', { type: 'range', min: .3, max: 2.5, step: .05, oninput: e => { outfit()[sel].s = +e.target.value; draw(); }, onchange: save });
  const rotR = h('input', { type: 'range', min: -3.14, max: 3.14, step: .05, oninput: e => { outfit()[sel].r = +e.target.value; draw(); }, onchange: save });
  const front = h('button', { class: 'btn small', onclick: () => { const o = outfit(); o.push(o.splice(sel, 1)[0]); sel = o.length - 1; save(); draw(); } }, '移到最上層');
  const del = h('button', { class: 'btn small warn', onclick: () => { outfit().splice(sel, 1); sel = -1; save(); draw(); } }, '拿掉');

  function add(a) {
    outfit().push({ a, x: Math.round(s.ox + s.w * .68), y: Math.round(s.oy + 35), s: 1, r: 0 });
    sel = outfit().length - 1; save(); draw(); award('dress'); reqEvent('dress', c); blip(880);
  }
  const slots = h('div', { class: 'row', 'data-coach': 'w-slots' });
  function renderSlots() {
    slots.replaceChildren(h('span', { class: 'muted' }, '穿搭'), ...[0, 1, 2].map(i => h('button', { class: 'chip' + ((c.outfit || 0) === i ? ' on' : ''), onclick: () => { c.outfit = i; sel = -1; save(); renderSlots(); draw(); } }, `${i + 1}`)));
  }
  const tray = h('div', { class: 'tray' });
  function accIcon(draw1) { const t = document.createElement('canvas'); t.width = t.height = 112; const tx = t.getContext('2d'); tx.translate(56, 56); tx.scale(.75, .75); draw1(tx); return t; }
  function renderTray() {
    const custom = [...S.drawings.values()].filter(d => d.kind === 'acc');
    tray.replaceChildren(
      ...ACC_ORDER.map(id => {
        const own = S.meta.owned.includes(id), a = ACC[id];
        return h('button', { class: 'acc' + (own ? '' : ' locked'), onclick: () => {
          if (own) return add(id);
          if (a.price == null) return toast(`「${a.name}」要在背包的合成取得喔`);
          if (S.meta.stars < a.price) return toast(`還差 ${a.price - S.meta.stars} 顆小星星，每天去看看動物們會收到小禮物喔`);
          confirmSheet(`用 ${a.price}★ 換「${a.name}」？`, '換！', () => { S.meta.stars -= a.price; S.meta.owned.push(id); saveMeta(); renderTray(); add(id); toast(`得到了${a.name}`); });
        } }, accIcon(x2 => drawItem(x2, { a: id, x: 0, y: 0, s: 1 })), h('span', {}, own ? a.name : a.price == null ? '合成取得' : `${a.price}★`));
      }),
      ...custom.map(cd => h('div', { class: 'acc mine' },
        h('button', { class: 'plain', onclick: () => add('d:' + cd.id) }, accIcon(x2 => drawItem(x2, { a: 'd:' + cd.id, x: 0, y: 0, s: 1 }))),
        h('button', { class: 'plain small', onclick: () => editAcc(cd.id, c.id) }, ...ib('pencil', '改', 18)))),
      h('button', { class: 'acc new', onclick: () => newAcc(c.id) }, h('b', {}, '＋'), h('span', {}, '自己畫')));
  }
  view.append(h('div', { class: 'page ward' },
    h('div', { class: 'row between' }, h('button', { class: 'btn ghost', onclick: () => go('wardrobe') }, '‹ 換一位'), h('b', {}, `${c.name} 的衣櫃`), h('span', { class: 'stars' }, `★ ${S.meta.stars}`)),
    h('div', { class: 'ward-stage card' }, h('i', { class: 'tape tl' }), h('i', { class: 'tape tr' }), cv),
    h('p', { class: 'muted small center' }, '點飾品加上去，拖曳移動位置，用下面的滑桿調整大小和角度'),
    slots,
    h('div', { class: 'ctl' }, h('label', {}, '大小', sizeR), h('label', {}, '角度', rotR), h('div', { class: 'row' }, front, del)),
    tray));
  renderSlots(); renderTray(); draw();
  coachOnce('dress');
}

function chooser(view) {
  const live = S.creatures.filter(c => !c.isDraft && !c.away); // 5.1：借住到朋友家的不在
  view.append(h('div', { class: 'page' }, h('h2', {}, '衣櫃'), h('p', { class: 'muted' }, `要幫誰打扮呢？　★ ${S.meta.stars}`),
    live.length ? h('div', { class: 'grid3' }, ...live.map((c, i) => h('button', { class: 'card pick', onclick: () => go('wardrobe', c.id) }, h('i', { class: 'tape t' + (i % 3 + 1) }), thumb(c, 96), h('b', {}, c.name))))
      : h('p', { class: 'muted center' }, '先去畫一位朋友吧！')));
}
