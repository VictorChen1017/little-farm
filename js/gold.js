// 河邊淘金：和打獵、釣魚一樣每 15 分鐘（網路時間）刷新一次。
// 手指左右來回搖盤子把沙洗掉 → 盤底出現閃閃的東西 → 點一下撿起來。共 3 盤。
import { goalEvent } from './goals.js';
import { S, saveMeta, award } from './store.js';
import { bagFly } from './bagfly.js';
import { h, sheet, toast, blip } from './ui.js';
import { claim, nameOf } from './items.js';
import { rollTable } from './loot.js';
import { slot, fmtLeft } from './hunt.js';
import * as art from './art.js';

export const goldReady = () => S.meta.gold?.slot !== slot();
export function openGold(after) {
  if (!goldReady()) return toast(`河底的沙還沒沉澱好，${fmtLeft()} 後再來`);
  const W = 320, H = 260, cv = h('canvas', { class: 'hunt-cv', style: 'aspect-ratio: 320 / 260; touch-action: none' }), dpr = 2; cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d'); x.scale(dpr, dpr);
  const info = h('p', { class: 'muted small' }, '手指按住盤子左右來回搖，把沙子洗掉；盤底亮晶晶的東西點一下就能撿起來。共有 3 盤。');
  const CX = W / 2, CY = 150, R = 92;
  const fx = bagFly(W, H); // 5.1 撿到的東西飛進背包
  let pan = 0, sand = [], finds = [], wash = 0, off = 0, dir = 0, lastX = null, swing = 0, t = 0, last = performance.now(), alive = true, got = [], state = 'wash';
  const s = sheet(h('div', { class: 'center' }, h('h3', {}, '河邊淘金'), cv, info), { onClose: () => { alive = false; } });
  function newPan() {
    wash = 0; off = 0; state = 'wash';
    sand = Array.from({ length: 90 }, () => { const a = Math.random() * 7, r = Math.sqrt(Math.random()) * R * .78; return { x: Math.cos(a) * r, y: Math.sin(a) * r * .45, s: 2 + Math.random() * 3, c: ['#c9a27e', '#b48a63', '#d8bf98', '#a98763'][Math.random() * 4 | 0] }; });
    finds = rollTable('gold').map(l => { const a = Math.random() * 7, r = Math.random() * R * .5; return { l, x: Math.cos(a) * r, y: Math.sin(a) * r * .4 }; });
  }
  newPan();
  function frame(now) {
    if (!alive) return; const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    x.fillStyle = '#9fd3e0'; x.fillRect(0, 0, W, H);
    for (let k = 0; k < 7; k++) { x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2; x.beginPath(); const wy = 18 + k * 36, wx = (k * 71 + t * 30) % (W + 60) - 30; x.moveTo(wx, wy); x.quadraticCurveTo(wx + 12, wy - 4, wx + 24, wy); x.stroke(); }
    if (lastX === null) off *= .9;
    const px = CX + off;
    // 盤子
    x.fillStyle = 'rgba(74,59,50,.15)'; x.beginPath(); x.ellipse(px + 4, CY + 10, R, R * .5, 0, 0, 7); x.fill();
    x.fillStyle = '#8f8a84'; x.beginPath(); x.ellipse(px, CY, R, R * .5, 0, 0, 7); x.fill(); x.strokeStyle = '#4a3b32'; x.lineWidth = 2.5; x.stroke();
    x.fillStyle = '#6f6a64'; x.beginPath(); x.ellipse(px, CY + 4, R * .8, R * .38, 0, 0, 7); x.fill();
    for (const f of finds) { if (f.got) continue; const fx = px + f.x, fy = CY + 4 + f.y; art.draw(x, f.l.id === 'nugget' ? 'nugget' : f.l.id === 'goldflake' ? 'goldflake' : f.l.id, fx, fy, f.l.id === 'nugget' ? 40 : 34);
      if (state === 'pick' && Math.sin(t * 6 + f.x) > .3) art.draw(x, 'sparkle', fx + 14, fy - 14, 14); }
    const keep = Math.round(sand.length * (1 - wash));
    for (let k = 0; k < keep; k++) { const g = sand[k]; x.fillStyle = g.c; x.beginPath(); x.arc(px + g.x, CY + 4 + g.y, g.s, 0, 7); x.fill(); }
    x.fillStyle = 'rgba(159,211,224,.35)'; x.beginPath(); x.ellipse(px, CY + 4, R * .8, R * .38, 0, 0, 7); x.fill();
    x.fillStyle = '#4a3b32'; x.font = '15px Iansui, sans-serif'; x.textAlign = 'center';
    x.fillText(state === 'wash' ? `第 ${pan + 1} 盤：左右搖一搖（${Math.round(wash * 100)}%）` : state === 'pick' ? '把亮晶晶的撿起來！' : '', W / 2, 30);
    fx.draw(x, dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const pos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; };
  cv.addEventListener('pointerdown', e => {
    const [mx, my] = pos(e);
    if (state === 'wash') { lastX = mx; dir = 0; swing = 0; cv.setPointerCapture?.(e.pointerId); return; }
    if (state !== 'pick') return;
    const f = finds.find(f => !f.got && Math.hypot(mx - (CX + off + f.x), my - (CY + 4 + f.y)) < 26);
    if (!f) return;
    f.got = true; blip(f.l.id === 'nugget' ? 1320 : 980, .12, 'triangle'); fx.add([f.l], [CX + off + f.x, CY + 4 + f.y]); got.push(claim(f.l)); toast(`撿到${nameOf(f.l.id)}！`);
    if (finds.every(f => f.got)) nextPan();
  });
  cv.addEventListener('pointermove', e => {
    if (state !== 'wash' || lastX === null) return;
    const [mx] = pos(e), d = mx - lastX; lastX = mx; off = Math.max(-40, Math.min(40, off + d));
    const nd = Math.sign(d); swing += Math.abs(d);
    if (nd && nd !== dir) { if (dir && swing > 18) { wash = Math.min(1, wash + .12); blip(300 + wash * 300, .04, 'sine'); } dir = nd; swing = 0; }
    if (wash >= 1) { state = 'pick'; lastX = null; if (!finds.length) setTimeout(nextPan, 700); }
  });
  const up = () => { lastX = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  function nextPan() {
    state = 'next';
    if (++pan < 3) return setTimeout(newPan, 500);
    S.meta.gold = { slot: slot() }; saveMeta(); if (got.length) award('gold'); goalEvent('game');
    setTimeout(() => { s.box.lastChild.replaceChildren(h('h3', {}, got.length ? '收工！' : '今天河裡只有沙子…'), h('ul', { class: 'loot' }, ...got.map(g => h('li', {}, g))),
      h('p', { class: 'muted small' }, `砂金和金塊可以拿去雜貨攤賣掉換小星星。河邊 ${fmtLeft()} 後可以再淘。`), h('button', { class: 'btn primary wide', onclick: () => { s.close(); after?.(); } }, '收下')); }, fx.wait(500));
  }
}
