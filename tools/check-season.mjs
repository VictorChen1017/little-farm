// 四季日期檢查：node tools/check-season.mjs
globalThis.location={pathname:'/little-farm/',hostname:'x'};
const { seasonOf } = await import(new URL('../js/season.js', import.meta.url));
const T=[[2027,3,1,'spring',null],[2027,6,1,'summer',null],[2027,9,1,'autumn',null],[2026,12,1,'winter','xmas'],[2027,1,15,'winter','ny'],[2026,12,24,'winter','xmas'],[2026,12,31,'winter','ny'],[2027,2,20,'winter','ny'],[2027,2,21,'winter',null],[2027,3,1,'spring',null],[2028,2,10,'winter',null],[2028,2,9,'winter','ny'],[2026,11,30,'autumn',null]];
let bad=0; for (const [y,m,d,s,f] of T){const r=seasonOf(new Date(y,m-1,d)); const ok=r.season===s&&r.fest===f; if(!ok)bad++; console.log(ok?'✓':'✗',`${y}-${m}-${d}`,r.season,r.fest);} process.exit(bad?1:0);
