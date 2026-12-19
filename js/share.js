// 5.1 角色分享與借住：把一隻動物變成一串代碼（不用伺服器）。
// 代碼 = 'LF1.' + base64url(deflate-raw(JSON))；手機不支援壓縮時用 'LF0.'（沒壓縮）。
// 種類 t：'a' 分享複本（朋友收養一份，原主不變）、'l' 借住（原主那邊標成借住中）、'r' 回寄碼（朋友送回家時產生）。
// 存檔只加欄位：c.adopted = { from, src, at }（收養來的複本）、c.away = { k, at }（借出去了）、
// c.guest = { from, k, src, at, aff0 }（借住在我家的客人）；S.meta.sentHome = [{ k, name, code, at }]（最近產生的回寄碼，防止沒複製到）。
import { S, uid, saveC, saveD, saveMeta, diary, deleteCreature } from './store.js';
import { h, sheet, toast, confirmSheet, go, fmtDate } from './ui.js';
import { BASES, BIOMES, MOVES } from './bases.js';
import { ACC } from './acc.js';
import { bOpen } from './unlock.js';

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

export async function pack(obj) {
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream === 'function') { try { return 'LF1.' + b64u(await pipe(raw, CompressionStream)); } catch { } }
  return 'LF0.' + b64u(raw);
}
const bad = msg => Object.assign(new Error(msg), { friendly: true });
export async function unpack(text) {
  let code = String(text || '').trim();
  const m = code.match(/LF[01]\.[A-Za-z0-9_-]+/); // 貼上時可能夾著別的字或整個連結
  if (!m) throw bad('這看起來不是小農場的代碼，請整段複製再貼一次。');
  code = m[0];
  if (code.length > CODE_MAX) throw bad('這組代碼太長了，可能貼錯了。');
  let bytes;
  try { bytes = unb64u(code.slice(4)); } catch { throw bad('代碼裡有看不懂的字，可能少複製了一段。'); }
  if (code[2] === '1') {
    if (typeof DecompressionStream !== 'function') throw bad('這支手機的瀏覽器太舊，打不開這組代碼，更新一下系統再試試。');
    try { bytes = await inflate(bytes); } catch (e) { throw e.friendly ? e : bad('代碼好像不完整，可能少複製了一段。'); }
  }
  let o; try { o = JSON.parse(new TextDecoder().decode(bytes)); } catch { throw bad('代碼好像不完整，可能少複製了一段。'); }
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
const slim = ops => ops.map(op => op.points ? { ...op, points: op.points.map(p => p.map((v, i) => typeof v !== 'number' ? v : i < 2 ? Math.round(v) : Math.round(v * 10) / 10)) } : op);
const builtinOutfits = c => (c.outfits || [[], [], []]).map(o => (o || []).filter(it => it && ACC[it.a]));
export function payload(c, t, k) {
  const d = S.drawings.get(c.drawingId);
  return { v: 1, t, o: S.meta.owner || '', id: c.id, k, c: { name: c.name, base: c.base, habitat: c.habitat, move: c.move, diet: c.diet, traits: c.traits || [], affection: t === 'l' ? c.affection || 0 : 0, outfits: builtinOutfits(c), outfit: c.outfit || 0 }, d: slim(d?.ops || []) };
}
const linkOf = code => code.length <= LINK_MAX ? location.origin + location.pathname + '#lf=' + code : null;

async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('複製好了，貼給朋友吧'); return; } catch { }
  toast('沒辦法自動複製，請長按上面的文字框全選複製');
}
// 顯示代碼：文字框（可全選）＋ 複製代碼 ＋ 複製連結 ＋ 分享（手機有分享面板時）
function codeSheet(title, note, code, onClose) {
  const link = linkOf(code), ta = h('textarea', { class: 'input codebox', readonly: true, rows: 4 }); ta.value = code;
  ta.addEventListener('focus', () => ta.select());
  return sheet(h('div', {}, h('h3', {}, title), h('p', { class: 'muted small' }, note), ta,
    link ? null : h('p', { class: 'muted small' }, '這隻畫得很細，代碼比較長，就不做成連結了，請複製代碼給朋友。'),
    h('div', { class: 'row wrap' },
      h('button', { class: 'btn primary', onclick: () => copy(code) }, '複製代碼'),
      link ? h('button', { class: 'btn', onclick: () => copy(link) }, '複製連結') : null,
      navigator.share ? h('button', { class: 'btn', onclick: () => navigator.share({ text: link || code }).catch(() => { }) }, '分享…') : null)), { onClose });
}

