// 備份：匯出／匯入 zip、設定裡的「上次備份」、好一陣子沒備份時輕輕提醒一次
// 存檔只多三個欄位：S.meta.backupAt（上次匯出 zip 的時間）、S.meta.backupNagAt（上次提醒的時間）、S.meta.backupDays（隔幾天提醒；沒選過就照裝置的建議天數，5.5 起）
import { S, saveMeta, award, exportSave, checkSave, importSave, mine, SAVE_FORMAT } from './store.js';
import { h, go, sheet, fmtDate, confirmSheet, toast, IS_IOS, IS_STANDALONE } from './ui.js';
import { VERSION } from './version.js';
import * as db from './db.js';
import { zip, unzip } from './zip.js';

const DAY = 864e5;
// 提醒間隔的建議天數（5.5，玩家沒自己選過才用）：
//   iPhone 用 Safari 直接玩：5 天（Safari 約 7 天沒打開這個網站就可能清掉存檔，要提早）
//   加到主畫面的 iPhone、Android：一個月（不會照天數清，主要防換手機、誤清資料）
//   其他（電腦、認不出來的）：一週
export const REMIND_DEF = 7;
const IS_ANDROID = /Android/i.test(navigator.userAgent || '');
export const remindDef = () => IS_IOS ? (IS_STANDALONE() ? 30 : 5) : IS_ANDROID ? 30 : REMIND_DEF;
const valid = d => Number.isInteger(d) && d >= 1 && d <= 365;
const remindDays = () => { const d = +S.meta.backupDays; return S.meta.backupDays != null && valid(d) ? d : remindDef(); };
const dayText = d => d === 7 ? '一週' : d === 30 ? '一個月' : `${d} 天`;
const MIN_PETS = 3;            // 自己畫的動物有幾隻以上才提醒（剛開始玩不用）

// 做出備份 zip：存檔裡的「上次備份」先填這次的時間（zip 帶著它，匯入後看得到），但手機裡的要等真的存下才記
async function buildZip(at) {
  const o = JSON.parse(await exportSave()), m = o.rows.find(([k]) => k === 'meta'); if (m) m[1] = { ...m[1], backupAt: at };
  const enc = new TextEncoder(), files = [{ name: 'save.json', data: enc.encode(JSON.stringify(o)) }];
  for (const id of S.meta.album) { const p = await db.get('p:' + id); if (p) files.push({ name: `photos/${fmtDate(p.at).replaceAll('/', '-')}-${id}.${p.data.startsWith('data:image/gif') ? 'gif' : 'jpg'}`, data: Uint8Array.from(atob(p.data.split(',')[1]), ch => ch.charCodeAt(0)) }); }
  files.push({ name: '讀我.txt', data: enc.encode(`這是小農場的存檔（遊戲 ${VERSION} 版匯出，存檔格式 ${SAVE_FORMAT}）。\n在遊戲裡「圖鑑 → 齒輪設定 → 匯入存檔」選這個 zip 就能接著玩。\nphotos 資料夾是你在農場拍的照片。\n`) });
  return zip(files);
}
async function markBackup(at) { S.meta.backupAt = at; await saveMeta(); award('save'); }
function download(blob, name) {
  const a = h('a', { href: URL.createObjectURL(blob), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60e3);
}
// 匯出 zip。iPhone 這類能分享檔案的手機：zip 做好後再按一次「存下備份」叫出分享選單（儲存到檔案、傳給自己），
// 真的存下才記成已備份，按取消不算（5.5）。其他瀏覽器直接下載，看不到有沒有存下，照舊記成已備份。回傳有沒有存下
export async function exportBackup() {
  const at = Date.now(), name = `little-farm-${fmtDate(at).replaceAll('/', '')}.zip`, blob = await buildZip(at);
  let file = null; try { file = new File([blob], name, { type: 'application/zip' }); } catch { }
  if (!file || !navigator.canShare?.({ files: [file] })) { download(blob, name); await markBackup(at); return true; }
  return new Promise(res => {
    let done = false;
    const finish = async ok => { if (done) return; done = true; s.close(); if (ok) await markBackup(at); else toast('這次沒有存下備份'); res(ok); };
    const save = () => navigator.share({ files: [file] }).then(() => finish(true), e => { if (e?.name === 'AbortError') return; // 在分享選單按取消：卡片留著，可以再按一次
      download(blob, name); finish(true); });
    const s = sheet(h('div', {}, h('h3', { class: 'center' }, '備份檔做好了'),
      h('p', {}, '按「存下備份」，選「儲存到檔案」或傳給自己，把 zip 收好。'),
      h('div', { class: 'row' }, h('button', { class: 'btn', onclick: () => finish(false) }, '先不要'),
        h('button', { class: 'btn primary grow', onclick: save }, '存下備份'))), { onClose: () => finish(false) });
  });
}

// 5.5 iPhone 用 Safari 玩（沒加到主畫面）時，Safari 可能在一陣子沒打開後清掉網站資料；提醒加到主畫面。從主畫面打開的不顯示
export const homeHint = (short = false) => !IS_IOS || IS_STANDALONE() ? null : short ? h('p', { class: 'small home-hint' }, 'iPhone 小提醒：加到主畫面，存檔比較不會被 Safari 清掉，搬存檔的步驟在設定的「備份」裡。') : h('div', { class: 'small home-hint' },
  h('p', {}, 'iPhone 小提醒：用 Safari 玩的話，一陣子沒打開，存檔可能會被 Safari 清掉。加到主畫面會比較安全，但主畫面和 Safari 的存檔是分開的，要這樣搬過去：'),
  h('ol', {}, h('li', {}, '先在 Safari 這裡匯出 zip。'), h('li', {}, '按 Safari 的分享鈕，選「加入主畫面」。'), h('li', {}, '從主畫面打開小農場，到「圖鑑 → 齒輪設定 → 匯入存檔」選剛剛的 zip。')),
  h('p', {}, '刪掉主畫面的小農場圖示，會連它的存檔一起刪掉，刪之前記得先匯出。'));

const daysSince = t => Math.floor((Date.now() - t) / DAY);
// 設定裡「備份」下面那一行
export function backupLine() {
  const t = S.meta.backupAt;
  if (!t) return h('p', { class: 'small backup-ago' }, '還沒有備份過。');
  const d = daysSince(t), old = d >= remindDays();
  return h('p', { class: 'small backup-ago' + (old ? ' old' : '') }, d < 1 ? '上次備份：今天' : `上次備份：${d} 天前（${fmtDate(t)}）${old ? '，可以再匯出一份新的' : ''}`);
}

// 打開遊戲時看一下：自己的動物夠多、上次備份（或開始玩、上次提醒）超過設定的天數，就跳一張小卡，之後同樣天數內不會再跳
export function backupNudge() {
  const pets = S.creatures.filter(mine).length;
  if (pets < MIN_PETS) return false;
  const since = Math.max(S.meta.backupAt || 0, S.meta.backupNagAt || 0, S.meta.firstAt || 0);
  if (!since) { S.meta.backupNagAt = Date.now(); saveMeta(); return false; } // 很舊的存檔沒有開始時間：從現在開始算
  if (Date.now() - since < remindDays() * DAY) return false;
  S.meta.backupNagAt = Date.now(); saveMeta();
  const s = sheet(h('div', {}, h('h3', { class: 'center' }, '要不要備份一下？'),
    h('p', {}, S.meta.backupAt ? `上次備份是 ${daysSince(S.meta.backupAt)} 天前。` : '你還沒有備份過。',
      `你的 ${pets} 隻動物、畫作和照片都只存在這支手機的瀏覽器裡，匯出一份 zip 收好，換手機或清除瀏覽器資料也不怕。`),
    homeHint(true),
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: () => s.close() }, '下次再說'),
      h('button', { class: 'btn primary grow', onclick: () => { s.close(); exportBackup(); } }, '匯出 zip'))));
  return true;
}

