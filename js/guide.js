// 新手主線：一步一步帶新玩家玩過一輪（畫第一隻 → 摸摸 → 禮物 → 右滑 → 搬家 → 解鎖 → 射箭 → 畫第二隻 → 餵/玩/換裝 → 領獎勵）
// 進度存在 S.meta.guide（數字 = 第幾步，'done' = 完成）。舊存檔（已經有動物）直接視為完成，不會被拉回來重走。
// 畫面下方有一條任務小紙條；每一步在對的畫面會用 coach.js 的聚光引導提示一次，紙條上的「?」可以再看一次。
import { S, saveMeta } from './store.js';
import * as ui from './ui.js';
import { coachSteps, coachBusy, farmAPI } from './coach.js';
import { el } from './art.js';
import { give, nameOf } from './items.js';
const { h, sheet, toast } = ui;

const Q = s => () => document.querySelector(s);
const live = () => S.creatures.filter(c => !c.isDraft).length;
const badge = id => S.meta.badges.includes(id);
const gf = () => (S.meta.gf ||= {});
const sheetOpen = () => !!document.querySelector('.sheet-back');
const sheetH3 = t => [...document.querySelectorAll('.sheet h3')].some(e => e.textContent.includes(t));
const btnText = t => () => [...document.querySelectorAll('.sheet button, #view button')].find(b => b.textContent.trim() === t);
const onFarm = () => ui.current === 'farm' && !sheetOpen();
const cardOpen = () => !!document.querySelector('[data-coach="pet-grid"]');
const tab = (t, title, text) => ({ k: 'tab-' + t, steps: [{ t: Q(`#tabs [data-tab="${t}"]`), g: 'tap', title, text }] });
const petTap = text => ({ k: 'pet', steps: [{ t: () => farmAPI.petRect?.(), before: () => { farmAPI.showPet?.(); return new Promise(r => setTimeout(r, 700)); }, g: 'tap', title: '點一下朋友', text }] });

// 畫畫三個畫面共用：選範本 → 照著畫（強調之後能改）→ 取名放進農場
function drawFlow(first) {
  if (ui.current === 'editor') return { k: 'ed', steps: [
    { t: Q('.editor canvas'), g: 'drag', title: '照著底稿畫', text: '沿著淡淡的線條隨意畫幾筆就好，不用畫得很完美，之後隨時可以回來修改。' },
    { t: Q('[data-coach="ed-done"]'), g: 'tap', title: '畫好就按完成', text: '先放進農場玩玩看，想改再回來改。' }] };
  if (sheetH3('新朋友誕生了')) return { k: 'name', steps: [
    { t: Q('.namebox .input'), title: '幫牠取名字', text: '想不到可以按骰子，名字之後在圖鑑也能改。' },
    { t: btnText('放進農場'), g: 'tap', title: '放進農場', text: '按下去，新朋友就會搬進農場！' }] };
  if (ui.current === 'draw' && !sheetOpen()) return { k: 'pick', steps: [{ t: () => document.querySelectorAll('#view .card.pick:not(.locked)')[first ? 0 : 1], g: 'tap', title: first ? '選一個範本' : '換一個範本', text: first ? '點小貓，照著淡淡的底稿畫一位新朋友。' : '這次畫兔子看看吧！' }] };
  if (!sheetOpen() && ui.current !== 'editor') return tab('draw', first ? '畫一位新朋友' : '再畫一位朋友', first ? '先到「畫畫」畫第一位朋友吧！' : '到「畫畫」再畫一隻，霧霧沼澤就會打開。');
  return null;
}

