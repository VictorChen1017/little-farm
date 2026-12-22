// 5.1 角色分享與借住：把一隻動物變成一串代碼（不用伺服器）。
// 代碼 = 'LF2.' + base64url(deflate-raw(表頭 JSON ＋ 二進位筆劃))（5.3.0 起，同樣的畫、長度約 1/3，才塞得進 QR code）；
// 舊版產生的 'LF1.'（壓縮 JSON）、'LF0.'（沒壓縮 JSON，手機不支援壓縮時用）照樣讀得懂。
// 種類 t：'a' 分享複本（朋友收養一份，原主不變）、'l' 借住（原主那邊標成借住中）、'r' 回寄碼（朋友送回家時產生）。
// 存檔只加欄位：c.adopted = { from, src, at }（收養來的複本）、c.away = { k, at }（借出去了）、
// c.guest = { from, k, src, at, aff0 }（借住在我家的客人）；S.meta.sentHome = [{ k, name, code, at }]（最近產生的回寄碼，防止沒複製到）。
import { S, uid, saveC, saveD, saveMeta, diary, deleteCreature, award } from './store.js';
import { h, sheet, toast, confirmSheet, go, fmtDate, saveImage, dlName, IS_IOS } from './ui.js';
import { BASES, BIOMES, MOVES } from './bases.js';
import { ACC, thumb } from './acc.js';
import { bOpen } from './unlock.js';
import { makeShareCard, scanCamera, scanImage } from './sharecard.js';
import { lendTour, lendSeen } from './lendtour.js';

const LINK_MAX = 30000; // 連結太長，很多聊天軟體會截斷，就只給代碼
const CODE_MAX = 600000;
const b64u = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64u = s => { const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const pipe = async (bytes, Stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw'))).arrayBuffer());
const RAW_MAX = 3e6; // 解壓後最多 3MB（防止特製代碼解壓成好幾百 MB 把手機卡死）
async function inflate(bytes) {
  const rd = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; if (n > RAW_MAX) { rd.cancel().catch(() => { }); throw bad('這組代碼太大了，可能貼錯了。'); } parts.push(value); }
  const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}
const has = (obj, k) => typeof k === 'string' && Object.hasOwn(obj, k); // 不認原型鏈上的 key（__proto__、toString…）
const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : typeof v === 'number' ? String(v).slice(0, n) : '';
const num = v => typeof v === 'number' && Number.isFinite(v);
const HEX = /^#[0-9a-fA-F]{6}$/;
// 圖稿只收這幾種筆劃；格式不對的整筆丟掉，免得收下後圖鑑和農場畫不出來
function cleanOps(d) {
  if (!Array.isArray(d)) return null;
  const out = []; let pts = 0;
  for (const op of d.slice(0, 3000)) {
    if (!op || typeof op !== 'object' || !HEX.test(op.color)) continue;
    const l = has({ limb: 1, body: 1, pat: 1 }, op.l) ? op.l : undefined;
    if (op.t === 'fill') { if (num(op.x) && num(op.y)) out.push({ t: 'fill', ...(l ? { l } : {}), color: op.color, x: Math.round(op.x), y: Math.round(op.y) }); continue; }
    if (op.t !== 'stroke' && op.t !== 'erase') continue;
    if (!num(op.width) || !Array.isArray(op.points)) continue;
    const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v)); // 畫布 512 格，座標夾在 -64～576、筆壓 0～1，壞資料不會讓畫圖跑不完
    const p = op.points.filter(q => Array.isArray(q) && num(q[0]) && num(q[1])).slice(0, 4000).map(q => [cl(q[0], -64, 576), cl(q[1], -64, 576), num(q[2]) ? cl(q[2], 0, 1) : .5]);
    if (!p.length || (pts += p.length) > 60000) continue;
    out.push({ t: op.t, ...(typeof op.b === 'string' && /^[a-z]{1,12}$/.test(op.b) ? { b: op.b } : {}), ...(l ? { l } : {}), color: op.color, width: Math.max(1, Math.min(200, op.width)), points: p });
  }
  return out;
}

