// 拍貼機：挑 1~4 隻動物一起拍一張拍貼，存進相簿也可以下載。
import { goalEvent } from './goals.js';
import { S, saveMeta, visible, uid, award } from './store.js';
import * as db from './db.js';
import { h, sheet, toast, blip, dlName, saveImage, confirmSheet, fontReady } from './ui.js';
import { thumb, ACC, drawItem } from './acc.js';
import { el } from './art.js';
import { coachOnce } from './coach.js';
import { BIOMES } from './bases.js';
import { FILMS, SPECIAL_FILMS, TRIAL_FILMS, count, take, nameOf, iconEl } from './items.js';

// 相紙款式：決定拍貼照的樣子
const FRAMES = { // 相紙 = 外框的樣子；裡面的背景另外選
  film_dot: { frame: '#fbe3ea', dot: '#f4a7b9', tape: '#f7c6d6', ink: '#4a3b32', sub: '#8a7a6a' },
  film_tape: { frame: '#fff3d1', tapes: ['#9bb7e8', '#f4a7b9', '#9ed39b', '#f3d36b'], ink: '#4a3b32', sub: '#8a7a6a' },
  film_night: { frame: '#2f3a6b', star: '#fff3c4', tape: '#9bb7e8', ink: '#fffaf0', sub: '#c9d3f0' },
  film_grid: { frame: '#e4f3e2', holes: '#fffaf0', tape: '#9ed39b', ink: '#4a3b32', sub: '#7a8a6a' }, // 連拍：裡面切成好幾格
  film_gif: { frame: '#efe4f7', dot: '#c99be0', tape: '#f3d36b', ink: '#4a3b32', sub: '#8a7a9a' },   // 會動：存成 GIF
  // 5.1 新相紙（日系為主、韓系為輔）。under：挖空前畫在外框上；over：挖空後蓋在照片邊緣；caption：自己畫下面的字
  film_id: { frame: '#eef3f8', tape: null, ink: '#3d4a5c', sub: '#6a7a8c', // 證件照：上方藍色抬頭、下方欄位和條碼
    over(x, W, H, [ix, iy, iw]) { x.fillStyle = 'rgba(91,127,168,.94)'; x.beginPath(); x.roundRect(ix, iy, iw, 58, [18, 18, 0, 0]); x.fill(); x.fillStyle = '#fffaf0'; x.textAlign = 'left'; x.font = 'bold 24px sans-serif'; x.fillText('PET ID', ix + 22, iy + 38); x.font = '24px Iansui, sans-serif'; x.textAlign = 'right'; x.fillText('寵物證件照', ix + iw - 22, iy + 38); },
    caption(x, W, H, names, owner, ds) { x.textAlign = 'left'; x.fillStyle = '#3d4a5c'; x.font = '34px Iansui, sans-serif'; x.fillText(`姓名　${names}`, 44, H - 86, W - 210); x.font = '22px Iansui, sans-serif'; x.fillStyle = '#6a7a8c'; x.fillText(`住址　${owner}的小屋`, 44, H - 50, W - 240); x.fillText(`發證　${ds}`, 44, H - 20, W - 240);
      x.fillStyle = '#3d4a5c'; let bx = W - 150; for (let k = 0; k < 34; k++) { const w = 1 + (k * 7 % 3); x.fillRect(bx, H - 104, w, 70); bx += w + 1.6; }
      x.save(); x.translate(W - 154, H - 30); x.rotate(-.18); x.globalAlpha = .85; x.strokeStyle = '#d96c6c'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 19, 0, 7); x.stroke(); x.fillStyle = '#d96c6c'; x.font = '15px Iansui, sans-serif'; x.textAlign = 'center'; x.fillText('認證', 0, 5); x.restore(); } }, // 5.2：認證章蓋在條碼左下角
  film_y2k: { frame: '#e6d8f5', tape: '#c4ecf0', ink: '#5a4a8a', sub: '#7a6aa8', // Y2K：彩虹鐳射漸層＋四角星＋像素愛心
    under(x, W, H) { const g = x.createLinearGradient(0, 0, W, H); for (const [p, c] of [[0, '#f7c6e8'], [.35, '#d8ccf7'], [.65, '#c4ecf0'], [1, '#fbe7c6']]) g.addColorStop(p, c); x.fillStyle = g; x.fillRect(0, 0, W, H);
      const spark = (sx, sy, r) => { x.beginPath(); x.moveTo(sx, sy - r); x.quadraticCurveTo(sx, sy, sx + r, sy); x.quadraticCurveTo(sx, sy, sx, sy + r); x.quadraticCurveTo(sx, sy, sx - r, sy); x.quadraticCurveTo(sx, sy, sx, sy - r); x.fill(); };
      x.fillStyle = '#fffaf0'; for (const [sx, sy, r] of [[18, 70, 12], [582, 120, 16], [16, 420, 10], [584, 520, 12], [60, 690, 14], [540, 680, 10], [300, 16, 9]]) spark(sx, sy, r);
      x.fillStyle = '#f07ab0'; for (const [px, py] of [[548, 40], [26, 600]]) for (const [a, b] of [[0, 1], [1, 0], [2, 1], [3, 0], [4, 1], [0, 2], [1, 2], [2, 2], [3, 2], [4, 2], [1, 3], [2, 3], [3, 3], [2, 4]]) x.fillRect(px + a * 5, py + b * 5, 5, 5); } },
  film_kraft: { frame: '#d9c3a0', tape: '#efe6d2', ink: '#4a3b32', sub: '#6e5a44', // 無印風：牛皮紙、細線框、編號
    under(x, W, H) { x.fillStyle = 'rgba(120,90,60,.18)'; let sd = 7; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let k = 0; k < 900; k++) x.fillRect(r() * W, r() * H, 1 + r() * 3, 1); x.strokeStyle = 'rgba(74,59,50,.55)'; x.lineWidth = 1.5; x.strokeRect(14, 14, W - 28, H - 28); },
    over(x, W, H) { x.fillStyle = '#6e5a44'; x.font = '18px monospace'; x.textAlign = 'right'; x.fillText('no. ' + String(Date.now() % 10000).padStart(4, '0'), W - 30, H - 118); } },
  film_lace: { frame: '#fff6f8', tape: '#f7c6d6', ink: '#c2607a', sub: '#d58aa0', // 蕾絲：照片四周一圈蕾絲邊＋上方蝴蝶結
    over(x, W, H, [ix, iy, iw, ih]) { x.fillStyle = '#fffaf0'; x.strokeStyle = '#f4a7b9'; x.lineWidth = 2;
      const sc = (cx, cy) => { x.beginPath(); x.arc(cx, cy, 9, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.arc(cx, cy, 3, 0, 7); x.stroke(); };
      for (let px = ix + 12; px < ix + iw; px += 22) { sc(px, iy - 4); sc(px, iy + ih + 4); } for (let py = iy + 12; py < iy + ih; py += 22) { sc(ix - 4, py); sc(ix + iw + 4, py); }
      x.fillStyle = '#f4a7b9'; for (const k of [-1, 1]) { x.beginPath(); x.moveTo(W / 2, iy - 2); x.quadraticCurveTo(W / 2 + k * 40, iy - 40, W / 2 + k * 56, iy - 4); x.quadraticCurveTo(W / 2 + k * 40, iy + 24, W / 2, iy - 2); x.fill(); x.stroke(); x.beginPath(); x.moveTo(W / 2, iy); x.lineTo(W / 2 + k * 30, iy + 46); x.lineTo(W / 2 + k * 16, iy + 46); x.closePath(); x.fill(); x.stroke(); }
      x.beginPath(); x.arc(W / 2, iy - 2, 10, 0, 7); x.fill(); x.stroke(); } },
  film_gingham: { frame: '#fffaf0', tape: '#9bb7e8', ink: '#4a3b32', sub: '#6a7a9a', // 韓系格紋：藍白格子＋小愛心
    under(x, W, H) { x.fillStyle = 'rgba(155,183,232,.42)'; for (let k = 0; k < W; k += 40) x.fillRect(k, 0, 20, H); for (let k = 0; k < H; k += 40) x.fillRect(0, k, W, 20);
      x.fillStyle = '#f4a7b9'; const ht = (cx, cy, r) => { x.beginPath(); x.moveTo(cx, cy + r); x.bezierCurveTo(cx - r * 1.6, cy - r * .2, cx - r * .8, cy - r * 1.4, cx, cy - r * .5); x.bezierCurveTo(cx + r * .8, cy - r * 1.4, cx + r * 1.6, cy - r * .2, cx, cy + r); x.fill(); };
      for (const [cx, cy, r] of [[20, 200, 10], [580, 300, 12], [22, 560, 9], [578, 640, 10]]) ht(cx, cy, r); } },
};
// 5.2：連拍相紙的範例小圖（2×2 四格，每格動物跳的高度不一樣），拍貼機和雜貨攤都用
export function gridSample(c, size = 64) {
  const W = size, H = Math.round(size * 1.25), dpr = Math.min(2, devicePixelRatio || 1), cv = document.createElement('canvas');
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; cv.className = 'grid-sample';
  const x = cv.getContext('2d'); x.scale(dpr, dpr); x.fillStyle = '#e4f3e2'; x.beginPath(); x.roundRect(0, 0, W, H, 6); x.fill();
  const g = W * .06, cw = (W - g * 3) / 2, pic = c ? thumb(c, 48) : null;
  for (let k = 0; k < 4; k++) { const cx = g + (k % 2) * (cw + g), cy = g + Math.floor(k / 2) * (cw + g);
    x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(cx, cy, cw, cw, 3); x.fill();
    const hop = [0, .16, .24, .1][k] * cw, s = cw * .78;
    if (pic) x.drawImage(pic, cx + (cw - s) / 2, cy + (cw - s) / 2 + cw * .08 - hop, s, s);
    else { x.fillStyle = '#f4a7b9'; x.beginPath(); x.arc(cx + cw / 2, cy + cw * .58 - hop, cw * .22, 0, 7); x.fill(); } }
  x.fillStyle = '#7a8a6a'; x.fillRect(W * .25, H - H * .1, W * .5, 2);
  return cv;
}
const GRIDS = [2]; // 連拍相紙：5.1 起只留 2×2（3×3、4×4 每格太小）
export const IN = [30, 30, 540, 590]; // 背景照片的範圍
const STAMPS = ['heartRed', 'star', 'sparkle', 'note'];
const SOLIDS = ['#fbe3ea', '#e2eff8', '#fff3d1', '#e4f3e2', '#efe4f7', '#fffaf0'];
// 手繪城市背景
function cityImage() {
  const W = 600, H = 600, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const sky = x.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#f7d9c4'); sky.addColorStop(1, '#fbeede'); x.fillStyle = sky; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(255,255,255,.8)'; for (const [cx, cy] of [[120, 90], [420, 70]]) { x.beginPath(); x.ellipse(cx, cy, 60, 20, 0, 0, 7); x.fill(); }
  const ink = '#4a3b32', cols = ['#c9d8e8', '#e8c9c9', '#d8e3c4', '#e9dcc0', '#cfc6e3'];
  let bx = -10; let k = 0;
  while (bx < W) { const w = 70 + (k * 37) % 50, hgt = 180 + (k * 71) % 200; x.fillStyle = cols[k % cols.length]; x.strokeStyle = ink; x.lineWidth = 3;
    x.beginPath(); x.rect(bx, H - 120 - hgt, w, hgt); x.fill(); x.stroke();
    x.fillStyle = '#fff6d8'; for (let wy = H - 100 - hgt; wy < H - 150; wy += 34) for (let wx = bx + 12; wx < bx + w - 18; wx += 24) { x.fillRect(wx, wy, 12, 16); x.strokeRect(wx, wy, 12, 16); }
    bx += w + 6; k++; }
  x.fillStyle = '#b9b2a6'; x.fillRect(0, H - 120, W, 120); x.strokeStyle = ink; x.beginPath(); x.moveTo(0, H - 120); x.lineTo(W, H - 120); x.stroke();
  x.strokeStyle = '#fffaf0'; x.lineWidth = 6; x.setLineDash([30, 24]); x.beginPath(); x.moveTo(0, H - 60); x.lineTo(W, H - 60); x.stroke(); x.setLineDash([]);
  for (const tx of [80, 300, 520]) { x.fillStyle = '#9ed39b'; x.beginPath(); x.arc(tx, H - 160, 26, 0, 7); x.fill(); x.lineWidth = 3; x.strokeStyle = ink; x.stroke(); x.fillStyle = '#9a7356'; x.fillRect(tx - 4, H - 136, 8, 18); }
  return c;
}
const TEXT_COLORS = ['#4a3b32', '#ffffff', '#d96c6c', '#e8956b', '#f3e27a', '#6fae6a', '#9bb7e8', '#f4a7b9', '#c99be0'];
const STICKERS = ['heartRed', 'star', 'sparkle', 'note', 'flower', 'firework', 'rainbow', 'gift', 'butterfly'];
const PHRASES = ['當心教授', '當心咪挺', '陪我寫論文', '研究生禮貌運動', '畢業了沒', '岩壁戰士', '死線戰士', '風好大我好害怕', '開心', '緊張刺激'];

