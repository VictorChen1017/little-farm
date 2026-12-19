// 分享／借住代碼檢查（不用瀏覽器）：node tools/check-share.mjs
// 模擬 A、B 兩個存檔：分享複本、重複收養、亂碼、借住、回寄、回寄碼重複使用。
import { fakeIDB } from './fake-idb.mjs';
globalThis.indexedDB = fakeIDB;
const fn = () => FAKE;
const FAKE = new Proxy(fn, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : k === Symbol.iterator ? function* () { } : FAKE, apply: () => FAKE, construct: () => FAKE, set: () => true, has: () => true });
for (const k of ['document', 'window', 'navigator', 'localStorage', 'indexedDB', 'Image', 'AudioContext', 'webkitAudioContext', 'matchMedia', 'requestAnimationFrame', 'FontFace', 'getComputedStyle', 'addEventListener', 'devicePixelRatio', 'visualViewport', 'screen', 'caches', 'ResizeObserver', 'Element', 'HTMLElement', 'Node', 'Event', 'CustomEvent', 'Worker', 'fetch', 'IntersectionObserver', 'MutationObserver']) if (!(k in globalThis)) globalThis[k] = FAKE;
globalThis.location = { pathname: '/little-farm/beta/', hostname: 'localhost', href: 'https://x/little-farm/beta/', search: '', origin: 'https://x', hash: '' };
globalThis.history = { replaceState() { } }; globalThis.self = globalThis;
const J = new URL('../js/', import.meta.url).href;
const { S } = await import(J + 'store.js');
const sh = await import(J + 'share.js');
const { drawnCount } = await import(J + 'unlock.js');
let bad = 0; const ok = (c, m) => { console.log(c ? '✓' : '✗', m); if (!c) bad++; };
const expectErr = async (p, m) => { try { await p; ok(false, m + '（沒有報錯）'); } catch (e) { ok(e.friendly && !/undefined|null|NaN/.test(e.message), `${m}：${e.message}`); } };
const ops = [{ t: 'stroke', color: '#f4a7b9', width: 12.345, l: 'body', points: [[100.123, 200.987, .5], [110.55, 210.44, .7]] }];
const A = () => { S.meta = { owner: '小明', bopen: ['house', 'meadow', 'forest'], badges: [], inv: {} }; S.drawings = new Map([['dA', { id: 'dA', kind: 'creature', base: 'cat', ops }]]);
  S.creatures = [{ id: 'cA', drawingId: 'dA', base: 'cat', isDraft: false, name: '咪咪', habitat: 'meadow', move: 'walk', diet: 'meat', traits: ['愛睡', '貪吃'], affection: 20, diary: [], letters: [], outfits: [[{ a: 'bow', x: 0, y: 0 }, { a: 'd:xx' }], [], []], outfit: 0 }]; return S.creatures[0]; };
const B = () => { S.meta = { owner: '小華', bopen: ['house', 'meadow', 'forest'], badges: [], inv: {} }; S.drawings = new Map(); S.creatures = []; };
// 分享複本
let a = A(); const share = await sh.pack(sh.payload(a, 'a'));
ok(share.startsWith('LF2.'), `分享代碼長度 ${share.length}`);
{ // 5.2 以前產生的 LF1 代碼照樣能收養
  const zl = await import('zlib'); const old = 'LF1.' + zl.deflateRawSync(Buffer.from(JSON.stringify(sh.payload(A(), 'a')))).toString('base64url');
  B(); const ro = await sh.receive(old); ok(ro.c.name === '咪咪' && S.drawings.get(ro.c.drawingId).ops[0].points.length === 2, '舊的 LF1 代碼也收得下來');
  B(); await expectErr(sh.receive('LF2.' + zl.deflateRawSync(Buffer.from([200, 1, 2, 3])).toString('base64url')), 'LF2 表頭壞掉');
  const hj = Buffer.from(JSON.stringify({ v: 1, t: 'a', id: 'Q', c: { name: 'q' }, dn: 1e9 }));
  B(); await expectErr(sh.receive('LF2.' + zl.deflateRawSync(Buffer.concat([Buffer.from([hj.length]), hj, Buffer.from([0, 1, 2, 3, 255, 255, 255, 255, 15])])).toString('base64url')), 'LF2 筆劃數亂寫、資料不夠');
}
{ const t = sh.shareText(share, 'a', '咪咪'); ok(t.startsWith('咪咪 從 ') && t.includes('https://x/little-farm/') && !t.includes('/beta/') && t.endsWith(share), '複製的整段文字：開頭說明＋正式版網址＋代碼');
  B(); const rt = await sh.receive(t); ok(rt.c.name === '咪咪', '整段文字貼上也收得到（前面的字略過）'); }
