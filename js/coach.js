// 重點引導（coach mark）：暗色遮罩＋聚光洞＋手繪箭頭＋紙片說明泡泡＋手指動畫
// 每個系統第一次碰到時跑一次（S.meta.coach[key] 記住），也可以從成就章或設定重看。
// 引導中整個畫面被擋住，點任何地方都是「下一步」，不會誤觸到真的按鈕。
import { S, saveMeta } from './store.js';
import * as ui from './ui.js';
const { h, go, toast } = ui;
import { el } from './art.js';
import { give, nameOf } from './items.js';

export const farmAPI = {}; // farm.js 掛上：rect(kind)、reveal(kind)、openPet()、booth()
const Q = s => () => document.querySelector(s);
const F = k => () => farmAPI.rect?.(k);
const R = k => () => farmAPI.reveal?.(k);

export const TOURS = {
  spot: [{ t: F('spot'), before: R('spot'), g: 'tap', title: '發亮的採集點', text: '冒星星的地方點一下就能撿材料。撿完過一陣子會在別處重新長出來，晚上去說不定有驚喜。' }],
  hunt: [{ t: F('bush'), before: R('bush'), g: 'tap', title: '射箭看看', text: '點一下沙沙作響的草叢，射箭試試看！' }],
  huntSheet: [{ t: () => { const c = document.querySelector('.hunt-cv'); if (!c) return null; const r = c.getBoundingClientRect(); return { left: r.left + r.width * .3, right: r.right - r.width * .3, top: r.top + r.height * .62, bottom: r.bottom, width: r.width * .4, height: r.height * .38 }; }, g: 'pull', title: '拉弓射箭', text: '按住畫面往後拉，放開就射出去。' }],
  fish: [{ t: F('fish'), before: R('fish'), g: 'tap', title: '碼頭釣魚', text: '看到驚嘆號時點釣竿就能釣魚，有機會釣到魚和專屬圖紙。' }],
  gold: [{ t: F('gold'), before: R('gold'), g: 'tap', title: '河邊淘金', text: '點淘金盤就能淘金。淘到的砂金和金塊可以賣給雜貨攤換小星星。' }],
  firefly: [{ t: F('firefly'), before: R('firefly'), g: 'tap', title: '晚上抓螢火蟲', text: '點網子就能抓螢火蟲，牠亮著的時候網到才算。只有晚上 7 點到早上 6 點會出來。' }],
  rock: [{ t: F('rock'), before: R('rock'), g: 'tap', title: '敲石頭找礦物', text: '點石頭堆，挑一顆石頭敲敲看，裡面可能有水晶或礦物。暖沙石園的石頭還藏著化石！' }],
  // 5.3.4：雜貨攤改成一類一類可以收合，框框改框整條分類（名稱＋說明），不是只框標題字
  shop: [
    { t: Q('[data-coach="shop-buy"] > :first-child'), g: 'tap', title: '用小星星買東西', text: '每日進貨每天只進一點貨，分類名稱下面會寫今天還能買幾次。' },
    { t: Q('[data-coach="sec-tools"]'), g: 'tap', title: '點分類打開', text: '雜貨攤分成好幾類，點名稱就能打開或收起來。拍貼機、相紙這些特別的東西在「特別道具」。' },
    { t: Q('[data-coach="sec-barter"]'), title: '以物易物', text: '多出來的常見材料可以換成稀有的東西。' },
    { t: Q('[data-coach="sec-sell"]'), title: '賣東西', text: '淘到的金子、礦物和多的材料可以賣給老闆換星星，每天收的數量有限。' }],
  pet: [
    { t: Q('[data-coach="pet-give"]'), g: 'tap', title: '給牠東西', text: '食物、道具都可以餵餵看，每樣東西的反應都不一樣！' },
    { t: Q('[data-coach="pet-play"]'), g: 'tap', title: '陪牠玩', text: '一起玩可以增加親密度，拍貼機也在這裡。' },
    { t: Q('[data-coach="pet-grid"]'), title: '更多照顧', text: '寫卡片、換裝、看圖鑑日記、搬家，都從這張小卡出發。' },
    { t: Q('[data-coach="pet-tip"]'), g: 'swipe', title: '摸摸與小禮物', text: '關掉小卡後，在動物身上來回滑動就是摸摸。頭上冒出禮物時，點一下就能收下。' }],
  booth: [
    { t: Q('[data-coach="b-pick"]'), g: 'tap', title: '選誰一起拍', text: '挑 1 到 4 隻動物。' },
    { t: Q('[data-coach="b-film"]'), g: 'tap', title: '相紙＝外框', text: '拍一次用掉一張相紙，相紙在雜貨攤買。' },
    { t: Q('[data-coach="b-bg"]'), title: '選背景', text: '可以用純色，或是農場裡的任何一區。' },
    { t: Q('[data-coach="b-shoot"]'), g: 'tap', title: '喀嚓！', text: '選好就按下去，接著可以排位置、加字。' }],
  booth2: [
    { t: Q('.booth-stage'), g: 'drag', title: '拖拖排排', text: '用手指拖曳動物、文字和貼紙。點一下選到，旁邊會出現小選單調大小、前後、刪掉；雙指可以縮放。' },
    { t: Q('.sheet details.drawer'), g: 'tap', title: '加字和拼貼', text: '打開抽屜加字、貼紙和飾品。' },
    { t: Q('[data-coach="b-done"]'), title: '收進相簿', text: '排好按這裡存起來；按取消不會用掉相紙。' }],
  dress: [
    { t: Q('.ward .tray > :first-child'), g: 'tap', title: '挑飾品', text: '點飾品就會穿上，可以疊好幾件。鎖住的去雜貨攤買或用材料合成。' },
    { t: Q('.ward-stage'), g: 'drag', title: '調整位置', text: '在動物身上拖曳飾品，擺到喜歡的地方。' },
    { t: Q('.ward .ctl'), title: '大小與角度', text: '選到飾品後用滑桿調整，也可以移到最上層或拿掉。' },
    { t: Q('[data-coach="w-slots"]'), title: '三套穿搭', text: '每隻動物有 3 套穿搭可以切換。' },
    { t: Q('.ward .acc.new'), g: 'tap', title: '自己畫飾品', text: '想要的飾品找不到？自己畫一個！' }],
};
// 重看清單（設定、成就章）：一組可以串好幾段
export const GROUPS = [['採集與小遊戲', ['spot', 'hunt', 'fish', 'gold', 'rock', 'firefly']], ['雜貨攤', ['shop']], ['摸摸與照顧', ['pet']], ['拍貼機', ['booth']], ['衣櫃換裝', ['dress']]];
export const BADGE_TOUR = { spot: 0, hunt: 0, fish: 0, gold: 0, rock: 0, firefly: 0, night: 0, shop: 1, barter: 1, sell: 1, sellgold: 1, buybooth: 1, quirk: 2, feed: 2, gift: 2, play: 2, lv3: 2, photo: 3, booth: 3, dress: 4, acc: 4 };