// ---- LF2 二進位筆劃：每筆 1 個旗標位元組（種類、圖層、有沒有筆刷）＋顏色 3 位元組，座標存「跟上一點差多少」 ----
const LAYER = [undefined, 'limb', 'body', 'pat'], TYPE = ['stroke', 'erase', 'fill'];
function encOps(ops) {
  const b = [], vi = n => { n = Math.round(n); n = n < 0 ? -n * 2 - 1 : n * 2; while (n > 127) { b.push(n & 127 | 128); n = Math.floor(n / 128); } b.push(n); };
  for (const op of ops) {
    const t = Math.max(0, TYPE.indexOf(op.t)), brush = typeof op.b === 'string' && /^[a-z]{1,12}$/.test(op.b) ? op.b : '';
    b.push(t | Math.max(0, LAYER.indexOf(op.l)) << 2 | (brush ? 16 : 0));
    if (brush) { b.push(brush.length); for (const ch of brush) b.push(ch.charCodeAt(0)); }
    const c = parseInt(String(op.color).slice(1), 16) || 0; b.push(c >> 16 & 255, c >> 8 & 255, c & 255);
    if (t === 2) { vi(op.x); vi(op.y); continue; }
    vi((op.width || 1) * 10); vi(op.points.length);
    let px = 0, py = 0;
    for (const p of op.points) { const x = Math.round(p[0]), y = Math.round(p[1]); vi(x - px); vi(y - py); px = x; py = y; b.push(typeof p[2] === 'number' ? Math.max(0, Math.min(10, Math.round(p[2] * 10))) : 5); }
  }
  return b;
}
// 解回和 LF1 一樣的筆劃物件，之後照樣交給 cleanOps 檢查；資料不夠就停（壞代碼不會卡死）
function decOps(u, i, n) {
  const out = [], rd = () => { let v = 0, m = 1, k = 0; for (;;) { if (i >= u.length || k++ > 5) throw 0; const c = u[i++]; v += (c & 127) * m; if (c < 128) break; m *= 128; } return v % 2 ? -(v + 1) / 2 : v / 2; };
  const byte = () => { if (i >= u.length) throw 0; return u[i++]; };
  const hex = () => '#' + [byte(), byte(), byte()].map(v => v.toString(16).padStart(2, '0')).join('');
  try {
    for (let k = 0; k < Math.min(n, 3000); k++) {
      const f = byte(), t = TYPE[f & 3]; if (!t) break;
      let b; if (f & 16) { const len = byte(); b = ''; for (let j = 0; j < len; j++) b += String.fromCharCode(byte()); }
      const color = hex(), l = LAYER[f >> 2 & 3];
      if (t === 'fill') { out.push({ t, ...(l ? { l } : {}), color, x: rd(), y: rd() }); continue; }
      const width = rd() / 10, cnt = rd(); if (cnt < 0 || cnt > (u.length - i)) throw 0;
      const points = []; let x = 0, y = 0;
      for (let j = 0; j < cnt; j++) { x += rd(); y += rd(); points.push([x, y, byte() / 10]); }
      out.push({ t, ...(b ? { b } : {}), ...(l ? { l } : {}), color, width, points });
    }
  } catch { }
  return out;
}
export async function pack(obj) {
  if (typeof CompressionStream === 'function') {
    try {
      const { d, ...head } = obj; if (d) head.dn = d.length;
      const hj = new TextEncoder().encode(JSON.stringify(head)), ob = d ? encOps(d) : [];
      const hl = []; let n = hj.length; while (n > 127) { hl.push(n & 127 | 128); n >>= 7; } hl.push(n);
      const raw = new Uint8Array(hl.length + hj.length + ob.length); raw.set(hl); raw.set(hj, hl.length); raw.set(ob, hl.length + hj.length);
      return 'LF2.' + b64u(await pipe(raw, CompressionStream));
    } catch { }
  }
  return 'LF0.' + b64u(new TextEncoder().encode(JSON.stringify(obj)));
}
const bad = msg => Object.assign(new Error(msg), { friendly: true });
export async function unpack(text) {
  let code = String(text || '').trim();
  const m = code.match(/LF[012]\.[A-Za-z0-9_-]+/); // 貼上時可能夾著別的字或整個連結
  if (!m) throw bad('這看起來不是小農場的代碼，請整段複製再貼一次。');
  code = m[0];
  if (code.length > CODE_MAX) throw bad('這組代碼太長了，可能貼錯了。');
  let bytes;
  try { bytes = unb64u(code.slice(4)); } catch { throw bad('代碼裡有看不懂的字，可能少複製了一段。'); }
  if (code[2] !== '0') {
    if (typeof DecompressionStream !== 'function') throw bad('這支手機的瀏覽器太舊，打不開這組代碼，更新一下系統再試試。');
    try { bytes = await inflate(bytes); } catch (e) { throw e.friendly ? e : bad('代碼好像不完整，可能少複製了一段。'); }
  }
  let o;
  try {
    if (code[2] === '2') { // 表頭長度（varint）＋表頭 JSON＋二進位筆劃
      let n = 0, m = 1, i = 0; for (;;) { if (i >= bytes.length || i > 4) throw 0; const c = bytes[i++]; n += (c & 127) * m; if (c < 128) break; m *= 128; }
      if (i + n > bytes.length) throw 0;
      o = JSON.parse(new TextDecoder().decode(bytes.subarray(i, i + n)));
      if (o && typeof o === 'object' && num(o.dn)) { o.d = decOps(bytes, i + n, o.dn); delete o.dn; }
    } else o = JSON.parse(new TextDecoder().decode(bytes));
  } catch { throw bad('代碼好像不完整，可能少複製了一段。'); }
  if (!o || o.v !== 1 || !['a', 'l', 'r'].includes(o.t)) throw bad('這組代碼的版本看不懂，請朋友更新遊戲後再產生一次。');
  if (typeof o.id !== 'string' || !o.id) throw bad('代碼好像不完整，可能少複製了一段。');
  if (o.t !== 'a' && (typeof o.k !== 'string' || !o.k)) throw bad('代碼好像不完整，可能少複製了一段。');
  o.o = str(o.o, 12);
  if (o.t !== 'r') {
    if (!o.c || typeof o.c !== 'object' || Array.isArray(o.c)) throw bad('代碼好像不完整，可能少複製了一段。');
    o.d = cleanOps(o.d); if (!o.d || !o.d.length) throw bad('這組代碼裡沒有圖畫，請朋友重新產生一次。');
  }
  return o;
}

