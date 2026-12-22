import { palsOf } from './pals.js';
import { CHANGELOG } from './changelog.js';
import { S, saveC, saveMeta, levelOf, BADGES, BADGE_HINT, STAGES, EXTRA, HIDDEN, award, checkBadges } from './store.js';
import { give, nameOf, iconEl, FX_LABEL, FOODS, RECIPES } from './items.js';
import { MINERALS, TIER_NAME, BOOKS } from './minerals.js';
import { checkBooks } from './rock.js';
import { h, go, sheet, fmtDate, toast, confirmSheet, ib, saveImage, shareImage, dlName, IS_IOS } from './ui.js';
import { el as artEl } from './art.js';
import { BASES, BIOMES, NAMES, MOVES, pick } from './bases.js';
import { thumb } from './acc.js';
import { makeCard } from './card.js';
import { editCreature, releaseCreature } from './flows.js';
import * as db from './db.js';
import { lendTour } from './lendtour.js';
import { exportBackup, importBackup, backupLine, remindPicker, homeHint } from './backup.js';
import { tutorial, askOwner } from './intro.js';
import { GROUPS, BADGE_TOUR, replay } from './coach.js';
import { questHint } from './guide.js';
import { VERSION, IS_BETA } from './version.js';
import { devPanel } from './devtools.js';
import { bOpen } from './unlock.js';
import { soft, applyVol, chime } from './sound.js';
import { statBars } from './farm.js';
import { shareMenu, callBack, sendHome, pasteSheet, statusOf } from './share.js';