// 第一次看完（或跳過）某段教學的小獎勵：基礎物資，讓前期材料寬裕一點；重看不會再給
export const REWARD = {
  spot: { twig: 3, pebble: 3, leaf: 2 }, hunt: { carrot: 2, berry: 2, '★': 3 }, fish: { shrimp: 2, clay: 2 }, gold: { pebble: 2, '★': 3 }, rock: { quartz: 2, mica: 1 }, firefly: { moonberry: 1, '★': 3 },
  shop: { rice: 2, '★': 5 }, pet: { starcandy: 2, eggcake: 1 }, booth: { film_dot: 1 }, booth2: { petal: 3 }, dress: { cloth: 1, '★': 3 },
};
let run = null;
export const coachBusy = () => !!run;
const seen = k => (S.meta.coach ||= {})[k];
// 第一次碰到：還沒看過、沒有別的引導在跑、新手介紹已經看完
export function coachOnce(k, delay = 400) {
  if (!S.meta?.tut || seen(k) || run) return;
  run = { pending: k }; const pg = ui.current;
  setTimeout(() => { if (run?.pending !== k) return; run = null; if (ui.current !== pg) return; if (!seen(k)) start(k, { first: 1 }); }, delay);
}
// 新手主線用：直接給一串步驟
export function coachSteps(steps, done) { if (steps?.length) start(steps, ...(done ? [done] : [])); }
// 輕量提示：第二張地圖以後的小遊戲只跳一行字，不蓋遮罩、不播動畫（Victor：引導一次就好）
export function hintOnce(k, text) {
  if (!S.meta?.tut || seen(k)) return;
  S.meta.coach[k] = 1; const paid = S.meta.coachPaid ||= {}, prize = paid[k] ? [] : Object.entries(REWARD[k] || {}); paid[k] = 1;
  for (const [id, n] of prize) if (id === '★') S.meta.stars += n; else give(id, n);
  saveMeta(); toast(text);
  if (prize.length) toast(`小禮物：${prize.map(([id, n]) => id === '★' ? `${n}★` : `${nameOf(id)} ×${n}`).join('、')}`);
}
export function coach(keys, done) { const ks = [].concat(keys).filter(k => TOURS[k]); if (ks.length) start(...ks, ...(done ? [done] : [])); }