// 設定裡選「多久提醒一次」：建議（照裝置，沒選過的人用這個）、一週、一個月、自訂（1～365 天）
export function remindPicker() {
  const set = S.meta.backupDays != null && valid(+S.meta.backupDays), cur = remindDays(), def = remindDef();
  const mode = !set ? 'auto' : cur === 7 ? '7' : cur === 30 ? '30' : 'custom';
  const num = h('input', { type: 'number', min: 1, max: 365, inputmode: 'numeric', value: cur, class: 'backup-days',
    onchange: e => { const d = Math.round(+e.target.value); if (valid(d)) { S.meta.backupDays = d; saveMeta(); } else e.target.value = remindDays(); } });
  const cust = h('span', { class: 'row' + (mode === 'custom' ? '' : ' hidden') }, num, h('span', { class: 'small' }, '天'));
  const pick = h('select', { onchange: e => { const v = e.target.value;
    if (v === 'custom') { cust.classList.remove('hidden'); num.focus(); return; }
    cust.classList.add('hidden');
    if (v === 'auto') { delete S.meta.backupDays; num.value = def; } else { S.meta.backupDays = +v; num.value = v; }
    saveMeta(); } },
    h('option', { value: 'auto', selected: mode === 'auto' }, `建議（${dayText(def)}）`),
    h('option', { value: '7', selected: mode === '7' }, '一週'), h('option', { value: '30', selected: mode === '30' }, '一個月'), h('option', { value: 'custom', selected: mode === 'custom' }, '自訂'));
  return h('label', { class: 'row backup-remind' }, h('span', { class: 'small' }, '提醒備份：每隔'), pick, cust);
}

// 匯入：先讀檔、檢查看不看得懂，看得懂才問要不要取代目前的資料
export async function importBackup(f) {
  let o;
  try {
    let text;
    if (/\.zip$/i.test(f.name) || f.type.includes('zip')) {
      const m = await unzip(new Uint8Array(await f.arrayBuffer())), k = [...m.keys()].find(n => n.endsWith('save.json'));
      if (!k) throw new Error('zip 裡找不到 save.json，可能不是小農場匯出的 zip。'); text = new TextDecoder().decode(m.get(k));
    } else text = await f.text();
    o = checkSave(text);
  } catch (e) { return cannot(e.message); }
  const when = o.at ? `（${fmtDate(o.at)} 匯出${o.game ? `，${o.game} 版` : ''}）` : '';
  confirmSheet(`匯入這份存檔${when}會取代目前所有資料，確定嗎？`, '匯入', async () => {
    try { await importSave(o); toast('匯入完成'); award('reborn'); go('farm'); } catch (e) { cannot(e.message); }
  });
}
function cannot(msg) {
  const s = sheet(h('div', {}, h('h3', {}, '沒辦法匯入'), h('p', {}, msg), h('p', { class: 'muted small' }, '目前的資料沒有被動到。'),
    h('button', { class: 'btn primary wide', onclick: () => s.close() }, '知道了')));
}