let filter = 'all';
const ALL_B = () => [...STAGES.flatMap(st => st.ids), ...EXTRA, ...Object.keys(HIDDEN)];
export function mount(view, focusId) {
  const page = h('div', { class: 'page' }); view.append(page); award('codex');
  function render() {
    const live = S.creatures.filter(c => !c.isDraft);
    const shown = live.filter(c => filter === 'all' || c.habitat === filter);
    page.replaceChildren(
      h('div', { class: 'row between' }, h('h2', {}, '圖鑑'), h('button', { class: 'btn round', onclick: settings }, artEl('gear', 26))),
      h('div', { class: 'stats' }, `朋友 ${live.filter(c => !c.guest).length} 位・★ ${S.meta.stars}・成就章 ${ALL_B().filter(id => S.meta.badges.includes(id)).length}/${ALL_B().length}`),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: badges }, ...ib('medal', '成就章')), h('button', { class: 'btn', onclick: album }, ...ib('camera', '相簿')), S.meta.minerals?.length ? h('button', { class: 'btn', onclick: minerals }, ...ib('quartz', '礦物標本')) : null,
        h('button', { class: 'btn', onclick: () => pasteSheet('', () => render()) }, ...ib('letter', '朋友的代碼'))),
      h('div', { class: 'row scroll' }, h('button', { class: 'chip' + (filter === 'all' ? ' on' : ''), onclick: () => { filter = 'all'; render(); } }, '全部'),
        ...BIOMES.map(b => h('button', { class: 'chip' + (filter === b.id ? ' on' : ''), onclick: () => { filter = b.id; render(); } }, b.name))),
      shown.length ? h('div', { class: 'grid3' }, ...shown.map((c, i) => h('button', { class: 'card pick' + (c.hidden ? ' dim' : ''), onclick: () => detail(c) },
        h('i', { class: 'tape t' + (i % 3 + 1) }), thumb(c, 96), h('b', {}, c.name), h('span', { class: 'muted small' }, c.away ? '借住中' : c.guest ? '客人' : c.hidden ? '在口袋裡' : '♥'.repeat(levelOf(c.affection))))))
        : h('p', { class: 'muted center' }, '這裡還沒有朋友，去畫一隻吧！'));
  }
  function detail(c) {
    soft('diary');
    const b = BASES[c.base] || BASES.blank;
    const name = h('input', { class: 'input', value: c.name, maxlength: 12, onchange: () => { c.name = name.value.trim() || c.name; saveC(c); award('rename'); render(); } });
    const hab = h('select', { class: 'input', disabled: !!c.away, onchange: () => { c.habitat = hab.value; saveC(c); render(); } }, ...BIOMES.filter(x => bOpen(x.id) || x.id === c.habitat).map(x => h('option', { value: x.id, selected: x.id === c.habitat }, x.name)));
    const mv = h('select', { class: 'input', disabled: !!c.away, onchange: () => { c.move = mv.value; saveC(c); } }, ...Object.entries(MOVES).map(([k, v]) => h('option', { value: k, selected: k === c.move }, v)));
    const s = sheet(h('div', { class: 'detail' },
      h('div', { class: 'center' }, thumb(c, 170)),
      h('div', { class: 'row' }, name, h('button', { class: 'btn', onclick: () => { name.value = pick(NAMES); name.onchange(); } }, artEl('dice', 26))),
      statusOf(c) ? h('p', { class: 'center small' }, statusOf(c)) : null,
      h('div', { class: 'center' }, ...statBars(c)),
      h('div', { class: 'hearts center' }, '♥'.repeat(levelOf(c.affection)) + '♡'.repeat(5 - levelOf(c.affection)), h('span', { class: 'muted small' }, ` 親密度 ${c.affection}`)),
      h('table', { class: 'info' },
        h('tr', {}, h('th', {}, '種類'), h('td', {}, b.name)),
        h('tr', {}, h('th', {}, '住在'), h('td', {}, hab)),
        h('tr', {}, h('th', {}, '移動'), h('td', {}, mv)),
        h('tr', {}, h('th', {}, '生日'), h('td', {}, `${fmtDate(c.arrivedAt)}（來到農場那天）`)),
        palsOf(c).length ? h('tr', {}, h('th', {}, '好朋友'), h('td', {}, palsOf(c).map(o => o.name).join('、'))) : null,
        h('tr', {}, h('th', {}, '個性'), h('td', {}, (c.traits || []).join('、')))),
      h('div', { class: 'grid4 two' },
        c.guest || c.away ? null : h('button', { class: 'btn', onclick: () => editCreature(c) }, ...ib('pencil', '修改畫像')),
        c.away ? null : h('button', { class: 'btn', onclick: () => go('wardrobe', c.id) }, ...ib('dress', '換裝')),
        c.away ? h('button', { class: 'btn', onclick: () => { s.close(); pasteSheet('', () => render()); } }, ...ib('letter', '貼回寄碼'))
        : c.hidden ? h('button', { class: 'btn', onclick: () => { c.hidden = false; saveC(c); s.close(); render(); toast(`${c.name} 回到農場了`); } }, ...ib('house', '放回農場'))
          : h('button', { class: 'btn', onclick: async () => { s.close(); const f = await import('./farm.js'); f.focus(c.id); go('farm'); } }, ...ib('magnifier', '去找牠')),
        h('button', { class: 'btn', onclick: () => saveCard(c) }, ...ib('letter', '存成小卡')),
        c.away ? h('button', { class: 'btn', onclick: () => { s.close(); callBack(c, render); } }, ...ib('house', '叫牠回來'))
        : c.guest ? h('button', { class: 'btn', onclick: () => { s.close(); sendHome(c, render); } }, ...ib('house', '送牠回家'))
        : h('button', { class: 'btn', onclick: () => { s.close(); shareMenu(c, render); } }, ...ib('gift', '分享／借住'))),
      c.letters?.length ? h('h4', {}, '你寫給牠的卡片') : null,
      c.letters?.length ? h('div', { class: 'letters' }, ...c.letters.map(l => h('div', { class: 'card letter-card' }, h('i', { class: 'tape t2' }), h('div', { class: 'muted small' }, fmtDate(l.t)), l.text))) : null,
      h('h4', {}, '小日記'),
      h('ul', { class: 'diary' }, ...c.diary.map(e => h('li', {}, h('span', { class: 'muted small' }, fmtDate(e.t) + ' '), e.text))),
      // 5.7 放生：借住中（在朋友家）和來借住的客人不能放生，客人用「送牠回家」
      c.away || c.guest ? null : h('div', { class: 'row end release-row' }, h('button', { class: 'btn small warn', onclick: () => release(c, s) }, '放生')),
      c.away ? h('p', { class: 'muted small release-row' }, `${c.name} 在朋友家，回來之後才能放生。`) : null));
  }
  // 放生前的確認：寫清楚會發生什麼，預設選「留下牠」
  function release(c, ds) {
    const s = sheet(h('div', { class: 'center' }, h('h3', {}, `要放生${c.name}嗎？`), thumb(c, 110),
      h('p', {}, `放生之後，${c.name}會離開你的農場，牠的畫像、日記、卡片和衣服都會一起消失，之後找不回來。`),
      h('p', { class: 'muted small' }, '想留個紀念，可以先「存成小卡」，或到設定匯出備份。'),
      h('div', { class: 'row' },
        h('button', { class: 'btn primary grow', onclick: () => s.close() }, '留下牠'),
        h('button', { class: 'btn warn', onclick: async () => { s.close(); ds.close(); await releaseCreature(c); render(); } }, `放生${c.name}`))));
  }
  async function saveCard(c) {
    const url = await makeCard(c);
    sheet(h('div', { class: 'center' }, h('h3', {}, `${c.name} 的小卡片`), h('img', { src: url, class: 'full cardimg' }),
      IS_IOS ? h('p', { class: 'muted small' }, 'iPhone 也可以長按圖片「加入照片」') : null,
      h('div', { class: 'row' },
        h('button', { class: 'btn primary grow', onclick: () => shareImage(url, dlName(`${S.meta.owner || '我'}的小屋-${c.name || '小動物'}的圖鑑`)) }, '分享'),
        h('button', { class: 'btn grow', onclick: () => saveImage(url, dlName(`${S.meta.owner || '我'}的小屋-${c.name || '小動物'}的圖鑑`)) }, '下載圖片'))));
  }
  // 成就章：五個階段，前一階段全部完成才看得到下一階段；完成一階段可以領獎勵
  function badges() {
    checkBadges(); S.meta.stageGot ||= [];
    const got = id => S.meta.badges.includes(id), body = h('div', {});
    const render = () => { let open = true;
      body.replaceChildren(h('h3', {}, '成就章'), h('p', { class: 'muted small' }, '跟著成就章，一步一步發現農場裡的各種玩法。'), ...STAGES.map((st, i) => {
        const n = st.ids.filter(got).length, done = n === st.ids.length, show = open; open = open && done;
        const prize = [`${st.stars}★`, ...Object.entries(st.items).map(([k, v]) => `${nameOf(k)} ×${v}`)].join('、');
        if (!show) return h('div', { class: 'bstage locked' }, h('b', {}, `第 ${i + 1} 階段　？？？`), h('div', { class: 'muted small' }, '完成上一個階段就會打開'));
        return h('div', { class: 'bstage' + (done ? ' done' : '') }, h('div', { class: 'row', style: 'align-items:center' }, h('b', { class: 'grow' }, `第 ${i + 1} 階段　${st.name}`), h('span', { class: 'muted small' }, `${n} / ${st.ids.length}`)),
          h('ul', { class: 'badges' }, ...st.ids.map(id => h('li', { class: got(id) ? 'got' : 'todo', onclick: got(id) ? null : e => { if (!e.target.closest('.coach-q')) questHint(BADGES[id], BADGE_HINT[id]); } }, got(id) ? artEl('medal', 22) : artEl('lock', 22), h('span', { class: 'grow' }, ' ' + BADGES[id], got(id) ? null : h('small', { class: 'muted hint' }, BADGE_HINT[id])),
            BADGE_TOUR[id] != null ? h('button', { class: 'coach-q', title: '看教學', onclick: () => replay(BADGE_TOUR[id]) }, '?') : null))),
          S.meta.stageGot.includes(i) ? h('div', { class: 'muted small center' }, `已領取：${prize}`)
            : h('button', { class: 'btn wide' + (done ? ' primary' : ''), disabled: !done, onclick: () => { S.meta.stars += st.stars; for (const [k, v] of Object.entries(st.items)) give(k, v); S.meta.stageGot.push(i); saveMeta(); toast(`領到了 ${prize}！`); render(); } }, done ? `領取階段獎勵：${prize}` : `階段獎勵：${prize}`));
      }), h('div', { class: 'bstage extra-ach' }, h('div', { class: 'row', style: 'align-items:center' }, h('b', { class: 'grow' }, '額外的成就章'), h('span', { class: 'muted small' }, `${EXTRA.filter(got).length} / ${EXTRA.length}`)),
        h('div', { class: 'muted small' }, '不算在階段裡，什麼時候拿到都可以。'),
        h('ul', { class: 'badges' }, ...EXTRA.map(id => h('li', { class: got(id) ? 'got' : 'todo', onclick: got(id) ? null : () => questHint(BADGES[id], BADGE_HINT[id]) }, got(id) ? artEl('medal', 22) : artEl('lock', 22), h('span', { class: 'grow' }, ' ' + BADGES[id], got(id) ? null : h('small', { class: 'muted hint' }, BADGE_HINT[id])))))),
      h('div', { class: 'bstage hidden-ach' }, h('b', {}, '隱藏成就'), h('div', { class: 'muted small' }, '藏在農場各處的小秘密，找到了才會知道是什麼。'),
        h('ul', { class: 'badges' }, ...Object.entries(HIDDEN).map(([id, hd]) => got(id)
          ? h('li', { class: 'got' }, artEl('medal', 22), h('span', { class: 'grow' }, ' ' + hd.name, h('small', { class: 'muted hint' }, hd.note)))
          : h('li', {}, artEl('lock', 22), h('span', { class: 'grow' }, ' ？？？')))))); };
    render(); sheet(body);
  }
  // 礦物標本冊：敲石頭找到的礦物，沒找到的是灰色剪影
  function minerals() {
    checkBooks(); const got = S.meta.minerals || [];
    const info = m => { const fx = FOODS[m.id]?.fx, r = RECIPES.find(q => q.mineral === m.id);
      sheet(h('div', { class: 'center' }, iconEl(m.id, 72), h('h3', {}, m.n), h('p', { class: 'muted small' }, TIER_NAME[m.t]), h('p', {}, m.d),
        h('p', { class: 'muted small' }, [m.p ? `雜貨攤收購 ${m.p}★` : null, FX_LABEL[fx] ? `拿給動物看：${FX_LABEL[fx]}` : null, m.wear ? '可以到衣櫃戴上' : null, r ? `可以合成${nameOf(r.out)}` : null].filter(Boolean).join('　'))));
    };
    sheet(h('div', {}, h('h3', {}, `礦物標本冊　${got.length} / ${MINERALS.length}`),
      h('p', { class: 'muted small' }, '清清河川和暖沙石園的石頭敲開來找。沙石園的石頭藏著化石和台灣才有的礦物。'),
      h('div', { class: 'grid3' }, ...MINERALS.map(m => { const ok = got.includes(m.id), ic = iconEl(m.id, 56); if (!ok) ic.style.filter = 'brightness(0) opacity(.18)';
        return h('button', { class: 'card pick', onclick: ok ? () => info(m) : () => toast(m.t === 'rare' || m.t === 'tw' ? '還沒找到…暖沙石園的石頭裡比較有機會' : '還沒找到…多敲幾顆石頭看看') }, ic, h('b', { class: 'small' }, ok ? m.n : '？？？'), h('span', { class: 'muted small' }, TIER_NAME[m.t])); })),
      h('h3', {}, '書架'), h('p', { class: 'muted small' }, '礦物集得越多，教授們會送你書。'),
      h('div', { class: 'grid3' }, ...BOOKS.map(b => { const ok = (S.meta.books || []).includes(b.id), ic = iconEl(b.id, 56); if (!ok) ic.style.filter = 'brightness(0) opacity(.18)';
        return h('button', { class: 'card pick', onclick: ok ? () => sheet(h('div', { class: 'center' }, iconEl(b.id, 72), h('h3', {}, b.n), h('p', {}, b.d), FX_LABEL[b.fx] ? h('p', { class: 'muted small' }, `拿給動物看：${FX_LABEL[b.fx]}`) : null)) : () => toast(`集到 ${b.at} 種礦物就會收到`) },
          ic, h('b', { class: 'small' }, ok ? b.n : '？？？'), h('span', { class: 'muted small' }, ok ? '已收到' : `集到 ${b.at} 種`)); }))));
  }
  // 相簿：拍貼機一本，其他照片按月份分本；點進去一頁 4 張，可以左右翻頁
  async function album() {
    soft('album');
    const all = []; for (const id of S.meta.album) { const p = await db.get('p:' + id); if (p) all.push(p); }
    const books = [], booth = all.filter(p => p.biome === '拍貼機');
    if (booth.length) books.push({ title: '拍貼機', list: booth });
    for (const p of all.filter(p => p.biome !== '拍貼機')) { const d = new Date(p.at), t = `${d.getFullYear()} 年 ${d.getMonth() + 1} 月`; let b = books.find(b => b.title === t); if (!b) books.push(b = { title: t, list: [] }); b.list.push(p); }
    const s = sheet(h('div', {}, h('h3', {}, '相簿'), books.length ? h('div', { class: 'books' }, ...books.map(b => h('button', { class: 'book', onclick: () => { s.close(); openBook(b, 0); } },
      h('i', { class: 'tape t2' }), h('img', { src: b.list[0].data }), h('b', {}, b.title), h('span', { class: 'muted small' }, `${b.list.length} 張`)))) : h('p', { class: 'muted' }, '在農場按右上角的相機就能拍照')));
  }
  function openBook(b, pg) {
    const N = 4, pages = Math.max(1, Math.ceil(b.list.length / N)), page = h('div', { class: 'album' }), lbl = h('span', { class: 'muted small' });
    const show = (k, dir = 0) => { pg = Math.max(0, Math.min(pages - 1, k)); lbl.textContent = `${pg + 1} / ${pages}`; prev.disabled = pg === 0; next.disabled = pg === pages - 1;
      page.replaceChildren(...b.list.slice(pg * N, pg * N + N).map((p, j) => h('div', { class: 'photo' }, h('i', { class: 'tape t2' }), h('img', { src: p.data, onclick: () => { v.close(); viewPhoto(b, pg * N + j); } }), h('span', { class: 'muted small' }, fmtDate(p.at)))));
      if (dir) { page.classList.remove('flip-l', 'flip-r'); void page.offsetWidth; page.classList.add(dir > 0 ? 'flip-l' : 'flip-r'); } };
    const prev = h('button', { class: 'btn small', onclick: () => show(pg - 1, -1) }, '‹ 上一頁'), next = h('button', { class: 'btn small', onclick: () => show(pg + 1, 1) }, '下一頁 ›');
    let sx = null; page.addEventListener('pointerdown', e => { sx = e.clientX; }); page.addEventListener('pointerup', e => { if (sx != null && Math.abs(e.clientX - sx) > 50) show(pg + (e.clientX < sx ? 1 : -1), e.clientX < sx ? 1 : -1); sx = null; });
    const v = sheet(h('div', {}, h('div', { class: 'row' }, h('button', { class: 'btn small', onclick: () => { v.close(); album(); } }, '‹ 相簿'), h('h3', { class: 'grow', style: 'margin:0' }, b.title)),
      page, h('div', { class: 'row', style: 'justify-content:space-between;align-items:center' }, prev, lbl, next)));
    show(pg);
  }
  function viewPhoto(b, i) {
    const p = b.list[i];
    const v = sheet(h('div', { class: 'center' }, h('img', { src: p.data, class: 'full', style: 'max-height:62vh;object-fit:contain' }),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => { v.close(); openBook(b, Math.floor(i / 4)); } }, '‹ 回到這頁'),
        h('button', { class: 'btn', onclick: () => saveImage(p.data, dlName(`${S.meta.owner || '我'}的小屋-${p.biome || '農場'}`, p.at)) }, '下載'),
        h('button', { class: 'btn warn', onclick: () => confirmSheet('刪除這張照片？', '刪除', async () => { S.meta.album = S.meta.album.filter(x => x !== p.id); await db.del('p:' + p.id); saveMeta(); v.close(); b.list.splice(i, 1); b.list.length ? openBook(b, Math.min(Math.floor(i / 4), Math.ceil(b.list.length / 4) - 1)) : album(); }) }, '刪除'))));
  }
  function settings() {
    const file = h('input', { type: 'file', accept: '.zip,.json,application/zip,application/json', class: 'hidden', onchange: () => { const f = file.files[0]; file.value = ''; if (f) importBackup(f); } });
    let line = backupLine();
    // 5.4.1：分成音量、改名、備份三塊；重看教學、改版紀錄和版本號放在最下面一列，離備份按鈕遠一點免得誤按
    const tutSheet = () => { s.close(); award('ginkgo'); const t = sheet(h('div', {}, h('h3', {}, '重看教學'), h('div', { class: 'list' }, h('button', { class: 'btn wide', onclick: () => { t.close(); tutorial(); } }, '新手介紹'), ...GROUPS.map(([n], gi) => h('button', { class: 'btn wide', onclick: () => replay(gi) }, n)), h('button', { class: 'btn wide', onclick: () => { t.close(); lendTour(); } }, '分享與借住'), h('button', { class: 'btn wide', onclick: () => { t.close(); import('./upload.js').then(m => m.uploadTour()).catch(() => toast('需要連上網路才能打開')); } }, '上傳畫稿')))); };
    const logSheet = () => { award('history'); sheet(h('div', {}, h('h3', {}, '改版紀錄'), h('div', { class: 'list' }, ...CHANGELOG.map(([v, t]) => h('div', { class: 'cl-row' }, h('b', {}, v), h('span', { class: 'small' }, t)))))); };
    const s = sheet(h('div', { class: 'settings' }, h('h3', {}, '設定'),
      h('h4', { class: 'set-h' }, '音量'),
      h('div', { class: 'row wrap sound-row' },
        h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: S.meta.sound !== false, onchange: e => { S.meta.sound = e.target.checked; saveMeta(); applyVol(); chime(); } }), '聲音'),
        h('label', { class: 'row' }, h('input', { type: 'checkbox', checked: S.meta.amb !== false, onchange: e => { S.meta.amb = e.target.checked; saveMeta(); applyVol(); } }), '環境音')),
      h('label', { class: 'row vol-row' }, h('span', { class: 'small' }, '音量'), h('input', { type: 'range', class: 'grow', min: 0, max: 100, value: Math.round((S.meta.vol ?? .8) * 100), oninput: e => { S.meta.vol = e.target.value / 100; applyVol(); }, onchange: () => { saveMeta(); chime(); } })),
      h('h4', { class: 'set-h' }, '改名'),
      h('div', { class: 'row wrap' }, h('button', { class: 'btn', onclick: () => { s.close(); askOwner(null, true); } }, `主人：${S.meta.owner}`), h('button', { class: 'btn', onclick: () => { s.close(); const pk = sheet(h('div', {}, h('h3', {}, '幫生態區改名'), h('div', { class: 'list' }, ...BIOMES.map((b, i) => h('button', { class: 'btn wide', onclick: async () => { pk.close(); (await import('./farm.js')).renameBiome(i, () => render()); } }, b.name === b.def ? b.name : `${b.name}（原本：${b.def}）`))))); } }, '生態區名稱')),
      h('h4', { class: 'set-h' }, '備份'),
      h('p', { class: 'muted small' }, '存檔放在這支手機的瀏覽器裡。換手機或清除瀏覽器資料前，先匯出 zip（含所有畫作、物品和照片），之後再匯入就能接著玩。'),
      homeHint(),
      line, remindPicker(),
      h('div', { class: 'row wrap' },
        h('button', { class: 'btn primary', onclick: async () => { await exportBackup(); const n = backupLine(); line.replaceWith(n); line = n; } }, '匯出 zip'),
        h('button', { class: 'btn', onclick: () => file.click() }, '匯入存檔'), file),
      IS_BETA ? h('button', { class: 'btn wide set-dev', onclick: () => { s.close(); devPanel(); } }, '開發者工具（測試版限定）') : null,
      h('div', { class: 'set-foot' },
        h('button', { class: 'linkbtn', onclick: tutSheet }, '重看教學'),
        h('button', { class: 'linkbtn', onclick: logSheet }, '改版紀錄'),
        h('span', { class: 'muted small grow', style: 'text-align:right' }, `版本 ${VERSION}${IS_BETA ? '（測試版）' : ''}`))));
  }
  render();
  if (focusId) { const c = S.creatures.find(c => c.id === focusId); if (c) detail(c); }
}
