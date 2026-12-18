// 把一隻動物做成可以存下來的圖片小卡片
import { S, levelOf } from './store.js';
import { spriteOf } from './render.js';
import { drawCreature } from './acc.js';
import { tape } from './farm.js';
import { BASES, BIOMES } from './bases.js';
import { draw as art } from './art.js';
import { fmtDate, fontReady } from './ui.js';

export async function makeCard(c) {
  await fontReady(c.name + (S.meta.owner || '') + ' 的小農場種類住在生日個性、/0123456789' + (BASES[c.base]?.name || '') + BIOMES.map(b => b.name).join('') + (c.traits || []).join(''));
  const W = 600, H = 860, k = 2, cv = document.createElement('canvas'); cv.width = W * k; cv.height = H * k;
  const x = cv.getContext('2d'); x.scale(k, k);
  const b = BASES[c.base] || BASES.blank, bm = BIOMES.find(q => q.id === c.habitat) || BIOMES[0];
  // 底紙
  x.fillStyle = '#f6efe2'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 2500; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(140,110,80,.06)' : 'rgba(255,255,255,.2)'; x.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5); }
  // 卡片
  x.save(); x.translate(W / 2, H / 2); x.rotate(-.012);
  x.shadowColor = 'rgba(74,59,50,.2)'; x.shadowBlur = 18; x.shadowOffsetY = 6; x.fillStyle = '#fffaf0'; x.fillRect(-250, -380, 500, 760); x.shadowColor = 'transparent';
  // 畫像框（生態區底色）
  const g = x.createLinearGradient(0, -340, 0, 40); g.addColorStop(0, '#dcecf0'); g.addColorStop(.55, '#f7efe0'); g.addColorStop(.56, bm.ground); g.addColorStop(1, bm.hill);
  x.fillStyle = g; x.fillRect(-220, -350, 440, 390); x.strokeStyle = '#4a3b32'; x.lineWidth = 2.5; x.strokeRect(-220, -350, 440, 390);
  const d = S.drawings.get(c.drawingId);
  if (d) {
    const s = spriteOf(d), m = Math.max(s.w, s.h), sc = 330 / m;
    x.save(); x.beginPath(); x.rect(-220, -350, 440, 390); x.clip();
    x.translate(0, -155); x.scale(sc, sc); x.translate(-(s.ox + s.w / 2), -(s.oy + s.h / 2)); drawCreature(x, c, s); x.restore();
  }
  // 文字
  x.fillStyle = '#4a3b32'; x.textAlign = 'center'; x.font = '46px Iansui, sans-serif'; x.fillText(c.name, 0, 105);
  const lv = levelOf(c.affection);
  for (let i = 0; i < 5; i++) art(x, i < lv ? 'heartRed' : 'heart', -70 + i * 35, 140, 28);
  x.textAlign = 'left'; x.font = '24px Iansui, sans-serif';
  const rows = [['種類', b.name], ['住在', bm.name], ['生日', fmtDate(c.arrivedAt || Date.now())], ['個性', (c.traits || []).join('、')]];
  rows.forEach(([k2, v], i) => { const y = 200 + i * 42; x.fillStyle = '#8c7a6b'; x.fillText(k2, -190, y); x.fillStyle = '#4a3b32'; x.fillText(v, -110, y); });
  x.strokeStyle = '#d9c7ad'; x.setLineDash([6, 6]); x.lineWidth = 1.5; x.beginPath(); x.moveTo(-210, 352); x.lineTo(210, 352); x.stroke(); x.setLineDash([]);
  x.textAlign = 'center'; x.fillStyle = '#8c7a6b'; x.font = '20px Iansui, sans-serif'; x.fillText(`${S.meta.owner || ''} 的小農場`, 0, 372);
  art(x, 'sparkle', 190, 80, 30); art(x, 'flower', 200, 320, 34);
  x.restore();
  tape(x, 120, 50, 150, -.45, '#f4a7b9'); tape(x, 480, 50, 150, .4, '#9bb7e8'); tape(x, 300, 832, 130, .03, '#f3e27a');
  return cv.toDataURL('image/png');
}
