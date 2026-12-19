// 5.1 心情、精神檢查：node tools/check-stats.mjs
import { fakeIDB } from './fake-idb.mjs';
const fn = () => FAKE;
const FAKE = new Proxy(fn, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : k === 'length' ? 0 : k === Symbol.iterator ? function* () { } : FAKE, apply: () => FAKE, construct: () => FAKE, set: () => true, has: () => true });
for (const k of ['document', 'window', 'navigator', 'localStorage', 'AudioContext', 'webkitAudioContext', 'Element', 'HTMLElement', 'Node']) if (!(k in globalThis)) globalThis[k] = FAKE;
globalThis.indexedDB = fakeIDB; globalThis.location = { pathname: '/x/beta/', hostname: 'localhost' };
const { curMood, addMood, curEnergy, addEnergy, curFull } = await import(new URL('../js/store.js', import.meta.url));
let bad = 0; const ok = (c, m) => { console.log(c ? '✓' : '✗', m); if (!c) bad++; };
const old = { name: '舊', affection: 30 };
ok(curMood(old) === 75 && curEnergy(old) === 85, `舊存檔沒有欄位：心情 ${curMood(old)}、精神 ${curEnergy(old)}`);
const away = { mood: 90, moodAt: Date.now() - 5 * 864e5, energy: 90, energyAt: Date.now() - 5 * 864e5, affection: 30 };
ok(curMood(away) === 50, `5 天沒上線：心情 ${curMood(away)}（下限 50）`);
const e = curEnergy(away); ok(e >= 50 && e <= 100, `5 天沒上線：精神 ${e.toFixed(1)}（50～100）`);
ok(away.affection === 30, '親密度不會因為沒上線而下降');
const c = { mood: 95 }; addMood(c, 20); ok(c.mood === 100, '心情最多 100');
const w = { mood: 'abc', energy: NaN }; ok(Number.isFinite(curMood(w)) && Number.isFinite(curEnergy(w)), `壞值不會變 NaN：${curMood(w)}、${curEnergy(w)}`);
addEnergy(w, 5); ok(Number.isFinite(w.energy), '加精神後是數字');
{ const RealNow = Date.now, t0 = new Date(2027, 0, 5, 8).getTime(); Date.now = () => t0; const n = { name: '新' }; curEnergy(n); curMood(n);
  Date.now = () => t0 + 10 * 3.6e6; const e10 = curEnergy(n), m10 = curMood(n); Date.now = RealNow;
  ok(e10 < 85 && e10 >= 50, `新動物白天過 10 小時：精神 85 → ${e10.toFixed(1)}（會累、會打盹）`); ok(m10 < 75, `心情 75 → ${m10}`); }
{ const f = { mood: 60, moodAt: Date.now() + 864e5 }; ok(curMood(f) === 60, `手機時間往回調（moodAt 在未來）：心情 ${curMood(f)}，不會變高`); }
console.log(bad ? `有 ${bad} 項沒過` : '心情、精神全部通過'); process.exit(bad ? 1 : 0);