// 筆劃座標取整數（畫布 512 格，看不出差別）、筆壓留一位小數，代碼短很多
// 精簡筆劃（Douglas–Peucker）：把幾乎在一直線上的點拿掉，代碼更短、更容易塞進 QR code，但線條會稍微變硬。
// 5.3.1 起開 1 格（Victor 12-19 選的）：只影響傳出去的那份，自己的畫不變。比較圖：tools/render-simplify.mjs
export const SIMPLIFY = 1;
export function simplify(ops, eps) {
  if (!eps) return ops;
  const rdp = pts => {
    if (pts.length < 3) return pts;
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1; const st = [[0, pts.length - 1]];
    while (st.length) {
      const [a, b] = st.pop(), [ax, ay] = pts[a], [bx, by] = pts[b], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1; let md = 0, mi = -1;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / L + Math.abs((pts[i][2] ?? .5) - (pts[a][2] ?? .5)) * 4; if (d > md) { md = d; mi = i; } }
      if (md > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
    }
    return pts.filter((_, i) => keep[i]);
  };
  return ops.map(op => op.points && !op.b ? { ...op, points: rdp(op.points) } : op); // 蠟筆、噴漆這些筆刷靠點的位置做紋理，不精簡
}
const slim = ops => ops.map(op => op.points ? { ...op, points: op.points.map(p => p.map((v, i) => typeof v !== 'number' ? v : i < 2 ? Math.round(v) : Math.round(v * 10) / 10)) } : op);
const builtinOutfits = c => (c.outfits || [[], [], []]).map(o => (o || []).filter(it => it && ACC[it.a]));
export function payload(c, t, k) {
  const d = S.drawings.get(c.drawingId);
  return { v: 1, t, o: S.meta.owner || '', id: c.id, k, c: { name: c.name, base: c.base, habitat: c.habitat, move: c.move, diet: c.diet, traits: c.traits || [], affection: t === 'l' ? c.affection || 0 : 0, outfits: builtinOutfits(c), outfit: c.outfit || 0 }, d: slim(simplify(d?.ops || [], SIMPLIFY)) };
}
// 遊戲網址：用這一頁自己的網址（repo 搬家也不用改程式）；測試版分享出去的連結指回正式版，因為朋友玩的是正式版
export const gameURL = () => location.origin + location.pathname.replace(/index\.html$/, '').replace(/beta\/$/, '');
const linkOf = code => code.length <= LINK_MAX ? gameURL() + '#lf=' + code : null;
// 傳給朋友的整段文字：開頭說明＋遊戲網址＋歡迎詞，最後才是代碼；貼上時只抓 LF 開頭的那段，前面的字不影響
const OPEN = { a: (n, o) => `${n} 從 ${o} 的小農場來玩囉！`, l: (n, o) => `${n} 從 ${o} 的小農場來你家借住囉！`, r: (n, o) => `${n} 在 ${o} 的小農場玩夠了，要回家囉！` };
export const shareText = (code, kind = 'a', name = '') => [OPEN[kind]?.(name || '牠', S.meta.owner || '朋友') || '', '打開小農場 → 圖鑑 → 朋友的代碼，把整段貼上就好', gameURL(), '還沒玩過的話，歡迎一起來畫小動物、養農場！', code].join('\n');