// 相紙外框（中間挖空）：拍貼機用，也給 tools/render-films.mjs 截圖檢查
export function frameCanvas(fr, names, owner, ds) {
  const f = FRAMES[fr] || FRAMES.film_dot, W = 600, H = 760, [ix, iy, iw, ih] = IN;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = f.frame; x.fillRect(0, 0, W, H);
  if (f.dot) { x.fillStyle = f.dot; x.globalAlpha = .5; for (let yy = 12; yy < H; yy += 26) for (let xx = (yy / 26 % 2) * 13 + 6; xx < W; xx += 26) { x.beginPath(); x.arc(xx, yy, 4.5, 0, 7); x.fill(); } x.globalAlpha = 1; }
  if (f.star) { for (let i = 0; i < 90; i++) { x.globalAlpha = .4 + Math.random() * .6; x.fillStyle = f.star; x.beginPath(); x.arc(Math.random() * W, Math.random() * H, 1 + Math.random() * 2, 0, 7); x.fill(); } x.globalAlpha = 1; x.save(); x.beginPath(); x.arc(W - 62, H - 70, 26, 0, 7); x.arc(W - 50, H - 80, 23, 0, 7, true); x.fillStyle = f.star; x.fill('evenodd'); x.restore(); }
  if (f.holes) { x.fillStyle = f.holes; for (let yy = 14; yy < H - 10; yy += 34) for (const xx of [6, W - 18]) { x.beginPath(); x.roundRect(xx, yy, 12, 16, 3); x.fill(); } }
  f.under?.(x, W, H, IN);
  x.save(); x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1; x.fillStyle = '#000'; x.beginPath(); x.roundRect(ix, iy, iw, ih, 18); x.fill(); x.restore(); // 5.2：先換成不透明色，不然 under() 留下的半透明色只挖掉一部分，照片會霧霧的
  x.strokeStyle = f.star ? 'rgba(255,250,240,.6)' : '#fffaf0'; x.lineWidth = 5; x.beginPath(); x.roundRect(ix - 2, iy - 2, iw + 4, ih + 4, 20); x.stroke();
  const tp = (tx, ty, r, c, w = 120) => { x.save(); x.translate(tx, ty); x.rotate(r); x.globalAlpha = .88; x.fillStyle = c; x.fillRect(-w / 2, -15, w, 30); x.restore(); };
  if (f.tapes) { tp(70, 34, -.35, f.tapes[0]); tp(W - 70, 34, .35, f.tapes[1]); tp(40, H - 190, .5, f.tapes[2], 100); tp(W - 40, H - 200, -.45, f.tapes[3], 100); tp(W / 2, 22, .03, f.tapes[3], 90); }
  else if (f.tape) { tp(80, 40, -.3, f.tape); tp(W - 80, 40, .3, f.tape); }
  x.save(); f.over?.(x, W, H, IN); x.restore();
  if (f.caption) { x.save(); f.caption(x, W, H, names, owner, ds); x.restore(); }
  else { x.fillStyle = f.ink; x.textAlign = 'center'; x.font = '40px Iansui, sans-serif'; x.fillText(names, W / 2, H - 80, W - 120);
  x.font = '24px Iansui, sans-serif'; x.fillStyle = f.sub; x.fillText(`${owner}的小屋　${ds}`, W / 2, H - 36); }
  return c;
}

