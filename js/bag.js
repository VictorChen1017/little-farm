import { goalsToday, claimGoal, GOALS } from './goals.js';
import { ensureReq, reqList, askText, progress, canHand, hand, isItem, decline, goHint } from './request.js';
import { S, saveMeta, uid, award, todayStr, visible } from './store.js';
import { h, go, sheet, toast, confirmSheet, blip } from './ui.js';
import { onMade } from './library.js';
import { MATS, FOODS, RECIPES, FX_LABEL, CUSTOM_ICONS, WEARS, count, give, take, canCraft, known, nameOf, iconEl, food, SHOP, SHOP_DAILY, SELL, SELL_DAILY, MAT_SRC, ITEM_SRC, stays, isKeep, ITEM_GROUPS, itemGroup, SELL_MATS, SELL_MAT_DAILY, BARTER, BARTER_DAILY, SPECIAL, SPECIAL_PRICE, COMMON, FILMS, filmPrice } from './items.js';
import { fmtLeft } from './hunt.js';
import { GAMES } from './games.js';
import { bOpen } from './unlock.js';
import { el } from './art.js';
import { coachOnce } from './coach.js';
import { ACC, ACC_ORDER, SEASONS, drawItem } from './acc.js';
import { seasonNow, inSeason, seasonLabel } from './season.js';
import { DECOR, DECOR_IDS } from './decor.js';
import { gridSample } from './booth.js';

let tab = 'items';
// 5.2：雜貨攤每一類可以收合（記住開關），背包上面的小遊戲提示平常收成一行
const shopOpen = new Set(['daily']), itemShut = new Set(); let tipsOpen = false, reqOpen = false, goalOpen = false;
const sec = (key, title, desc, ...kids) => h('details', { class: 'shop-sec', open: shopOpen.has(key), ontoggle: e => { if (e.currentTarget.open) shopOpen.add(key); else shopOpen.delete(key); } },
  h('summary', { 'data-coach': 'sec-' + key }, h('h3', {}, title), h('div', { class: 'muted small sec-desc' }, desc)), ...kids);
