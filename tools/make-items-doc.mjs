// 產生 docs/ITEMS.md：每樣東西怎麼拿、機率、配方、用途。給開發者看，不會進遊戲。
// 用法：node tools/make-items-doc.mjs         重新產生
//       node tools/make-items-doc.mjs --check 只檢查文件和網頁版（items/）是不是最新的（舊了就 exit 1）
// 數字都從 js/ 的資料表讀；只有寫在各玩法程式裡、讀不到的來源（送禮、夜間銀杏、生日…）是手寫在 EXTRA_SRC。
import fs from 'fs';
import path from 'path';
import { createHash } from 'crypto';
const fn = () => FAKE;
const FAKE = new Proxy(fn, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : k === Symbol.iterator ? function* () { } : FAKE, apply: () => FAKE, construct: () => FAKE, set: () => true, has: () => true });
for (const k of ['document', 'window', 'navigator', 'localStorage', 'indexedDB', 'Image', 'AudioContext', 'webkitAudioContext', 'matchMedia', 'requestAnimationFrame', 'FontFace', 'HTMLCanvasElement', 'CanvasRenderingContext2D', 'Path2D', 'OffscreenCanvas', 'getComputedStyle', 'addEventListener', 'devicePixelRatio', 'visualViewport', 'screen', 'history', 'caches', 'ResizeObserver', 'Element', 'HTMLElement', 'Node', 'SVGElement', 'Event', 'CustomEvent', 'EventTarget', 'DOMParser', 'Blob', 'URL', 'Worker', 'fetch', 'IntersectionObserver', 'MutationObserver']) if (!(k in globalThis)) globalThis[k] = FAKE;
globalThis.location = { pathname: '/little-farm/', hostname: 'x', href: 'https://x/little-farm/', search: '' };
globalThis.self = globalThis;
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const m = {}; for (const f of ['version', 'bases', 'acc', 'decor', 'minerals', 'loot', 'items', 'store', 'coach', 'library', 'guide']) Object.assign(m, await import(`${ROOT}/js/${f}.js`));
const { FOODS, MATS, ACC, ACC_ORDER, DECOR, MINERALS, BOOKS, TIER_NAME, FX_LABEL, RECIPES, LOOT, BASES, SHOP, SELL, SELL_MATS, BARTER, BARTER_DAILY, SPECIAL, SPECIAL_PRICE, SHOP_DAILY, SELL_DAILY, SELL_MAT_DAILY, FILMS, filmPrice, COMMON, WEARS, MEATS, STAGES, HIDDEN, BADGES, REWARD, SEASONS, SHELF, LIB_NAME, stays, VERSION, SPOT_CD } = m;
const src = f => fs.readFileSync(`${ROOT}/js/${f}.js`, 'utf8');
const num = (f, re) => { const r = src(f).match(re); if (!r) throw new Error(`js/${f}.js 裡找不到 ${re}，請更新 tools/make-items-doc.mjs`); return +r[1]; };
const pct = v => (v * 100 >= 10 ? (v * 100).toFixed(0) : (v * 100).toFixed(1)) + '%';
const nm = id => id === 'meat' ? '任何肉' : FOODS[id]?.n || MATS[id]?.[1] || ACC[id]?.name || DECOR[id]?.n || MINERALS.find(x => x.id === id)?.n || id;

// ---- 來源
const SRC = {}; const add = (id, t) => (SRC[id] ||= []).push(t);
for (const r of RECIPES) add(r.out, r.n > 1 ? `合成（一次 ${r.n} 個）` : '合成');
for (const t of Object.values(LOOT)) for (const p of t.pools) { const tot = p.entries.reduce((s, e) => s + e.w, 0);
  for (const e of p.entries) if (!e.bp) { const [a, b] = e.n || [1, 1]; add(e.id, `${t.name.replace(/（.*）/, '')} ${pct(e.w / tot)}${b > 1 ? `（${a}～${b} 個）` : ''}`); } }