async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('複製好了，貼給朋友吧'); return; } catch { }
  toast('沒辦法自動複製，請長按上面的文字框全選複製');
}
// 顯示卡片（5.3.0）：卡片圖＋分享卡片／存到相簿；代碼放在下面「用代碼分享」裡（卡片裝不下代碼時直接打開）
// card = makeShareCard 的 Promise（回寄卡要在客人離開前先畫好）
function codeSheet(title, note, code, onClose, card, { kind = 'a', name = '', preview = null } = {}) {
  if (kind === 'a' || kind === 'l') award('share');
  const text = shareText(code, kind, name);
  const link = linkOf(code), ta = h('textarea', { class: 'input codebox', readonly: true, rows: 4 }); ta.value = code;
  ta.addEventListener('focus', () => ta.select());
  // 預覽只放角色畫像（比例正常）；完整的卡片在背景先畫好，按「分享卡片」「存到相簿」才用到（iPhone 的分享要在按下的當下叫出來）
  const pic = h('div', { class: 'share-card center' }, preview);
  const tip = h('p', { class: 'muted small' });
  const codeArea = h('details', { class: 'drawer' }, h('summary', {}, h('b', {}, '用代碼分享'), h('span', { class: 'muted small' }, ' 掃不到卡片時用')), ta,
    link ? null : h('p', { class: 'muted small' }, '這隻畫得很細，代碼比較長，就不做成連結了，請複製代碼給朋友。'),
    h('div', { class: 'row wrap' },
      h('button', { class: 'btn', onclick: () => copy(text) }, '複製代碼'),
      link ? h('button', { class: 'btn', onclick: () => copy(link) }, '複製連結') : null,
      navigator.share ? h('button', { class: 'btn', onclick: () => navigator.share({ text }).catch(() => { }) }, '分享…') : null));
  const btns = h('div', { class: 'row wrap' });
  const s = sheet(h('div', {}, h('h3', {}, title), h('p', { class: 'muted small' }, note), pic, tip, btns, codeArea), { onClose });
  (card || Promise.resolve(null)).then(cd => {
    if (!cd) { codeArea.open = true; return; }
    const name = dlName(`${S.meta.owner || '我'}的小農場-${title}`);
    tip.textContent = cd.qr ? '把卡片傳給朋友，朋友在「圖鑑 → 朋友的代碼」按「掃描卡片」或「從相簿選卡片」就能收下。'
      : '這隻畫得很細，卡片裝不下代碼。傳卡片時，再按「複製代碼」把整段文字一起貼給朋友。';
    if (!cd.qr) codeArea.open = true;
    const file = cd.blob && typeof File === 'function' ? new File([cd.blob], name + '.png', { type: 'image/png' }) : null;
    const canFiles = file && navigator.canShare?.({ files: [file] });
    btns.replaceChildren(
      canFiles ? h('button', { class: 'btn primary', onclick: () => navigator.share({ files: [file] }).catch(() => { }) }, '分享卡片') : null,
      h('button', { class: 'btn' + (canFiles ? '' : ' primary'), onclick: () => saveImage(cd.url, name) }, '存到相簿'),
      cd.qr ? null : h('button', { class: 'btn', onclick: () => copy(text) }, '複製代碼'));
    if (IS_IOS) btns.after(h('p', { class: 'muted small' }, 'iPhone 也可以長按卡片「加入照片」'));
  }).catch(() => { codeArea.open = true; });
  return s;
}

