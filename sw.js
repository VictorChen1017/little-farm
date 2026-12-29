// 離線快取：先用手機裡存好的版本（秒開），版本號變了才整包換新
// 每次改版把 V 加 1；新增 js 檔時加進 FILES（漏了也能玩，只是那個檔要上網拿）
const V = 170;
const PRE = 'little-farm:' + self.registration.scope + ':';
const C = PRE + V;
const FILES = [
  './',
  'index.html',
  'style.css',
  'manifest.webmanifest',
  'icon.svg',
  'icons/apple-touch-icon.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'fonts/iansui.css',
  'fonts/iansui-sub.woff2',
  'js/acc.js',
  'js/art.js',
  'js/bag.js',
  'js/backup.js',
  'js/bases.js',
  'js/booth.js',
  'js/card.js',
  'js/changelog.js',
  'js/coach.js',
  'js/codex.js',
  'js/db.js',
  'js/devtools.js',
  'js/draw.js',
  'js/editor.js',
  'js/farm.js',
  'js/fish.js',
  'js/flows.js',
  'js/games.js',
  'js/gold.js',
  'js/rock.js',
  'js/request.js',
  'js/goals.js',
  'js/pals.js',
  'js/firefly.js',
  'js/library.js',
  'js/minerals.js',
  'js/opening.js',
  'js/special.js',
  'js/decor.js',
  'js/guide.js',
  'js/hunt.js',
  'js/huntmath.js',
  'js/intro.js',
  'js/items.js',
  'js/lendtour.js',
  'js/lineart.js', 'js/moon.js',
  'js/upload.js',
  'js/loot.js',
  'js/main.js',
  'js/render.js',
  'js/sound.js',
  'js/tourcard.js',
  'js/store.js',
  'js/ui.js',
  'js/unlock.js',
  'js/version.js',
  'js/wardrobe.js',
  'js/weather.js',
  'js/season.js',
  'js/seasonnote.js',
  'js/share.js',
  'js/sharecard.js',
  'js/bagfly.js',
  'js/vendor/gifenc.js',
  'js/vendor/qrcode.js',
  'js/vendor/jsqr.js',
  'js/zip.js'
];
// 新版：先把整包檔案抓好放進新快取，抓齊才換上
// 第一次安裝：剛載入過的檔案直接從瀏覽器快取拿，不重複下載；之後的改版才強制重抓
self.addEventListener('install', e => e.waitUntil(caches.keys().then(ks => ks.some(k => k.startsWith(PRE))).then(upd =>
  caches.open(C).then(c => c.addAll(FILES.map(f => new Request(f, { cache: upd ? 'reload' : 'default' }))))).then(() => self.skipWaiting())));
// 換上後刪掉同一個網址範圍的舊快取（正式版、測試版各管各的）
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith(PRE) && k !== C) || k.startsWith('little-farm-v')).map(k => caches.delete(k)))).then(() => self.clients.claim())));
const FONT = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || !(u.origin === location.origin || FONT.test(r.url))) return;
  if (u.origin === location.origin && !u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  if (u.origin === location.origin && /\/beta\//.test(u.pathname) && !/\/beta\//.test(self.registration.scope)) return; // 正式版的 SW 不管測試版
  if (u.origin === location.origin && u.pathname.startsWith(new URL('items/', self.registration.scope).pathname)) return; // 道具文件（items/）不是遊戲的一部分：不攔、不快取
  const key = r.mode === 'navigate' ? new Request('./') : r;
  e.respondWith(caches.open(C).then(c => c.match(key, { ignoreSearch: r.mode === 'navigate' }).then(hit => hit || fetch(r).then(res => {
    if (res.ok || res.type === 'opaque') c.put(key, res.clone());
    return res;
  }))));
});