function start(...args) {
  run?.end?.();
  const done = typeof args.at(-1) === 'function' ? args.pop() : null, first = typeof args.at(-1) === 'object' && !Array.isArray(args.at(-1)) ? args.pop() : null;
  const steps = Array.isArray(args[0]) ? args[0] : args.flatMap(k => TOURS[k].map(s => ({ ...s, k })));
  for (const k of args) if (typeof k === 'string') (S.meta.coach ||= {})[k] = 1;
  const paid = S.meta.coachPaid ||= {}, prize = first && !paid[args[0]] ? Object.entries(REWARD[args[0]] || {}) : [];
  if (first) paid[args[0]] = 1; // 獎勵另外記，重看時清掉 seen 也不會再送
  for (const [id, n] of prize) if (id === '★') S.meta.stars += n; else give(id, n);
  saveMeta();
  let i = 0, raf = 0, alive = true, rect = null, slideT = 0, refixT = 0;
  const hole = h('div', { class: 'coach-hole' }), arrow = h('div', { class: 'coach-arrow' }),
    finger = h('div', { class: 'coach-finger' }, el('hand', 40)),
    title = h('b', {}), text = h('p', {}), cnt = h('span', { class: 'muted small' }),
    nextB = h('button', { class: 'btn primary small', onclick: e => { e.stopPropagation(); next(); } }),
    bub = h('div', { class: 'coach-bub card' }, h('i', { class: 'tape tl' }), h('i', { class: 'tape tr' }), title, text,
      h('div', { class: 'row between' }, h('button', { class: 'btn ghost small', onclick: e => { e.stopPropagation(); end(); } }, '跳過'), cnt, nextB)),
    root = h('div', { class: 'coach' }, hole, arrow, finger, bub),
    probe = h('div', { style: 'position:fixed;top:0;height:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)' });
  arrow.innerHTML = '<svg viewBox="0 0 40 56" width="34" height="48"><path d="M20 52 Q12 34 22 18 Q25 12 20 4 M10 14 Q16 8 20 4 Q24 9 31 12" fill="none" stroke="#fffaf0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  root.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); });
  root.addEventListener('click', e => {
    if (e.target === hole && steps.length === 1 && steps[0].g === 'tap' && !root.classList.contains('wait')) { end(); passTap(e.clientX, e.clientY); return; }
    if (e.target === root || e.target === hole) next();
  });
  document.body.append(root, probe);
  const cs = getComputedStyle(probe), safeT = parseFloat(cs.paddingTop) || 0, safeB = parseFloat(cs.paddingBottom) || 0;
  run = { end };
  function measure() {
    const t = steps[i].t?.();
    if (!t) return null;
    const r = t.getBoundingClientRect ? t.getBoundingClientRect() : t;
    return r && r.width > 0 && r.height > 0 ? r : null;
  }
  function place() {
    if (!alive) return;
    const vw = innerWidth, vh = innerHeight, p = 8; let r = measure();
    // 6.0.3：目標被捲到畫面外（例如提示出現前玩家剛好往下捲）→ 再捲回來；還沒回來之前提示框放中間，「跳過」一定按得到
    if (r && (r.bottom < 24 || r.top > vh - 24)) {
      const now = performance.now(); if (now - refixT > 600) { refixT = now; const t = steps[i].t?.(); if (t?.scrollIntoView) t.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      r = null;
    }
    root.classList.toggle('nohole', !r);
    const bh = bub.offsetHeight, bw = Math.min(340, vw - 24);
    bub.style.width = bw + 'px';
    if (r) {
      const x = Math.max(4, r.left - p), y = Math.max(4, r.top - p), w = Math.min(vw - 8, r.right + p) - x, hh = Math.min(vh - 4, r.bottom + p) - y;
      Object.assign(hole.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: hh + 'px' });
      const cx = x + w / 2, below = vh - safeB - (y + hh) >= bh + 70 || y - safeT < bh + 70 && vh - (y + hh) > y;
      const by = below ? Math.min(vh - safeB - bh - 10, y + hh + 58) : Math.max(safeT + 10, y - bh - 58);
      bub.style.top = Math.max(safeT + 10, Math.min(vh - safeB - bh - 10, by)) + 'px'; bub.style.left = Math.max(12, Math.min(vw - bw - 12, cx - bw / 2)) + 'px';
      arrow.style.left = Math.max(16, Math.min(vw - 50, cx - 17)) + 'px';
      arrow.style.top = (below ? y + hh + 4 : y - 52) + 'px'; arrow.classList.toggle('up', below);
      finger.style.left = cx - 20 + 'px'; finger.style.top = y + hh / 2 - 6 + 'px';
    } else {
      bub.style.top = Math.max(safeT + 10, (vh - bh) / 2) + 'px'; bub.style.left = (vw - bw) / 2 + 'px';
    }
    raf = requestAnimationFrame(place);
  }
  async function show() {
    const s = steps[i];
    root.classList.add('wait');
    try { await s.before?.(); } catch { }
    if (!alive) return;
    const r = s.t?.(); if (r?.scrollIntoView) r.scrollIntoView({ block: 'center' });
    title.textContent = s.title; text.textContent = s.text;
    cnt.textContent = steps.length > 1 ? `${i + 1} / ${steps.length}` : '';
    nextB.textContent = i < steps.length - 1 ? '下一步' : prize.length ? '收下小禮物' : '知道了';
    finger.className = 'coach-finger' + (s.g ? ' g-' + s.g : '');
    bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop');
    // 換步驟時框框滑過去；之後每格直接貼著目標，不再用動畫追（避免跟角色錯位、抖動）
    hole.classList.add('slide'); clearTimeout(slideT); slideT = setTimeout(() => hole.classList.remove('slide'), 300);
    root.classList.remove('wait');
  }
  function next() { if (root.classList.contains('wait')) return; if (++i < steps.length) show(); else end(); }
  function end() { alive = false; cancelAnimationFrame(raf); root.remove(); probe.remove(); run = null; if (prize.length) toast(`教學小禮物：${prize.map(([id, n]) => id === '★' ? `${n}★` : `${nameOf(id)} ×${n}`).join('、')}`); done?.(); }
  show(); place();
}

