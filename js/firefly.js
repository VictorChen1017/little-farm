// 抓螢火蟲：霧霧沼澤，只有晚上（19:00～06:00）。和其他小遊戲一樣每 15 分鐘（網路時間）刷新、不累積。
// 一局 20 秒，手指拖著網子揮；螢火蟲一閃一閃，亮著的時候網到才算。每 6 隻裝成 1 罐螢火蟲罐（最多 3 罐）。
// 偶爾有一隻金色螢火蟲。結束可以選「裝罐帶走」或「放走牠們」（沼澤的朋友親密度 +2，沒有朋友就給星星）。
// 5.4.5 記最高紀錄 S.meta.flyBest（一般螢火蟲的隻數，金色不算）：開始畫面顯示，破紀錄時結算畫面慶祝一下。
import { goalEvent } from './goals.js';
import { S, saveMeta, saveC, award, addAff } from './store.js';
import { bagFly } from './bagfly.js';
import { h, sheet, toast, blip } from './ui.js';
import { give, nameOf } from './items.js';
import { slot, fmtLeft } from './hunt.js';
import { isNight } from './weather.js';
import { chime, soft } from './sound.js';
import * as art from './art.js';
import { IS_BETA } from './version.js';

const night = () => isNight() || (IS_BETA && !!S.meta.devNight); // 測試版開發工具可以白天玩