B(); const before = drawnCount(); const r1 = await sh.receive('朋友傳來：' + share + ' 收下吧');
const b = r1.c, bd = S.drawings.get(b.drawingId);
ok(b.name === '咪咪' && b.base === 'cat' && b.id !== 'cA' && b.adopted?.src === 'cA', '收養到同名、同種、不同 id 的複本');
ok(bd.ops[0].points[0][0] === 100 && bd.ops[0].points[0][2] === .5 && bd.ops[0].color === '#f4a7b9', '圖稿一樣（座標取整數）');
ok(b.outfits[0].length === 1 && b.outfits[0][0].a === 'bow', '自創飾品不帶過去、內建飾品保留');
ok(drawnCount() === before, '收養的不算進畫畫數量（地圖不會因此打開）');
ok(b.affection === 0 && !/undefined|NaN/.test(r1.msg + b.diary[0].text), `訊息：${r1.msg}`);
await expectErr(sh.receive(share), '重複收養');
await expectErr(sh.receive('hello'), '亂打的字');
await expectErr(sh.receive(share.slice(0, share.length - 20)), '少複製一段');
await expectErr(sh.receive('LF1.@@@@'), '奇怪的字元');
await expectErr(sh.receive('LF0.' + Buffer.from('{"v":9}').toString('base64url')), '不認得的版本');
a = A(); await expectErr(sh.receive(share), '自己的動物');
// 借住
a = A(); a.away = { k: 'K1', at: Date.now() }; const lend = await sh.pack(sh.payload(a, 'l', 'K1'));
const aSave = structuredClone({ meta: S.meta, c: S.creatures });
B(); const r2 = await sh.receive(lend), g = r2.c;
ok(g.guest?.k === 'K1' && g.affection === 20 && g.guest.aff0 === 20, '朋友家：客人帶著原本的親密度');
await expectErr(sh.receive(lend), '同一組借住碼再貼一次');
g.affection += 7; g.diary.unshift({ t: Date.now() + 5, text: '在花草原打滾' });
const ret = await sh.returnCode(g);
// 回到 A
S.meta = aSave.meta; S.creatures = aSave.c; S.drawings = new Map([['dA', { id: 'dA', ops }]]);
const { visible } = await import(J + 'store.js');
ok(!visible().length, '借住中：原主農場上看不到牠');
const r3 = await sh.receive(ret), back = r3.c;
ok(!back.away && back.affection === 27, `回家：親密度 20 → ${back.affection}`);
ok(back.diary.some(e => e.text.includes('在花草原打滾') && e.text.includes('小華')), '帶回借住期間的日記');
ok(visible().length === 1, '回家後出現在農場');
await expectErr(sh.receive(ret), '回寄碼用第二次');
// 評估者找到的特製代碼：型別錯、原型鏈 key、缺 k/id、解壓炸彈 → 要友善拒絕，或收下後欄位乾淨、畫得出來
{ const zlib = await import('zlib');
  const mk = o => 'LF1.' + zlib.deflateRawSync(Buffer.from(JSON.stringify(o))).toString('base64url');
  const good = [{ t: 'stroke', color: '#123456', width: 8, points: [[1, 2, .5], [3, 4, .5]] }];
  B(); await expectErr(sh.receive(mk({ v: 1, t: 'a', id: 'Z1', c: { name: '壞' }, d: [null, 3, { t: 'stroke', color: '#fff', width: 8, points: 'abc' }] })), '圖稿全是壞資料');
  B(); const r = await sh.receive(mk({ v: 1, t: 'a', id: 'Z2', o: { x: 1 }, c: { name: { a: 1 }, base: '__proto__', move: 'constructor', traits: [{}, null], outfits: [[{ a: 'toString' }, { a: 'bow', x: 'q' }], 5, null] }, d: [null, ...good] }));
  const z = r.c, zd = S.drawings.get(z.drawingId);
  ok(z.base === 'blank' && z.move !== 'constructor' && z.name === '小客人' && z.traits.length === 0, `型別錯的欄位被換成預設值（base ${z.base}、move ${z.move}、名字 ${z.name}）`);
  ok(z.outfits[0].length === 1 && z.outfits[0][0].a === 'bow' && z.outfits[0][0].x === 0 && Array.isArray(z.outfits[1]), '飾品只留內建的、座標補 0');
  ok(zd.ops.length === 1 && !/object|undefined|null/.test(z.diary[0].text + r.msg), `壞筆劃丟掉、日記乾淨：${z.diary[0].text}`);
  a = A(); await expectErr(sh.receive(mk({ v: 1, t: 'r', id: 'cA', g: 100, dy: [{ t: 1, text: '假' }] })), '回寄碼沒有 k（以前會對上沒借出去的動物）');
  ok(a.affection === 20, '沒借出去的動物親密度沒被改');
  B(); await expectErr(sh.receive(mk({ v: 1, t: 'a', c: { name: 'x' }, d: good })), '分享碼沒有 id');
  B(); await expectErr(sh.receive(mk({ v: 1, t: 'l', id: 'Z3', c: { name: 'x' }, d: good })), '借住碼沒有 k');
  // 第二位評估者找到的「畫不完」代碼：超遠座標、超大筆壓 → 座標和筆壓會被夾住，畫圖很快結束
  const { drawOp } = await import(J + 'render.js');
  for (const [name, op] of [['蠟筆拉到 1e12', { t: 'stroke', b: 'crayon', color: '#123456', width: 8, points: [[0, 0, .5], [1e12, 0, .5]] }], ['蠟筆筆壓 1e6', { t: 'stroke', b: 'crayon', color: '#123456', width: 200, points: [[0, 0, 1e6], [500, 500, 1e6]] }], ['點點筆拉到 1e12', { t: 'stroke', b: 'dots', color: '#123456', width: 1, points: [[0, 0, .5], [1e12, 1e12, .5]] }], ['噴漆拉到 1e12', { t: 'stroke', b: 'spray', color: '#123456', width: 8, points: [[0, 0, .5], [0, 1e12, .5]] }]]) {
    B(); const rr = await sh.receive(mk({ v: 1, t: 'a', id: 'D' + name, c: { name: 'x' }, d: [op] })), o2 = S.drawings.get(rr.c.drawingId).ops[0];
    let calls = 0; const ctx = new Proxy({}, { get: (t, k) => k in t ? t[k] : () => { calls++; }, set: (t, k, v) => { t[k] = v; return true; } });
    const t0 = Date.now(); drawOp({ body: { x: ctx, c: { width: 384 } }, R: .75 }, o2); ok(Date.now() - t0 < 500 && calls < 3e6, `${name}：夾住後畫圖 ${Date.now() - t0}ms、${calls} 次呼叫`); }
  B(); await expectErr(sh.receive('LF1.' + zlib.deflateRawSync(Buffer.alloc(8e6, 32)).toString('base64url')), '解壓炸彈（8MB 空白）');
}
{ let seed = 1; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, big = [];
  for (let k = 0; k < 40; k++) { let x = 256, y = 256; big.push({ t: 'stroke', color: '#4a3b32', width: 10, l: 'body', points: Array.from({ length: 80 }, () => [x += (r() - .5) * 12, y += (r() - .5) * 12, .3 + r() * .7]) }); }
  a = A(); S.drawings.get('dA').ops = big; const code = await sh.pack(sh.payload(a, 'a')); ok(code.length < 30000, `一般大小的畫（40 筆 × 80 點）代碼長度 ${code.length}，可以做成連結`);
  big.push({ t: 'fill', l: 'pat', color: '#9bb7e8', x: 300, y: 310 }, { t: 'erase', b: 'crayon', color: '#ffffff', width: 22.5, points: [[-20, 590, .8], [10, 4, 1]] });
  const want = JSON.stringify(sh.payload(a, 'a').d), code2 = await sh.pack(sh.payload(a, 'a'));
  B(); const rb = await sh.receive(code2); const got = S.drawings.get(rb.c.drawingId).ops;
  const clip = JSON.parse(want).map(o => o.points ? { ...o, points: o.points.map(p => [Math.max(-64, Math.min(576, p[0])), Math.max(-64, Math.min(576, p[1])), p[2]]) } : o);
  const norm = L => JSON.stringify(L.map(o => Object.fromEntries(Object.entries(o).sort())));
  ok(norm(got) === norm(clip), `LF2 一筆一畫都一樣（${got.length} 筆，含填色、橡皮擦、筆刷、超出畫布的點）`); }
console.log(bad ? `有 ${bad} 項沒過` : '分享／借住全部通過'); process.exit(bad ? 1 : 0);
