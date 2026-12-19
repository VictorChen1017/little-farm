// 測試用的假 IndexedDB（只夠 js/db.js 用）：資料放在記憶體，callback 都非同步觸發。
export const DATA = new Map();
const later = f => setTimeout(f, 0);
const req = val => { const r = { result: val }; later(() => r.onsuccess?.()); return r; };
const store = () => ({
  put(v, k) { DATA.set(k, structuredClone(v)); return req(k); }, delete(k) { DATA.delete(k); return req(); }, clear() { DATA.clear(); return req(); },
  get(k) { return req(structuredClone(DATA.get(k))); }, getAllKeys() { return req([...DATA.keys()]); }, getAll() { return req([...DATA.values()].map(v => structuredClone(v))); },
});
const db = { createObjectStore() { }, transaction() { const t = { objectStore: store }; later(() => later(() => t.oncomplete?.())); return t; } };
export const fakeIDB = { open() { const r = { result: db }; later(() => { r.onupgradeneeded?.(); r.onsuccess?.(); }); return r; } };
