// 資料交叉檢查：用 A 表的 key 去查 B 表的地方，找出會在畫面上變成 undefined、空白或顯示原始 id 的缺漏。
// 用法：node tools/check-data.mjs（不用開瀏覽器；沒有問題會印「全部對得上」，有問題 exit 1）
// 改了物品、配方、掉落表、成就、引導、布置小物、礦物之後跑一次。

import fs from 'fs';
import path from 'path';
// 假的瀏覽器環境：只要讓模組載得起來，資料表就能讀
const fn = () => FAKE;
const FAKE = new Proxy(fn, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : k===Symbol.iterator ? function*(){} : FAKE, apply: () => FAKE, construct: () => FAKE, set: () => true, has: () => true });
for (const k of ['document', 'window', 'navigator', 'localStorage', 'indexedDB', 'Image', 'AudioContext', 'webkitAudioContext', 'matchMedia', 'requestAnimationFrame', 'FontFace', 'HTMLCanvasElement', 'CanvasRenderingContext2D', 'Path2D', 'OffscreenCanvas', 'getComputedStyle', 'addEventListener', 'devicePixelRatio','visualViewport','screen','history','caches','ResizeObserver','Element','HTMLElement','Node','SVGElement','Event','CustomEvent','EventTarget','DOMParser','Blob','URL','Worker','fetch','IntersectionObserver','MutationObserver']) if (!(k in globalThis)) globalThis[k] = FAKE;
globalThis.location = { pathname: '/little-farm/', hostname: 'x', href: 'https://x/little-farm/', search: '' };
globalThis.self = globalThis;