// ---- 原主人這邊 ----
export function shareMenu(c, after) {
  if (c.guest) return toast('牠是借住在這裡的客人，不能再分享出去喔');
  if (!lendSeen()) return lendTour(() => shareMenu(c, after)); // 第一次：先看教學小卡，看完再進分享選單
  const s = sheet(h('div', {}, h('div', { class: 'row' }, h('h3', { class: 'grow', style: 'margin:0' }, `分享 ${c.name}`), h('button', { class: 'qbtn', title: '分享和借住怎麼用', onclick: () => { s.close(); lendTour(() => shareMenu(c, after)); } }, '?')),
    h('div', { class: 'card' }, h('b', {}, '送朋友一份複本'), h('p', { class: 'muted small' }, '朋友貼上代碼就會收養一隻一模一樣的，牠還是會留在你的農場。'),
      h('button', { class: 'btn primary', onclick: async () => { s.close(); const code = await pack(payload(c, 'a')); codeSheet('分享卡片', `朋友收下卡片就會收養一隻 ${c.name} 的複本，牠還是會留在你的農場。`, code, null, makeShareCard(c, 'a', code), { kind: 'a', name: c.name, preview: thumb(c, 150) }); } }, '產生分享代碼')),
    h('div', { class: 'card' }, h('b', {}, '借住到朋友家'), h('p', { class: 'muted small' }, `${c.name} 會去朋友的農場住一陣子，這段時間不在你的農場。朋友送牠回家時會給你一組回寄碼，貼上就會帶著日記和親密度回來。`),
      h('button', { class: 'btn', onclick: () => confirmSheet(`讓 ${c.name} 去朋友家住一陣子？`, '出發', async () => {
        const k = uid(); c.away = { k, at: Date.now() }; diary(c, '出發去朋友的農場住一陣子'); await saveC(c);
        const code = await pack(payload(c, 'l', k));
        codeSheet('借住卡片', `朋友收下卡片，${c.name} 就會住過去。想反悔也可以在圖鑑叫牠回來。`, code, after, makeShareCard(c, 'l', code), { kind: 'l', name: c.name, preview: thumb(c, 150) });
      }) }, '產生借住代碼'))));
}
// 借住中：叫牠回來（沒有回寄碼也行，只是借住期間的日記和親密度就不會帶回來）
export function callBack(c, after) {
  confirmSheet(`不等回寄碼，直接叫 ${c.name} 回來？朋友那邊的日記和親密度就不會帶回來。`, '叫牠回來', async () => {
    delete c.away; c.full = 70; c.fullAt = Date.now(); diary(c, '提早回家了'); await saveC(c); toast(`${c.name} 回到農場了`); after?.();
  });
}

