// 書架（圖鑑裡的「國家圖書館」）：收藏書、論文和紀念冊。礦物教授送的書（minerals.js 的 BOOKS）也放在這裡。
// 館藏日期記在 S.meta.lib = { 物品 id: 時間 }；主人的碩論要「送存」蓋章後才算上架，送存後碩論還是在背包裡。
// 6.9 預計：農場裡的圖書館建築、動物來看書，都接這份 SHELF。
import { S, saveMeta } from './store.js';
import { count, nameOf, iconEl } from './items.js';
import { BOOKS } from './minerals.js';
import { checkBooks } from './rock.js';
import { h, sheet, fmtDate, toast, ib } from './ui.js';
import { chime, blip } from './sound.js';

export const LIB_NAME = '國家圖書館'; // 要改名字改這裡就好
// note：書架上的一句短評；hint：還沒拿到時的提示；deposit：要送存蓋章才上架
export const SHELF = [
  { id: 'paper1', note: '審查意見比正文還長。', hint: '做出來就會上架' },
  { id: 'thesis', note: '封面是紅的，作者的眼睛也是。', hint: '做出來就能送存', deposit: 1 },
  { id: 'yearbook', note: '每一頁都有人在笑。', hint: '做出來就會上架' },
  ...BOOKS.map(b => ({ id: b.id, note: b.d, hint: `集到 ${b.at} 種礦物`, book: 1 })),
];
const at = id => S.meta.lib?.[id];
const has = b => !!at(b.id) || (b.book ? (S.meta.books || []).includes(b.id) : !b.deposit && count(b.id) > 0);
const waiting = b => !!b.deposit && !at(b.id) && count(b.id) > 0;
export const libOpen = () => SHELF.some(b => has(b) || waiting(b));
// 合成做出書架上的東西時呼叫：一般的直接上架，碩論跳出送存
export function onMade(id) {
  const b = SHELF.find(q => q.id === id); if (!b || at(id)) return;
  if (b.deposit) return void deposit(b);
  (S.meta.lib ||= {})[id] = Date.now(); saveMeta(); toast(`${nameOf(id)}放上${LIB_NAME}的書架了`);
}
const stamp = (t, anim) => h('div', { class: 'lib-stamp' + (anim ? ' hit' : '') }, h('b', {}, '館藏'), h('span', {}, fmtDate(t)));
function deposit(b, after) {
  const cover = h('div', { class: 'lib-cover' }, iconEl(b.id, 120));
  const msg = h('p', {}, `${nameOf(b.id)}完成了！蓋上館藏章，放進書架吧。`);
  const btn = h('button', { class: 'btn primary wide', onclick: () => {
    if (at(b.id)) { s.close(); return after?.(); }
    const t = Date.now(); (S.meta.lib ||= {})[b.id] = t; saveMeta();
    cover.append(stamp(t, true)); blip(240, .2); setTimeout(chime, 350);
    msg.textContent = '送存完成！書還是在你的背包裡。'; btn.textContent = '太好了';
  } }, '蓋章送存');
  const s = sheet(h('div', { class: 'center' }, h('h3', {}, `送存${LIB_NAME}`), cover, msg, btn));
}
export function library() {
  checkBooks();
  const s = sheet(h('div', {}, h('h3', {}, `${LIB_NAME}　${SHELF.filter(has).length} / ${SHELF.length}`), h('p', { class: 'muted small' }, '你收藏的書和論文都在這裡。'),
    h('div', { class: 'grid3 lib-shelf' }, ...SHELF.map(b => { const ok = has(b), wait = waiting(b), ic = iconEl(b.id, 56); if (!ok && !wait) ic.style.filter = 'brightness(0) opacity(.18)';
      return h('button', { class: 'card pick', onclick: () => wait ? (s.close(), deposit(b, library)) : ok ? info(b) : toast(b.hint) },
        ic, h('b', { class: 'small' }, ok || wait ? nameOf(b.id) : '？？？'), h('span', { class: 'muted small' }, wait ? '等你蓋章' : ok ? (at(b.id) ? fmtDate(at(b.id)) : '已收藏') : b.hint)); }))));
}
function info(b) {
  sheet(h('div', { class: 'center' }, h('div', { class: 'lib-cover' }, iconEl(b.id, 110), b.deposit ? stamp(at(b.id)) : null), h('h3', {}, nameOf(b.id)),
    at(b.id) ? h('p', { class: 'muted small' }, `${b.book ? '收到' : '完成'}日期：${fmtDate(at(b.id))}`) : null, h('p', {}, b.note)));
}
export const libButton = () => libOpen() ? h('button', { class: 'btn', onclick: library }, ...ib('book', LIB_NAME)) : null;