export function openBooth({ withId, cur = 0, biomeImg } = {}) {
  const trial = !S.meta.booth && (S.meta.boothTrial || 0) < 2;
  const all = visible(); if (!all.length) return toast('農場還沒有動物可以一起拍喔');
  let grid_n = GRIDS.includes(S.meta.boothGrid) ? S.meta.boothGrid : 2, bgKind = 'here', solid = '#fbe3ea', bIdx = 0, pick = withId ? [withId] : all.slice(0, Math.min(2, all.length)).map(c => c.id), films = trial ? TRIAL_FILMS : FILMS, fr = films.find(f => count(f)) || films[0];
  const grid = h('div', { class: 'tray', 'data-coach': 'b-pick' }), frames = h('div', { class: 'row wrap', 'data-coach': 'b-film' }, h('span', { class: 'small' }, '相框')), bgRow = h('div', { class: 'row wrap', 'data-coach': 'b-bg' }), body = h('div', {});
  function renderPick() {
    grid.replaceChildren(...all.map(c => h('button', { class: 'acc' + (pick.includes(c.id) ? ' fav' : ''), onclick: () => {
      if (pick.includes(c.id)) pick = pick.filter(x => x !== c.id); else if (pick.length < 4) pick.push(c.id); else return toast('一次最多 4 隻擠進去');
      renderPick(); } }, thumb(c, 48), h('span', {}, c.name))));
    const opts = [['here', '目前所在的地方'], ['solid', '純色'], ['city', '城市'], ['biome', '其他生態區']];
    if (fr === 'film_id' && !trial) bgRow.replaceChildren(h('span', { class: 'small' }, '背景'), h('span', { class: 'muted small' }, '證件照固定用藍白漸層底')); else
    bgRow.replaceChildren(h('span', { class: 'small' }, '背景'), ...opts.map(([v, n]) => h('button', { class: 'chip' + (bgKind === v ? ' on' : ''), onclick: () => { bgKind = v; renderPick(); } }, n)),
      bgKind === 'solid' ? h('div', { class: 'row wrap' }, ...SOLIDS.map(c => h('button', { class: 'chip swatch' + (c === solid ? ' on' : ''), style: `background:${c}`, onclick: () => { solid = c; renderPick(); } }, ' '))) : null,
      bgKind === 'biome' ? h('div', { class: 'row wrap' }, ...BIOMES.map((b, i) => h('button', { class: 'chip' + (i === bIdx ? ' on' : ''), onclick: () => { bIdx = i; renderPick(); } }, b.name))) : null);
    frames.replaceChildren(h('span', { class: 'small' }, '相紙（外框）'), ...films.map(f => h('button', { class: 'chip' + (f === fr ? ' on' : ''), onclick: () => { fr = f; renderPick(); } }, iconEl(f, 22), trial ? ` ${nameOf(f).replace('相紙', '')}` : ` ${nameOf(f).replace('相紙', '')} ×${count(f)}`)),
      fr === 'film_grid' ? h('div', { class: 'row grid-hint' }, gridSample(all.find(c => pick.includes(c.id)) || all[0], 56), h('span', { class: 'muted small' }, '拍出來會像這樣：一張切成 2×2 四格，每格是動物下一瞬間的樣子')) : null,
      fr === 'film_gif' ? h('span', { class: 'muted small' }, '拍好後動物會在照片裡動起來') : null);
  }
  renderPick();
  const s = sheet(body);
  body.append(h('h3', {}, '拍貼機'), h('p', { class: 'muted small' }, trial ? `要試試看嗎！（還剩 ${2 - (S.meta.boothTrial || 0)} 次）這次不用相紙，三種外框都可以挑。` : '選 1 到 4 隻動物，挑一種相紙當外框，再選背景。拍一次用掉一張相紙，相紙在雜貨攤買。'), grid, frames, bgRow,
    h('button', { class: 'btn primary wide', 'data-coach': 'b-shoot', onclick: shoot }, ...[el('camera', 22), ' 喀嚓！']));
  coachOnce('booth');
  async function shoot() {
    const cs = all.filter(c => pick.includes(c.id)); if (!cs.length) return toast('先選至少一隻動物');
    await fontReady(cs.map(c => c.name).join('、') + (S.meta.owner || '') + '的小屋　0123456789.寵物證件照姓名住址發證認');
    if (!trial && !count(fr)) return toast(`${nameOf(fr)}用完了，去雜貨攤買幾張吧`); // 按「完成」才會用掉相紙／試用次數
    const f = FRAMES[fr], W = 600, H = 760, [ix, iy, iw, ih] = IN;
    const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
    // 背景（只在照片範圍裡）
    const [bgc, b] = mk(); b.save(); b.beginPath(); b.roundRect(ix, iy, iw, ih, 18); b.clip();
    const idCard = fr === 'film_id' && !trial; // 5.2：證件照專屬的藍白漸層底
    const shot = idCard ? null : bgKind === 'here' ? biomeImg?.(cur, iw, ih) : bgKind === 'city' ? cityImage() : bgKind === 'biome' ? biomeImg?.(bIdx, iw, ih) : null;
    if (idCard) { const gr = b.createLinearGradient(0, iy, 0, iy + ih); gr.addColorStop(0, '#9fc3e6'); gr.addColorStop(.55, '#d6e7f6'); gr.addColorStop(1, '#ffffff'); b.fillStyle = gr; } else b.fillStyle = solid; b.fillRect(ix, iy, iw, ih);
    if (shot) { const k = Math.max(iw / shot.width, ih / shot.height), sw = iw / k, sh = ih / k; b.drawImage(shot, (shot.width - sw) / 2, (shot.height - sh) / 2, sw, sh, ix, iy, iw, ih); b.fillStyle = 'rgba(255,250,240,.18)'; b.fillRect(ix, iy, iw, ih); }
    b.restore();
    // 外框（中間挖空），永遠蓋在最上面
    const d = new Date(), frm = frameCanvas(fr, cs.map(c => c.name).join('、'), S.meta.owner || '', `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`);
    const n = cs.length, sz = n === 1 ? 380 : n === 2 ? 280 : 240;
    const pos = n === 1 ? [[W / 2, 330]] : n === 2 ? [[190, 330], [410, 330]] : n === 3 ? [[170, 250], [430, 250], [300, 450]] : [[175, 220], [425, 220], [175, 450], [425, 450]];
    const layers = cs.map((c, i) => ({ img: thumb(c, 200), pet: 1, ph: i * 1.7, x: pos[i][0], y: pos[i][1], size: sz, r: (Math.random() - .5) * .16 }));
    if (!idCard) for (let i = 0; i < 4; i++) layers.unshift({ st: STAMPS[i], s: '', x: 70 + Math.random() * (iw - 80), y: 70 + Math.random() * (ih - 120), size: 44, r: 0 });
    blip(1200, .08, 'square');
    decorate(bgc, frm, layers);
  }
  // 加字：預設詞組或自己打字，手寫風／毛筆風，可以調大小、用手指拖曳位置
  function decorate(base, frm, layers = []) {
    const W = base.width, H = base.height, cv = h('canvas', { class: 'booth-cv' }); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'); let texts = layers, sel = -1, font = 'hand', drag = null;
    const FONT = { hand: 'Iansui, sans-serif', brush: '"LXGW WenKai TC", "Kaiti TC", "BiauKai", "DFKai-SB", serif' };
    let tcol = '#4a3b32'; const light = c => { const n = parseInt(c.slice(1), 16); return ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11) > 170; };
    const colRow = h('div', { class: 'row wrap' }, h('span', { class: 'small' }, '顏色'), ...TEXT_COLORS.map(c => h('button', { class: 'chip swatch' + (c === tcol ? ' on' : ''), style: `background:${c}`, onclick: ev => { tcol = c; colRow.querySelectorAll('.swatch').forEach(b => b.classList.toggle('on', b === ev.currentTarget)); if (sel >= 0 && texts[sel].s) { texts[sel].c = c; draw(); } } }, ' ')));
    const col = '#4a3b32', [ix, iy, iw, ih] = IN;
    let raf = 0; const draw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; paintNow(); }); };
    function paintNow() {
      placeMenu();
      scene(x, null, sel);
    }
    // 畫整張照片；a = 動畫時間 0~1（null = 靜止），動物上下跳、輕輕晃，貼紙閃一下
    function scene(x, a, sel = -1, noFrame = false) {
      x.drawImage(base, 0, 0); x.save(); x.beginPath(); x.roundRect(ix, iy, iw, ih, 18); x.clip();
      texts.forEach((t, i) => { x.save(); x.translate(t.x, t.y); x.rotate(t.r);
        if (a != null && (t.pet || t.st)) { const p = a * Math.PI * 2 + (t.ph ?? i * 1.3);
          if (t.pet) { const hop = Math.abs(Math.sin(p)), sq = 1 - hop; x.translate(0, t.size / 2 - hop * t.size * .09); x.rotate(Math.sin(p) * .06); x.scale(1 + sq * .05, 1 - sq * .05); x.translate(0, -t.size / 2); }
          else { x.rotate(Math.sin(p) * .15); const k = 1 + Math.sin(p * 2) * .08; x.scale(k, k); } }
        if (t.img || t.st) { const im = t.img || stampImg(t.st); if (t.glow) { const g = x.createRadialGradient(0, 0, t.size * .1, 0, 0, t.size * .5); g.addColorStop(0, 'rgba(255,248,225,.95)'); g.addColorStop(.75, 'rgba(255,248,225,.8)'); g.addColorStop(1, 'rgba(255,248,225,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, t.size * .5, 0, 7); x.fill(); } x.drawImage(im, -t.size / 2, -t.size / 2, t.size, t.size); if (i === sel) { x.setLineDash([8, 6]); x.strokeStyle = '#e5738f'; x.lineWidth = 3; x.strokeRect(-t.size / 2 - 6, -t.size / 2 - 6, t.size + 12, t.size + 12); x.setLineDash([]); } x.restore(); return; } x.font = `${t.font === 'brush' ? 'bold ' : ''}${t.size}px ${FONT[t.font]}`; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.lineWidth = t.size / 6; const tc = t.c || col; x.strokeStyle = light(tc) ? 'rgba(74,59,50,.85)' : 'rgba(255,250,240,.95)'; x.lineJoin = 'round'; x.strokeText(t.s, 0, 0); x.fillStyle = tc; x.fillText(t.s, 0, 0);
        if (i === sel) { const w = x.measureText(t.s).width; x.setLineDash([8, 6]); x.strokeStyle = '#e5738f'; x.lineWidth = 3; x.strokeRect(-w / 2 - 10, -t.size / 2 - 8, w + 20, t.size + 16); x.setLineDash([]); }
        x.restore(); });
      x.restore(); if (!noFrame) x.drawImage(frm, 0, 0);
    }
    const simg = {}; const stampImg = k => simg[k] ||= el(k, 64);
    function accImg(id) { const c = document.createElement('canvas'); c.width = c.height = 160; const cx = c.getContext('2d'); cx.translate(80, 80); cx.scale(1.1, 1.1); drawItem(cx, { a: id, x: 0, y: 0, s: 1 }); return c; }
    function addAcc(id) { texts.push({ img: accImg(id), x: W / 2 + (Math.random() - .5) * 200, y: H / 2 + (Math.random() - .5) * 200, size: 110, r: (Math.random() - .5) * .4 }); sel = texts.length - 1; sizer.value = 110; draw(); }
    function order(d) { if (sel < 0) return toast('先點一下要移動的東西'); const j = Math.max(0, Math.min(texts.length - 1, sel + d)); if (j === sel) return; const [t] = texts.splice(sel, 1); texts.splice(j, 0, t); sel = j; draw(); }
    const myAcc = (S.meta.owned || []).filter(id => ACC[id]);
    function addStamp(k) { texts.push({ st: k, s: '', x: W / 2 + (Math.random() - .5) * 200, y: H / 2 + (Math.random() - .5) * 200, size: 90, r: (Math.random() - .5) * .4 }); sel = texts.length - 1; sizer.value = 90; draw(); }
    function loadBrush(str) { // 毛筆風字型只下載用得到的字
      const id = 'brushfont'; document.getElementById(id)?.remove();
      const all = [...new Set(texts.map(t => t.s).join('') + str)].join('');
      document.head.append(h('link', { id, rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=LXGW+WenKai+TC:wght@700&text=${encodeURIComponent(all)}&display=swap` }));
      setTimeout(() => document.fonts.load(`bold 40px "LXGW WenKai TC"`, all).then(draw, draw), 50);
    }
    function add(str) { if (!str) return; texts.push({ s: str, c: tcol, x: W / 2, y: 120 + (texts.length % 4) * 90, size: 56, font, r: (Math.random() - .5) * .25 }); sel = texts.length - 1; if (font === 'brush') loadBrush(str); draw(); fontReady(str).then(draw); sizer.value = 56; }
    let rect = null; const pos = e => { const b = rect || cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; };
    // 選到東西時，在它上方浮出小選單：縮小、放大、往前、往後、刪掉
    const scale = k => { if (sel < 0) return; const t = texts[sel]; t.size = Math.max(24, Math.min(420, Math.round(t.size * k))); draw(); };
    const mb = (lbl, fn) => h('button', { class: 'fm-btn', onpointerdown: e => e.stopPropagation(), onclick: fn }, lbl);
    const menu = h('div', { class: 'float-menu' }, mb('－', () => scale(.85)), mb('＋', () => scale(1.18)), mb('往前', () => order(1)), mb('往後', () => order(-1)), mb('刪掉', () => { if (sel >= 0) { texts.splice(sel, 1); sel = -1; draw(); } }));
    function placeMenu() {
      if (sel < 0 || drag || pinch || zoom > 1) { menu.style.display = 'none'; return; }
      const t = texts[sel], k = cv.clientWidth / W, half = (t.img || t.st ? t.size / 2 : t.size / 2 + 8) * k;
      menu.style.display = 'flex'; const mw = menu.offsetWidth || 220, mh = menu.offsetHeight || 34;
      let lx = cv.offsetLeft + t.x * k - mw / 2, ly = cv.offsetTop + t.y * k - half - mh - 6;
      if (ly < cv.offsetTop) ly = cv.offsetTop + t.y * k + half + 6;
      lx = Math.max(cv.offsetLeft, Math.min(lx, cv.offsetLeft + cv.clientWidth - mw)); ly = Math.max(cv.offsetTop, Math.min(ly, cv.offsetTop + cv.clientHeight - mh));
      menu.style.left = lx + 'px'; menu.style.top = ly + 'px';
    }
    // 單指拖曳；雙指：選到東西時縮放它，沒選到時放大整張照片看細節
    const pts = new Map(); let pinch = null, zoom = 1, panX = 0, panY = 0, pan = null;
    const clampIn = t => { t.x = Math.max(ix, Math.min(ix + iw, t.x)); t.y = Math.max(iy, Math.min(iy + ih, t.y)); };
    const view = () => { cv.style.transform = zoom > 1 ? `translate(${panX}px, ${panY}px) scale(${zoom})` : ''; };
    const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
    cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch {} pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { drag = null; pan = null; pinch = { d: gap(), size: sel >= 0 ? texts[sel].size : 0, zoom }; draw(); return; }
      if (pts.size > 2) return;
      rect = cv.getBoundingClientRect(); const [mx, my] = pos(e); sel = texts.findLastIndex(t => t.img || t.st ? Math.abs(mx - t.x) < t.size * .6 && Math.abs(my - t.y) < t.size * .6 : Math.abs(mx - t.x) < t.s.length * t.size * .55 + 10 && Math.abs(my - t.y) < t.size * .7);
      if (sel >= 0) drag = [mx - texts[sel].x, my - texts[sel].y]; else if (zoom > 1) pan = [e.clientX - panX, e.clientY - panY]; draw(); });
    cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && pts.size === 2) { const k = gap() / pinch.d;
        if (sel >= 0) { texts[sel].size = Math.max(24, Math.min(480, pinch.size * k)); draw(); }
        else { zoom = Math.max(1, Math.min(3, pinch.zoom * k)); if (zoom === 1) panX = panY = 0; view(); } return; }
      if (pan) { const lim = cv.clientWidth * (zoom - 1) / 2, limY = cv.clientHeight * (zoom - 1) / 2; panX = Math.max(-lim, Math.min(lim, e.clientX - pan[0])); panY = Math.max(-limY, Math.min(limY, e.clientY - pan[1])); view(); return; }
      if (!drag || sel < 0) return; const [mx, my] = pos(e); texts[sel].x = mx - drag[0]; texts[sel].y = my - drag[1]; clampIn(texts[sel]); draw(); });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) { drag = null; pan = null; rect = null; draw(); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    const sizer = {};
    const input = h('input', { class: 'input grow', maxlength: 14, placeholder: '自己打字…' });
    // 毛筆風字型在 iOS 上載不到，先只留手寫風（Victor 2.20）
    const stage = h('div', { class: 'booth-stage' }, cv, menu);
    body.replaceChildren(h('h3', {}, '排一排、加點字吧'), stage,
      h('p', { class: 'muted small' }, '動物、文字、貼紙都可以用手指拖曳；點一下選到，上面會出現小選單可以調大小、前後順序或刪掉。'),
      drawer('文字', h('div', { class: 'row wrap' }, ...PHRASES.map(p => h('button', { class: 'chip', onclick: () => add(p) }, p))),
        h('div', { class: 'row' }, input, h('button', { class: 'btn small', onclick: () => { add(input.value.trim()); input.value = ''; } }, '貼上')), colRow),
      drawer('拼貼', h('div', { class: 'row wrap' }, ...STICKERS.map(k => h('button', { class: 'chip', onclick: () => addStamp(k) }, el(k, 24))))),
      myAcc.length ? drawer('飾品', h('div', { class: 'row wrap' }, ...myAcc.map(id => h('button', { class: 'chip', title: ACC[id].name, onclick: () => addAcc(id) }, accImg(id))))) : null,
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => confirmSheet('不拍了嗎？這張不會存起來，也不會用掉相紙。', '不拍了', () => s.close()) }, '取消'), h('button', { class: 'btn primary grow', 'data-coach': 'b-done', onclick: () => { sel = -1; paintNow(); finish(cv, scene, frm); } }, '完成')));
    draw();
    body.closest('.sheet')?.scrollTo(0, 0);
    coachOnce('booth2', 500);
  }
  function drawer(name, ...kids) { return h('details', { class: 'drawer' }, h('summary', {}, name), ...kids); }
  // 連拍：照片範圍切成 n×n 格，每格是動畫的下一瞬間
  function gridShot(scene, frm, n) {
    const f = FRAMES[fr], W = frm.width, H = frm.height, [ix, iy, iw, ih] = IN, g = n > 3 ? 6 : 8;
    const one = document.createElement('canvas'); one.width = W; one.height = H; const ox = one.getContext('2d');
    const out = document.createElement('canvas'); out.width = W; out.height = H; const x = out.getContext('2d');
    x.fillStyle = f.frame; x.fillRect(0, 0, W, H);
    const cw = (iw - g * (n + 1)) / n, ch = (ih - g * (n + 1)) / n;
    for (let k = 0; k < n * n; k++) {
      scene(ox, k / (n * n), -1, true); const cx = ix + g + (k % n) * (cw + g), cy = iy + g + Math.floor(k / n) * (ch + g);
      const sk = Math.max(cw / iw, ch / ih), sw = cw / sk, sh = ch / sk; // 等比例裁切，動物不會被壓扁
      x.save(); x.beginPath(); x.roundRect(cx, cy, cw, ch, 6); x.clip(); x.drawImage(one, ix + (iw - sw) / 2, iy + (ih - sh) / 2, sw, sh, cx, cy, cw, ch); x.restore();
    }
    x.drawImage(frm, 0, 0); return out.toDataURL('image/jpeg', .88);
  }
  // 會動的相紙：畫 12 格動畫，存成會一直播的 GIF（縮成 0.8 倍，一張大約 0.5~1MB）
  async function gifShot(scene, frm, onStep) {
    const { GIFEncoder, quantize, applyPalette } = await import('./vendor/gifenc.js');
    const N = 12, k = .8, W = Math.round(frm.width * k), H = Math.round(frm.height * k);
    const one = document.createElement('canvas'); one.width = frm.width; one.height = frm.height; const ox = one.getContext('2d');
    const sm = document.createElement('canvas'); sm.width = W; sm.height = H; const sx = sm.getContext('2d', { willReadFrequently: true });
    const gif = GIFEncoder();
    for (let i = 0; i < N; i++) {
      scene(ox, i / N); sx.drawImage(one, 0, 0, W, H);
      const px = sx.getImageData(0, 0, W, H).data, pal = quantize(px, 256), idx = applyPalette(px, pal);
      gif.writeFrame(idx, W, H, { palette: pal, delay: 90 });
      onStep?.((i + 1) / N); await new Promise(r => setTimeout(r, 0)); // 讓沖洗動畫跑得動
    }
    gif.finish(); const b = gif.bytes(); let bin = ''; for (let i = 0; i < b.length; i += 0x8000) bin += String.fromCharCode(...b.subarray(i, i + 0x8000));
    return 'data:image/gif;base64,' + btoa(bin);
  }
  async function finish(cv, scene, frm) {
    let url;
    if (fr === 'film_gif' && !trial) {
      const bar = h('i', { style: 'display:block;height:100%;width:0;background:#c99be0;border-radius:6px;transition:width .1s' });
      body.replaceChildren(h('h3', {}, '沖洗中…'), h('div', { class: 'center' }, el('camera', 64)), h('p', { class: 'muted small center' }, '會動的照片要多等一下下'),
        h('div', { style: 'height:12px;background:#f3ecf8;border-radius:6px;overflow:hidden' }, bar));
      try { url = await gifShot(scene, frm, p => { bar.style.width = Math.round(p * 100) + '%'; }); }
      catch (e) { console.error(e); toast('沖洗失敗了，相紙沒有用掉，再試一次看看'); return s.close(); }
    } else url = fr === 'film_grid' && !trial ? gridShot(scene, frm, grid_n) : cv.toDataURL('image/jpeg', .88);
    if (trial) { S.meta.boothTrial = (S.meta.boothTrial || 0) + 1; saveMeta(); } else take(fr, 1);
    const id = uid();
    db.set('p:' + id, { id, at: Date.now(), biome: '拍貼機', data: url }).then(() => { S.meta.album.unshift(id); saveMeta(); goalEvent('photo'); award('photo'); if (!trial) award('booth'); }); // 試用不算拍貼成就
    body.replaceChildren(h('h3', {}, '拍好了！'), h('img', { src: url, class: 'full', style: 'border-radius:12px; max-height:50vh; object-fit:contain' }),
      h('p', { class: 'muted small' }, trial ? (S.meta.boothTrial >= 2 ? '已經收進相簿。試拍的次數用完了，到雜貨攤用 30★ 買一台拍貼機，再買相紙就能繼續拍。' : '已經收進相簿。還可以再試拍 1 次。') : `已經收進相簿。${nameOf(fr)}還剩 ${count(fr)} 張。`),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => saveImage(url, dlName(`${S.meta.owner || ''}的小屋-拍貼`)) }, '下載'),
        h('button', { class: 'btn primary grow', onclick: () => s.close() }, '好')));
  }
}