for (const s of SHOP) add(s.id, `雜貨攤 ${s.p}★`);
for (const b of BARTER) add(b.id, `以物易物（${b.n} 個常見材料）`);
for (const id of SPECIAL) add(id, `每日特價 ${SPECIAL_PRICE}★`);
for (const id of FILMS) add(id, `雜貨攤 ${filmPrice(id)}★`);
for (const [id, d] of Object.entries(DECOR)) add(id, `雜貨攤 ${d.p}★`);
for (const b of BOOKS) add(b.id, `集到 ${b.at} 種礦物`);
for (const st of STAGES) for (const [id, n] of Object.entries(st.items)) add(id, `成就階段「${st.name}」×${n}`);
for (const hd of Object.values(HIDDEN)) for (const [id, n] of Object.entries(hd.items)) add(id, `隱藏成就「${hd.name}」×${n}`);
for (const it of Object.values(REWARD)) for (const [id, n] of Object.entries(it)) if (id !== '★') add(id, `教學小禮物 ×${n}`);
// 手寫：寫在玩法程式裡的來源
const goldP = num('firefly', /goldOn = Math\.random\(\) < ([\d.]+)/), jar = num('firefly', /PER_JAR = (\d+)/), maxJar = num('firefly', /MAX_JAR = (\d+)/);
const ginkgoP = num('farm', /'forest' && Math\.random\(\) < ([\d.]+)/), nightP = num('farm', /isNight\(\) && Math\.random\(\) < ([\d.]+)\) \{ const \[n\]/);
const EXTRA_SRC = {
  ginkgo: [`晚上林間小徑採集 ${pct(ginkgoP)}`], firefly: [`抓螢火蟲（每 ${jar} 隻 1 罐，最多 ${maxJar} 罐）`], goldfly: [`抓螢火蟲（一場 ${pct(goldP)} 會出現）`],
  moonberry: ['抓螢火蟲（抓到 4 隻以上約 25%）'], glowshroom: ['抓螢火蟲（抓到 4 隻以上約 25%）'],
};
for (const id of COMMON) add(id, '動物的禮物、每日小目標（隨機）');
for (const [id, l] of Object.entries(EXTRA_SRC)) for (const t of l) add(id, t);
// 飾品和材料有同名的 id（leaf：葉子帽／葉子），來源要分開記
const accKey = id => MATS[id] || FOODS[id] ? 'acc:' + id : id;
for (const id of ACC_ORDER) { const a = ACC[id]; if (a.price != null && !WEARS.includes(id)) add(accKey(id), a.season === 'bday' ? (a.price ? `飾品櫃 ${a.price}★，或生日彩蛋` : '免費，或生日彩蛋') : a.price ? `飾品櫃 ${a.price}★` : '免費'); }
const from = id => (SRC[id] || []).join('、') || '⚠ 找不到來源';

// ---- 配方與用途
const need = r => Object.entries(r.need).map(([k, v]) => `${nm(k)}${v > 1 ? ` ×${v}` : ''}${stays(k, r) ? '（不消耗）' : r.spend?.includes(k) ? '（會用掉）' : ''}`).join('＋');
const gate = r => r.made ? `做出${nm(r.made)}` : r.after ? `會做${r.after.map(nm).join('和')}` : r.mineral ? `找到${nm(r.mineral)}` : r.bp ? `${r.late ? '進階' : ''}圖紙（${r.src === 'fish' ? '釣魚' : '打獵'}）` : '一開始就會';
const usedIn = id => RECIPES.filter(r => id in r.need || (MEATS.includes(id) && 'meat' in r.need)).map(r => nm(r.out));
const favOf = id => Object.values(BASES).filter(b => b.fav === id).map(b => b.name);
const sells = id => { const s = SELL.find(q => q.id === id); return s ? `收購 ${s.p}★` : SELL_MATS.includes(id) ? '收購 1★' : ''; };
const uses = id => [usedIn(id).length ? `合成：${usedIn(id).join('、')}` : '', sells(id), favOf(id).length ? `最愛：${favOf(id).join('、')}` : ''].filter(Boolean).join('；') || '－';
const table = (head, rows) => [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map(r => `| ${r.join(' | ')} |`)].join('\n');
const diet = f => [f.meat && '肉', f.plant && '植物', f.aqua && '水生可吃'].filter(Boolean).join('、') || '－';
const foodRow = ([id, f]) => [f.n, `\`${id}\``, from(id), f.full, f.aff, FX_LABEL[f.fx], diet(f), uses(id)];
const foods = Object.entries(FOODS).filter(([, f]) => !f.mineral && !f.once);

