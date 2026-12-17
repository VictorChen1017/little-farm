// 拍貼機：挑 1~4 隻動物一起拍一張拍貼，存進相簿也可以下載。
import { S, saveMeta, visible, uid, award } from './store.js';
import * as db from './db.js';
import { h, sheet, toast, blip, dlName, saveImage } from './ui.js';
import { thumb } from './acc.js';
import { el } from './art.js';

const FRAMES = [
  { n: '粉紅', bg: '#fbe3ea', dot: '#f4a7b9', tape: '#f7c6d6' },
  { n: '天藍', bg: '#e2eff8', dot: '#9bb7e8', tape: '#cfe3f2' },
  { n: '奶油', bg: '#fff3d1', dot: '#f3d36b', tape: '#f6e3a8' },
  { n: '薄荷', bg: '#e4f3e2', dot: '#9ed39b', tape: '#cfe8cc' },
];
const STAMPS = ['heartRed', 'star', 'sparkle', 'note'];

export function openBooth() {
  const all = visible(); if (!all.length) return toast('農場還沒有動物可以一起拍喔');
  let pick = all.slice(0, Math.min(2, all.length)).map(c => c.id), fr = 0;
  const grid = h('div', { class: 'tray' }), frames = h('div', { class: 'row wrap' }), body = h('div', {});
  function renderPick() {
    grid.replaceChildren(...all.map(c => h('button', { class: 'acc' + (pick.includes(c.id) ? ' fav' : ''), onclick: () => {
      if (pick.includes(c.id)) pick = pick.filter(x => x !== c.id); else if (pick.length < 4) pick.push(c.id); else return toast('一次最多 4 隻擠進去');
      renderPick(); } }, thumb(c, 48), h('span', {}, c.name))));
    frames.replaceChildren(...FRAMES.map((f, i) => h('button', { class: 'chip' + (i === fr ? ' on' : ''), onclick: () => { fr = i; renderPick(); } }, f.n)));
  }
  renderPick();
  const s = sheet(body);
  body.append(h('h3', {}, '拍貼機'), h('p', { class: 'muted small' }, '選 1 到 4 隻動物，再挑一個底色。'), grid, frames,
    h('button', { class: 'btn primary wide', onclick: shoot }, ...[el('camera', 22), ' 喀嚓！']));
  function shoot() {
    const cs = all.filter(c => pick.includes(c.id)); if (!cs.length) return toast('先選至少一隻動物');
    const f = FRAMES[fr], W = 600, H = 760, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
    x.fillStyle = '#fffaf0'; x.fillRect(0, 0, W, H);
    x.fillStyle = f.bg; x.beginPath(); x.roundRect(30, 30, W - 60, H - 170, 24); x.fill();
    x.fillStyle = f.dot; for (let i = 0; i < 40; i++) { x.globalAlpha = .35; x.beginPath(); x.arc(40 + Math.random() * (W - 80), 40 + Math.random() * (H - 190), 4 + Math.random() * 6, 0, 7); x.fill(); } x.globalAlpha = 1;
    const n = cs.length, sz = n === 1 ? 380 : n === 2 ? 280 : 240;
    const pos = n === 1 ? [[W / 2, 330]] : n === 2 ? [[190, 330], [410, 330]] : n === 3 ? [[170, 250], [430, 250], [300, 450]] : [[175, 220], [425, 220], [175, 450], [425, 450]];
    cs.forEach((c, i) => { const t = thumb(c, sz / 2); x.save(); x.translate(pos[i][0], pos[i][1]); x.rotate((Math.random() - .5) * .16); x.drawImage(t, -sz / 2, -sz / 2, sz, sz); x.restore(); });
    // 手繪貼紙
    for (let i = 0; i < 5; i++) { const ic = el(STAMPS[i % STAMPS.length], 44); x.drawImage(ic, 50 + Math.random() * (W - 140), 50 + Math.random() * (H - 280), 44, 44); }
    x.fillStyle = f.tape; x.globalAlpha = .85; x.save(); x.translate(80, 40); x.rotate(-.3); x.fillRect(-60, -16, 120, 32); x.restore(); x.save(); x.translate(W - 80, 40); x.rotate(.3); x.fillRect(-60, -16, 120, 32); x.restore(); x.globalAlpha = 1;
    const d = new Date(), ds = `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`;
    x.fillStyle = '#4a3b32'; x.textAlign = 'center'; x.font = '40px Iansui, sans-serif'; x.fillText(cs.map(c => c.name).join(' ♡ '), W / 2, H - 80, W - 80);
    x.font = '24px Iansui, sans-serif'; x.fillStyle = '#8a7a6a'; x.fillText(`${S.meta.owner || ''}的小屋　${ds}`, W / 2, H - 36);
    blip(1200, .08, 'square');
    const url = cv.toDataURL('image/jpeg', .88), id = uid();
    db.set('p:' + id, { id, at: Date.now(), biome: '拍貼機', data: url }).then(() => { S.meta.album.unshift(id); saveMeta(); award('photo'); });
    body.replaceChildren(h('h3', {}, '拍好了！'), h('img', { src: url, class: 'full', style: 'border-radius:12px' }),
      h('p', { class: 'muted small' }, '已經收進相簿。'),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => saveImage(url, dlName(`${S.meta.owner || ''}的小屋-拍貼`)) }, '下載'),
        h('button', { class: 'btn primary grow', onclick: () => s.close() }, '好')));
  }
}
