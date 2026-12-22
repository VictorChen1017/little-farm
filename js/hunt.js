import { S, saveMeta, award } from './store.js';
import { bagFly } from './bagfly.js';
import { seasonNow } from './season.js';
import { h, sheet, toast, blip } from './ui.js';
import { rollLoot, rollPro, claim } from './items.js';
import * as art from './art.js';
import { coachOnce } from './coach.js';
import { PRO, proTgt, proShot } from './huntmath.js';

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

// 挑戰模式：累計射中草叢 10 次解鎖（舊存檔有「第一次射中草叢」成就的從 5 次算起）
export const PRO_NEED = 10;
export const huntHits = () => (S.meta.huntHits ??= S.meta.badges.includes('hunt') ? 5 : 0);
export function openHunt(i, after) {
  if (!ready(i)) return toast(`這個草叢靜悄悄的，${fmtLeft()} 後再來看看`);
  let pro = false; const proOk = huntHits() >= PRO_NEED;
  const W = 320, H = 300, cv = h('canvas', { class: 'hunt-cv' }), dpr = 2; cv.width = W * dpr; cv.height = H * dpr;
  const x = cv.getContext('2d'); x.scale(dpr, dpr);
  const INFO = ['按住畫面往後拉弓，拉越多射越遠，弓上的紅色記號指向箭的方向。射進草叢就算中，射到閃閃發亮的地方會多一份獎勵。',
    '挑戰模式：草叢跑得很快，紅心標的是「現在放箭，箭飛到時草叢會在的地方」，瞄著紅心射。射進淡紅圈就算中，拿兩份好東西；正中紅心拿三份，再加 2★。'];
  const info = h('p', { class: 'muted small' }, INFO[0]);
  const modeRow = h('div', { class: 'row', style: 'justify-content:center' });
  const renderMode = () => modeRow.replaceChildren(...(proOk ? [['一般', false], ['挑戰', true]].map(([n, v]) => h('button', { class: 'chip' + (pro === v ? ' on' : ''), onclick: () => { if (shot || arrows < 3) return; pro = v; info.textContent = INFO[+v]; title.textContent = v ? '挑戰：草叢跑得好快！' : '草叢裡有動靜！'; renderMode(); } }, n))
    : [h('span', { class: 'muted small' }, `再射中 ${PRO_NEED - huntHits()} 次草叢，就能解鎖挑戰模式`)]));
  const title = h('h3', {}, '草叢裡有動靜！'); renderMode();
  setTimeout(() => coachOnce('huntSheet', 0), 350);
  let froze = null, shake = null, bits = [], arrows = 3, pull = null, shot = null, stuck = [], over = false, t = 0, last = performance.now(), alive = true;
  const s = sheet(h('div', { class: 'center' }, title, modeRow, cv, info), { onClose: () => { alive = false; } });
  const BX = W / 2, BY = H - 34, MAXP = 130, fx = bagFly(W, H, 'tl'); // 5.1 射中的東西也飛進背包
  const tgtAt = tt => pro ? proTgt(tt) : [W / 2 + Math.sin(tt * 1.2) * 100 + Math.sin(tt * 2.7) * 16, 118 + Math.sin(tt * 1.7) * 26];
  const tgt = () => tgtAt(t);
  // 5.1 打獵畫面跟著林間小徑換季：春天嫩綠開小白花、夏天照舊、秋天黃葉、冬天積雪的草叢
  const SE = seasonNow().season, P = {
    spring: { sky: ['#e3f2d6', '#cde8bd'], top: ['#a3d68c', '#8fca7a'], mid: '#8fca7a', tgt: '#c6e8ad', front: '#7fb86a', ground: '#ece2c8' },
    summer: { sky: ['#d7ecd0', '#bfe0b4'], top: ['#7fbf78', '#6fae6a'], mid: '#6fae6a', tgt: '#9ed39b', front: '#5f9e5c', ground: '#e9dcc0' },
    autumn: { sky: ['#f3e9d2', '#ead9b4'], top: ['#e8b04a', '#d9a441'], mid: '#d9a441', tgt: '#f0c96a', front: '#c9973e', ground: '#e9d6b0' },
    winter: { sky: ['#e3ecf2', '#d4e0e8'], top: ['#f4f8fa', '#e6eef2'], mid: '#dde7ec', tgt: '#c9b48a', front: '#eef3f6', ground: '#f2f6f8' },
  }[SE] || null, C = P || { sky: ['#d7ecd0', '#bfe0b4'], top: ['#7fbf78', '#6fae6a'], mid: '#6fae6a', tgt: '#9ed39b', front: '#5f9e5c', ground: '#e9dcc0' };
  const twigs = (lx, ly, r) => { x.strokeStyle = '#7a5c44'; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath(); for (const a of [-2.3, -1.6, -.9]) { x.moveTo(lx, ly - r * .4); x.lineTo(lx + Math.cos(a) * r * .9, ly - r * .4 + Math.sin(a) * r * .9); } x.stroke(); };
  const leaf = (lx, ly, r, c) => { x.fillStyle = c; x.strokeStyle = '#4a3b32'; x.lineWidth = 2; x.beginPath(); x.ellipse(lx, ly, r, r * .8, 0, 0, 7); x.fill(); x.stroke(); };
  const aimOf = () => {
    if (!pull) return { ang: -Math.PI / 2, pw: 0 };
    const dx = pull.x0 - pull.x, dy = pull.y0 - pull.y, len = Math.hypot(dx, dy);
    const pw = Math.min(1, len / MAXP), sway = pw > .6 ? Math.sin(t * 5) * .035 * pw : 0;
    let ang = len > 6 ? Math.atan2(dy, dx) : -Math.PI / 2; ang = Math.max(-Math.PI + .25, Math.min(-.25, ang)) + sway;
    return { ang, pw };
  };
  function drawArrow(ax, ay, ang, k = 1) {
    x.save(); x.translate(ax, ay); x.rotate(ang); x.scale(k, k); x.strokeStyle = '#4a3b32'; x.lineWidth = 3; x.lineCap = 'round';
    x.beginPath(); x.moveTo(-34, 0); x.lineTo(0, 0); x.stroke();
    x.fillStyle = '#4a3b32'; x.beginPath(); x.moveTo(4, 0); x.lineTo(-4, -4); x.lineTo(-4, 4); x.fill();
    x.fillStyle = '#f4a7b9'; x.beginPath(); x.moveTo(-34, 0); x.lineTo(-40, -6); x.lineTo(-30, 0); x.lineTo(-40, 6); x.fill(); x.restore();
  }
  function frame(now) {
    if (!alive) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now; if (!over) t += dt;
    const sky = x.createLinearGradient(0, 0, 0, 90); sky.addColorStop(0, C.sky[0]); sky.addColorStop(1, C.sky[1]); x.fillStyle = sky; x.fillRect(0, 0, W, H);
    for (let k = 0; k < 8; k++) { if (SE === 'winter') twigs(k * 44, 70 + (k % 2) * 12 - 20, 40); leaf(k * 44, 70 + (k % 2) * 12, 40, C.top[k % 2 ? 0 : 1]); if (SE === 'spring') for (const [dx, dy] of [[-12, -14], [10, -22], [16, -6]]) { x.fillStyle = '#fffdf0'; x.beginPath(); x.arc(k * 44 + dx, 70 + (k % 2) * 12 + dy, 3, 0, 7); x.fill(); } }
    x.fillStyle = C.mid; x.fillRect(0, 90, W, 90);
    // 沙沙作響的草叢：射中後停住、原地搖一搖、掉出獎品後淡出消失
    const [tx, ty] = froze || tgt(), a = shake ? Math.max(0, shake.t) * 9 : 0, fade = shake?.done ? Math.max(0, 1 - shake.done) : 1, sh = froze ? 0 : Math.sin(t * 30) * 3;
    if (shake?.done) shake.done += dt / .4;
    if (fade > 0) {
      x.globalAlpha = fade;
      for (let k = -1; k <= 1; k++) leaf(tx + k * 14 + sh + Math.sin(t * 45 + k) * a, ty + Math.abs(k) * 6 + Math.cos(t * 40 + k) * a * .5, 13, C.tgt);
      if (!froze) art.draw(x, 'sparkle', tx + sh, ty - 18, 16);
      if (pro && !froze && !shot) { // 5.7.1 紅心畫在「現在放箭的話，箭飛到時草叢會在的地方」，外面淡淡一圈是射中的範圍；草叢和紅心之間連一條虛線
        const [px, py] = proTgt(t + PRO.LEAD);
        x.setLineDash([3, 4]); x.strokeStyle = 'rgba(217,108,108,.45)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(tx, ty); x.lineTo(px, py); x.stroke();
        x.beginPath(); x.arc(px, py, PRO.HIT_R, 0, 7); x.stroke(); x.setLineDash([]);
        x.fillStyle = 'rgba(217,108,108,.12)'; x.fill();
        x.strokeStyle = 'rgba(217,108,108,.85)'; x.lineWidth = 2; x.beginPath(); x.arc(px, py, PRO.BULL_R, 0, 7); x.stroke();
        x.fillStyle = 'rgba(217,108,108,.85)'; x.beginPath(); x.arc(px, py, 2.5, 0, 7); x.fill();
      }
      x.globalAlpha = 1;
    }
    // 射進草叢的箭：畫在前排葉子後面，再往裡鑽、淡出
    if (shot?.hit) {
      if (shot.p >= 1 && !froze) froze = shot.fr;
      if (shot.p < 1) shot.p = Math.min(1, shot.p + dt / .35); else shot.sink = Math.min(1, (shot.sink || 0) + dt / .3);
      const e = shot.p, q = shot.sink || 0, px = BX + (shot.to[0] - BX) * e + Math.cos(shot.ang) * q * 16, py = BY + (shot.to[1] - BY) * e - Math.sin(e * Math.PI) * 18 + Math.sin(shot.ang) * q * 16;
      x.globalAlpha = 1 - q; drawArrow(px, py, shot.ang, (1 - e * .45) * (1 - q * .4)); x.globalAlpha = 1;
      if (q >= 1 && !shot.end) { shot.end = 1; shake = { t: .9, tx, ty }; for (let n = 0; n < 7; n++) bits.push({ x: tx, y: ty, vx: (Math.random() - .5) * 120, vy: -60 - Math.random() * 80, r: Math.random() * 6, l: 1 }); blip(220, .2, 'triangle'); }
    }
    for (let k = 0; k < 9; k++) leaf(k * 40, 178, 26, C.front);
    if (shake) {
      shake.t -= dt;
      if (shake.t <= 0 && !shake.done) { shake.done = .001; land(Math.hypot(shot.to[0] - shake.tx, shot.to[1] - shake.ty), shot.to[1], true); }
    }
    for (const q of bits) { q.l -= dt; q.vy += 260 * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.l > 0) { x.globalAlpha = q.l; x.save(); x.translate(q.x, q.y); x.rotate(q.r + t * 6); leaf(0, 0, 5, C.tgt); x.restore(); x.globalAlpha = 1; } }
    x.fillStyle = C.ground; x.fillRect(0, 190, W, H);
    for (const a of stuck) drawArrow(a[0], a[1], a[2], .55);
    const { ang, pw } = aimOf(), back = pw * 30;
    // 弓（傳統反曲弓：木色弓臂、皮革握把、深色弓梢）
    x.save(); x.translate(BX, BY); x.rotate(ang);
    const limb = sgn => { x.moveTo(6, 0); x.bezierCurveTo(10, sgn * 14, 4, sgn * 30, -6, sgn * 40); x.quadraticCurveTo(-10, sgn * 46, -4, sgn * 50); };
    x.lineCap = 'round'; x.strokeStyle = '#4a3b32'; x.lineWidth = 8; x.beginPath(); limb(-1); limb(1); x.stroke();
    x.strokeStyle = '#8a5a3b'; x.lineWidth = 5.5; x.beginPath(); limb(-1); limb(1); x.stroke();
    x.strokeStyle = '#f0dcb8'; x.lineWidth = 1.5; x.beginPath(); x.save(); x.translate(-2, 0); limb(-1); limb(1); x.restore(); x.stroke();
    for (const sg of [-1, 1]) { x.fillStyle = '#2f2a2e'; x.beginPath(); x.ellipse(-5, sg * 48, 3, 4, 0, 0, 7); x.fill(); }
    x.fillStyle = '#d9b48a'; x.strokeStyle = '#4a3b32'; x.lineWidth = 1.5; x.beginPath(); x.roundRect(2, -9, 9, 18, 2); x.fill(); x.stroke();
    x.beginPath(); for (let k = -6; k <= 4; k += 4) { x.moveTo(3, k); x.lineTo(10, k + 4); x.moveTo(10, k); x.lineTo(3, k + 4); } x.lineWidth = 1; x.stroke();
    x.strokeStyle = '#4a3b32'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-5, -48); x.lineTo(-6 - back - 4, 0); x.lineTo(-5, 48); x.stroke();
    if (!shot && arrows) drawArrow(36 - back, 0, 0, 1);
    // 瞄準記號：握把前端的紅色準星＋指向線
    x.fillStyle = '#d96c6c'; x.strokeStyle = '#4a3b32'; x.lineWidth = 1.2;
    x.beginPath(); x.moveTo(13, -12); x.lineTo(19, -16); x.lineTo(19, -8); x.closePath(); x.fill(); x.stroke();
    x.setLineDash([4, 5]); x.strokeStyle = pw > .05 ? 'rgba(217,108,108,.85)' : 'rgba(217,108,108,.35)'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(44, 0); x.lineTo(44 + 26 + pw * 30, 0); x.stroke(); x.setLineDash([]);
    x.restore();
    // 力道
    x.fillStyle = 'rgba(255,250,240,.9)'; x.fillRect(W - 22, H - 110, 12, 92); x.strokeStyle = '#4a3b32'; x.lineWidth = 1.5; x.strokeRect(W - 22, H - 110, 12, 92);
    x.fillStyle = pw > .85 ? '#d96c6c' : '#e8956b'; x.fillRect(W - 21, H - 19 - 90 * pw, 10, 90 * pw);
    for (let k = 0; k < arrows; k++) art.draw(x, 'arrow', 18 + k * 22, H - 18, 22);
    if (shot && !shot.hit) {
      shot.p = Math.min(1, shot.p + dt / .35);
      const e = shot.p, px = BX + (shot.to[0] - BX) * e, py = BY + (shot.to[1] - BY) * e - Math.sin(e * Math.PI) * 18;
      drawArrow(px, py, shot.ang, 1 - e * .45);
      if (shot.p >= 1 && !shot.end) { shot.end = 1; stuck.push([shot.to[0], shot.to[1], shot.ang]); land(Math.hypot(shot.to[0] - tx, shot.to[1] - ty), shot.to[1], false); }
    }
    fx.draw(x, dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  cv.addEventListener('pointerdown', e => { if (over || shot || !arrows) return; cv.setPointerCapture(e.pointerId); const [px, py] = pos(e); pull = { x0: px, y0: py, x: px, y: py }; });
  cv.addEventListener('pointermove', e => { if (!pull) return; const [px, py] = pos(e); pull.x = px; pull.y = py; });
  const release = () => {
    if (!pull) return; const { ang, pw } = aimOf(); pull = null;
    if (pw < .12) return;
    const range = 30 + pw * 240;
    const to = [BX + Math.cos(ang) * range, BY + Math.sin(ang) * range];
    // 一般：落在草叢那一帶就算中（草叢當場停住）；挑戰：要射到箭飛到時草叢所在的位置附近
    if (pro) { const r = proShot(t, [BX, BY], to); shot = { to: r.to, ang, p: 0, fr: r.fr, hit: r.hit }; }
    else { shot = { to, ang, p: 0, hit: to[1] >= 48 && to[1] <= 196 }; if (shot.hit) froze = tgt(); }
    arrows--; modeRow.replaceChildren(); blip(300 + pw * 500, .12, 'triangle');
  };
  cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
  function land(d, ly, hit) {
    const at = froze || tgt(), cl = r => { fx.add([r], at); return claim(r); };
    if (hit) {
      over = true; blip(1040, .2); S.meta.huntHits = huntHits() + 1;
      if (pro) {
        const bull = d < PRO.BULL_R, got = [cl(rollPro()), cl(rollPro())]; if (bull) got.push(cl(rollPro()));
        S.meta.stars += 2; got.push('小星星 ×2');
        return finish(bull ? '正中紅心！太厲害了！' : '挑戰成功，射中了！', got);
      }
      const got = [cl(rollLoot())]; if (d < 30) got.push(cl(rollLoot()));
      finish(d < 30 ? '正中沙沙作響的地方！' : '射進草叢了！', got);
    } else if (!arrows) { over = true; finish('沒射中…草叢裡掉出一點東西', [cl({ id: 'leaf', n: 1 })]); }
    else { shot = null; toast(pro && ly >= 48 && ly <= 196 ? '差一點！瞄著紅心射射看' : ly > 196 ? '太近了，再多拉一點弓' : '太遠了，放鬆一點'); }
  }
  function finish(title, got) {
    (S.meta.gf ||= {}).hunted = 1; award('hunt'); done(i); // 射了就算（中不中都拿得到成就）
    setTimeout(() => { s.box.lastChild.replaceChildren(h('h3', {}, title), h('ul', { class: 'loot' }, ...got.map(g => h('li', {}, g))),
      h('p', { class: 'muted small' }, `這個草叢 ${fmtLeft()} 後會再有動靜`), h('button', { class: 'btn primary wide', onclick: () => { s.close(); after?.(); } }, '收下')); }, fx.wait(250));
  }
}
