import { S, uid, saveC, saveD, saveMeta, diary, checkBadges, deleteCreature, deleteDrawing, award } from './store.js';
import { h, go, sheet, toast } from './ui.js';
import { flutePhrase, fanfare } from './sound.js';
import { BASES, BIOMES, MOVES, TRAITS, NAMES, pick, BASE_ORDER } from './bases.js';
import { thumb } from './acc.js';
import { openList, syncBiomes, bOpen } from './unlock.js';
import { el as artEl } from './art.js';

// ops：6.0 上傳畫稿轉好的線條（自由創作、全部在身體圖層）；extra 會原樣交給編輯器（batch：這幾筆算一步、tip：進去時的提示），
// extra.ref：上傳的原圖（512 見方的 JPEG），存在畫稿 d.ref 當描圖底圖（存檔只加欄位）
export async function newCreature(base, ops, extra) {
  const b = BASES[base], { ref, ...ed } = extra || {};
  const d = { id: uid(), kind: 'creature', base, ops: ops || [], history: [], rev: 1, ...(ref ? { ref } : {}) };
  const t1 = pick(TRAITS); let t2 = pick(TRAITS); while (t2 === t1) t2 = pick(TRAITS);
  const c = { id: uid(), drawingId: d.id, base, isDraft: true, name: '', habitat: b.habitat, move: b.move, diet: b.diet || 'omni', traits: [t1, t2],
    affection: 0, full: 70, fullAt: Date.now(), letters: [], createdAt: Date.now(), arrivedAt: 0, outfits: [[], [], []], outfit: 0, diary: [], daily: null, hidden: false };
  S.drawings.set(d.id, d); S.creatures.push(c);
  await saveD(d); await saveC(c);
  editCreature(c, undefined, ed);
}

export function editCreature(c, backTo, extra) {
  const back = () => backTo ? go(...backTo) : go(c.isDraft ? 'draw' : 'codex', c.isDraft ? undefined : c.id);
  go('editor', {
    drawingId: c.drawingId,
    title: c.isDraft ? `畫一隻${(BASES[c.base] || BASES.blank).name}` : `修改 ${c.name}`,
    back,
    // 全新（還沒放進農場）而且一筆都沒畫 → 當作取消，不留下空白動物；已經存在的動物絕不在這裡刪除
    done: async () => {
      if (c.isDraft && !(S.drawings.get(c.drawingId)?.ops.length)) { await deleteCreature(c); toast('沒有畫任何東西，已取消'); return go('draw'); }
      c.isDraft ? nameSheet(c) : back();
    },
    // 5.7：修改畫像裡只有還沒畫好的底稿可以刪除；已經住進農場的動物要到圖鑑的卡片「放生」
    ...(c.isDraft ? { delLabel: '刪除這張底稿', delAsk: `要刪除這張還沒畫完的${(BASES[c.base] || BASES.blank).name}底稿嗎？畫好的線條會全部清掉，找不回來。`,
      del: async () => { await deleteCreature(c); toast('底稿刪掉了'); go('draw'); } } : {}),
    // 6.0.4：底稿／原圖只有還沒畫好的時候預設打開，修改已經住進農場的動物時預設收起來（點一下還是能打開）
    guideOff: !c.isDraft,
    ...(extra || {}),
  });
}

// 5.7 放生：已經住進農場的動物離開農場（畫像、日記、卡片、衣服一起消失）。解開隱藏成就「領養代替購買」
export async function releaseCreature(c) {
  await deleteCreature(c); toast(`${c.name || '牠'} 回到大自然了`); award('adopt');
}

export function nameSheet(c) {
  go('draw');
  const name = h('input', { class: 'input', maxlength: 12, placeholder: '幫牠取個名字', value: c.name || '' });
  const isBlank = c.base === 'blank';
  const hab = h('select', { class: 'input' }, ...BIOMES.filter(b => bOpen(b.id) || b.id === c.habitat).map(b => h('option', { value: b.id, selected: b.id === c.habitat }, b.name)));
  const mv = h('select', { class: 'input' }, ...Object.entries(MOVES).map(([k, v]) => h('option', { value: k, selected: k === c.move }, v)));
  const s = sheet(h('div', { class: 'namebox' },
    thumb(c, 140),
    h('h3', {}, '新朋友誕生了！'),
    h('div', { class: 'row' }, name, h('button', { class: 'btn', onclick: () => { name.value = pick(NAMES); } }, artEl('dice', 26))),
    h('label', {}, '住在', hab),
    isBlank ? h('label', {}, '移動方式', mv) : null,
    h('p', { class: 'muted' }, `個性：${(c.traits || []).join('、')}`),
    h('button', { class: 'btn primary wide', onclick: async () => {
      c.name = name.value.trim() || pick(NAMES);
      c.habitat = hab.value; if (isBlank) c.move = mv.value;
      c.isDraft = false; c.arrivedAt = Date.now();
      diary(c, `來到了${BIOMES.find(b => b.id === c.habitat).name}`);
      await saveC(c); s.close(); checkBadges(); flutePhrase('new'); if (c.base === 'blank') award('free'); if (S.drawings.get(c.drawingId)?.ref) award('upload');
      if (c.base !== 'blank') {
        const before = new Set(openList()); S.meta.unlocks = (S.meta.unlocks || 0) + 1; saveMeta();
        const nb = openList().filter(id => !before.has(id) && id !== c.base);
        if (nb.length) setTimeout(() => toast(`解鎖新底稿：${nb.map(id => BASES[id].name).join('、')}！`), 900);
        if (nb.includes('salmon')) award('salmon');
      }
      const nbm = syncBiomes(); checkBadges(); if (nbm.length) { setTimeout(() => { toast(`新地圖打開了：${nbm.map(b => b.name).join('、')}！`); fanfare('map'); }, 1600); }
      const farm = await import('./farm.js'); farm.focus(c.id); go('farm');
    } }, '放進農場')));
  name.focus();
}

export async function newAcc(cid) {
  const d = { id: uid(), kind: 'acc', base: 'blank', ops: [], history: [], rev: 1, createdAt: Date.now() };
  S.drawings.set(d.id, d); await saveD(d);
  editAcc(d.id, cid, true);
}
export function editAcc(id, cid, fresh) {
  go('editor', {
    drawingId: id, title: fresh ? '畫一個飾品' : '修改飾品',
    back: () => go('wardrobe', cid),
    done: () => { award('acc'); go('wardrobe', cid); },
    del: async () => {
      for (const c of S.creatures) { let ch = false; for (const o of c.outfits) for (let i = o.length - 1; i >= 0; i--) if (o[i].a === 'd:' + id) { o.splice(i, 1); ch = true; } if (ch) saveC(c); }
      await deleteDrawing(id); go('wardrobe', cid);
    },
  });
}