// ---- 原主人這邊 ----
export function shareMenu(c, after) {
  if (c.guest) return toast('牠是借住在這裡的客人，不能再分享出去喔');
  const s = sheet(h('div', {}, h('h3', {}, `分享 ${c.name}`),
    h('div', { class: 'card' }, h('b', {}, '送朋友一份複本'), h('p', { class: 'muted small' }, '朋友貼上代碼就會收養一隻一模一樣的，牠還是會留在你的農場。'),
      h('button', { class: 'btn primary', onclick: async () => { s.close(); codeSheet('分享代碼', `把代碼或連結傳給朋友，朋友在「圖鑑 → 朋友的代碼」貼上就能收養 ${c.name} 的複本。`, await pack(payload(c, 'a'))); } }, '產生分享代碼')),
    h('div', { class: 'card' }, h('b', {}, '借住到朋友家'), h('p', { class: 'muted small' }, `${c.name} 會去朋友的農場住一陣子，這段時間不在你的農場。朋友送牠回家時會給你一組回寄碼，貼上就會帶著日記和親密度回來。`),
      h('button', { class: 'btn', onclick: () => confirmSheet(`讓 ${c.name} 去朋友家住一陣子？`, '出發', async () => {
        const k = uid(); c.away = { k, at: Date.now() }; diary(c, '出發去朋友的農場住一陣子'); await saveC(c);
        codeSheet('借住代碼', `把代碼傳給朋友，朋友在「圖鑑 → 朋友的代碼」貼上，${c.name} 就會住過去。想反悔也可以在圖鑑叫牠回來。`, await pack(payload(c, 'l', k)), after);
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
    const g = c.guest, code = await returnCode(c);
    S.meta.sentHome = [{ k: g.k, name: c.name, code, at: Date.now() }, ...(S.meta.sentHome || [])].slice(0, 5); await saveMeta();
    await deleteCreature(c); after?.();
    codeSheet('回寄碼', `${c.name} 出發回家了。把回寄碼傳給${g.from || '朋友'}，對方貼上就會收到牠在這裡的日記和親密度。之後也可以在「朋友的代碼」再複製一次。`, code);
  });
}
// 圖鑑上的「朋友的代碼」：貼上代碼收養、接客人、收回寄碼
export function pasteSheet(prefill = '', after) {
  const ta = h('textarea', { class: 'input codebox', rows: 4, placeholder: '把朋友傳來的代碼或連結貼在這裡' }); ta.value = prefill;
  const msg = h('p', { class: 'muted small' });
  const recent = (S.meta.sentHome || []).filter(r => r && r.code);
  const s = sheet(h('div', {}, h('h3', {}, '朋友的代碼'), h('p', { class: 'muted small' }, '分享代碼會收養一份複本；借住代碼會讓朋友的動物來住一陣子；回寄碼會讓你借出去的動物回家。'), ta, msg,
    h('button', { class: 'btn primary wide', onclick: async () => {
      try { const r = await receive(ta.value); s.close(); toast(r.msg); after?.(r.c); }
      catch (e) { msg.textContent = e.friendly ? e.message : '讀不出這組代碼，請整段複製再貼一次。'; }
    } }, '貼上'),
    recent.length ? h('h4', {}, '最近送回家的客人（回寄碼）') : null,
    ...recent.map(r => h('div', { class: 'row' }, h('span', { class: 'grow small' }, `${r.name}・${fmtDate(r.at)}`), h('button', { class: 'btn small', onclick: () => copy(r.code) }, '複製回寄碼')))));
}
// 打開帶 #lf= 的連結：先把網址裡的代碼拿掉，再問要不要收下
export function fromLink() {
  const m = location.hash.match(/^#lf=(LF[01]\.[A-Za-z0-9_-]+)/);
  if (!m) return false;
  history.replaceState(null, '', location.pathname + location.search);
  pasteSheet(m[1], c => { import('./farm.js').then(f => { f.focus(c.id); go('farm'); }); });
  return true;
}
export const statusOf = c => c.away ? `借住中（${fmtDate(c.away.at)} 出發）` : c.guest ? `借住的客人（從${c.guest.from || '朋友'}家來）` : c.adopted ? `從${c.adopted.from || '朋友'}家收養` : '';