const D = path.join(path.dirname(new URL(import.meta.url).pathname), '../js/');
const m = {}; for (const f of ['version','bases','art','acc','decor','minerals','loot','items','unlock','guide','coach','games','special','store','rock','hunt','sound']) Object.assign(m, await import(D + f + '.js'));
const { FOODS, MATS, ACC, DECOR, MINERALS, BOOKS, FX_LABEL, RECIPES, LOOT, BADGES, BADGE_HINT, STAGES, EXTRA, HIDDEN, REWARD, TOURS, GROUPS, SPOTS, BIOMES, BASES, BASE_ORDER, TREE, WHATS_NEW, MAT_SRC, SHOP, SELL, BARTER, SPECIAL, FILMS, WEARS, CUSTOM_ICONS, SEASONS, TIER_NAME, GAMES, DIETS, MOVES, ACC_ORDER, BIOME_N, BADGE_TOUR: BT } = m;
let bad = 0; const P = (...a) => { bad++; console.log('✗', ...a); };
const has = m.has;
const isItem = id => !!(FOODS[id] || MATS[id] || ACC[id] || DECOR[id]) || id === 'meat';
// 1 fx labels
for (const [id, f] of Object.entries(FOODS)) { if (!(f.fx in FX_LABEL)) P('FOODS fx no label', id, f.fx); if (!f.n) P('FOODS no name', id); if (!f.d) P('FOODS no desc', id); if (!has(f.i) && f.i !== 'rt') P('FOODS icon not in art', id, f.i); }
for (const [id, a] of Object.entries(MATS)) { if (!a[1]) P('MATS no name', id); if (!has(a[0])) P('MATS icon not in art', id, a[0]); }
for (const [id, a] of Object.entries(ACC)) { if (!a.name) P('ACC no name', id); }
for (const [id, a] of Object.entries(DECOR)) { if (!a.n) P('DECOR no name', id); if (!has(id) && !has(a.i)) P('DECOR icon?', id, a.i); }
for (const x of MINERALS) { if (!x.n || !x.d) P('MINERAL missing n/d', x.id); if (!(x.t in TIER_NAME)) P('MINERAL tier', x.id, x.t); if (!has(x.id)) P('MINERAL icon', x.id); }
for (const b of BOOKS) { if (!has(b.id)) P('BOOK icon', b.id); }
// 2 recipes
for (const r of RECIPES) { if (!isItem(r.out)) P('RECIPE out unknown', r.out); for (const k of Object.keys(r.need)) if (k !== 'meat' && !isItem(k)) P('RECIPE need unknown', r.out, k); if (r.mineral && !MINERALS.find(x => x.id === r.mineral)) P('RECIPE mineral', r.out, r.mineral); }
// 3 loot
for (const [k, t] of Object.entries(LOOT)) { if (!t.name) P('LOOT no name', k); for (const p of t.pools) for (const e of p.entries) if (!e.bp && !isItem(e.id)) P('LOOT unknown id', k, e.id); }
for (const sp of SPOTS) { if (!LOOT['spot:' + sp.id]) P('SPOT no loot', sp.id); if (sp.biome < 0) P('SPOT biome', sp.id, sp.b); if (!has(sp.art)) P('SPOT art', sp.id, sp.art); }
// 4 shop etc
for (const x of [...SHOP, ...SELL, ...BARTER]) if (!isItem(x.id)) P('SHOP/SELL/BARTER unknown', x.id);
for (const id of [...SPECIAL, ...FILMS, ...WEARS, ...m.COMMON, ...m.BUYABLE, ...m.HUNT_ONLY, ...m.SELL_MATS, ...m.MEATS]) if (!isItem(id)) P('list unknown id', id);
for (const id of WEARS) if (!ACC[id]) P('WEAR not in ACC', id);
for (const id of Object.keys(MAT_SRC)) if (!MATS[id] && id !== 'meat') P('MAT_SRC key not a MAT', id);
for (const id of Object.keys(MATS)) if (!MAT_SRC[id] && !id.startsWith('film_')) console.log('  · MAT without MAT_SRC', id);
for (const id of CUSTOM_ICONS) if (!has(id)) P('CUSTOM icon', id);
// 5 badges
for (const s of STAGES) { for (const id of s.ids) { if (!BADGES[id]) P('STAGE id not badge', id); if (!BADGE_HINT[id]) P('STAGE id no hint', id); } for (const k of Object.keys(s.items)) if (!isItem(k)) P('STAGE item', k); }
const staged = new Set(STAGES.flatMap(s => s.ids));
for (const id of EXTRA) { if (!BADGES[id]) P('EXTRA id not badge', id); if (!BADGE_HINT[id]) P('EXTRA id no hint', id); if (staged.has(id) || HIDDEN[id]) P('EXTRA id also in stage/hidden', id); }
for (const id of Object.keys(BADGES)) if (!staged.has(id) && !HIDDEN[id] && !EXTRA.includes(id)) P('BADGE not shown anywhere (add to a stage, EXTRA or HIDDEN)', id);
for (const [k, v] of Object.entries(HIDDEN)) for (const it of Object.keys(v.items)) if (!isItem(it)) P('HIDDEN item', k, it);
for (const id of Object.keys(BADGE_HINT)) if (!BADGES[id]) P('HINT key not badge', id);
// 6 coach
for (const [k, v] of Object.entries(REWARD)) { if (!TOURS[k]) console.log('  · REWARD key not tour', k); for (const it of Object.keys(v)) if (!isItem(it) && it !== '★') P('REWARD item', k, it); }
for (const [k] of Object.entries(BT || {})) if (!BADGES[k]) P('BADGE_TOUR key not badge', k);
for (const [k, v] of Object.entries(BT || {})) if (typeof v === 'string' && !TOURS[v]) P('BADGE_TOUR -> tour?', k, v);
for (const [g, ids] of GROUPS) for (const id of ids) if (!TOURS[id]) P('GROUP tour missing', g, id);
// 7 bases/biomes
for (const [id, b] of Object.entries(BASES)) { if (!b.name) P('BASE name', id); if (b.habitat && !BIOMES.find(x => x.id === b.habitat)) P('BASE habitat', id, b.habitat); if (b.fav && !isItem(b.fav)) P('BASE fav', id, b.fav); if (b.diet && !(b.diet in DIETS)) P('BASE diet', id, b.diet); if (b.move && !(b.move in MOVES)) P('BASE move', id, b.move); }
for (const id of BASE_ORDER) if (!BASES[id]) P('BASE_ORDER', id);
for (const t of TREE) for (const [id, c] of t.nodes) { if (!BASES[id]) P('TREE base', id); if (c.after && !BASES[c.after]) P('TREE after', id, c.after); }
for (const b of BIOMES) { if (!(b.id in BIOME_N)) P('BIOME_N missing', b.id); }
for (const g of GAMES) { if (!BIOMES.find(x => x.id === g.biome)) P('GAME biome', g.id, g.biome); if (!has(g.icon)) P('GAME icon', g.id, g.icon); }
// 8 acc
for (const id of ACC_ORDER) if (!ACC[id]) P('ACC_ORDER', id);
for (const id of Object.keys(ACC)) if (!ACC_ORDER.includes(id)) console.log('  · ACC not in ORDER', id);
for (const [k, v] of Object.entries(SEASONS)) { if (!v) P('SEASON', k); }
for (const [id, a] of Object.entries(ACC)) if (a.season && !(a.season in SEASONS)) P('ACC season', id, a.season);
// 9 whats new art
for (const [k, v] of Object.entries(WHATS_NEW)) for (const it of v.items) if (!has(it.art)) P('WHATS_NEW art', k, it.art);