export const GUIDE = [
  { task: '畫第一位朋友', done: () => live() >= 1, coach: () => drawFlow(true) },
  { task: '點一下你的新朋友', done: () => gf().card, coach: () => onFarm() && petTap('在農場點一下朋友，就能打開牠的小卡。') },
  { task: '收下朋友頭上的小禮物', done: () => badge('gift'), coach: () => {
    if (cardOpen()) return { k: 'close', steps: [{ t: null, title: '先關掉小卡', text: '點小卡外面的地方關掉，看看朋友頭上是不是冒出禮物了。' }] };
    if (!onFarm()) return null;
    return { k: 'gift', steps: [{ t: () => farmAPI.petRect?.(true), before: () => { farmAPI.showPet?.(); return new Promise(r => setTimeout(r, 700)); }, g: 'tap', title: '朋友帶了禮物', text: '每天朋友頭上會冒出小禮物，點一下就能收下。' }] };
  } },
  { task: '往右滑，看看隔壁的生態區', done: () => farmAPI.cur?.() > farmAPI.bi?.('house'), coach: () => onFarm() && { k: 'swipe', steps: [{ t: () => farmAPI.canvas?.(), g: 'swipe', title: '到處逛逛', text: '在畫面上左右拖曳就能移動，往右邊走走看！上面的名牌點一下可以打開地圖。' }] } },
  { task: '試試搬家：讓朋友搬到別的生態區', done: () => gf().moved, coach: () => {
    if (document.querySelector('[data-coach="mv-meadow"]')) return { k: 'mv', steps: [{ t: Q('[data-coach="mv-meadow"]'), g: 'tap', title: '選新家', text: '每隻動物都可以住在任何打開的生態區。有鎖頭的地方還沒打開。' }] };
    if (cardOpen()) return { k: 'mvbtn', steps: [{ t: Q('[data-coach="pet-move"]'), g: 'tap', title: '搬家', text: '點「搬家」幫朋友換個地方住。' }] };
    return onFarm() && petTap('先點一下朋友打開小卡。');
  } },
  { task: '看看還沒打開的生態區', done: () => gf().mapSeen, coach: () => onFarm() && { k: 'map', steps: [{ t: Q('.nav-here'), g: 'tap', title: '還有好多地方', text: '點名牌打開地圖。有鎖頭的生態區，畫更多朋友、完成任務就會一區一區打開。' }], done: () => { gf().mapSeen = 1; saveMeta(); } } },
  { task: '走到林間小徑，射箭看看', reward: { rice: 2 }, done: () => badge('hunt') || gf().hunted, coach: () => onFarm() && farmAPI.cur?.() < farmAPI.bi?.('forest') && { k: 'toforest', steps: [{ t: Q('.nav-arrow:last-child'), g: 'tap', title: '往右走', text: '一路往右走到林間小徑，那裡的草叢有東西在動！' }] } },
  { task: '到背包把糯米合成麻糬', done: () => badge('craft'), coach: () => {
    const row = document.querySelector('[data-coach="craft-mochi"]');
    if (row && !sheetOpen()) return { k: 'mochi', steps: [{ t: () => row.querySelector('button'), g: 'tap', title: '合成麻糬', text: '2 個糯米就能做出麻糬。其他材料也能合成點心、道具和飾品。' }] };
    if (ui.current === 'bag' && !sheetOpen()) return { k: 'craftTab', steps: [{ t: () => [...document.querySelectorAll('#view .chip')].find(b => b.textContent === '合成'), g: 'tap', title: '合成', text: '點「合成」看看可以做什麼。' }] };
    return !sheetOpen() && ui.current !== 'editor' && tab('bag', '去背包', '新手獎勵送了 2 個糯米，到背包把它們合成麻糬吧！');
  } },
  { task: '把麻糬給朋友吃', done: () => badge('feed'), coach: () => cardOpen() ? { k: 'give', steps: [{ t: Q('[data-coach="pet-give"]'), g: 'tap', title: '給牠東西', text: '把剛做好的麻糬給牠吃，看看牠的反應！' }] } : onFarm() && petTap('點一下朋友打開小卡。') },
  { task: '往右看看下一個生態區', done: () => gf().lockSeen, coach: () => onFarm() && { k: 'next', steps: [{ t: Q('.nav-arrow:last-child'), g: 'tap', title: '還有其他小遊戲', text: '右邊還有新地圖和其他小遊戲等你解鎖，點這裡看看要怎麼打開。' }] } },
  { task: '再畫第二位朋友，打開霧霧沼澤', done: () => live() >= 2, coach: () => drawFlow(false) },
  { task: '陪朋友玩一下', done: () => badge('play'), coach: () => cardOpen() ? { k: 'play', steps: [{ t: Q('[data-coach="pet-play"]'), g: 'tap', title: '玩耍', text: '選一個玩具陪牠玩。' }] } : onFarm() && petTap('點一下朋友打開小卡。') },
  { task: '幫朋友換裝', done: () => badge('dress'), coach: () => cardOpen() ? { k: 'dress', steps: [{ t: Q('[data-coach="pet-dress"]'), g: 'tap', title: '換裝', text: '幫朋友戴上一件飾品吧！' }] } : onFarm() && petTap('點一下朋友打開小卡。') },
  { task: '撿一個發亮的採集點', done: () => badge('spot'), coach: () => onFarm() && { k: 'spot', steps: [{ t: () => farmAPI.rect?.('spot'), before: () => farmAPI.reveal?.('spot'), g: 'tap', title: '採集點', text: '冒星星的地方點一下就能撿東西。這一區沒有的話，到別區找找看。' }] } },
  { task: '到成就章領取第一階段獎勵', done: () => S.meta.stageGot?.includes(0), coach: () => {
    if (sheetH3('成就章')) return { k: 'claim', steps: [{ t: Q('.bstage .btn.primary'), g: 'tap', title: '領取獎勵', text: '第一階段完成了！按這裡領小星星和相紙。還沒亮的話，看看哪個成就還沒拿到。' }] };
    if (ui.current === 'codex' && !sheetOpen()) return { k: 'badges', steps: [{ t: btnText('成就章'), g: 'tap', title: '成就章', text: '這裡會告訴你接下來可以玩什麼。' }] };
    return !sheetOpen() && ui.current !== 'editor' && tab('codex', '打開圖鑑', '成就章在「圖鑑」裡。');
  } },
];

