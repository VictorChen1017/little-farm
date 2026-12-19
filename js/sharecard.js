// 5.3.0 寵物卡片：分享、借住、回寄都做成一張卡片圖（畫像、名字、來自誰的農場、遊戲名），代碼夠短就印 QR code。
// 朋友在「圖鑑 → 朋友的代碼」用「掃描卡片」（相機）或「從相簿選卡片」（存下來的卡片圖）讀回代碼；代碼貼上照舊可用。
// QR 只用遊戲裡的掃描：手機相機 App 會在 Safari 開，和「加到主畫面」的遊戲是不同存檔。
import { S } from './store.js';
import { spriteOf } from './render.js';
import { drawCreature } from './acc.js';
import { BIOMES } from './bases.js';
import { draw as art } from './art.js';
import { h, sheet, fontReady } from './ui.js';
import qrcode from './vendor/qrcode.js';

// 一張 QR 最多約 2900 字；卡片傳 LINE 會被縮小壓縮，實測縮成 1280 高的 JPEG 還讀得到的大約到 1250 字，留一點餘裕取 1200
export const QR_MAX = 1200;
// 容錯等級：中間放了小房子 logo，要比最低的 L 高（Victor 12-19 同意）
export const QR_EC = 'M';
const KIND = {
  a: { stamp: '分享卡', line: o => `來自 ${o} 的農場` },
  l: { stamp: '借住卡', line: o => `從 ${o} 的農場來借住` },
  r: { stamp: '回寄卡', line: o => `在 ${o} 的農場住過，要回家了` },
};
export const CARD_TEXT = '小農場分享卡借住卡回寄卡來自從的農場來借住在住過要回家了打開圖鑑朋友代碼掃描卡片請用遊戲裡不要相機這隻畫得很細裝不下代碼一起傳給貼上→，、。（）';

export function makeQR(code) {
  if (!code || code.length > QR_MAX) return null;
  // 第 23 版（109 格）的 QR，遊戲用的 jsQR 讀不出來（實測每次都失敗），遇到就改用第 24 版
  const mk = v => { const q = qrcode(v, QR_EC); q.addData(code, 'Byte'); q.make(); return q; };
  try { const q = mk(0); return q.getModuleCount() === 23 * 4 + 17 ? mk(24) : q; } catch { return null; }
}