const bpP = (k, s) => { const e = LOOT[k].pools[0].entries, tot = e.reduce((t, x) => t + x.w, 0); return pct(e.filter(x => x.bp && (x.src || 'hunt') === s).reduce((t, x) => t + x.w, 0) / tot); };
const doc = `# 道具完整文件

**手機好讀版（可搜尋、有圖示、分類）：<https://victorchen1017.github.io/little-farm/beta/items/>**

給開發者看：每樣東西怎麼拿、機率、配方和用途。**這份是程式產生的，不要手改**，改了資料後跑 \`node tools/make-items-doc.mjs\`。每個次版號上線前更新一次（見 [VERSIONING.md](VERSIONING.md)）。

產生時的版本：${VERSION}。平衡的理由寫在 [BALANCE.md](BALANCE.md)。

## 怎麼看機率

- 百分比是**抽一次**的機率。${LOOT.hunt.pools[0].entries.some(e => e.bp) ? '打獵和釣魚的圖紙全部拿齊後，圖紙那一格會消失，其他東西的機率會高一點。' : ''}
- 打獵：每 15 分鐘 3 個草叢。一般模式射中抽 1 次、正中抽 2 次；挑戰模式射中抽 2 次、正中抽 3 次。
- 釣魚：每 15 分鐘一場，釣到 2 次就收竿；每次抽 1 次，反應快（0.3 秒內）抽 2 次。
- 敲石頭：河川、沙石園每 15 分鐘各一場，從 5 顆裡選 3 顆；每顆抽 1 次，完美敲開抽 2 次。
- 淘金：每 15 分鐘一場，共 3 盤，每盤抽 1 次。抓螢火蟲：晚上才有，每 15 分鐘一場。
- 採集點：每 ${SPOT_CD / 60000} 分鐘長一次。每個點有兩張表，各抽 1 次。晚上（7 點到早上 6 點）另有 ${pct(nightP)} 機率多抽一次「夜晚的採集點」。
- 圖紙：打獵 ${bpP('hunt', 'hunt')}、打獵挑戰 ${bpP('huntPro', 'hunt')}、釣魚 ${bpP('fish', 'fish')}。抽到時先給基本圖紙，基本的拿齊後才給進階的。

## 每天的上限

| 項目 | 每天 |
|---|---|
| 雜貨攤每日進貨 | ${SHOP_DAILY} 次 |
| 收購金子和礦物 | ${SELL_DAILY} 個 |
| 收購常見材料 | ${SELL_MAT_DAILY} 個 |
| 以物易物 | ${BARTER_DAILY} 次 |
| 每日特價（${SPECIAL.map(nm).join('、')}輪流） | 1 個 |

## 合成配方（${RECIPES.length}）

${table(['成品', '材料', '怎麼學會'], RECIPES.map(r => [nm(r.out) + (r.n > 1 ? ` ×${r.n}` : ''), need(r), gate(r)]))}

## 材料

${table(['名稱', 'id', '怎麼拿', '用途'], Object.keys(MATS).filter(id => !FILMS.includes(id) && !MINERALS.some(x => x.id === id)).map(id => [nm(id), `\`${id}\``, from(id), uses(id)]))}

## 食物（會佔肚子）

${table(['名稱', 'id', '怎麼拿', '飽足', '親密度', '反應', '食性', '用途'], foods.filter(([, f]) => f.full > 0).map(foodRow))}

## 特殊道具（不佔肚子）

${table(['名稱', 'id', '怎麼拿', '親密度', '反應', '用途'], foods.filter(([, f]) => !f.full).map(([id, f]) => [f.n, `\`${id}\``, from(id), f.aff, FX_LABEL[f.fx], uses(id)]))}

## 珍藏（只拿得到一次，用了不會消失）

${table(['名稱', 'id', '怎麼拿', '親密度', '反應', '用途'], Object.entries(FOODS).filter(([, f]) => f.once).map(([id, f]) => [f.n, `\`${id}\``, from(id), f.aff, FX_LABEL[f.fx], uses(id)]))}

圖鑑的「${LIB_NAME}」書架收藏：${SHELF.map(b => nm(b.id)).join('、')}。

## 礦物（${MINERALS.length}）

${table(['名稱', 'id', '等級', '怎麼拿', '反應', '用途'], MINERALS.map(x => [x.n, `\`${x.id}\``, TIER_NAME[x.t], from(x.id), x.wear ? '戴在身上' : FX_LABEL[x.fx] || '－', uses(x.id)]))}

## 飾品

季節飾品只有當季（或節日前後）在飾品櫃上架，買過就一直有。

${table(['名稱', 'id', '季節', '怎麼拿', '用途'], ACC_ORDER.map(id => [ACC[id].name, `\`${id}\``, SEASONS[ACC[id].season] || '－', from(accKey(id)), accKey(id) === id && usedIn(id).length ? `合成：${usedIn(id).join('、')}（不消耗）` : '－']))}

## 布置小物

每完成 5 個小委託，會隨機送一件 15★ 以下的布置小物（雪人、聖誕樹除外）。

${table(['名稱', 'id', '怎麼拿'], Object.keys(DECOR).map(id => [nm(id), `\`${id}\``, from(id)]))}

## 相紙

${table(['名稱', 'id', '怎麼拿'], FILMS.map(id => [nm(id), `\`${id}\``, from(id)]))}
`;
const out = `${ROOT}/docs/ITEMS.md`, missing = [...Object.keys(FOODS), ...Object.keys(MATS), ...ACC_ORDER.map(accKey), ...Object.keys(DECOR)].filter(id => !SRC[id]);
if (missing.length) console.log('⚠ 沒有任何來源：', missing.map(id => `${nm(id)}（${id}）`).join('、'));
if (process.argv.includes('--check')) {
  const same = fs.existsSync(out) && fs.readFileSync(out, 'utf8') === doc, pg = `${ROOT}/items/index.html`;
  const page = same && fs.existsSync(pg) && fs.readFileSync(pg, 'utf8').includes(createHash('sha1').update(doc).digest('hex')); // 網頁版是不是從這份 ITEMS.md 產生的
  console.log(!same ? '✗ ITEMS.md 舊了，跑 node tools/make-items-doc.mjs，再跑 node tools/items-page.mjs' : !page ? '✗ 網頁版 items/ 舊了，跑 node tools/items-page.mjs' : 'ITEMS.md 和網頁版都是最新的'); process.exit(page ? 0 : 1);
}
fs.writeFileSync(out, doc); console.log('寫好 docs/ITEMS.md', doc.split('\n').length, '行');