// 買下拍貼機而且手上有相紙 → 成就「買下拍貼機與相紙」
const buyBooth = () => { if (S.meta.booth && FILMS.some(f => count(f) > 0)) award('buybooth'); };
export const setTab = t => { tab = t; if (t === 'shop') shopOpen.add('daily'); }; // 教學導覽要看得到每日進貨
// 自創道具的草稿（去畫圖再回來時保留）
let cuIcon = null, cuDraw = null, cuName = ''; // 目前選的圖示、自己畫的圖、還沒按發明的名字
// 自創道具自己畫的圖（kind 'item'）：沒用到就刪掉，不留在存檔裡
async function dropDraw(ic) {
  if (!ic?.startsWith('d:') || S.meta.custom.some(c => c.i === ic)) return;
  const { deleteDrawing } = await import('./store.js'); await deleteDrawing(ic.slice(2));
}
export function mount(view) {
  const page = h('div', { class: 'page' }); view.append(page);
  let tm;
  function render() {
    const gs = GAMES.filter(g => bOpen(g.biome)), nNew = gs.filter(g => g.ready()).length;
    const hunt = h('details', { class: 'card hunt-card', open: tipsOpen, ontoggle: e => { tipsOpen = e.currentTarget.open; } },
      h('summary', {}, h('b', {}, nNew ? `你有 ${nNew} 個新提示` : '目前沒有新提示'), h('span', { class: 'muted small refresh' }, `下次刷新 ${fmtLeft()}`)),
      ...gs.map(g => { const on = g.ready();
      return h('div', { class: 'row game-row' + (on ? '' : ' off') }, el(g.icon, 32), h('div', { class: 'grow' }, on ? g.on() : g.off),
        h('button', { class: 'btn small' + (on ? ' primary' : ''), onclick: async () => { const f = await import('./farm.js'); f.focusBiome(g.biome); go('farm'); } }, '去看看')); }),
    );
    const tabs = h('div', { class: 'row' }, ...[['items', '物品'], ['mats', '材料'], ['craft', '合成'], ['shop', '雜貨攤'], ['custom', '自創']].map(([k, n]) =>
      h('button', { class: 'chip' + (tab === k ? ' on' : ''), onclick: () => { tab = k; render(); } }, n)));
    ensureReq();
    const reqs = reqList().map(q => [q, S.creatures.find(c => c.id === q.cid)]).filter(([, c]) => c);
    const reqCard = reqs.length ? h('details', { class: 'card hunt-card req-card', open: reqOpen, ontoggle: e => { reqOpen = e.currentTarget.open; } },
      h('summary', {}, h('b', {}, `小委託 ${reqs.length} 件`), h('span', { class: 'muted small' }, reqs.some(([q]) => isItem(q) && canHand(q)) ? '可以交了' : '不急，也能婉拒')),
      ...reqs.map(([q, c]) => h('div', { class: 'req-row' }, h('div', { class: 'small' }, h('b', {}, c.name), `：「${askText(q, c)}」`),
        h('div', { class: 'row', style: 'align-items:center' }, h('span', { class: 'muted small grow' }, progress(q) || goHint[q.kind] || ''),
          isItem(q) ? h('button', { class: 'btn small' + (canHand(q) ? ' primary' : ''), disabled: !canHand(q), onclick: () => { if (hand(q)) render(); } }, '交給牠')
            : h('button', { class: 'btn small primary', onclick: async () => { const f = await import('./farm.js'); f.focus(c.id); go('farm'); } }, '去找牠'),
          h('button', { class: 'btn small ghost', onclick: () => confirmSheet(`婉拒 ${c.name} 的委託？`, '婉拒', () => { decline(q); toast(`${c.name} 說沒關係，下次再拜託你`); render(); }) }, '婉拒'))))) : null;
    const gl = S.creatures.length ? goalsToday() : null;
    const goalCard = gl ? h('details', { class: 'card hunt-card req-card', open: goalOpen, ontoggle: e => { goalOpen = e.currentTarget.open; } },
      h('summary', {}, h('b', {}, `今日小目標 ${gl.list.filter(q => q.claimed).length}/${gl.list.length}`), h('span', { class: 'muted small' }, gl.bonus ? '明天再來！' : gl.list.some(q => !q.claimed && q.got >= q.n) ? '可以領獎勵' : '三個都領完再送星星')),
      ...gl.list.map(q => h('div', { class: 'req-row row', style: 'align-items:center' }, h('span', { class: 'small grow' }, (q.claimed ? '✓ ' : '') + GOALS[q.k].t),
        h('span', { class: 'muted small' }, `${q.got}/${q.n}　`),
        q.claimed ? h('span', { class: 'muted small' }, '已領') : h('button', { class: 'btn small' + (q.got >= q.n ? ' primary' : ''), disabled: q.got < q.n, onclick: () => { claimGoal(q); render(); } }, '領獎勵')))) : null;
    page.replaceChildren(h('h2', {}, '背包'), hunt, goalCard, reqCard, tabs, ({ items, mats, craft, shop, custom })[tab]());
    if (tab === 'shop') coachOnce('shop');
  }
  const cell = (id, n, on) => h('button', { class: 'acc', onclick: on }, iconEl(id, 40), h('span', {}, nameOf(id)), n != null ? h('span', { class: 'muted small' }, `×${n}`) : null);
  function items() {
    const ids = Object.keys(FOODS).filter(k => count(k));
    if (!ids.length && !S.meta.custom.length) return h('p', { class: 'muted center' }, '背包空空的，去草叢打獵吧！');
    // 5.4：照類別分區（同雜貨攤：點類別名稱收合，預設全部打開）
    const all = [...ids.map(k => [k, itemGroup(k)]), ...S.meta.custom.map(c => [c.id, 'custom'])];
    return h('div', {}, h('p', { class: 'muted small' }, '在農場點動物，按「給牠」就能使用。有 ∞ 的用了不會消失。'),
      ...ITEM_GROUPS.map(([g, title, desc]) => { const list = all.filter(([, gg]) => gg === g); if (!list.length) return null;
        return h('details', { class: 'shop-sec item-sec', open: !itemShut.has(g), ontoggle: e => { if (e.currentTarget.open) itemShut.delete(g); else itemShut.add(g); } },
          h('summary', {}, h('h3', {}, `${title}（${list.length}）`), h('div', { class: 'muted small sec-desc' }, desc)),
          h('div', { class: 'tray' }, ...list.map(([k]) => cell(k, g === 'custom' || isKeep(k) ? '∞' : count(k), () => info(k))))); }));
  }
  function info(id) {
    const f = food(id);
    sheet(h('div', { class: 'center' }, iconEl(id, 64), h('h3', {}, f.n), h('p', {}, f.d || '自己發明的東西。'), FX_LABEL[f.fx] ? h('p', { class: 'muted small' }, `反應：${FX_LABEL[f.fx]}`) : null));
  }
  function mats() {
    return h('div', {}, h('p', { class: 'muted small' }, '樹枝、石頭、黏土、葉子、花瓣、糯米：各區採集點。蜂蜜、紅豆：雜貨攤、打獵。羽毛、布料：打獵、雜貨攤每日特價。'),
      h('div', { class: 'list' }, ...Object.keys(MATS).map(k => h('div', { class: 'card row' }, iconEl(k, 36), h('div', { class: 'grow' }, h('b', {}, `${MATS[k][1]} ×${count(k)}`), h('div', { class: 'muted small' }, MAT_SRC[k]))))));
  }
  function craft() {
    return h('div', { class: 'list' }, ...RECIPES.filter(r => !r.mineral || S.meta.minerals?.length).map(r => {
      if (!known(r) && r.mineral) return h('div', { class: 'card row dim' }, el('scroll', 36), h('div', { class: 'grow' }, '？？？', h('div', { class: 'muted small' }, '敲石頭找到某種礦物，就會想到做法')));
      if (!known(r) && (r.after || r.made)) return h('div', { class: 'card row dim' }, el('scroll', 36), h('div', { class: 'grow' }, '？？？', h('div', { class: 'muted small' }, r.made ? '完成更重要的作品後，就會想到做法' : '先學會其他學術配方，就會想到做法')));
      if (!known(r)) return h('div', { class: 'card row dim' }, el('scroll', 36), h('div', { class: 'grow' }, '？？？', h('div', { class: 'muted small' }, r.late ? '需要進階圖紙，打獵時有機會找到' : '需要圖紙，打獵時有機會找到')));
      const own = WEARS.includes(r.out) ? S.meta.owned.includes(r.out) : !!FOODS[r.out]?.once && count(r.out) > 0;
      return h('div', { class: 'card row', 'data-coach': 'craft-' + r.out }, iconEl(r.out, 40),
        h('div', { class: 'grow' }, h('b', {}, nameOf(r.out) + (r.n > 1 ? ` ×${r.n}` : '') + (WEARS.includes(r.out) ? '（飾品）' : r.decor ? '（布置小物）' : '')),
          h('div', { class: 'small' }, ...Object.entries(r.need).map(([k, v]) => h('span', { class: 'need ' + (own || count(k) >= v ? '' : 'lack') }, iconEl(k, 18), `${nameOf(k)} ${count(k)}/${v}${stays(k, r) ? '（不消耗）' : r.spend?.includes(k) ? '（會用掉）' : ''}`))),
          ...Object.entries(own ? {} : r.need).filter(([k, v]) => count(k) < v).map(([k]) => h('div', { class: 'muted small' }, `${nameOf(k)}：${MAT_SRC[k] || ITEM_SRC[k] || '背包裡的食物'}`))),
        h('button', { class: 'btn small primary', disabled: !canCraft(r) || own, onclick: () => {
          for (const [k, v] of Object.entries(r.need)) if (!stays(k, r)) take(k, v);
          give(r.out, r.n || 1); award('craft'); if (r.out === 'thesis') award('master'); if ((S.meta.crafts = (S.meta.crafts || 0) + 1) >= 5) award('craft5'); blip(990, .15, 'triangle');
          onMade(r.out); toast(WEARS.includes(r.out) ? `做好了${nameOf(r.out)}！到衣櫃幫動物戴上吧` : r.decor ? `做好了${nameOf(r.out)}！按農場右下角的「布置」擺出來` : `做好了${nameOf(r.out)}！`); render();
        } }, own ? '已擁有' : '合成'));
    }));
  }
  function shop() {
    const d = todayStr(); if (S.meta.shop?.d !== d) S.meta.shop = { d, n: 0 };
    const left = SHOP_DAILY - S.meta.shop.n, sleft = SELL_DAILY - (S.meta.shop.sold || 0);
    return h('div', {}, h('p', { class: 'muted small' }, `★ ${S.meta.stars}　點分類名稱可以打開或收起來`),
      sec('daily', '每日進貨', `每天只進一點貨，今天還能買 ${left} 次`, h('div', { class: 'list', 'data-coach': 'shop-buy' }, ...SHOP.map(it => h('div', { class: 'card row' }, iconEl(it.id, 40),
        h('div', { class: 'grow' }, h('b', {}, nameOf(it.id)), h('div', { class: 'muted small' }, `背包裡有 ${count(it.id)} 個`)),
        h('button', { class: 'btn small primary', disabled: left <= 0 || S.meta.stars < it.p, onclick: () => {
          S.meta.stars -= it.p; S.meta.shop.n++; give(it.id, 1); saveMeta(); blip(990, .12, 'triangle'); award('shop'); toast(`買了${nameOf(it.id)}！`); render();
        } }, `${it.p}★ 買`)))),
      left <= 0 ? h('p', { class: 'muted small center' }, '今天的貨賣完了，明天再來看看吧！') : null),
      ...special(), ...tools(), ...decor(), ...barter(),
      ...accShop(),
      sec('sell', '收購', `金子和礦物可以換星星，今天還收 ${sleft} 個`, h('div', { class: 'list' }, ...SELL.filter(it => !it.mineral || count(it.id) > 0).map(it => h('div', { class: 'card row' }, iconEl(it.id, 40),
        h('div', { class: 'grow' }, h('b', {}, nameOf(it.id)), h('div', { class: 'muted small' }, `背包裡有 ${count(it.id)} 個`)),
        h('button', { class: 'btn small', disabled: sleft <= 0 || count(it.id) <= 0, onclick: () => {
          if (count(it.id) <= 0) return; take(it.id, 1); S.meta.stars += it.p; S.meta.shop.sold = (S.meta.shop.sold || 0) + 1; saveMeta(); blip(1180, .12, 'triangle'); award('sellgold'); toast(`賣掉${nameOf(it.id)}，拿到 ${it.p}★`); render();
        } }, `賣 ${it.p}★`))))),
      ...sellMats());
  }
  const row = (id, sub, btn) => h('div', { class: 'card row' }, iconEl(id, 40), h('div', { class: 'grow' }, h('b', {}, nameOf(id)), h('div', { class: 'muted small' }, sub)), btn);
  function special() {
    // 日期自己拆開算：iPhone 的 Safari 看不懂 2027-1-5 這種沒補零的日期，Date.parse 會變成 NaN，特價就變成 undefined
    const sh = S.meta.shop, [y, mo, da] = String(sh.d).split('-').map(Number), day = Math.floor(Date.UTC(y, mo - 1, da) / 864e5),
      id = SPECIAL[(Number.isFinite(day) ? day : 0) % SPECIAL.length] || SPECIAL[0], done = sh.sp;
    return [sec('special', '今日特價', done ? '今天的特價賣完了，明天換別的' : '每天換一樣，只有 1 個', row(id, done ? '今天的特價賣完了' : `只有 1 個，明天換別的　背包裡有 ${count(id)} 個`,
      h('button', { class: 'btn small primary', disabled: done || S.meta.stars < SPECIAL_PRICE, onclick: () => {
        S.meta.stars -= SPECIAL_PRICE; sh.sp = 1; give(id, 1); saveMeta(); blip(990, .12, 'triangle'); award('shop'); toast(`買了${nameOf(id)}！`); render(); } }, `${SPECIAL_PRICE}★ 買`)))];
  }
  function tools() {
    const own = S.meta.booth;
    return [sec('tools', '特別道具', '拍貼機和相紙', h('div', { class: 'card row' }, el('camera', 40), h('div', { class: 'grow' }, h('b', {}, '拍貼機'), h('div', { class: 'muted small' }, own ? '已經有了，按農場右上角的相機就能拍' : '挑幾隻動物一起拍拍貼照')),
      h('button', { class: 'btn small primary', disabled: own || S.meta.stars < 30, onclick: () => confirmSheet('用 30★ 買拍貼機？', '買！', () => { S.meta.stars -= 30; S.meta.booth = 1; saveMeta(); buyBooth(); blip(990, .12, 'triangle'); award('shop'); toast('買了拍貼機！記得也買幾張相紙'); render(); }) }, own ? '已擁有' : '30★ 買')),
      h('div', { class: 'list' }, ...FILMS.map(id => { const pr = filmPrice(id), note = { film_grid: '一張照片拍出 2×2 四格連拍　', film_gif: '拍出來動物會動（GIF）　', film_id: '藍白漸層底、姓名欄和條碼的證件照　', film_y2k: '彩虹鐳射和亮晶晶的星星　', film_kraft: '牛皮紙和細線框，簡單乾淨　', film_lace: '照片四周一圈蕾絲和蝴蝶結　', film_gingham: '藍白格子和小愛心　' }[id] || '';
        const sub = `${note}拍一次用一張　背包裡有 ${count(id)} 張`;
        return row(id, id === 'film_grid' ? [sub, h('div', { class: 'row grid-hint' }, gridSample(visible()[0], 44), h('span', {}, '拍出來像這樣'))] : sub,
        h('button', { class: 'btn small primary', disabled: S.meta.stars < pr, onclick: () => { S.meta.stars -= pr; give(id, 1); saveMeta(); buyBooth(); blip(990, .12, 'triangle'); award('shop'); toast(`買了${nameOf(id)}！`); render(); } }, `${pr}★ 買`)); })))];
  }
  // 布置小物：用小星星買（不算每日進貨次數），買了到農場按「布置」擺出來
  function decor() {
    const placed = id => (S.meta.decor || []).filter(d => d.id === id).length;
    return [sec('decor', '布置小物', '買了到農場按右下角「布置」擺出來', h('div', { class: 'list' }, ...DECOR_IDS.map(id => { const p = DECOR[id].p, n = count(id), m = placed(id);
        return row(id, `背包裡有 ${n} 個${m ? `，農場上擺了 ${m} 個` : ''}`,
          h('button', { class: 'btn small primary', disabled: S.meta.stars < p, onclick: () => { S.meta.stars -= p; give(id, 1); saveMeta(); blip(990, .12, 'triangle'); award('shop'); toast(`買了${nameOf(id)}！到農場按「布置」擺出來`); render(); } }, `${p}★ 買`)); })),
      h('p', { class: 'muted small' }, '柵欄、石板路、花圃、盆栽也能在「合成」用材料做。'))];
  }
  const commonTotal = () => COMMON.reduce((t, m) => t + count(m), 0);
  function barter() {
    const sh = S.meta.shop, bl = BARTER_DAILY - (sh.tr || 0);
    return [sec('barter', '以物易物', `用常見材料換稀有的，今天還能換 ${bl} 次`, h('p', { class: 'muted small' }, '樹枝、石頭、黏土、葉子、花瓣、糯米都能換，先扣最多的那種。'),
      h('div', { class: 'list' }, ...BARTER.map(b => row(b.id, `${b.n} 個常見材料換 1 個　背包裡有 ${count(b.id)} 個`,
        h('button', { class: 'btn small primary', disabled: bl <= 0 || commonTotal() < b.n, onclick: () => {
          for (let k = 0; k < b.n; k++) { const m = COMMON.filter(m => count(m)).sort((p, q) => count(q) - count(p))[0]; take(m, 1); }
          give(b.id, 1); sh.tr = (sh.tr || 0) + 1; saveMeta(); award('barter'); blip(990, .12, 'triangle'); award('shop'); toast(`換到${nameOf(b.id)}！`); render(); } }, '換')))))];
  }
  function sellMats() {
    const sh = S.meta.shop, ml = SELL_MAT_DAILY - (sh.sm || 0);
    return [sec('sellmat', '收購材料', `常見材料 1 個 1★，今天還收 ${ml} 個`, h('div', { class: 'list' }, ...SELL_MATS.map(id => row(id, `背包裡有 ${count(id)} 個`,
        h('button', { class: 'btn small', disabled: ml <= 0 || count(id) <= 0, onclick: () => {
          take(id, 1); S.meta.stars += 1; sh.sm = (sh.sm || 0) + 1; saveMeta(); blip(1180, .12, 'triangle'); award('sell'); toast(`賣掉${nameOf(id)}，拿到 1★`); render(); } }, '賣 1★')))))];
  }
  // 飾品櫃：用小星星買飾品（不算在每日進貨次數裡），買了到衣櫃就能幫動物戴上
  let season = null; // 5.1：預設打開當季（有節日先開節日）
  function accShop() {
    season ??= seasonNow().fest || seasonNow().season;
    const ids = ACC_ORDER.filter(id => ACC[id].price != null && (season === 'basic' ? !ACC[id].season : ACC[id].season === season));
    const icon = id => { const c = h('canvas', { width: 80, height: 80, style: 'width:40px;height:40px' }), x = c.getContext('2d'); x.translate(40, 40); x.scale(.62, .62); drawItem(x, { a: id, x: 0, y: 0, s: 1 }); return c; };
    const open = inSeason(season === 'basic' ? null : season);
    return [sec('acc', '飾品櫃', `現在是${seasonLabel()}，季節飾品當季才上架`, h('div', { class: 'row wrap' }, ...[...Object.entries(SEASONS), ['basic', '經典']].map(([k, n]) => h('button', { class: 'chip' + (season === k ? ' on' : ''), onclick: () => { season = k; render(); } }, n + (k !== 'basic' && k !== 'bday' && inSeason(k) ? '・當季' : '')))),
      open ? null : h('p', { class: 'muted small' }, `「${SEASONS[season]}」的飾品還沒上架，${['spring', 'summer', 'autumn', 'winter'].includes(season) ? '到了那個季節' : '快到節日的時候'}再來看看。`),
      h('div', { class: 'list' }, ...ids.map(id => { const a = ACC[id], own = S.meta.owned.includes(id);
        return h('div', { class: 'card row' }, icon(id), h('div', { class: 'grow' }, h('b', {}, a.name), h('div', { class: 'muted small' }, own ? '已經有了' : `${a.price}★`)),
          h('button', { class: 'btn small primary', disabled: own || !open || S.meta.stars < a.price, onclick: () => confirmSheet(`用 ${a.price}★ 買「${a.name}」？`, '買！', () => {
            S.meta.stars -= a.price; S.meta.owned.push(id); saveMeta(); blip(990, .12, 'triangle'); award('shop'); toast(`買了${a.name}！到衣櫃幫動物戴上吧`); render(); }) }, own ? '已擁有' : open ? '買' : '未上架')); })))];
  }
  function custom() {
    let icon = cuIcon || CUSTOM_ICONS[0], fx = 'yum';
    const name = h('input', { class: 'input', maxlength: 10, placeholder: '取個名字，例如：珍珠奶茶', value: cuName, oninput: e => { cuName = e.target.value; } });
    const pickI = (e, btn) => { icon = cuIcon = e; icons.querySelectorAll('.chip').forEach(b => b.classList.toggle('on', b === btn)); };
    // 自己畫：用畫畫編輯器畫一張圖當道具圖示，畫完回到這裡
    const drawBtn = async () => {
      const { saveD, deleteDrawing } = await import('./store.js'), d = { id: uid(), kind: 'item', base: 'blank', ops: [], history: [], rev: 1, createdAt: Date.now() };
      S.drawings.set(d.id, d); await saveD(d);
      const back = async () => { // 有畫東西就當成這次的道具圖，空白就丟掉
        if (S.drawings.get(d.id)?.ops.length) { const old = cuDraw; cuIcon = cuDraw = 'd:' + d.id; await dropDraw(old); } else await deleteDrawing(d.id);
        tab = 'custom'; go('bag'); };
      go('editor', { drawingId: d.id, title: '畫一個道具', back, done: back });
    };
    const icons = h('div', { class: 'row wrap' }, ...CUSTOM_ICONS.map(e => h('button', { class: 'chip' + (e === icon ? ' on' : ''), onclick: ev => pickI(e, ev.currentTarget) }, el(e, 28))),
      cuDraw ? h('button', { class: 'chip' + (icon === cuDraw ? ' on' : ''), onclick: ev => pickI(cuDraw, ev.currentTarget) }, iconEl(cuDraw, 28)) : null,
      h('button', { class: 'chip', onclick: drawBtn }, el('pencil', 22), ' 自己畫'));
    const fxs = h('select', { class: 'input', onchange: e => fx = e.target.value }, ...Object.entries(FX_LABEL).filter(([k]) => !['dig', 'pond', 'full', 'forget', 'recall', 'degree', 'grilled', 'stone', 'party', 'unsaved'].includes(k)).map(([k, v]) => h('option', { value: k }, v)));
    return h('div', {},
      h('p', { class: 'muted small' }, '發明你自己的「飼料」，想得到的都可以做，用了不會消失。'),
      h('div', { class: 'card' }, h('div', { class: 'row' }, name), icons, h('label', { class: 'row' }, '動物的反應', fxs),
        h('button', { class: 'btn primary wide', onclick: () => {
          const n = name.value.trim(); if (!n) return name.focus();
          if (icon === cuDraw) cuDraw = null; cuIcon = null; cuName = '';
          S.meta.custom.push({ id: 'cu_' + uid(), n, i: icon, fx, aff: 2, full: ['yum', 'sparkle'].includes(fx) ? 20 : 0 }); saveMeta(); award('custom'); toast(`發明了「${n}」`); render();
        } }, '發明！')),
      h('div', { class: 'list' }, ...S.meta.custom.map(c => h('div', { class: 'card row' }, iconEl(c.id, 36), h('div', { class: 'grow' }, c.n, h('div', { class: 'muted small' }, FX_LABEL[c.fx] || '')),
        h('button', { class: 'btn ghost', onclick: () => confirmSheet(`刪除「${c.n}」？`, '刪除', () => { S.meta.custom = S.meta.custom.filter(x => x !== c); saveMeta(); dropDraw(c.i); render(); }) }, el('trash', 24))))));
  }
  render();
  tm = setInterval(() => { const m = page.querySelector('.hunt-card .refresh'); if (m) m.textContent = `下次刷新 ${fmtLeft()}`; }, 1000);
  return { unmount() { clearInterval(tm); } };
}