export const fireflyReady = () => S.meta.firefly?.slot !== slot();
export const fireflyOn = () => night() && fireflyReady();
const PER_JAR = 6, MAX_JAR = 3, TIME = 20;
export function openFirefly(after) {
  if (!night()) return toast('螢火蟲白天在睡覺，晚上 7 點後再來');
  if (!fireflyReady()) return toast(`螢火蟲飛去別的地方了，${fmtLeft()} 後再來`);
  const W = 320, H = 300, cv = h('canvas', { class: 'hunt-cv fly-cv', style: 'aspect-ratio: 320 / 300; touch-action: none' }), dpr = 2; cv.width = W * dpr; cv.height = H * dpr;
  const fx = bagFly(W, H, 'bl'); // 5.1 帶走的東西飛進背包
  const x = cv.getContext('2d'); x.scale(dpr, dpr);
  const best0 = S.meta.flyBest || 0;
  const info = h('p', { class: 'muted small' }, `手指按住拖著網子揮，螢火蟲「亮著」的時候網到才算。每 ${PER_JAR} 隻裝成一罐，${TIME} 秒內盡量抓！`);
  const bestP = best0 ? h('p', { class: 'fly-best' }, `最高紀錄：${best0} 隻`) : null;
  const mk = gold => ({ x: 20 + Math.random() * (W - 40), y: 60 + Math.random() * (H - 110), ph: Math.random() * 7, sp: .5 + Math.random() * .6, ax: Math.random() * 7, ay: Math.random() * 7, gold, got: 0 });
  let flies = Array.from({ length: 12 }, () => mk(false)), goldOn = Math.random() < .2, goldDone = false;
  let t = 0, last = performance.now(), alive = true, state = 'play', net = null, caught = 0, goldGot = false, trail = [], gone = [];
  const reeds = Array.from({ length: 14 }, (_, i) => [i * 24 + Math.random() * 10, 40 + Math.random() * 30]);
  const s = sheet(h('div', { class: 'center' }, h('h3', {}, '抓螢火蟲'), bestP, cv, info), { onClose: () => { alive = false; } });
  soft('album');
  const lit = f => f.gold || Math.sin(t * 2.4 + f.ph) > -.1; // 大約一半時間亮著
  function frame(now) {
    if (!alive) return; const dt = Math.min(.05, (now - last) / 1000); last = now; t += dt;
    if (state === 'play' && t >= TIME) end();
    // 夜色沼澤
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1f2a4a'); g.addColorStop(.6, '#2c3d4f'); g.addColorStop(1, '#30483f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(255,255,240,.8)'; for (let k = 0; k < 18; k++) { x.globalAlpha = .3 + .3 * Math.sin(t + k); x.fillRect((k * 53) % W, (k * 29) % 90, 1.5, 1.5); } x.globalAlpha = 1;
    x.fillStyle = 'rgba(200,215,230,.08)'; for (let k = 0; k < 3; k++) { x.beginPath(); x.ellipse((t * 8 + k * 130) % (W + 160) - 80, 200 + k * 25, 120, 18, 0, 0, 7); x.fill(); }
    x.strokeStyle = '#1d2a22'; x.lineWidth = 3; for (const [rx, rh] of reeds) { x.beginPath(); x.moveTo(rx, H); x.quadraticCurveTo(rx + Math.sin(t + rx) * 4, H - rh, rx + Math.sin(t * .8 + rx) * 6, H - rh - 30); x.stroke(); }
    // 螢火蟲
    if (goldOn && !goldDone && t > 6 && !flies.some(f => f.gold)) flies.push(mk(true));
    for (const f of flies) {
      if (f.got) continue;
      f.x += Math.cos(t * f.sp + f.ax) * 26 * dt * (f.gold ? 2.2 : 1); f.y += Math.sin(t * f.sp * 1.3 + f.ay) * 18 * dt * (f.gold ? 2.2 : 1);
      f.x = Math.max(10, Math.min(W - 10, f.x)); f.y = Math.max(50, Math.min(H - 30, f.y));
      const on = lit(f), c = f.gold ? '255,210,80' : '220,255,140';
      if (on) { const rg = x.createRadialGradient(f.x, f.y, 1, f.x, f.y, f.gold ? 22 : 15); rg.addColorStop(0, `rgba(${c},.95)`); rg.addColorStop(1, `rgba(${c},0)`); x.fillStyle = rg; x.beginPath(); x.arc(f.x, f.y, f.gold ? 22 : 15, 0, 7); x.fill(); }
      x.fillStyle = on ? `rgb(${c})` : 'rgba(90,100,80,.7)'; x.beginPath(); x.arc(f.x, f.y, f.gold ? 3.5 : 2.5, 0, 7); x.fill();
    }
    // 抓到的飛進罐子；放走的往上飛
    for (const p of trail) { p.k = Math.min(1, p.k + dt * 2.5); }
    trail = trail.filter(p => p.k < 1);
    for (const p of trail) { const px = p.x + (W - 34 - p.x) * p.k, py = p.y + (H - 34 - p.y) * p.k; x.fillStyle = p.gold ? '#ffd250' : '#dcff8c'; x.beginPath(); x.arc(px, py, 3, 0, 7); x.fill(); }
    for (const p of gone) { p.y -= dt * (30 + p.v * 40); p.x += Math.sin(t * 2 + p.v * 9) * dt * 20; const rg = x.createRadialGradient(p.x, p.y, 1, p.x, p.y, 12); rg.addColorStop(0, 'rgba(220,255,140,.9)'); rg.addColorStop(1, 'rgba(220,255,140,0)'); x.fillStyle = rg; x.beginPath(); x.arc(p.x, p.y, 12, 0, 7); x.fill(); }
    // 罐子
    art.draw(x, 'firefly', W - 34, H - 34, 44);
    x.fillStyle = '#fffaf0'; x.font = '15px Iansui, sans-serif'; x.textAlign = 'center';
    if (state === 'play') x.fillText(`抓到 ${caught} 隻　罐子 ${Math.min(MAX_JAR, Math.floor(caught / PER_JAR))} / ${MAX_JAR}　剩 ${Math.ceil(TIME - t)} 秒`, W / 2, 26);
    else if (state === 'free') x.fillText('螢火蟲飛回沼澤了…', W / 2, 26);
    // 網子
    if (net && state === 'play') { x.save(); x.translate(net.x, net.y); x.strokeStyle = '#c9a27e'; x.lineWidth = 4; x.beginPath(); x.moveTo(14, 14); x.lineTo(40, 40); x.stroke();
      x.fillStyle = 'rgba(255,255,255,.18)'; x.strokeStyle = '#fffaf0'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 20, 0, 7); x.fill(); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1; for (let k = -12; k <= 12; k += 6) { x.beginPath(); x.moveTo(k, -18); x.lineTo(k, 18); x.moveTo(-18, k); x.lineTo(18, k); x.stroke(); } x.restore(); }
    fx.draw(x, dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  function sweep() {
    for (const f of flies) {
      if (f.got || !lit(f) || Math.hypot(f.x - net.x, f.y - net.y) > 24) continue;
      f.got = 1; trail.push({ x: f.x, y: f.y, k: 0, gold: f.gold });
      if (f.gold) { goldGot = true; goldDone = true; chime(); toast('抓到金色的螢火蟲！'); }
      else { caught++; blip(880 + (caught % 5) * 110, .08, 'sine'); }
      if (!f.gold) setTimeout(() => { if (alive && state === 'play') flies.push(mk(false)); }, 600); // 再飛來一隻
    }
  }
  const pos = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; };
  cv.addEventListener('pointerdown', e => { if (state !== 'play') return; const [mx, my] = pos(e); net = { x: mx, y: my }; cv.setPointerCapture?.(e.pointerId); sweep(); });
  cv.addEventListener('pointermove', e => { if (state !== 'play' || !net) return; const [mx, my] = pos(e); net.x = mx; net.y = my; sweep(); });
  const up = () => { net = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  function end() {
    state = 'end'; net = null; S.meta.firefly = { slot: slot() };
    const record = caught > best0; if (record) S.meta.flyBest = caught;
    saveMeta(); if (caught || goldGot) award('firefly'); goalEvent('game');
    if (record) setTimeout(() => alive && chime(), 300);
    const bestLine = record ? h('p', { class: 'fly-best new' }, best0 ? `新紀錄！之前最多 ${best0} 隻` : '第一個紀錄！之後再來挑戰') : best0 ? h('p', { class: 'fly-best' }, `最高紀錄：${best0} 隻`) : null;
    const jars = Math.min(MAX_JAR, Math.floor(caught / PER_JAR)), extra = [];
    const left = caught - jars * PER_JAR; // 最多三罐是故意的：不一次抓完，裝不下的放回沼澤
    if (caught >= 4 && Math.random() < .5) extra.push(Math.random() < .5 ? 'glowshroom' : 'moonberry');
    const take = () => {
      const got = [];
      if (jars) { give('firefly', jars); got.push(`${nameOf('firefly')} ×${jars}`); }
      if (goldGot) { give('goldfly', 1); got.push(`${nameOf('goldfly')} ×1`); }
      for (const id of extra) { give(id, 1); got.push(`${nameOf(id)} ×1`); }
      if (left) got.push(`裝不下的 ${left} 隻放回沼澤了`);
      return got;
    };
    const done = (title, lines, note) => s.box.lastChild.replaceChildren(h('h3', {}, title), h('ul', { class: 'loot' }, ...lines.map(g => h('li', {}, g))),
      h('p', { class: 'muted small' }, note), h('button', { class: 'btn primary wide', onclick: () => { s.close(); after?.(); } }, '好'));
    const btns = h('div', { class: 'row', style: 'justify-content:center;gap:8px;margin-top:8px' },
      h('button', { class: 'btn primary', onclick: () => { btns.remove(); fx.add([jars && { id: 'firefly' }, goldGot && { id: 'goldfly' }, ...extra.map(id => ({ id }))], [W / 2, H / 2]); const lines = take(); setTimeout(() => alive && done('裝好了！', lines, `螢火蟲罐可以拿給動物看。沼澤 ${fmtLeft()} 後又會有螢火蟲。`), fx.wait()); } }, '裝罐帶走'),
      h('button', { class: 'btn', onclick: () => {
        state = 'free'; gone = Array.from({ length: Math.max(6, caught) }, () => ({ x: W - 34 + (Math.random() - .5) * 30, y: H - 40, v: Math.random() }));
        soft('album'); const pals = S.creatures.filter(c => !c.isDraft && !c.hidden && !c.away && c.habitat === 'swamp'), lines = [];
        if (goldGot) { give('goldfly', 1); lines.push(`${nameOf('goldfly')} ×1（金色的捨不得放）`); }
        if (pals.length) { for (const c of pals) { addAff(c, 2); saveC(c); } lines.push(`沼澤的朋友們親密度 +2（${pals.map(c => c.name).join('、')}）`); }
        else { const st = Math.max(1, Math.min(4, Math.floor(caught / 3))); S.meta.stars += st; lines.push(`${st}★`); }
        saveMeta(); award('freefly');
        setTimeout(() => alive && done('滿天的螢光', lines, '螢火蟲飛回沼澤了，朋友們看得好開心。'), 2200);
      } }, '放走牠們'));
    s.box.lastChild.replaceChildren(h('h3', {}, `時間到！抓到 ${caught} 隻${goldGot ? '＋金色螢火蟲' : ''}`), bestLine, cv,
      h('p', { class: 'muted small' }, jars ? `可以裝成 ${jars} 罐螢火蟲罐${left ? `，裝不下的 ${left} 隻會放回沼澤` : ''}。要帶走，還是放牠們回家？` : `不到 ${PER_JAR} 隻裝不滿一罐。要放牠們回家嗎？`), btns);
    if (!caught && !goldGot) btns.firstChild.textContent = '收工';
  }
}
