// 把 docs/ITEMS.md 做成手機好讀的一頁（可搜尋、有圖示），放在測試版網站的 /beta/items/（不用登入就能看）。遊戲裡沒有連結，sw.js 也不快取它。
// 用法：node tools/make-items-doc.mjs && node tools/items-page.mjs [輸出資料夾，預設 items/]   → index.html ＋ icons.webp
// 需要 playwright（用遊戲自己的 art.js 畫圖示）。內容全部來自 ITEMS.md，要改請改資料表再重新產生。
import fs from 'fs';
import path from 'path';
import http from 'http';
import { createHash } from 'crypto';
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..'), out = process.argv[2] || `${ROOT}/items`;
fs.mkdirSync(out, { recursive: true });
const md = fs.readFileSync(`${ROOT}/docs/ITEMS.md`, 'utf8'), ver = md.match(/產生時的版本：(.+?)。/)[1];
const secs = Object.fromEntries(md.split(/^## /m).slice(1).map(s => [s.split('\n')[0].replace(/（.*/, ''), s]));
const rows = t => { const l = secs[t].split('\n').filter(x => x.startsWith('| ')).map(x => x.slice(2, -2).split(' | ')); const [hd, ...r] = l; return r.map(c => Object.fromEntries(hd.map((k, i) => [k, c[i].replace(/`/g, '')]))); };
const rec = {}; for (const r of rows('合成配方')) rec[r.成品.replace(/ ×\d+$/, '')] = r;
const CATS = [['材料', '材料'], ['食物', '食物'], ['特殊道具', '特殊道具'], ['珍藏', '珍藏'], ['礦物', '礦物'], ['飾品', '飾品'], ['布置小物', '布置'], ['相紙', '相紙']];
const items = CATS.flatMap(([sec, cat]) => rows(sec).filter(r => !(sec === '飾品' && r.id === 'loupe')).map(r => { const v = k => r[k] && r[k] !== '－' ? r[k] : ''; const c = sec !== '材料' && rec[r.名稱];
  return { id: r.id, n: r.名稱, cat, src: v('怎麼拿').split('、').filter(s => !/^合成(（|$)/.test(s)), use: v('用途').split('；').filter(Boolean),
    tag: [v('等級'), v('季節'), v('反應') && '反應：' + v('反應'), v('飽足') && `飽足 ${v('飽足')}`, v('親密度') && `親密度 ${r.親密度 > 0 ? '+' : ''}${r.親密度}`, v('食性')].filter(Boolean),
    rec: c ? { need: c.材料, how: c.怎麼學會, n: (c.成品.match(/ ×(\d+)$/) || [])[1] || '' } : null }; }));
const tips = secs['怎麼看機率'].split('\n').filter(l => l.startsWith('- ')).map(l => l.slice(2).replace(/\*\*/g, '')), caps = rows('每天的上限');

// 圖示：用遊戲畫面自己的畫法，拼成一張大圖
const MIME = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webmanifest': 'application/json' };
const srv = http.createServer((q, s) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0])).replace(/\/$/, '/index.html')); if (!f.startsWith(path.resolve(ROOT)) || !fs.existsSync(f)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(s); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const COLS = 12, SZ = 96, b = await chromium.launch(), p = await b.newPage();
await p.goto(`http://127.0.0.1:${srv.address().port}/`);
const png = await p.evaluate(async ([list, COLS, SZ]) => {
  const { iconEl } = await import('/js/items.js'), { ACC, drawItem } = await import('/js/acc.js');
  const cv = document.createElement('canvas'); cv.width = COLS * SZ; cv.height = Math.ceil(list.length / COLS) * SZ; const x = cv.getContext('2d');
  list.forEach(([id, cat], i) => { const ox = i % COLS * SZ, oy = Math.floor(i / COLS) * SZ;
    if (cat === '飾品' && ACC[id]) { x.save(); x.beginPath(); x.rect(ox, oy, SZ, SZ); x.clip(); x.translate(ox + SZ / 2, oy + SZ / 2); x.scale(.72, .72); drawItem(x, { a: id, x: 0, y: 0, s: 1 }); x.restore(); }
    else x.drawImage(iconEl(id, SZ / 2), ox, oy, SZ, SZ); });
  return cv.toDataURL('image/webp', .9);
}, [items.map(i => [i.id, i.cat]), COLS, SZ]);
await b.close(); srv.close();
fs.writeFileSync(`${out}/icons.webp`, Buffer.from(png.split(',')[1], 'base64'));
const json = x => JSON.stringify(x).replace(/</g, '\\u003c');
fs.writeFileSync(`${out}/index.html`, `<!DOCTYPE html>
<!-- 由 docs/ITEMS.md 產生，不要手改。ITEMS.md ${createHash('sha1').update(md).digest('hex')} -->
<html lang="zh-Hant"><head><meta charset="utf-8"><title>小農場道具文件</title>
<meta name="claude:search" content="小農場每樣道具的完整說明：怎麼拿、機率、配方、反應和用途。可以搜尋名稱或來源，也可以按分類看，點材料就會跳去那一樣。奶油色繪本風的手機頁面，像遊戲的道具圖鑑或 wiki。">
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Iansui&display=swap">
<style>
:root{--paper:#f6efe2;--card:#fffaf0;--ink:#4a3b32;--soft:#75624f;--or:#e8956b;--ye:#f3e27a;--line:#e2d5bf}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--paper);color:var(--ink);color-scheme:light;font:17px/1.55 Iansui,"PingFang TC","Noto Sans TC",sans-serif;overflow-x:clip}
main,header>div{max-width:1080px;margin:auto;padding-inline:16px}
header{background:var(--ye);padding:22px 0 18px}
h1{font-size:34px;line-height:1.1;margin:0 0 4px}header p{margin:0}
.bar{position:sticky;top:0;z-index:2;background:var(--paper);padding:12px 0 8px;border-bottom:2px dashed var(--line)}
input{width:100%;height:46px;font:inherit;font-size:17px;color:inherit;background:var(--card);border:2px solid var(--ink);border-radius:14px 18px 12px 20px;padding:0 14px}
.chips{display:flex;gap:8px;overflow-x:auto;padding:10px 2px 4px}
button{font:inherit;color:inherit;cursor:pointer}
.chips button{flex:none;min-height:44px;padding:0 14px;border:2px solid var(--ink);border-radius:22px;background:var(--card)}
.chips button[aria-pressed=true]{background:var(--or)}
:focus-visible{outline:3px solid #3f6fb5;outline-offset:2px}
details{background:var(--card);border-radius:16px;margin:16px 0;padding:4px 16px}summary{min-height:44px;line-height:44px;cursor:pointer}
details ul{margin:0 0 12px;padding-left:20px}
#n{margin:14px 0 8px;color:var(--soft)}
#list{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,320px),1fr));gap:12px;padding-bottom:60px}
article{background:var(--card);border-radius:16px 20px 14px 18px;padding:14px;scroll-margin-top:140px}
article.hit{outline:3px solid var(--or)}
.top{display:flex;gap:12px;align-items:center}h2{font-size:20px;line-height:1.25;margin:0}
.ic{flex:none;width:52px;height:52px;background:url(icons.webp) no-repeat;background-size:${COLS * 52}px auto}
.tags{color:var(--soft);font-size:15px}
h3{font-size:15px;color:var(--soft);margin:10px 0 2px;font-weight:400}
ul.s{list-style:none;margin:0;padding:0}ul.s li{display:flex;justify-content:space-between;gap:12px;border-bottom:1px dashed var(--line);padding:2px 0}ul.s b{white-space:nowrap}
.need{display:flex;flex-wrap:wrap;gap:6px}.need button,.need span{border:1.5px solid var(--ink);border-radius:12px;background:#fdeedd;min-height:36px;padding:3px 10px;display:inline-flex;align-items:center;text-align:left}.need span{border-style:dashed;background:none}
p.u{margin:0}
</style></head><body>
<header><div><h1>小農場道具文件</h1><p>${ver}，共 ${items.length} 樣</p></div></header>
<main><div class="bar"><input id="q" type="search" placeholder="搜尋名稱、來源、反應…" aria-label="搜尋道具"><div class="chips" id="c"></div></div>
<details><summary>機率怎麼看、每天的上限</summary><ul>${[...tips, ...caps.map(c => `${c.項目}：每天 ${c.每天}`)].map(t => `<li>${t.replace(/[&<]/g, c => c === '&' ? '&amp;' : '&lt;')}</li>`).join('')}</ul></details>
<p id="n" aria-live="polite"></p><div id="list"></div></main>
<script>{
const D=${json(items)},C=${COLS},$=i=>document.getElementById(i),E=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const byName=new Map(D.map((d,i)=>[d.n,i]));let cat='全部';
const CH=['全部','能合成的',...new Set(D.map(d=>d.cat))];
const src=s=>{const m=s.match(/^(.*?) ?((?:[\\d.]+%|\\d+★|×\\d+)(?:（[^）]*）)?)(.*)$/);return m&&m[1]?'<li><span>'+E(m[1])+E(m[3])+'</span><b>'+E(m[2])+'</b></li>':'<li><span>'+E(s)+'</span></li>'};
const need=t=>t.split('＋').map(p=>{const n=p.replace(/（(不消耗|會用掉)）$/,'').replace(/ ×\\d+$/,'');return byName.has(n)?'<button data-go="'+byName.get(n)+'">'+E(p)+'</button>':'<span>'+E(p)+'</span>'}).join('');
D.forEach(d=>d.t=[d.n,d.cat,...d.src,...d.use,...d.tag,d.rec?'合成 '+d.rec.need+d.rec.how:''].join(' ').toLowerCase());
$('list').innerHTML=D.map((d,i)=>'<article id="i'+i+'"><div class="top"><div class="ic" style="background-position:-'+i%C*52+'px -'+Math.floor(i/C)*52+'px"></div><div><h2>'+E(d.n)+'</h2><div class="tags">'+E([d.cat,...d.tag].join('・'))+'</div></div></div>'
+(d.rec?'<h3>合成'+(d.rec.n?'（一次 '+E(d.rec.n)+' 個）':'')+'：'+E(d.rec.how)+'</h3><div class="need">'+need(d.rec.need)+'</div>':'')
+(d.src.length?'<h3>怎麼拿</h3><ul class="s">'+d.src.map(src).join('')+'</ul>':'')
+(d.use.length?'<h3>用途</h3>'+d.use.map(u=>'<p class="u">'+E(u)+'</p>').join(''):'')+'</article>').join('');
$('c').innerHTML=CH.map(c=>'<button aria-pressed="'+(c===cat)+'">'+c+'</button>').join('');
const show=()=>{const q=$('q').value.trim().toLowerCase();let n=0;D.forEach((d,i)=>{const ok=(cat==='全部'||(cat==='能合成的'?!!d.rec:d.cat===cat))&&d.t.includes(q);const el=$('i'+i);el.hidden=!ok;el.style.order=q&&!d.n.toLowerCase().includes(q)?1:0;n+=ok});$('n').textContent=n?n+' 樣':'找不到，換個字試試'};
const pickCat=c=>{cat=c;for(const b of $('c').children)b.setAttribute('aria-pressed',b.textContent===c);show()};
$('c').onclick=e=>{const b=e.target.closest('button');if(b){pickCat(b.textContent);const y=document.querySelector('header').offsetHeight;if(scrollY>y)scrollTo(0,y)}};$('q').oninput=()=>{show();const y=document.querySelector('header').offsetHeight;if(scrollY>y)scrollTo(0,y)};
$('list').onclick=e=>{const b=e.target.closest('[data-go]');if(!b)return;$('q').value='';pickCat('全部');const a=$('i'+b.dataset.go);document.querySelector('.hit')?.classList.remove('hit');a.classList.add('hit');a.scrollIntoView({block:'start'})};
show();
}</script></body></html>
`);
console.log('寫好', out, items.length, '樣，icons.webp', fs.statSync(`${out}/icons.webp`).size >> 10, 'KB');
