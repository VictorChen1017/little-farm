// 極簡 IndexedDB key-value 存取
// 測試版（/beta/）用獨立的存檔，不會動到正式版
const DB = /\/beta\//.test(location.pathname) ? 'little-farm-beta' : 'little-farm', STORE = 'kv';
let dbp;
function open() {
  return dbp ||= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function tx(mode, fn) {
  const db = await open();
  return new Promise((res, rej) => {
    const t = db.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => res(out);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}
export const get = k => tx('readonly', s => s.get(k)).then(r => r.result);
export const set = (k, v) => tx('readwrite', s => { s.put(v, k); });
export const del = k => tx('readwrite', s => { s.delete(k); });
export async function all() {
  let ks, vs;
  await tx('readonly', s => { ks = s.getAllKeys(); vs = s.getAll(); });
  return ks.result.map((k, i) => [k, vs.result[i]]);
}
export const replaceAll = rows => tx('readwrite', s => { s.clear(); for (const [k, v] of rows) s.put(v, k); });