// 畫在 600×1080 的座標上（呼叫的人先 scale）；node 的截圖工具也直接呼叫這個
export function drawShareCard(x, c, kind, code) {
  const W = 600, H = 1080, K = KIND[kind] || KIND.a, owner = S.meta.owner || '朋友', q = makeQR(code);
  const bm = BIOMES.find(b => b.id === c.habitat) || BIOMES[0];
  x.fillStyle = '#f6efe2'; x.fillRect(0, 0, W, H);
  let seed = 3; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { x.fillStyle = rnd() < .5 ? 'rgba(140,110,80,.06)' : 'rgba(255,255,255,.2)'; x.fillRect(rnd() * W, rnd() * H, 1.5, 1.5); }
  x.save(); x.translate(W / 2, 0);
  x.shadowColor = 'rgba(74,59,50,.2)'; x.shadowBlur = 18; x.shadowOffsetY = 6; x.fillStyle = '#fffaf0'; x.fillRect(-265, 24, 530, 1032); x.shadowColor = 'transparent';
  // 抬頭：遊戲名＋卡片種類章
  art(x, 'sprout', -205, 70, 40);
  x.fillStyle = '#4a3b32'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = '38px Iansui, sans-serif'; x.fillText('小農場', -178, 72);
  x.save(); x.translate(178, 70); x.rotate(-.12); x.strokeStyle = '#c45a5a'; x.lineWidth = 3; x.beginPath(); x.roundRect(-58, -24, 116, 48, 10); x.stroke();
  x.fillStyle = '#c45a5a'; x.textAlign = 'center'; x.font = '26px Iansui, sans-serif'; x.fillText(K.stamp, 0, 2); x.restore();
  // 畫像（生態區底色）
  const top = 112, ph = 250, g = x.createLinearGradient(0, top, 0, top + ph);
  g.addColorStop(0, '#dcecf0'); g.addColorStop(.6, '#f7efe0'); g.addColorStop(.61, bm.ground); g.addColorStop(1, bm.hill);
  x.fillStyle = g; x.fillRect(-230, top, 460, ph); x.strokeStyle = '#4a3b32'; x.lineWidth = 2.5; x.strokeRect(-230, top, 460, ph);
  const d = S.drawings.get(c.drawingId);
  if (d) {
    const s = spriteOf(d), sc = 215 / Math.max(s.w, s.h, 1);
    x.save(); x.beginPath(); x.rect(-230, top, 460, ph); x.clip();
    x.translate(0, top + ph / 2 + 6); x.scale(sc, sc); x.translate(-(s.ox + s.w / 2), -(s.oy + s.h / 2)); drawCreature(x, c, s); x.restore();
  }
  // 名字、來自哪裡
  x.textAlign = 'center'; x.fillStyle = '#4a3b32'; x.font = '46px Iansui, sans-serif'; x.fillText(c.name || '小客人', 0, 410);
  x.fillStyle = '#8c7a6b'; x.font = '24px Iansui, sans-serif'; x.fillText(K.line(owner), 0, 452);
  x.strokeStyle = '#d9c7ad'; x.setLineDash([6, 6]); x.lineWidth = 1.5; x.beginPath(); x.moveTo(-230, 478); x.lineTo(230, 478); x.stroke(); x.setLineDash([]);
  if (q) {
    const box = 470, y0 = 494;
    x.fillStyle = '#ffffff'; x.fillRect(-box / 2, y0, box, box); x.strokeStyle = '#d9c7ad'; x.lineWidth = 1.5; x.strokeRect(-box / 2, y0, box, box);
    drawQR(x, q, -box / 2 + 12, y0 + 12, box - 24);
    x.fillStyle = '#4a3b32'; x.font = '21px Iansui, sans-serif'; x.fillText('打開小農場 → 圖鑑 → 朋友的代碼 → 掃描卡片', 0, 1000);
    x.fillStyle = '#8c7a6b'; x.font = '17px Iansui, sans-serif'; x.fillText('請用遊戲裡的掃描，不要用相機 App', 0, 1030);
  } else {
    x.fillStyle = '#4a3b32'; x.font = '24px Iansui, sans-serif';
    ['這隻畫得很細，卡片裝不下代碼', '代碼會和卡片一起傳給你', '打開小農場 → 圖鑑 → 朋友的代碼', '把代碼貼上就好'].forEach((t, i) => x.fillText(t, 0, 570 + i * 52));
    art(x, 'letter', 0, 850, 72);
  }
  x.restore();
  return !!q;
}

// 好看一點的 QR：深咖啡圓點、三個角的定位框用主題色圓角方框、中間小房子 logo（遮住的點靠容錯補回來）
// 實測（tools/render-sharecard.mjs）：點的半徑要 0.55 格（相鄰的點連在一起）jsQR 才讀得穩，0.46 格的小圓點一張都讀不到；
// 容錯 Q 版本變大反而更難讀，用 M。QR 裡只放代碼（LF2.…），不放網址
export const QR_INK = '#3b2a20', QR_CORNER = '#c0613f', LOGO = .2;
export function drawQR(x, q, ox, oy, size) {
  const n = q.getModuleCount(), cell = size / n, lg = Math.max(5, Math.round(n * LOGO) | 1), l0 = (n - lg) / 2;
  const finder = (r, k) => (r < 7 || r >= n - 7) && (k < 7 || k >= n - 7) && !(r >= n - 7 && k >= n - 7);
  const inLogo = (r, k) => r >= l0 && r < l0 + lg && k >= l0 && k < l0 + lg;
  x.fillStyle = QR_INK;
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) {
    if (!q.isDark(r, k) || finder(r, k) || inLogo(r, k)) continue;
    x.beginPath(); x.arc(ox + (k + .5) * cell, oy + (r + .5) * cell, cell * .55, 0, Math.PI * 2); x.fill();
  }
  const rr = (px, py, w, rad, col) => { x.fillStyle = col; x.beginPath(); x.roundRect(px, py, w, w, rad); x.fill(); };
  for (const [r, k] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    const px = ox + k * cell, py = oy + r * cell;
    rr(px, py, 7 * cell, 2.2 * cell, QR_CORNER); rr(px + cell, py + cell, 5 * cell, 1.5 * cell, '#ffffff'); rr(px + 2 * cell, py + 2 * cell, 3 * cell, cell, QR_INK);
  }
  const lx = ox + l0 * cell, ly = oy + l0 * cell, lw = lg * cell;
  rr(lx + cell * .3, ly + cell * .3, lw - cell * .6, lw * .28, '#fffaf0'); x.strokeStyle = '#d9c7ad'; x.lineWidth = 1.2; x.stroke();
  art(x, 'house', lx + lw / 2, ly + lw / 2 + lw * .02, lw * .62);
}