// 這些步驟要在農場做：玩家跑去背包、圖鑑等其他頁時，先提示怎麼回農場
const OFF_FARM = ['畫第一位朋友', '到背包把糯米合成麻糬', '再畫第二位朋友，打開霧霧沼澤', '到成就章領取第一階段獎勵'];
let bar = null, shown = new Set(), busy = false;
function finish() {
  S.meta.guide = 'done'; saveMeta(); bar?.remove(); bar = null; document.body.classList.remove('guiding');
  const s = sheet(h('div', { class: 'center' }, h('div', { class: 'tut-art' }, el('medal', 64, 'bounce')), h('h3', {}, '新手教學完成！'),
    h('p', {}, '農場的基本玩法都會了。接下來就跟著成就章，慢慢探索吧！之後第一次碰到新功能時，還會再帶你看一次。'),
    h('button', { class: 'btn primary wide', onclick: () => s.close() }, '出發探索！')));
}
function advance() {
  const rw = GUIDE[S.meta.guide]?.reward; if (rw) { for (const [id, n] of Object.entries(rw)) give(id, n); setTimeout(() => toast(`新手獎勵：${Object.entries(rw).map(([id, n]) => `${nameOf(id)} ×${n}`).join('、')}`), 2200); }
  S.meta.guide++; shown = new Set(); saveMeta();
  if (S.meta.guide >= GUIDE.length) return finish();
  toast('完成！下一步：' + GUIDE[S.meta.guide].task);
}
function renderBar() {
  if (!bar) {
    bar = h('div', { class: 'guide-bar' }, h('span', { class: 'g-txt grow' }),
      h('button', { class: 'g-q', title: '再看一次提示', onclick: () => { shown = new Set(); tick(); } }, '?'),
      h('button', { class: 'g-skip', onclick: () => advance() }, '略過'));
    document.body.append(bar); document.body.classList.add('guiding');
  }
  bar.querySelector('.g-txt').textContent = `新手任務 ${S.meta.guide + 1}/${GUIDE.length}：${GUIDE[S.meta.guide].task}`;
}
function tick() {
  if (!S.meta?.tut || document.body.classList.contains('opening-on')) return; // 開場動畫播放中先不出提示
  if (S.meta.guide == null) { S.meta.guide = live() ? 'done' : 0; saveMeta(); }
  if (S.meta.guide === 'done') { if (bar) { bar.remove(); bar = null; if (!qbar) document.body.classList.remove('guiding'); } return; }
  let g = GUIDE[S.meta.guide];
  if (!g) { S.meta.guide = 'done'; saveMeta(); return; } // 進度超出任務表（例如任務改短了）就當作完成
  // 已經做過的步驟直接跳過（一次跳一步，提示會一則一則出現）
  if (g.done()) return advance();
  renderBar();
  if (busy || coachBusy()) return;
  let c = g.coach?.();
  if (!c && !OFF_FARM.includes(g.task) && ui.current !== 'farm' && ui.current !== 'editor' && !sheetOpen()) c = tab('farm', '回到農場', '點下方的「農場」就能回到農場，繼續新手任務。');
  if (!c || shown.has(c.k)) return;
  shown.add(c.k); busy = true;
  // 稍等一下再出現，避免畫面還在切換
  setTimeout(() => { busy = false; if (coachBusy() || GUIDE[S.meta.guide] !== g) return; coachSteps(c.steps, c.done); }, 450);
}
// 第二階段以後：不再連續帶看，點成就章上的目標，上方跳出一行「要做什麼」，2 分鐘後自己消失
let qbar = null, qt = 0;
export function questHint(title, hint) {
  if (S.meta.guide !== 'done') return toast('先完成新手任務喔！');
  document.querySelectorAll('.sheet-back').forEach(e => e.parentNode.removeChild(e));
  qbar?.remove(); clearTimeout(qt);
  qbar = h('div', { class: 'guide-bar quest' }, h('span', { class: 'g-txt grow' }, `目標：${title}　${hint}`), h('button', { class: 'g-skip', onclick: () => { qbar?.remove(); qbar = null; document.body.classList.remove('guiding'); } }, '✕'));
  document.body.append(qbar); document.body.classList.add('guiding');
  qt = setTimeout(() => { qbar?.remove(); qbar = null; document.body.classList.remove('guiding'); }, 120e3);
}
export function startGuide() { setInterval(tick, 700); }
