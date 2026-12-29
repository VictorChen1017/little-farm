// 開發者工具（只在測試版 /beta/ 出現）＋ 大版本更新說明卡
import { S, saveMeta, saveC } from './store.js';
import { h, sheet, toast, confirmSheet, go } from './ui.js';
import { FOODS, MATS, RECIPES, FILMS, give } from './items.js';
import { ACC_ORDER } from './acc.js';
import { el } from './art.js';
import * as db from './db.js';
import { VERSION, WHATS_NEW, cmpVer, minorOf } from './version.js';
import { lootReport } from './loot.js';
import { nameOf, iconEl } from './items.js';

export function devPanel() {
  const act = (label, fn, msg) => h('button', { class: 'btn', onclick: async () => { await fn(); saveMeta(); toast(msg || `完成：${label}`); } }, label);
  sheet(h('div', {}, h('h3', {}, '開發者工具'),
    h('p', { class: 'muted small' }, '只會出現在測試版，存檔和正式版分開，可以放心亂按。'),
    h('h4', {}, '解鎖'),
    h('div', { class: 'row wrap' },
      act('全部動物底稿', () => { S.meta.unlocks = 99; S.meta.devAll = 1; }),
      act('全部生態區', () => { S.meta.devAll = 1; }),
      act('生態區照動物數量重算', () => { S.meta.devAll = 0; delete S.meta.bopen; }),
      act('全部合成圖紙', () => { S.meta.bps = RECIPES.filter(r => r.bp).map(r => r.out); }),
      act('全部飾品', () => { S.meta.owned = [...ACC_ORDER]; }),
      act('每種道具＋5', () => { for (const k of Object.keys(FOODS)) if (k !== 'thesis' && k !== 'yearbook') give(k, 5); /* 碩論和紀念冊留給合成測試 */ }),
      act('每種材料＋10', () => { for (const k of Object.keys(MATS)) give(k, 10); }),
      act('小星星＋100', () => { S.meta.stars += 100; }),
      act('拍貼機＋每種相紙 3 張', () => { S.meta.booth = 1; for (const k of FILMS) give(k, 3); }),
      act('全部動物親密度＋30', () => { for (const c of S.creatures) { c.affection = (c.affection || 0) + 30; saveC(c); } })),
    h('h4', {}, '時間相關'),
    h('div', { class: 'row wrap' },
      act('採集點全部長好', () => { S.meta.picks = {}; }),
      act('草叢立刻有動靜', () => { S.meta.hunt = { slot: -1, done: [] }; }),
      act('湖邊立刻有魚', () => { S.meta.fish = null; }),
      act('河邊立刻可淘金', () => { S.meta.gold = null; }),
      act('立刻可敲石頭', () => { S.meta.rock = {}; }),
      act('立刻可抓螢火蟲（白天也行）', () => { S.meta.firefly = null; S.meta.devNight = 1; }),
      act('雜貨攤重新進貨', () => { delete S.meta.shop; }),
      // 6.5.1 假裝現在是晚上（農場的夜色、路燈、節日的燈；存在這支手機）
      h('button', { class: 'btn', onclick: () => { const K = 'little-farm-beta:fake-night', on = !localStorage.getItem(K); if (on) localStorage.setItem(K, '1'); else localStorage.removeItem(K); toast(on ? '假裝現在是晚上 10 點' : '照真實時間'); } }, '假裝現在是晚上（開／關）'),
      // 6.5 季節和節日多了，改成一張選單直接選
      h('button', { class: 'btn', onclick: async () => { const se = await import('./season.js'), cur = localStorage.getItem(se.FAKE_SEASON);
        const name = k => k ? (se.SEASON_NAME[k] || se.FEST_NAME[k]) : '照真實日期';
        const s = sheet(h('div', {}, h('h3', {}, '假裝現在是…'), h('div', { class: 'row wrap' }, ...se.FAKE_LIST.map(k => h('button', { class: 'chip' + ((cur || null) === k ? ' on' : ''), onclick: () => {
          if (k) localStorage.setItem(se.FAKE_SEASON, k); else localStorage.removeItem(se.FAKE_SEASON); delete S.meta.seasonTip; saveMeta(); s.close();
          toast(`假裝現在是：${k ? se.seasonLabel() : '照真實日期（' + se.seasonLabel() + '）'}。重新整理（或在農場等一分鐘）就會換景色、跳換季說明卡`); } }, name(k)))))); } }, '假裝現在是某季（選）'),
      act('動物今天的禮物和好感上限重置', () => Promise.all(S.creatures.map(c => { c.daily = null; return saveC(c); })))),
    h('h4', {}, '其他'),
    h('div', { class: 'row wrap' },
      h('button', { class: 'btn', onclick: lootSheet }, '掉落機率表'),
      h('button', { class: 'btn', onclick: () => whatsNew(true) }, '預覽更新說明卡'),
      h('button', { class: 'btn', onclick: async () => { closeSheets(); go('farm'); (await import('./special.js')).showSpecial(true); } }, '預覽生日彩蛋'),
      h('button', { class: 'btn', onclick: async () => { const sp = await import('./special.js'), on = !sp.fakeBday(); if (on) localStorage.setItem(sp.FAKE_KEY, '1'); else localStorage.removeItem(sp.FAKE_KEY); delete S.meta.spSeen; saveMeta(); toast(on ? '假裝今天是生日：是。重新整理就會播生日開場' : '假裝今天是生日：關掉了'); } }, '假裝今天是生日（切換）'),
      h('button', { class: 'btn', onclick: () => confirmSheet('清空測試版存檔，假裝今天是生日，從新玩家開始走一次？', '開始', async () => { localStorage.setItem((await import('./special.js')).FAKE_KEY, '1'); await db.replaceAll([]); location.reload(); }) }, '從新玩家走一次生日流程'),
      h('button', { class: 'btn', onclick: () => { S.meta.vip = S.meta.vip ? 0 : 1; delete S.meta.spSeen; saveMeta(); toast(S.meta.vip ? '這台裝置設為壽星（日期到了才會出現）' : '已取消壽星設定'); } }, '切換壽星裝置'),
      h('button', { class: 'btn warn', onclick: () => confirmSheet('清空測試版的全部存檔？', '清空', async () => { await db.replaceAll([]); location.reload(); }) }, '清空存檔'))));
}

