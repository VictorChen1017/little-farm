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
const ops = [{ t: 'pen', color: '#f4a7b9', width: 12.345, layer: 'body', points: [[100.123, 200.987, .5], [110.55, 210.44, .7]] }];
const A = () => { S.meta = { owner: '小明', bopen: ['house', 'meadow', 'forest'], badges: [], inv: {} }; S.drawings = new Map([['dA', { id: 'dA', kind: 'creature', base: 'cat', ops }]]);
  S.creatures = [{ id: 'cA', drawingId: 'dA', base: 'cat', isDraft: false, name: '咪咪', habitat: 'meadow', move: 'walk', diet: 'meat', traits: ['愛睡', '貪吃'], affection: 20, diary: [], letters: [], outfits: [[{ a: 'bow', x: 0, y: 0 }, { a: 'd:xx' }], [], []], outfit: 0 }]; return S.creatures[0]; };
const B = () => { S.meta = { owner: '小華', bopen: ['house', 'meadow', 'forest'], badges: [], inv: {} }; S.drawings = new Map(); S.creatures = []; };
// 分享複本
let a = A(); const share = await sh.pack(sh.payload(a, 'a'));
ok(share.startsWith('LF1.'), `分享代碼長度 ${share.length}`);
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
{ let seed = 1; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, big = [];
  for (let k = 0; k < 40; k++) { let x = 256, y = 256; big.push({ t: 'pen', color: '#4a3b32', width: 10, layer: 'body', points: Array.from({ length: 80 }, () => [x += (r() - .5) * 12, y += (r() - .5) * 12, .3 + r() * .7]) }); }
  a = A(); S.drawings.get('dA').ops = big; const code = await sh.pack(sh.payload(a, 'a')); ok(code.length < 30000, `一般大小的畫（40 筆 × 80 點）代碼長度 ${code.length}，可以做成連結`); }
console.log(bad ? `有 ${bad} 項沒過` : '分享／借住全部通過'); process.exit(bad ? 1 : 0);
