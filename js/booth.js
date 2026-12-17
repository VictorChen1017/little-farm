// 拍貼機：挑 1~4 隻動物一起拍一張拍貼，存進相簿也可以下載。
import { S, saveMeta, visible, uid, award } from './store.js';
import * as db from './db.js';
import { h, sheet, toast, blip, dlName, saveImage } from './ui.js';
import { thumb, ACC, drawItem } from './acc.js';
import { el } from './art.js';
import { BIOMES } from './bases.js';
import { FILMS, count, take, nameOf, iconEl } from './items.js';

// 相紙款式：決定拍貼照的樣子
const FRAMES = {
  film_dot: { bg: '#fbe3ea', dot: '#f4a7b9', tape: '#f7c6d6', ink: '#4a3b32', sub: '#8a7a6a', paper: '#fffaf0' },
  film_tape: { bg: '#fff3d1', dot: null, tapes: ['#9bb7e8', '#f4a7b9', '#9ed39b', '#f3d36b'], ink: '#4a3b32', sub: '#8a7a6a', paper: '#fffaf0' },
  film_night: { bg: '#2f3a6b', star: '#fff3c4', tape: '#9bb7e8', ink: '#fffaf0', sub: '#c9d3f0', paper: '#232b52' },
};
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
const STICKERS = ['heartRed', 'star', 'sparkle', 'note', 'flower', 'firework', 'rainbow', 'gift', 'butterfly'];
const PHRASES = ['當心教授', '當心咪挺', '陪我寫論文', '研究生禮貌運動', '畢業了沒', '岩壁戰士', '死線戰士', '風好大我好害怕', '開心', '緊張刺激'];

