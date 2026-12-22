import { S } from './store.js';
import { el as artEl } from './art.js';
export const ib = (name, text, size = 22) => [artEl(name, size, 'bi'), text];
export const $ = (s, r = document) => r.querySelector(s);
// replaceChildren/append 遇到 null 會印出 "null" 字樣，統一略過空值
for (const m of ['replaceChildren', 'append']) { const f = Element.prototype[m]; Element.prototype[m] = function (...k) { return f.apply(this, k.filter(x => x != null && x !== false)); }; }
// 芫荽字型是按字分批下載的：畫到 canvas 前要先把用到的字載好，不然會變成系統字
export const fontReady = (str, spec = '40px Iansui') => Promise.race([document.fonts?.load(spec, str).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
export function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
}
let pages = {}, cur = null;
export let current = '';
export function registerPages(p) { pages = p; }
export function go(name, arg) {
  try { cur?.unmount?.(); } catch (e) { console.error(e); }
  document.querySelectorAll('.sheet-back').forEach(e => e.remove());
  const view = $('#view'); view.innerHTML = ''; current = name;
  document.body.classList.toggle('editing', name === 'editor' || name === 'wardrobe-edit');
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  cur = pages[name].mount(view, arg) || {};
}
// 提示排隊：一個顯示完才換下一個（同樣的訊息連發只顯示一次）；排比較多時每則短一點
const tq = []; let tBusy = false;
export function toast(msg) {
  if (tq.includes(msg)) return;
  tq.push(msg); if (!tBusy) nextToast();
}
function nextToast() {
  const msg = tq.shift(); if (msg == null) { tBusy = false; return; }
  tBusy = true; const t = h('div', { class: 'toast' }, msg), dur = tq.length ? 1600 : 2000;
  document.body.append(t);
  setTimeout(() => t.classList.add('out'), dur);
  setTimeout(() => { t.remove(); nextToast(); }, dur + 450);
}
export function sheet(content, { onClose } = {}) {
  const back = h('div', { class: 'sheet-back' });
  const box = h('div', { class: 'sheet card' }, h('i', { class: 'tape tl' }), h('i', { class: 'tape tr' }), content);
  back.append(box);
  const close = () => { back.remove(); onClose?.(); };
  // 在背景按下並放開才關（用 click）；如果在 pointerdown 就關，放開時的點擊會穿透到底下的東西（例如背包另一個物品）
  let downBack = false;
  back.addEventListener('pointerdown', e => { downBack = e.target === back; });
  back.addEventListener('click', e => { if (e.target === back && downBack) { e.stopPropagation(); close(); } downBack = false; });
  document.body.append(back);
  return { close, box };
}
export function confirmSheet(text, okText, onOk) {
  const s = sheet(h('div', {}, h('p', { class: 'big' }, text),
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: () => s.close() }, '取消'),
      h('button', { class: 'btn warn', onclick: () => { s.close(); onOk(); } }, okText))));
}
export { blip } from './sound.js';
export const fmtDate = t => { const d = new Date(t); if (t == null || isNaN(d)) return ''; return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`; };

// 下載圖片：用 blob 連結讓手機也吃到自訂檔名；檔名 = 前綴-日期-當日流水號
export function dlName(prefix, t = Date.now()) {
  const d = new Date(t), ds = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  const m = (window.__S?.meta) || {}; const q = m.dlSeq && m.dlSeq.d === ds ? m.dlSeq : { d: ds, n: 0 }; q.n++; m.dlSeq = q; window.__saveMeta?.();
  return `${prefix}-${ds}-${String(q.n).padStart(2, '0')}`.replace(/[\\/:*?"<>|\s]+/g, '');
}
// 分享圖片：叫出手機的分享選單（iPhone 可以直接傳 LINE、存照片）；不支援分享檔案的瀏覽器就改成下載
export async function shareImage(dataUrl, name) {
  try {
    const blob = await (await fetch(dataUrl)).blob(), file = new File([blob], `${name}.png`, { type: blob.type || 'image/png' });
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); return; }
  } catch (e) { if (e?.name === 'AbortError') return; }
  return saveImage(dataUrl, name);
}
export async function saveImage(dataUrl, name) {
  const blob = await (await fetch(dataUrl)).blob(), ext = blob.type.includes('png') ? 'png' : blob.type.includes('gif') ? 'gif' : 'jpg';
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${name}.${ext}`;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
// iPhone / iPad（iPadOS 會假裝成 Mac，用觸控點數分辨）：只跟 iOS 有關的提示才顯示
export const IS_IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// 從主畫面打開的（加到主畫面的網頁 App）
export const IS_STANDALONE = () => { try { return navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; } catch { return false; } };