const closeSheets = () => document.querySelectorAll('.sheet-back').forEach(e => e.remove());
function lootSheet() {
  sheet(h('div', {}, h('h3', {}, '掉落機率表'), h('p', { class: 'muted small' }, '數值在 js/loot.js 調整。每個 pool 各抽一次。'),
    ...lootReport().map(t => h('div', { class: 'card' }, h('b', {}, t.name), ...t.pools.map((p, i) => h('div', {}, t.pools.length > 1 ? h('div', { class: 'muted small' }, `第 ${i + 1} 份`) : null,
      h('table', { class: 'loot' }, ...p.sort((a, b) => b.pct - a.pct).map(e => h('tr', {}, h('td', {}, e.id === '合成圖紙' ? el('scroll', 18) : iconEl(e.id, 18)), h('td', {}, e.id === '合成圖紙' ? e.id : nameOf(e.id)), h('td', {}, `${e.pct.toFixed(1)}%`), h('td', { class: 'muted' }, e.n[0] === e.n[1] ? `×${e.n[0]}` : `×${e.n[0]}–${e.n[1]}`))))))))));
}
const SAMPLE = { title: '示範：這次更新了什麼', items: [{ art: 'sprout', text: '這裡放新功能的說明，一行一項。' }, { art: 'star', text: '大版本合進正式版時，在 js/version.js 的 WHATS_NEW 填內容。' }] };
export function whatsNew(preview) {
  // WHATS_NEW 有這個次版號的卡（例如 '4.2'）就用它，沒有就用主版號的 'N.0'
  const minor = minorOf(VERSION), key = WHATS_NEW[minor] ? minor : `${parseInt(VERSION)}.0`;
  let note = preview ? SAMPLE : WHATS_NEW[key];
  // 5.1：一次跳過好幾版（例如 4.2 直接更新到 5.1），把中間沒看過的卡合在一起，新的在前面，最多 8 項
  if (!preview && note && S.meta.seenVer != null) { const skipped = Object.keys(WHATS_NEW).filter(k => k !== key && cmpVer(k, S.meta.seenVer) > 0 && cmpVer(k, key) < 0).sort((a, b) => cmpVer(b, a));
    if (skipped.length) note = { ...note, items: [...note.items, ...skipped.flatMap(k => WHATS_NEW[k].items)].slice(0, 8) }; }
  if (!preview) {
    // 新玩家在新手教學結束時就會記下 seenVer；這裡是 null 代表 1.0 時代的舊存檔，要看更新說明（舊的 seenMajor 在 store.js 載入時轉過來）
    if (S.meta.seenVer != null && cmpVer(S.meta.seenVer, key) >= 0) return;
    S.meta.seenVer = key; saveMeta();
    if (!note) return;
  }
  const s = sheet(h('div', {}, h('h3', { class: 'center' }, note.title || `版本 ${key} 更新了什麼`),
    note.img ? h('img', { src: note.img, class: 'full' }) : null,
    h('div', { class: 'list' }, ...(note.items || []).map(it => h('div', { class: 'card row' }, it.art ? el(it.art, 32) : null, h('div', { class: 'grow' }, it.text)))),
    h('button', { class: 'btn primary wide', onclick: () => { s.close(); go('farm'); } }, '開始玩')));
  return true; // 有跳卡：同一次打開就不再跳備份提醒
}