// 做成圖片：{ url（PNG）, qr（有沒有印 QR）, blob }
export async function makeShareCard(c, kind, code) {
  await fontReady(CARD_TEXT + (c.name || '') + (S.meta.owner || ''));
  const k = 2, cv = document.createElement('canvas'); cv.width = 600 * k; cv.height = 1080 * k;
  const x = cv.getContext('2d'); x.scale(k, k);
  const qr = drawShareCard(x, c, kind, code);
  const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
  return { url: cv.toDataURL('image/png'), qr, blob };
}

// ---- 讀 QR ----
let jsQR = null;
const loadQR = async () => jsQR ||= (await import('./vendor/jsqr.js')).default;
const findCode = t => (String(t || '').match(/LF[012]\.[A-Za-z0-9_-]+/) || [])[0] || null;
// 從圖片讀：先用原尺寸（最多 2400），讀不到再縮小一次
export async function scanImage(file) {
  const read = await loadQR();
  let img;
  try { img = await createImageBitmap(file); }
  catch { img = await new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = URL.createObjectURL(file); }); }
  for (const max of [2400, 1200, 800]) {
    const s = Math.min(1, max / Math.max(img.width, img.height)), w = Math.round(img.width * s), hh = Math.round(img.height * s);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = hh; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, w, hh);
    const r = read(x.getImageData(0, 0, w, hh).data, w, hh);
    const code = findCode(r?.data); if (code) return code;
  }
  return null;
}
// 相機掃描：找到就 onCode(代碼)；打不開相機回 false
export async function scanCamera(onCode) {
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); } catch { return false; }
  const read = await loadQR();
  const video = h('video', { class: 'scan-video', playsinline: true, muted: true, autoplay: true });
  video.srcObject = stream;
  const msg = h('p', { class: 'muted small center' }, '把卡片上的 QR code 放進框框裡');
  let alive = true, timer = 0;
  const stop = () => { alive = false; clearTimeout(timer); stream.getTracks().forEach(t => t.stop()); };
  const s = sheet(h('div', {}, h('h3', {}, '掃描卡片'), h('div', { class: 'scan-box' }, video, h('i', { class: 'scan-frame' })), msg,
    h('button', { class: 'btn wide', onclick: () => s.close() }, '取消')), { onClose: stop });
  try { await video.play(); } catch { }
  const cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true });
  const tick = () => {
    if (!alive) return;
    if (video.videoWidth) {
      const sc = Math.min(1, 900 / Math.max(video.videoWidth, video.videoHeight));
      cv.width = Math.round(video.videoWidth * sc); cv.height = Math.round(video.videoHeight * sc);
      x.drawImage(video, 0, 0, cv.width, cv.height);
      const r = read(x.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' });
      if (r?.data) { const code = findCode(r.data); if (code) { s.close(); onCode(code); return; } msg.textContent = '這不是小農場的卡片喔'; }
    }
    timer = setTimeout(tick, 180);
  };
  tick();
  return true;
}
