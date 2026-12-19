// 備份：匯出／匯入 zip、設定裡的「上次備份」、好一陣子沒備份時輕輕提醒一次
// 存檔只多三個欄位：S.meta.backupAt（上次匯出 zip 的時間）、S.meta.backupNagAt（上次提醒的時間）、S.meta.backupDays（隔幾天提醒，預設 7）
import { S, saveMeta, award, exportSave, checkSave, importSave, mine, SAVE_FORMAT } from './store.js';
import { h, go, sheet, fmtDate, confirmSheet, toast } from './ui.js';
import { VERSION } from './version.js';
import * as db from './db.js';
import { zip, unzip } from './zip.js';

const DAY = 864e5;
export const REMIND_DEF = 7;   // 預設一週提醒一次；設定裡可選一週、一個月或自訂天數
const remindDays = () => { const d = +S.meta.backupDays; return Number.isInteger(d) && d >= 1 && d <= 365 ? d : REMIND_DEF; };
const MIN_PETS = 3;            // 自己畫的動物有幾隻以上才提醒（剛開始玩不用）

export async function exportBackup() {
  S.meta.backupAt = Date.now(); await saveMeta(); // 先記下時間，zip 裡的存檔也帶著它
  const enc = new TextEncoder(), files = [{ name: 'save.json', data: enc.encode(await exportSave()) }];
  for (const id of S.meta.album) { const p = await db.get('p:' + id); if (p) files.push({ name: `photos/${fmtDate(p.at).replaceAll('/', '-')}-${id}.${p.data.startsWith('data:image/gif') ? 'gif' : 'jpg'}`, data: Uint8Array.from(atob(p.data.split(',')[1]), ch => ch.charCodeAt(0)) }); }
  files.push({ name: '讀我.txt', data: enc.encode(`這是小農場的存檔（遊戲 ${VERSION} 版匯出，存檔格式 ${SAVE_FORMAT}）。\n在遊戲裡「圖鑑 → 齒輪設定 → 匯入存檔」選這個 zip 就能接著玩。\nphotos 資料夾是你在農場拍的照片。\n`) });
  award('save'); const a = h('a', { href: URL.createObjectURL(zip(files)), download: `little-farm-${fmtDate(Date.now()).replaceAll('/', '')}.zip` }); document.body.append(a); a.click(); a.remove();
}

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
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: () => s.close() }, '下次再說'),
      h('button', { class: 'btn primary grow', onclick: () => { s.close(); exportBackup(); } }, '匯出 zip'))));
  return true;
}

// 設定裡選「多久提醒一次」：一週、一個月、自訂（1～365 天）
export function remindPicker() {
  const cur = remindDays(), custom = cur !== 7 && cur !== 30;
  const num = h('input', { type: 'number', min: 1, max: 365, inputmode: 'numeric', value: cur, class: 'backup-days',
    onchange: e => { const d = Math.round(+e.target.value); if (d >= 1 && d <= 365) { S.meta.backupDays = d; saveMeta(); } else e.target.value = remindDays(); } });
  const cust = h('span', { class: 'row' + (custom ? '' : ' hidden') }, num, h('span', { class: 'small' }, '天'));
  const pick = h('select', { onchange: e => { const v = e.target.value;
    if (v === 'custom') { cust.classList.remove('hidden'); num.focus(); return; }
    cust.classList.add('hidden'); S.meta.backupDays = +v; num.value = v; saveMeta(); } },
    h('option', { value: '7', selected: cur === 7 }, '一週'), h('option', { value: '30', selected: cur === 30 }, '一個月'), h('option', { value: 'custom', selected: custom }, '自訂'));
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
