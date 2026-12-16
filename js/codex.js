import { S, saveC, saveMeta, levelOf, BADGES, exportSave, importSave, checkBadges } from './store.js';
import { h, go, sheet, fmtDate, toast, confirmSheet } from './ui.js';
import { BASES, BIOMES, NAMES, MOVES, pick } from './bases.js';
import { thumb } from './acc.js';
import { editCreature } from './flows.js';
import * as db from './db.js';

let filter = 'all';
export function mount(view, focusId) {
  const page = h('div', { class: 'page' }); view.append(page);
  function render() {
    const live = S.creatures.filter(c => !c.isDraft);
    const shown = live.filter(c => filter === 'all' || c.habitat === filter);
    page.replaceChildren(
      h('div', { class: 'row between' }, h('h2', {}, '圖鑑'), h('button', { class: 'btn round', onclick: settings }, '⚙')),
      h('div', { class: 'stats' }, `朋友 ${live.length} 位・★ ${S.meta.stars}・成就章 ${S.meta.badges.length}/${Object.keys(BADGES).length}`),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: badges }, '🏅 成就章'), h('button', { class: 'btn', onclick: album }, '📷 相簿')),
      h('div', { class: 'row scroll' }, h('button', { class: 'chip' + (filter === 'all' ? ' on' : ''), onclick: () => { filter = 'all'; render(); } }, '全部'),
        ...BIOMES.map(b => h('button', { class: 'chip' + (filter === b.id ? ' on' : ''), onclick: () => { filter = b.id; render(); } }, b.name))),
      shown.length ? h('div', { class: 'grid3' }, ...shown.map((c, i) => h('button', { class: 'card pick' + (c.hidden ? ' dim' : ''), onclick: () => detail(c) },
        h('i', { class: 'tape t' + (i % 3 + 1) }), thumb(c, 96), h('b', {}, c.name), h('span', { class: 'muted small' }, c.hidden ? '在口袋裡' : '♥'.repeat(levelOf(c.affection))))))
        : h('p', { class: 'muted center' }, '這裡還沒有朋友，去畫一隻吧！'));
  }
  function detail(c) {
    const b = BASES[c.base] || BASES.blank;
    const name = h('input', { class: 'input', value: c.name, maxlength: 12, onchange: () => { c.name = name.value.trim() || c.name; saveC(c); render(); } });
    const hab = h('select', { class: 'input', onchange: () => { c.habitat = hab.value; saveC(c); render(); } }, ...BIOMES.map(x => h('option', { value: x.id, selected: x.id === c.habitat }, x.name)));
    const mv = h('select', { class: 'input', onchange: () => { c.move = mv.value; saveC(c); } }, ...Object.entries(MOVES).map(([k, v]) => h('option', { value: k, selected: k === c.move }, v)));
    const s = sheet(h('div', { class: 'detail' },
      h('div', { class: 'center' }, thumb(c, 170)),
      h('div', { class: 'row' }, name, h('button', { class: 'btn', onclick: () => { name.value = pick(NAMES); name.onchange(); } }, '🎲')),
      h('div', { class: 'hearts center' }, '♥'.repeat(levelOf(c.affection)) + '♡'.repeat(5 - levelOf(c.affection)), h('span', { class: 'muted small' }, ` 親密度 ${c.affection}`)),
      h('table', { class: 'info' },
        h('tr', {}, h('th', {}, '種類'), h('td', {}, b.name)),
        h('tr', {}, h('th', {}, '住在'), h('td', {}, hab)),
        h('tr', {}, h('th', {}, '移動'), h('td', {}, mv)),
        h('tr', {}, h('th', {}, '生日'), h('td', {}, `${fmtDate(c.arrivedAt)}（來到農場那天）`)),
        h('tr', {}, h('th', {}, '個性'), h('td', {}, c.traits.join('、')))),
      h('div', { class: 'grid4' },
        h('button', { class: 'btn', onclick: () => editCreature(c) }, '✏️ 修改畫像'),
        h('button', { class: 'btn', onclick: () => go('wardrobe', c.id) }, '👗 換裝'),
        c.hidden ? h('button', { class: 'btn', onclick: () => { c.hidden = false; saveC(c); s.close(); render(); toast(`${c.name} 回到農場了`); } }, '🏡 放回農場')
          : h('button', { class: 'btn', onclick: async () => { s.close(); const f = await import('./farm.js'); f.focus(c.id); go('farm'); } }, '🔍 去找牠')),
      h('h4', {}, '小日記'),
      h('ul', { class: 'diary' }, ...c.diary.map(e => h('li', {}, h('span', { class: 'muted small' }, fmtDate(e.t) + ' '), e.text)))));
  }
  function badges() {
    sheet(h('div', {}, h('h3', {}, '成就章'), h('ul', { class: 'badges' }, ...Object.entries(BADGES).map(([k, v]) =>
      h('li', { class: S.meta.badges.includes(k) ? 'got' : '' }, (S.meta.badges.includes(k) ? '🏅 ' : '○ ') + v)))));
  }
  async function album() {
    const grid = h('div', { class: 'album' });
    const s = sheet(h('div', {}, h('h3', {}, '相簿'), S.meta.album.length ? grid : h('p', { class: 'muted' }, '在農場按 📷 就能拍照')));
    for (const id of S.meta.album) {
      const p = await db.get('p:' + id); if (!p) continue;
      grid.append(h('div', { class: 'photo' }, h('i', { class: 'tape t2' }), h('img', { src: p.data, onclick: () => viewPhoto(p) }), h('span', { class: 'muted small' }, fmtDate(p.at))));
    }
    function viewPhoto(p) {
      s.close();
      const v = sheet(h('div', { class: 'center' }, h('img', { src: p.data, class: 'full' }),
        h('div', { class: 'row' }, h('a', { class: 'btn', href: p.data, download: `farm-${p.id}.jpg` }, '下載'),
          h('button', { class: 'btn warn', onclick: () => confirmSheet('刪除這張照片？', '刪除', async () => { S.meta.album = S.meta.album.filter(i => i !== p.id); await db.del('p:' + p.id); saveMeta(); v.close(); album(); }) }, '刪除'))));
    }
  }
  function settings() {
    const file = h('input', { type: 'file', accept: '.json,application/json', class: 'hidden', onchange: async () => {
      const f = file.files[0]; if (!f) return;
      confirmSheet('匯入會取代目前所有資料，確定嗎？', '匯入', async () => {
        try { await importSave(await f.text()); toast('匯入完成'); go('farm'); } catch (e) { toast('匯入失敗：' + e.message); }
      });
    } });
    sheet(h('div', {}, h('h3', {}, '設定'),
      h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: S.meta.sound, onchange: e => { S.meta.sound = e.target.checked; saveMeta(); } }), '音效'),
      h('p', { class: 'muted small' }, '存檔都放在這支手機的瀏覽器裡。換手機或清除瀏覽器資料前，記得先匯出備份。'),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: async () => { const blob = new Blob([await exportSave()], { type: 'application/json' }); const a = h('a', { href: URL.createObjectURL(blob), download: `little-farm-${fmtDate(Date.now()).replaceAll('/', '')}.json` }); a.click(); } }, '匯出存檔'),
        h('button', { class: 'btn', onclick: () => file.click() }, '匯入存檔'), file)));
  }
  render();
  if (focusId) { const c = S.creatures.find(c => c.id === focusId); if (c) detail(c); }
}
