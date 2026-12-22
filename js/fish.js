// 湖邊釣魚：和打獵一樣每 15 分鐘（網路時間）刷新一次。拋竿 → 等浮標往下沉 → 立刻點一下。
import { goalEvent } from './goals.js';
import { S, saveMeta, award } from './store.js';
import { h, sheet, toast, blip } from './ui.js';
import { claim, bpLeft, food, MATS, drawIcon } from './items.js';
import * as art from './art.js';
import { rollTable } from './loot.js';
import { slot, fmtLeft } from './hunt.js';
import { seasonNow } from './season.js';
import { bagFly } from './bagfly.js';

export const fishReady = () => S.meta.fish?.slot !== slot();
export function openFish(after) {
  if (!fishReady()) return toast(`魚兒還在休息，${fmtLeft()} 後再來`);
  const W = 320, H = 260, cv = h('canvas', { class: 'hunt-cv', style: 'aspect-ratio: 320 / 260' }), dpr = 2; cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d'); x.scale(dpr, dpr);
  const info = h('p', { class: 'muted small' }, '點一下拋竿。浮標「咚」地沉下去的瞬間，馬上再點一下就能釣到！太早點魚會跑掉。可以釣到 2 條，失手 3 次就收竿。');
  let caught = 0, got = [], state = 'idle', t = 0, biteAt = 0, biteT = 0, tries = 3, last = performance.now(), alive = true, ripple = [];
  const SE = seasonNow().season; // 5.1 釣魚畫面跟著荷花池塘換季：冬天湖面結冰、在冰洞釣魚
  const s = sheet(h('div', { class: 'center' }, h('h3', {}, SE === 'winter' ? '冰上釣魚' : '湖邊釣魚'), cv, info), { onClose: () => { alive = false; } });
  const BX = W * .58, BY = 150, fx = bagFly(W, H);
  function frame(now) {
    if (!alive) return; const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    const sky = x.createLinearGradient(0, 0, 0, 70); sky.addColorStop(0, SE === 'winter' ? '#e3ecf2' : SE === 'autumn' ? '#f3e9d2' : '#d7ecf0'); sky.addColorStop(1, SE === 'winter' ? '#f2f6f8' : '#eaf4ee'); x.fillStyle = sky; x.fillRect(0, 0, W, 70);
    x.fillStyle = '#9fd3e0'; x.fillRect(0, 70, W, H - 70);
    if (SE === 'winter') { // 整片冰，只在浮標那裡留一個冰洞
      x.fillStyle = '#e4f1f6'; x.beginPath(); x.rect(0, 70, W, H - 70); x.ellipse(BX, BY + 4, 46, 18, 0, 0, 7); x.fill('evenodd');
      x.strokeStyle = 'rgba(140,175,195,.75)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(20, 110); x.lineTo(70, 130); x.lineTo(110, 118); x.moveTo(70, 130); x.lineTo(80, 165); x.moveTo(240, 210); x.lineTo(290, 235); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 2.5; for (const [a, b] of [[150, 95], [250, 120], [40, 200]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(a + 22, b); x.stroke(); }
      x.strokeStyle = '#4a3b32'; x.lineWidth = 2; x.beginPath(); x.ellipse(BX, BY + 4, 46, 18, 0, 0, 7); x.stroke(); }
    else if (SE !== 'summer') for (let k = 0; k < 5; k++) { const px = (k * 71 + t * 6) % (W + 20) - 10, py = 90 + k * 34; x.fillStyle = SE === 'spring' ? '#f4a7b9' : '#e8b04a'; x.save(); x.translate(px, py); x.rotate(k + t * .3); x.beginPath(); x.ellipse(0, 0, 5, 3, 0, 0, 7); x.fill(); x.restore(); } // 春天漂花瓣、秋天漂落葉
    for (let k = 0; k < (SE === 'winter' ? 0 : 6); k++) { x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 2; x.beginPath(); const wy = 95 + k * 26, wx = (k * 67 + t * 12) % (W + 60) - 30; x.moveTo(wx, wy); x.quadraticCurveTo(wx + 12, wy - 4, wx + 24, wy); x.stroke(); }
    x.fillStyle = '#b08362'; x.fillRect(0, H - 40, 120, 14); x.strokeStyle = '#4a3b32'; x.lineWidth = 2; x.strokeRect(0, H - 40, 120, 14);
    // 釣竿與釣線
    x.strokeStyle = '#8a6a4f'; x.lineWidth = 4; x.lineCap = 'round'; x.beginPath(); x.moveTo(40, H - 34); x.lineTo(110, H - 120); x.stroke();
    if (state !== 'idle') {
      const bite = state === 'bite', dip = bite ? 8 + Math.sin(t * 30) * 2 : Math.sin(t * 2.4) * 2, nib = state === 'wait' && Math.sin(t * 9) > .96 ? 3 : 0;
      x.strokeStyle = 'rgba(74,59,50,.6)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(110, H - 120); x.quadraticCurveTo(BX - 40, 60, BX, BY + dip + nib - 8); x.stroke();
      x.fillStyle = '#fff'; x.beginPath(); x.ellipse(BX, BY + dip + nib - 4, 6, 6, 0, Math.PI, 0); x.fill(); x.fillStyle = '#e5738f'; x.beginPath(); x.ellipse(BX, BY + dip + nib, 6, 5, 0, 0, Math.PI); x.fill();
      x.strokeStyle = '#4a3b32'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(BX, BY + dip + nib - 2, 6, 7, 0, 0, 7); x.stroke();
      if (bite) { x.fillStyle = '#4a3b32'; x.font = 'bold 22px Iansui, sans-serif'; x.textAlign = 'center'; x.fillText('！', BX, BY - 26); if (Math.random() < .3) ripple.push({ r: 6, a: 1 }); }
      for (const q of ripple) { q.r += dt * 40; q.a -= dt * 1.5; x.strokeStyle = `rgba(255,255,255,${Math.max(0, q.a)})`; x.lineWidth = 2; x.beginPath(); x.ellipse(BX, BY + 6, q.r, q.r * .35, 0, 0, 7); x.stroke(); }
      ripple = ripple.filter(q => q.a > 0);
      if (state === 'wait' && t >= biteAt) { state = 'bite'; biteT = 0; blip(600, .08, 'square'); }
      if (state === 'bite' && (biteT += dt) > .75) { state = 'idle'; lose('太慢了，魚把餌吃掉跑走了'); }
    }
    fx.draw(x, dt); // 釣到的東西：從浮標跳出來 → 亮相 → 飛進右下角的背包
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const fly = raw => fx.add(raw, [BX, BY]);
  cv.addEventListener('pointerdown', () => {
    if (state === 'done') return;
    if (state === 'idle') { state = 'wait'; biteAt = t + 1.4 + Math.random() * 2.6; ripple.push({ r: 4, a: 1 }); blip(420, .08, 'triangle'); return; }
    if (state === 'wait') { state = 'idle'; return lose('太早了，魚被嚇跑了'); }
    if (state === 'bite') { blip(1040, .2); award('fish'); goalEvent('game'); const quick = biteT < .3, raw = rollTable('fish', bpLeft); if (quick) raw.push(...rollTable('fish', bpLeft)); fly(raw); const g = raw.map(claim); got.push(...g);
      if (++caught >= 2) { state = 'done'; return finish(quick ? '眼明手快！大豐收！' : '兩條都釣到了！', got); }
      state = 'idle'; toast(`${quick ? '眼明手快！' : '釣到了！'}${g.join('、')}　再拋一次竿吧`); }
  });
  function lose(msg) { tries--; if (tries > 0) return toast(`${msg}（還有 ${tries} 次）`); state = 'done'; finish(got.length ? '收竿！' : '今天魚兒不太賞臉…', got.length ? got : (fly([{ id: 'waterlettuce', n: 1 }]), [claim({ id: 'waterlettuce', n: 1 })])); }
  function finish(title, got) {
    S.meta.fish = { slot: slot() }; saveMeta();
    setTimeout(() => { s.box.lastChild.replaceChildren(h('h3', {}, title), h('ul', { class: 'loot' }, ...got.map(g => h('li', {}, g))),
      h('p', { class: 'muted small' }, `湖邊 ${fmtLeft()} 後會再有魚`), h('button', { class: 'btn primary wide', onclick: () => { s.close(); after?.(); } }, '收下')); }, fx.wait()); // 等東西飛進背包再換成清單
  }
}