export function openBooth({ withId, cur = 0, biomeImg } = {}) {
  const trial = !S.meta.booth && (S.meta.boothTrial || 0) < 2;
  const all = visible(); if (!all.length) return toast('農場還沒有動物可以一起拍喔');
  let bgKind = 'paper', solid = '#fbe3ea', bIdx = 0, pick = withId ? [withId] : all.slice(0, Math.min(2, all.length)).map(c => c.id), fr = FILMS.find(f => count(f)) || FILMS[0];
  const grid = h('div', { class: 'tray' }), frames = h('div', { class: 'row wrap' }), bgRow = h('div', { class: 'row wrap' }), body = h('div', {});
  function renderPick() {
    grid.replaceChildren(...all.map(c => h('button', { class: 'acc' + (pick.includes(c.id) ? ' fav' : ''), onclick: () => {
      if (pick.includes(c.id)) pick = pick.filter(x => x !== c.id); else if (pick.length < 4) pick.push(c.id); else return toast('一次最多 4 隻擠進去');
      renderPick(); } }, thumb(c, 48), h('span', {}, c.name))));
    const opts = [['paper', '相紙圖案'], ['here', '目前所在的地方'], ['solid', '純色'], ['city', '城市'], ['biome', '其他生態區']];
    bgRow.replaceChildren(h('span', { class: 'small' }, '背景'), ...opts.map(([v, n]) => h('button', { class: 'chip' + (bgKind === v ? ' on' : ''), onclick: () => { bgKind = v; renderPick(); } }, n)),
      bgKind === 'solid' ? h('div', { class: 'row wrap' }, ...SOLIDS.map(c => h('button', { class: 'chip swatch' + (c === solid ? ' on' : ''), style: `background:${c}`, onclick: () => { solid = c; renderPick(); } }, ' '))) : null,
      bgKind === 'biome' ? h('div', { class: 'row wrap' }, ...BIOMES.map((b, i) => h('button', { class: 'chip' + (i === bIdx ? ' on' : ''), onclick: () => { bIdx = i; renderPick(); } }, b.name))) : null);
    frames.replaceChildren(...FILMS.map(f => h('button', { class: 'chip' + (f === fr ? ' on' : ''), onclick: () => { fr = f; renderPick(); } }, iconEl(f, 22), trial ? ` ${nameOf(f).replace('相紙', '')}` : ` ${nameOf(f).replace('相紙', '')} ×${count(f)}`)));
  }
  renderPick();
  const s = sheet(body);
  body.append(h('h3', {}, '拍貼機'), h('p', { class: 'muted small' }, trial ? `免費試用（還剩 ${2 - (S.meta.boothTrial || 0)} 次），不用相紙，三種款式都可以試試看。` : '選 1 到 4 隻動物，再挑一種相紙。拍一次用掉一張相紙，相紙在雜貨攤買。'), grid, frames, bgRow,
    h('button', { class: 'btn primary wide', onclick: shoot }, ...[el('camera', 22), ' 喀嚓！']));
  function shoot() {
    const cs = all.filter(c => pick.includes(c.id)); if (!cs.length) return toast('先選至少一隻動物');
    if (trial) { S.meta.boothTrial = (S.meta.boothTrial || 0) + 1; saveMeta(); }
    else { if (!count(fr)) return toast(`${nameOf(fr)}用完了，去雜貨攤買幾張吧`); take(fr, 1); }
    const f = FRAMES[fr], W = 600, H = 760, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.fillStyle = f.paper; x.fillRect(0, 0, W, H);
    x.fillStyle = f.bg; x.beginPath(); x.roundRect(30, 30, W - 60, H - 170, 24); x.fill();
    const shot = bgKind === 'here' ? biomeImg?.(cur, W - 60, H - 170) : bgKind === 'city' ? cityImage() : bgKind === 'biome' ? biomeImg?.(bIdx, W - 60, H - 170) : null;
    if (bgKind === 'solid') { x.fillStyle = solid; x.beginPath(); x.roundRect(30, 30, W - 60, H - 170, 24); x.fill(); }
    if (shot) { const bw = W - 60, bh = H - 170, k = Math.max(bw / shot.width, bh / shot.height), sw = bw / k, sh = bh / k; x.save(); x.beginPath(); x.roundRect(30, 30, bw, bh, 24); x.clip(); x.drawImage(shot, (shot.width - sw) / 2, (shot.height - sh) / 2, sw, sh, 30, 30, bw, bh); x.fillStyle = 'rgba(255,250,240,.25)'; x.fillRect(30, 30, bw, bh); x.restore(); }
    const plain = shot || bgKind === 'solid';
    if (!plain && f.dot) { x.fillStyle = f.dot; for (let i = 0; i < 40; i++) { x.globalAlpha = .35; x.beginPath(); x.arc(40 + Math.random() * (W - 80), 40 + Math.random() * (H - 190), 4 + Math.random() * 6, 0, 7); x.fill(); } x.globalAlpha = 1; }
    if (!plain && f.star) { for (let i = 0; i < 60; i++) { x.globalAlpha = .4 + Math.random() * .6; x.fillStyle = f.star; x.beginPath(); x.arc(40 + Math.random() * (W - 80), 40 + Math.random() * (H - 190), 1 + Math.random() * 2.5, 0, 7); x.fill(); } x.globalAlpha = 1; x.save(); x.beginPath(); x.arc(W - 110, 110, 34, 0, 7); x.arc(W - 94, 98, 30, 0, 7, true); x.fillStyle = f.star; x.fill('evenodd'); x.restore(); }
    if (!plain && f.tapes) { x.globalAlpha = .75; for (let i = 0; i < 9; i++) { x.save(); x.translate(50 + Math.random() * (W - 100), 50 + Math.random() * (H - 230)); x.rotate((Math.random() - .5) * 1.4); x.fillStyle = f.tapes[i % f.tapes.length]; x.fillRect(-55, -12, 110, 24); x.restore(); } x.globalAlpha = 1; }
    const n = cs.length, sz = n === 1 ? 380 : n === 2 ? 280 : 240;
    const pos = n === 1 ? [[W / 2, 330]] : n === 2 ? [[190, 330], [410, 330]] : n === 3 ? [[170, 250], [430, 250], [300, 450]] : [[175, 220], [425, 220], [175, 450], [425, 450]];
    const layers = cs.map((c, i) => ({ img: thumb(c, 200), glow: !!f.star, x: pos[i][0], y: pos[i][1], size: sz, r: (Math.random() - .5) * .16 }));
    // 手繪貼紙
    for (let i = 0; i < 5; i++) { const ic = el(STAMPS[i % STAMPS.length], 44); x.drawImage(ic, 50 + Math.random() * (W - 140), 50 + Math.random() * (H - 280), 44, 44); }
    x.fillStyle = f.tape || f.tapes[0]; x.globalAlpha = .85; x.save(); x.translate(80, 40); x.rotate(-.3); x.fillRect(-60, -16, 120, 32); x.restore(); x.save(); x.translate(W - 80, 40); x.rotate(.3); x.fillRect(-60, -16, 120, 32); x.restore(); x.globalAlpha = 1;
    const d = new Date(), ds = `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
    x.fillStyle = f.paper === '#fffaf0' ? '#4a3b32' : f.ink; x.textAlign = 'center'; x.font = '40px Iansui, sans-serif'; x.fillText(cs.map(c => c.name).join('、'), W / 2, H - 80, W - 80);
    x.font = '24px Iansui, sans-serif'; x.fillStyle = f.sub; x.fillText(`${S.meta.owner || ''}的小屋　${ds}`, W / 2, H - 36);
    blip(1200, .08, 'square');
    decorate(cv, f, layers);
  }
  // 加字：預設詞組或自己打字，手寫風／毛筆風，可以調大小、用手指拖曳位置
  function decorate(base, f, layers = []) {
    const W = base.width, H = base.height, cv = h('canvas', { class: 'booth-cv' }); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'); let texts = layers, sel = -1, font = 'hand', drag = null;
    const FONT = { hand: 'Iansui, sans-serif', brush: '"LXGW WenKai TC", "Kaiti TC", "BiauKai", "DFKai-SB", serif' };
    const col = f.paper === '#fffaf0' ? '#4a3b32' : '#fffaf0';
    let raf = 0; const draw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; paintNow(); }); };
    function paintNow() {
      placeMenu();
      x.drawImage(base, 0, 0);
      texts.forEach((t, i) => { x.save(); x.translate(t.x, t.y); x.rotate(t.r);
        if (t.img || t.st) { const im = t.img || stampImg(t.st); if (t.glow) { const g = x.createRadialGradient(0, 0, t.size * .1, 0, 0, t.size * .5); g.addColorStop(0, 'rgba(255,248,225,.95)'); g.addColorStop(.75, 'rgba(255,248,225,.8)'); g.addColorStop(1, 'rgba(255,248,225,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, t.size * .5, 0, 7); x.fill(); } x.drawImage(im, -t.size / 2, -t.size / 2, t.size, t.size); if (i === sel) { x.setLineDash([8, 6]); x.strokeStyle = '#e5738f'; x.lineWidth = 3; x.strokeRect(-t.size / 2 - 6, -t.size / 2 - 6, t.size + 12, t.size + 12); x.setLineDash([]); } x.restore(); return; } x.font = `${t.font === 'brush' ? 'bold ' : ''}${t.size}px ${FONT[t.font]}`; x.textAlign = 'center'; x.textBaseline = 'middle';
        x.lineWidth = t.size / 6; x.strokeStyle = col === '#4a3b32' ? 'rgba(255,250,240,.95)' : 'rgba(35,43,82,.9)'; x.lineJoin = 'round'; x.strokeText(t.s, 0, 0); x.fillStyle = col; x.fillText(t.s, 0, 0);
        if (i === sel) { const w = x.measureText(t.s).width; x.setLineDash([8, 6]); x.strokeStyle = '#e5738f'; x.lineWidth = 3; x.strokeRect(-w / 2 - 10, -t.size / 2 - 8, w + 20, t.size + 16); x.setLineDash([]); }
        x.restore(); });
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
    function add(str) { if (!str) return; texts.push({ s: str, x: W / 2, y: 120 + (texts.length % 4) * 90, size: 56, font, r: (Math.random() - .5) * .25 }); sel = texts.length - 1; if (font === 'brush') loadBrush(str); draw(); sizer.value = 56; }
    let rect = null; const pos = e => { const b = rect || cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; };
    // 選到東西時，在它上方浮出小選單：縮小、放大、往前、往後、刪掉
    const scale = k => { if (sel < 0) return; const t = texts[sel]; t.size = Math.max(24, Math.min(420, Math.round(t.size * k))); draw(); };
    const mb = (lbl, fn) => h('button', { class: 'fm-btn', onpointerdown: e => e.stopPropagation(), onclick: fn }, lbl);
    const menu = h('div', { class: 'float-menu' }, mb('－', () => scale(.85)), mb('＋', () => scale(1.18)), mb('往前', () => order(1)), mb('往後', () => order(-1)), mb('刪掉', () => { if (sel >= 0) { texts.splice(sel, 1); sel = -1; draw(); } }));
    function placeMenu() {
      if (sel < 0 || drag) { menu.style.display = 'none'; return; }
      const t = texts[sel], k = cv.clientWidth / W, half = (t.img || t.st ? t.size / 2 : t.size / 2 + 8) * k;
      menu.style.display = 'flex'; const mw = menu.offsetWidth || 220, mh = menu.offsetHeight || 34;
      let lx = cv.offsetLeft + t.x * k - mw / 2, ly = cv.offsetTop + t.y * k - half - mh - 6;
      if (ly < cv.offsetTop) ly = cv.offsetTop + t.y * k + half + 6;
      lx = Math.max(cv.offsetLeft, Math.min(lx, cv.offsetLeft + cv.clientWidth - mw)); ly = Math.max(cv.offsetTop, Math.min(ly, cv.offsetTop + cv.clientHeight - mh));
      menu.style.left = lx + 'px'; menu.style.top = ly + 'px';
    }
    cv.addEventListener('pointerdown', e => { rect = cv.getBoundingClientRect(); const [mx, my] = pos(e); sel = texts.findLastIndex(t => t.img || t.st ? Math.abs(mx - t.x) < t.size * .6 && Math.abs(my - t.y) < t.size * .6 : Math.abs(mx - t.x) < t.s.length * t.size * .55 + 10 && Math.abs(my - t.y) < t.size * .7);
      if (sel >= 0) { drag = [mx - texts[sel].x, my - texts[sel].y]; cv.setPointerCapture(e.pointerId); } draw(); });
    cv.addEventListener('pointermove', e => { if (!drag || sel < 0) return; const [mx, my] = pos(e); texts[sel].x = mx - drag[0]; texts[sel].y = my - drag[1]; draw(); });
    const up = () => { drag = null; rect = null; draw(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    const sizer = {};
    const input = h('input', { class: 'input grow', maxlength: 14, placeholder: '自己打字…' });
    const fonts = h('div', { class: 'row' }, ...[['hand', '手寫風'], ['brush', '毛筆風']].map(([k, n]) => h('button', { class: 'chip' + (k === font ? ' on' : ''), onclick: ev => { font = k; fonts.querySelectorAll('.chip').forEach(b => b.classList.toggle('on', b === ev.currentTarget)); if (sel >= 0) { texts[sel].font = k; if (k === 'brush') loadBrush(''); draw(); } } }, n)));
    const stage = h('div', { class: 'booth-stage' }, cv, menu);
    body.replaceChildren(h('h3', {}, '排一排、加點字吧'), stage,
      h('p', { class: 'muted small' }, '動物、文字、貼紙都可以用手指拖曳；點一下選到，上面會出現小選單可以調大小、前後順序或刪掉。'),
      drawer('文字', h('div', { class: 'row wrap' }, ...PHRASES.map(p => h('button', { class: 'chip', onclick: () => add(p) }, p))),
        h('div', { class: 'row' }, input, h('button', { class: 'btn small', onclick: () => { add(input.value.trim()); input.value = ''; } }, '貼上')), fonts),
      drawer('拼貼', h('div', { class: 'row wrap' }, ...STICKERS.map(k => h('button', { class: 'chip', onclick: () => addStamp(k) }, el(k, 24))))),
      myAcc.length ? drawer('飾品', h('div', { class: 'row wrap' }, ...myAcc.map(id => h('button', { class: 'chip', title: ACC[id].name, onclick: () => addAcc(id) }, accImg(id))))) : null,
      h('button', { class: 'btn primary wide', onclick: () => { sel = -1; paintNow(); finish(cv); } }, '完成'));
    draw();
    // 往下捲時照片往上收合成小張，不蓋到按鈕
    const sc = body.closest('.sheet'), full = () => Math.min(innerHeight * .46, (innerWidth - 56) * 760 / 600);
    const fit = () => { if (!cv.isConnected) return sc?.removeEventListener('scroll', fit); const hgt = Math.max(innerHeight * .2, full() - Math.max(0, sc.scrollTop - top0)); cv.style.height = hgt + 'px'; pad.style.height = (full() - hgt) + 'px'; draw(); };
    const pad = h('div', {}); body.append(pad); sc && (sc.scrollTop = 0); const top0 = sc ? stage.getBoundingClientRect().top - sc.getBoundingClientRect().top - 18 : 0;
    sc?.addEventListener('scroll', fit, { passive: true }); fit();
  }
  function drawer(name, ...kids) { return h('details', { class: 'drawer' }, h('summary', {}, name), ...kids); }
  function finish(cv) {
    const url = cv.toDataURL('image/jpeg', .88), id = uid();
    db.set('p:' + id, { id, at: Date.now(), biome: '拍貼機', data: url }).then(() => { S.meta.album.unshift(id); saveMeta(); award('photo'); if (trial && S.meta.boothTrial >= 2) award('booth'); });
    body.replaceChildren(h('h3', {}, '拍好了！'), h('img', { src: url, class: 'full', style: 'border-radius:12px; max-height:50vh; object-fit:contain' }),
      h('p', { class: 'muted small' }, trial ? (S.meta.boothTrial >= 2 ? '已經收進相簿。免費試用結束了，到雜貨攤用 30★ 買一台拍貼機，再買相紙就能繼續拍。' : '已經收進相簿。還可以免費試用 1 次。') : `已經收進相簿。${nameOf(fr)}還剩 ${count(fr)} 張。`),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => saveImage(url, dlName(`${S.meta.owner || ''}的小屋-拍貼`)) }, '下載'),
        h('button', { class: 'btn primary grow', onclick: () => s.close() }, '好')));
  }
}
