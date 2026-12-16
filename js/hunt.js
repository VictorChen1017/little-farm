import { S, saveMeta, award } from './store.js';
import { h, sheet, toast, blip } from './ui.js';
import { rollLoot, claim } from './items.js';

// 網路時間：讀取網站回應的 Date 標頭；離線時用手機時間
let offset = 0;
export async function syncTime() {
  try {
    const t0 = Date.now(), r = await fetch(location.href.split('#')[0], { method: 'HEAD', cache: 'no-store' });
    const d = Date.parse(r.headers.get('Date')); if (d) offset = d + 500 - (t0 + Date.now()) / 2;
  } catch { }
}
const SLOT = 15 * 60e3;
export const netNow = () => Date.now() + offset;
export const slot = () => Math.floor(netNow() / SLOT);
export const nextIn = () => SLOT - netNow() % SLOT;
export const BUSHES = 3;
export const ready = i => S.meta.hunt.slot !== slot() || !S.meta.hunt.done.includes(i);
export const readyCount = () => [...Array(BUSHES).keys()].filter(ready).length;
function done(i) { const s = slot(); if (S.meta.hunt.slot !== s) S.meta.hunt = { slot: s, done: [] }; S.meta.hunt.done.push(i); saveMeta(); }
export const fmtLeft = () => { const t = Math.ceil(nextIn() / 1000); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };

export function openHunt(i, after) {
  if (!ready(i)) return toast(`這個草叢靜悄悄的，${fmtLeft()} 後再來看看`);
  const W = 320, H = 280, cv = h('canvas', { class: 'hunt-cv' }), dpr = 2; cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d'); x.scale(dpr, dpr);
  const info = h('div', { class: 'row between' }, h('span', {}, '手指按住瞄準，放開射箭'), h('b', { class: 'arrows' }));
  let arrows = 3, aim = null, shot = null, over = false, t = 0, last = performance.now(), alive = true;
  const s = sheet(h('div', { class: 'center' }, h('h3', {}, '🏹 草叢裡有動靜！'), cv, info), { onClose: () => { alive = false; } });
  const tgt = () => [W / 2 + Math.sin(t * 1.3) * 90 + Math.sin(t * 2.9) * 18, 190 + Math.sin(t * 1.9) * 22];
  const leaf = (lx, ly, r, c) => { x.fillStyle = c; x.strokeStyle = '#4a3b32'; x.lineWidth = 2; x.beginPath(); x.ellipse(lx, ly, r, r * .8, 0, 0, 7); x.fill(); x.stroke(); };
  function frame(now) {
    if (!alive) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now; if (!over) t += dt;
    x.fillStyle = '#cfe6c4'; x.fillRect(0, 0, W, H);
    for (let k = 0; k < 7; k++) leaf(20 + k * 47, 150 + (k % 2) * 10, 46, k % 2 ? '#7fbf78' : '#6fae6a');
    x.fillStyle = '#6fae6a'; x.fillRect(0, 170, W, H);
    const [tx, ty] = tgt(), sh = Math.sin(t * 30) * 3;
    for (let k = -1; k <= 1; k++) leaf(tx + k * 14 + sh, ty - 6 + Math.abs(k) * 6, 13, '#9ed39b');
    x.font = '16px sans-serif'; x.textAlign = 'center'; x.fillStyle = '#000'; x.fillText('✨', tx + sh, ty - 22);
    for (let k = 0; k < 8; k++) leaf(k * 46, 262, 30, '#5f9e5c');
    const bx = W / 2, by = H - 8;
    const ang = aim ? Math.atan2(aim[1] - by, aim[0] - bx) : -Math.PI / 2;
    x.save(); x.translate(bx, by); x.rotate(ang + Math.PI / 2); x.strokeStyle = '#9a7356'; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 34, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); x.restore();
    if (aim && !shot) {
      const ax = aim[0] + Math.sin(t * 3.1) * 7, ay = aim[1] + Math.cos(t * 2.3) * 7; aim.real = [ax, ay];
      x.strokeStyle = '#d96c6c'; x.lineWidth = 2; x.beginPath(); x.arc(ax, ay, 12, 0, 7); x.moveTo(ax - 18, ay); x.lineTo(ax + 18, ay); x.moveTo(ax, ay - 18); x.lineTo(ax, ay + 18); x.stroke();
    }
    if (shot) {
      shot.p = Math.min(1, shot.p + dt / .28);
      const px = bx + (shot.to[0] - bx) * shot.p, py = by + (shot.to[1] - by) * shot.p, a = Math.atan2(shot.to[1] - by, shot.to[0] - bx);
      x.save(); x.translate(px, py); x.rotate(a); x.strokeStyle = '#4a3b32'; x.lineWidth = 3; x.beginPath(); x.moveTo(-26, 0); x.lineTo(0, 0); x.stroke();
      x.fillStyle = '#f4a7b9'; x.beginPath(); x.moveTo(-26, 0); x.lineTo(-32, -5); x.lineTo(-28, 0); x.lineTo(-32, 5); x.fill(); x.restore();
      if (shot.p >= 1 && !shot.end) { shot.end = 1; land(Math.hypot(shot.to[0] - tx, shot.to[1] - ty)); }
    }
    info.lastChild.textContent = '🏹'.repeat(arrows);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H - 40]; };
  cv.addEventListener('pointerdown', e => { if (over || shot) return; cv.setPointerCapture(e.pointerId); aim = pos(e); });
  cv.addEventListener('pointermove', e => { if (aim && !shot) { const a = pos(e); aim[0] = a[0]; aim[1] = a[1]; } });
  cv.addEventListener('pointerup', () => { if (!aim || shot || over) return; shot = { to: aim.real || [aim[0], aim[1]], p: 0 }; arrows--; blip(500, .1, 'triangle'); });
  function land(d) {
    if (d < 24) {
      over = true; blip(1040, .2); award('hunt');
      const got = [claim(rollLoot())]; if (d < 11) got.push(claim(rollLoot()));
      finish(d < 11 ? '正中紅心！' : '射中了！', got);
    } else if (!arrows) { over = true; finish('沒射中…草叢裡掉出一點東西', [claim({ id: 'leaf', n: 1 })]); }
    else { shot = null; aim = null; toast('差一點點！'); }
  }
  function finish(title, got) {
    done(i);
    setTimeout(() => { s.box.lastChild.replaceChildren(h('h3', {}, title), h('ul', { class: 'loot' }, ...got.map(g => h('li', {}, g))),
      h('p', { class: 'muted small' }, `這個草叢 ${fmtLeft()} 後會再有動靜`), h('button', { class: 'btn primary wide', onclick: () => { s.close(); after?.(); } }, '收下')); }, 350);
  }
}