// 程式裡直接寫死的 id：give('x')、award('x')、el('x')…
const src = fs.readdirSync(D).filter(f => f.endsWith('.js')).map(f => [f, fs.readFileSync(D + f, 'utf8')]);
const scan = (re, test, label) => { for (const [f, s] of src) for (const mm of s.matchAll(re)) if (!test(mm[1])) P(label, f, mm[1]); };
scan(/\bgive\('([^']+)'/g, isItem, 'give');
scan(/\bnameOf\('([^']+)'/g, isItem, 'nameOf');
scan(/\biconEl\('([^']+)'/g, id => isItem(id) || has(id), 'iconEl');
scan(/\baward\('([^']+)'/g, id => id in m.BADGES, 'award');
scan(/\b(?:el|artEl|art\.draw|art|ib)\('([^']+)'/g, id => has(id), 'art');
scan(/\b(?:coachOnce|hintOnce|coach)\('([^']+)'/g, id => id in m.TOURS || id in m.REWARD, 'tour');
scan(/\bcount\('([^']+)'/g, isItem, 'count');
for (const g of m.GUIDE) for (const id of Object.keys(g.reward || {})) if (!isItem(id)) P('GUIDE reward', g.task, id);
const awarded = new Set(src.flatMap(([, s]) => [...s.matchAll(/\baward\('([^']+)'/g)].map(x => x[1])));
for (const b of Object.keys(m.BADGES)) if (!awarded.has(b)) console.log('  · 成就章沒有地方發：', b);

for (const [k, v] of Object.entries(WHATS_NEW)) if (!/^\d+\.\d+$/.test(k)) P('WHATS_NEW key 要用次版號（例如 4.2）', k);
if (!/^\d+\.\d+\.\d+(-beta\.[1-9]\d*)?$/.test(m.VERSION)) P('VERSION 要三段，測試版可加 -beta.N', m.VERSION);
// 版本號比較：由舊到新排好，兩兩比對
const ORDER = ['4', '4.9', '4.10', '6.5.3', '6.6.0-beta.1', '6.6.0-beta.2', '6.6.0-beta.10', '6.6.0', '6.6.1-beta.1', '6.6.1', '7.0.0'];
ORDER.forEach((a, i) => ORDER.forEach((b, j) => { if (Math.sign(m.cmpVer(a, b)) !== Math.sign(i - j)) P('cmpVer 比錯', a, b); }));
if (m.cmpVer('6.6', '6.6.0') !== 0) P('cmpVer 6.6 要等於 6.6.0');
console.log(bad ? `有 ${bad} 個問題` : '全部對得上'); process.exit(bad ? 1 : 0);
