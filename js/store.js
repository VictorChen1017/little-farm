import * as db from './db.js';
import { toast } from './ui.js';

export const S = { meta: null, creatures: [], drawings: new Map() };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

const DEF_META = { v: 1, stars: 6, owned: ['bow', 'flower', 'partyhat', 'cake'], badges: [], album: [], sound: true, lastOpen: 0 };

export async function load() {
  S.creatures = []; S.drawings = new Map(); S.meta = null;
  for (const [k, v] of await db.all()) {
    if (k === 'meta') S.meta = v;
    else if (k.startsWith('c:')) S.creatures.push(v);
    else if (k.startsWith('d:')) S.drawings.set(v.id, v);
  }
  S.meta = { ...DEF_META, ...S.meta };
  S.creatures.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}
export const saveMeta = () => db.set('meta', S.meta);
export const saveC = c => db.set('c:' + c.id, c);
export const saveD = d => db.set('d:' + d.id, d);
export async function deleteCreature(c) {
  S.creatures = S.creatures.filter(x => x !== c);
  S.drawings.delete(c.drawingId);
  await db.del('c:' + c.id); await db.del('d:' + c.drawingId);
}
export async function deleteDrawing(id) { S.drawings.delete(id); await db.del('d:' + id); }

export const LV = [0, 10, 30, 60, 100];
export const levelOf = a => LV.filter(x => a >= x).length; // 1..5
export const visible = () => S.creatures.filter(c => !c.isDraft && !c.hidden);

export function diary(c, text) {
  c.diary.unshift({ t: Date.now(), text });
  if (c.diary.length > 30) c.diary.length = 30;
}
export function daily(c) {
  const d = todayStr();
  if (c.daily?.day !== d) c.daily = { day: d, gain: 0, gift: true };
  return c.daily;
}
export function addAff(c, n) {
  const dl = daily(c);
  const g = Math.max(0, Math.min(n, 15 - dl.gain));
  if (!g) return 0;
  const before = levelOf(c.affection);
  c.affection += g; dl.gain += g;
  const after = levelOf(c.affection);
  if (after > before) {
    diary(c, `和你更親近了（${'♥'.repeat(after)}）`);
    toast(`${c.name} 的親密度升到 ${after} 級！`);
    if (after === 5) award('lv5');
  }
  saveC(c);
  return g;
}

export const BADGES = {
  first: '畫出第一位朋友', five: '五個生態區都有住民', ten: '農場有 10 位朋友', dress: '第一次換裝',
  lv5: '和一位朋友親密度滿格', photo: '拍下第一張照片', acc: '畫了自己的飾品', fix: '修改過一次畫像',
};
export function award(id) {
  if (S.meta.badges.includes(id)) return;
  S.meta.badges.push(id); S.meta.stars += 3; saveMeta();
  toast(`獲得成就章：${BADGES[id]}（+3★）`);
}
export function checkBadges() {
  const live = S.creatures.filter(c => !c.isDraft);
  if (live.length >= 1) award('first');
  if (live.length >= 10) award('ten');
  if (new Set(live.map(c => c.habitat)).size >= 5) award('five');
}

export async function exportSave() {
  return JSON.stringify({ app: 'little-farm', v: 1, rows: await db.all() });
}
export async function importSave(text) {
  const o = JSON.parse(text);
  if (o.app !== 'little-farm' || !Array.isArray(o.rows)) throw new Error('不是這個遊戲的存檔');
  await db.replaceAll(o.rows); await load();
}