// ---- 收到代碼 ----
const habitatFor = id => (BIOMES.some(b => b.id === id) && bOpen(id)) ? id : (BIOMES.find(b => bOpen(b.id))?.id || 'house');
async function addCreature(o, extra) {
  const base = has(BASES, o.c.base) ? o.c.base : 'blank', d = { id: uid(), kind: 'creature', base, ops: o.d, history: [], rev: 1 };
  const outfits = [0, 1, 2].map(i => (Array.isArray(o.c.outfits) && Array.isArray(o.c.outfits[i]) ? o.c.outfits[i] : []).filter(it => it && typeof it === 'object' && has(ACC, it.a)).slice(0, 12)
    .map(it => ({ a: it.a, x: num(it.x) ? Math.max(-300, Math.min(300, it.x)) : 0, y: num(it.y) ? Math.max(-300, Math.min(300, it.y)) : 0, ...(num(it.s) ? { s: Math.max(.2, Math.min(4, it.s)) } : {}), ...(num(it.r) ? { r: it.r % 7 } : {}) })));
  const c = { id: uid(), drawingId: d.id, base, isDraft: false, name: str(o.c.name, 12) || '小客人', habitat: habitatFor(o.c.habitat), move: has(MOVES, o.c.move) ? o.c.move : (BASES[base]?.move || 'walk'),
    diet: BASES[base]?.diet || 'omni', traits: Array.isArray(o.c.traits) ? o.c.traits.slice(0, 2).map(t => str(t, 8)).filter(Boolean) : [], affection: 0, full: 70, fullAt: Date.now(), letters: [], createdAt: Date.now(), arrivedAt: Date.now(),
    outfits, outfit: [0, 1, 2].includes(o.c.outfit) ? o.c.outfit : 0, diary: [], daily: null, hidden: false, ...extra };
  S.drawings.set(d.id, d); S.creatures.push(c); await saveD(d); await saveC(c);
  return c;
}
const from = o => o.o ? `${o.o}` : '朋友';
export async function receive(text) {
  const o = await unpack(text);
  if (o.t === 'a') {
    if (S.creatures.some(c => c.id === o.id)) throw bad('這是你自己農場的動物喔。');
    const dup = S.creatures.find(c => c.adopted?.src === o.id);
    if (dup) throw bad(`已經收養過 ${dup.name} 了，同一隻不會重複收養。`);
    const c = await addCreature(o, { adopted: { from: o.o || '', src: o.id, at: Date.now() } });
    diary(c, `從${from(o)}的農場來到這裡`); await saveC(c);
    return { c, msg: `收養了 ${c.name}！牠住在${BIOMES.find(b => b.id === c.habitat).name}` };
  }
  if (o.t === 'l') {
    if (S.creatures.some(c => c.id === o.id)) throw bad('這是你借出去的動物，要牠回來請到圖鑑點牠，按「叫牠回來」。');
    const dup = S.creatures.find(c => c.guest?.k === o.k);
    if (dup) throw bad(`${dup.name} 已經住在你這裡了。`);
    const aff = Math.max(0, Math.min(999, Number(o.c.affection) || 0));
    const c = await addCreature(o, { guest: { from: o.o || '', k: String(o.k), src: o.id, at: Date.now(), aff0: aff }, affection: aff });
    diary(c, `來${S.meta.owner || '朋友'}的農場借住`); await saveC(c);
    return { c, msg: `${c.name} 來借住了！好好照顧牠，要送回家時到圖鑑點牠` };
  }
  // 回寄碼
  const c = S.creatures.find(x => x.away?.k === o.k);
  if (!c) throw bad('這組回寄碼已經用過了，或不是寄給這台裝置的。');
  const back = (Array.isArray(o.dy) ? o.dy : []).filter(e => e && typeof e.text === 'string' && Number.isFinite(e.t)).slice(0, 10)
    .map(e => ({ t: e.t, text: `（在${from(o)}家）${e.text.slice(0, 60)}` }));
  c.diary = [...back, ...c.diary].sort((a, b) => b.t - a.t).slice(0, 30);
  const gain = Math.max(0, Math.min(100, Math.round(Number(o.g) || 0)));
  c.affection = (c.affection || 0) + gain; delete c.away; c.full = 70; c.fullAt = Date.now();
  diary(c, `從${from(o)}的農場回家了`); await saveC(c);
  return { c, msg: `${c.name} 回家了！${gain ? `親密度 +${gain}` : ''}` };
}
// 回寄碼：借住期間的日記（最多 10 則）和增加的親密度
export function returnCode(c) {
  const g = c.guest, dy = c.diary.filter(e => e.t >= g.at && !/^來.*借住$/.test(e.text)).slice(0, 10);
  return pack({ v: 1, t: 'r', k: g.k, id: g.src, o: S.meta.owner || '', g: Math.max(0, (c.affection || 0) - g.aff0), dy });
}
// 客人回家：產生回寄碼，客人離開這座農場
export function sendHome(c, after) {
  confirmSheet(`送 ${c.name} 回家？會產生一組回寄碼，傳給${c.guest.from || '朋友'}就好。`, '送牠回家', async () => {
    const g = c.guest, code = await returnCode(c), card = makeShareCard(c, 'r', code), pv = thumb(c, 150); await card.catch(() => { }); // 客人離開前先把卡片和畫像畫好
    S.meta.sentHome = [{ k: g.k, name: c.name, code, at: Date.now() }, ...(S.meta.sentHome || [])].slice(0, 5); await saveMeta();
    await deleteCreature(c); after?.();
    codeSheet('回寄卡片', `${c.name} 出發回家了。把卡片傳給${g.from || '朋友'}，對方收下就會拿到牠在這裡的日記和親密度。之後也可以在「朋友的代碼」再複製一次回寄碼。`, code, null, card, { kind: 'r', name: c.name, preview: pv });
  });
}
// 圖鑑上的「朋友的代碼」：貼上代碼收養、接客人、收回寄碼
export function pasteSheet(prefill = '', after) {
  const ta = h('textarea', { class: 'input codebox', rows: 4, placeholder: '把朋友傳來的代碼或連結貼在這裡' }); ta.value = prefill;
  const msg = h('p', { class: 'muted small' });
  const go2 = async () => {
    try { const r = await receive(ta.value); s.close(); toast(r.msg); after?.(r.c); }
    catch (e) { msg.textContent = e.friendly ? e.message : '讀不出這組代碼，請整段複製再貼一次。'; }
  };
  const got = code => { ta.value = code; msg.textContent = ''; go2(); };
  // 從相簿選卡片：朋友在 LINE 傳來的卡片存到相簿後選它（同一支手機沒辦法用相機掃自己的螢幕）
  const pickIn = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => {
    const f = pickIn.files?.[0]; pickIn.value = ''; if (!f) return;
    msg.textContent = '讀卡片中…';
    try { const code = await scanImage(f); if (code) got(code); else msg.textContent = '這張圖找不到小農場的 QR code。卡片上沒有 QR code 的話，請朋友把代碼另外傳給你。'; }
    catch { msg.textContent = '讀不了這張圖，換一張試試，或請朋友傳代碼。'; }
  } });
  const scanRow = h('div', { class: 'row' }, pickIn,
    h('button', { class: 'btn grow', onclick: async () => { if (!await scanCamera(got)) msg.textContent = '沒辦法打開相機。可以改用「從相簿選卡片」，或把代碼貼在下面。'; } }, '掃描卡片'),
    h('button', { class: 'btn grow', onclick: () => pickIn.click() }, '從相簿選卡片'));
  const recent = (S.meta.sentHome || []).filter(r => r && r.code);
  const s = sheet(h('div', {}, h('h3', {}, '朋友的代碼'), h('p', { class: 'muted small' }, '朋友傳來的卡片或代碼都可以：分享卡會收養一份複本，借住卡讓朋友的動物來住一陣子，回寄卡讓你借出去的動物回家。'), scanRow, ta, msg,
    h('button', { class: 'btn primary wide', onclick: () => go2() }, '貼上'),
    recent.length ? h('h4', {}, '最近送回家的客人（回寄碼）') : null,
    ...recent.map(r => h('div', { class: 'row' }, h('span', { class: 'grow small' }, `${r.name}・${fmtDate(r.at)}`), h('button', { class: 'btn small', onclick: () => copy(shareText(r.code, 'r', r.name)) }, '複製回寄碼')))));
}
// 打開帶 #lf= 的連結：先把網址裡的代碼拿掉，再問要不要收下
export function fromLink() {
  const m = location.hash.match(/^#lf=(LF[012]\.[A-Za-z0-9_-]+)/);
  if (!m) return false;
  history.replaceState(null, '', location.pathname + location.search);
  pasteSheet(m[1], c => { import('./farm.js').then(f => { f.focus(c.id); go('farm'); }); });
  return true;
}
export const statusOf = c => c.away ? `借住中（${fmtDate(c.away.at)} 出發）` : c.guest ? `借住的客人（從${c.guest.from || '朋友'}家來）` : c.adopted ? `從${c.adopted.from || '朋友'}家收養` : '';