// 點框框裡的目標：關掉提示後，把這一下轉給底下真正的按鈕／畫布（不用再點第二次）
function passTap(x, y) {
  const t = document.elementFromPoint(x, y); if (!t) return;
  const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0 };
  t.dispatchEvent(new PointerEvent('pointerdown', o)); t.dispatchEvent(new PointerEvent('pointerup', o));
  t.dispatchEvent(new MouseEvent('click', o));
}

// 從成就章或設定重看：先帶到對的地方，再開始
export async function replay(gi) {
  const keys = GROUPS[gi][1];
  document.querySelectorAll('.sheet-back').forEach(e => e.remove());
  const live = S.creatures.filter(c => !c.isDraft);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  if (keys[0] === 'spot') {
    go('farm'); await wait(300);
    const ok = keys.filter(k => farmAPI.can?.(k) ?? true);
    return coach(ok);
  }
  if (keys[0] === 'shop') { (await import('./bag.js')).setTab('shop'); go('bag'); await wait(200); return coach('shop'); }
  if (!live.length) return toast('先去畫一位朋友吧！');
  if (keys[0] === 'pet') { go('farm'); await wait(300); farmAPI.openPet?.(); await wait(300); return coach('pet'); }
  if (keys[0] === 'booth') { go('farm'); await wait(300); delete S.meta.coach?.booth2; farmAPI.booth?.(); await wait(350);
    if (document.querySelector('[data-coach="b-pick"]')) return coach('booth');
    delete S.meta.coach.booth; return toast('打開拍貼機以後，會自動帶你看一次'); } // 還沒解鎖時先出現試用說明，等真的打開拍貼機再帶
  if (keys[0] === 'dress') { go('wardrobe', live[0].id); await wait(250); return coach('dress'); }
}
