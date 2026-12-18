// 遊戲音效：全部用 Web Audio 即時合成，不載任何音檔。
// 基調是音樂盒／拇指琴（介面、獎勵、採集）；特別時刻才用管樂與輕音樂：
//   小號/法國號 = 新地圖、成就階段完成；長笛 = 親密度升級、新朋友放進農場；
//   整個管樂團 = 麥克風/演唱會門票跳舞；鈴鐺（聖誕風）= 生日開場；鋼琴/吉他 = 夜晚、相簿、日記。
// 每個生態區有自己的環境音（風、水、蟲鳥），設定裡可以分開關。
import { S } from './store.js';

let ac, master, sfx, amb, wet, noiseBuf, hushed = false;
const on = () => S.meta?.sound !== false;
const ambOn = () => S.meta?.amb !== false;
const vol = () => S.meta?.vol ?? .8;
const mf = m => 440 * 2 ** ((m - 69) / 12); // MIDI 音高 → 頻率

function ctx() {
  if (ac) return ac;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  ac = new AC();
  master = ac.createGain();
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  master.connect(comp).connect(ac.destination);
  sfx = ac.createGain(); sfx.connect(master);
  amb = ac.createGain(); amb.gain.value = 0; amb.connect(master); // 從 0 開始，再慢慢調到該有的音量
  // 小小的回音，讓音樂盒有一點空間感
  wet = ac.createGain(); wet.gain.value = .22;
  const dl = ac.createDelay(1), fb = ac.createGain(), lp = ac.createBiquadFilter();
  dl.delayTime.value = .19; fb.gain.value = .3; lp.type = 'lowpass'; lp.frequency.value = 2600;
  wet.connect(dl).connect(lp).connect(fb).connect(dl); lp.connect(master);
  sfx.connect(wet);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVol();
  return ac;
}
export function applyVol() {
  if (!ac) return;
  const t = ac.currentTime;
  master.gain.setTargetAtTime(on() ? vol() : 0, t, .05);
  amb.gain.setTargetAtTime(ambOn() && !hushed ? .55 : 0, t, .3);
}
const ready = () => on() && ctx() && ac.state === 'running';

// iOS / Safari：要在第一次點擊時把聲音「解鎖」；切到背景就暫停省電
function unlock() {
  const c = ctx(); if (!c) return;
  if (c.state !== 'running') c.resume().then(applyScene).catch(() => { });
  try { const b = c.createBufferSource(); b.buffer = c.createBuffer(1, 1, 22050); b.connect(c.destination); b.start(0); } catch { }
  if (c.state === 'running') applyScene();
}
for (const t of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(t, unlock, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  if (document.hidden) ac.suspend().catch(() => { }); else ac.resume().then(applyScene).catch(() => { });
});

// ── 樂器 ──
function env(g, t, a, peak, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
function tone(type, f, t, a, peak, dec, dest = sfx) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f;
  env(g, t, a, peak, dec); o.connect(g).connect(dest); o.start(t); o.stop(t + a + dec + .05); return o;
}
// 音樂盒：純音 + 很快消失的高泛音（金屬齒的「叮」）
function box(m, t, v = 1, dest = sfx) {
  const f = mf(m); tone('sine', f, t, .003, .16 * v, 1.1, dest); tone('sine', f * 4, t, .002, .05 * v, .18, dest); tone('sine', f * 2, t, .003, .03 * v, .5, dest);
}
// 拇指琴：比較木頭、比較短
function kalimba(m, t, v = 1) { const f = mf(m); tone('sine', f, t, .004, .18 * v, .45); tone('sine', f * 5.4, t, .001, .04 * v, .06); }
// 管樂：鋸齒波 + 慢慢打開的濾波（銅管的「噗～」），可加抖音
function wind(type, m, t, len, v, cut, vib = 4, dest = sfx) {
  const f = mf(m), o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(), lfo = ac.createOscillator(), lg = ac.createGain();
  o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.Q.value = 1;
  lp.frequency.setValueAtTime(cut * .35, t); lp.frequency.linearRampToValueAtTime(cut, t + .07);
  lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * vib / 1000, t + len * .6); lfo.connect(lg).connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + .045); g.gain.setValueAtTime(v * .8, t + Math.max(.06, len - .06)); g.gain.exponentialRampToValueAtTime(0.0001, t + len + .12);
  o.connect(lp).connect(g).connect(dest); o.start(t); lfo.start(t); o.stop(t + len + .2); lfo.stop(t + len + .2);
}
const horn = (m, t, len, v = .09) => wind('sawtooth', m, t, len, v, mf(m) * 5);
const tuba = (m, t, len, v = .12) => wind('triangle', m, t, len, v, 500, 0);
function flute(m, t, len, v = .12) {
  wind('sine', m, t, len, v, 6000, 9);
  const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
  n.buffer = noiseBuf; bp.type = 'bandpass'; bp.frequency.value = mf(m) * 2; bp.Q.value = 3;
  env(g, t, .04, v * .18, len); n.connect(bp).connect(g).connect(sfx); n.start(t, Math.random()); n.stop(t + len + .1);
}
function drum(t, kind = 'snare', v = .3) {
  if (kind === 'kick') { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(45, t + .15); env(g, t, .002, v, .2); o.connect(g).connect(sfx); o.start(t); o.stop(t + .3); return; }
  const n = ac.createBufferSource(), hp = ac.createBiquadFilter(), g = ac.createGain();
  n.buffer = noiseBuf; hp.type = 'highpass'; hp.frequency.value = kind === 'hat' ? 6000 : 1400;
  env(g, t, .002, v * (kind === 'hat' ? .3 : .5), kind === 'hat' ? .05 : .13); n.connect(hp).connect(g).connect(sfx); n.start(t, Math.random()); n.stop(t + .25);
}
function piano(m, t, v = 1, dest = sfx) { const f = mf(m); tone('triangle', f, t, .004, .07 * v, 1.6, dest); tone('sine', f, t, .004, .1 * v, 1.9, dest); tone('sine', f * 2, t, .003, .025 * v, .6, dest); }
function guitar(m, t, v = 1) {
  const f = mf(m), o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 8, t); lp.frequency.exponentialRampToValueAtTime(f * 1.2, t + .5);
  env(g, t, .003, .1 * v, 1.1); o.connect(lp).connect(g).connect(sfx); o.start(t); o.stop(t + 1.2);
}
// 鈴鐺（鐘琴）：亮的基音 + 不和諧的金屬泛音，尾音長長的
function bell(m, t, v = 1, dest = sfx) {
  const f = mf(m);
  tone('sine', f, t, .002, .12 * v, 1.7, dest); tone('sine', f * 2, t, .002, .045 * v, .9, dest);
  tone('sine', f * 2.76, t, .001, .03 * v, .45, dest); tone('sine', f * 5.4, t, .001, .018 * v, .18, dest);
}
// 雪橇鈴：三個固定的高音同時輕輕「鈴」一下（固定音高、不隨機，聽起來才乾淨，不會變成一團亂）
function jingle(t, v = 1) { [5600, 6720, 7900].forEach((f, k) => tone('sine', f, t + k * .012, .001, .008 * v, .12)); }
// 依拍子播一串音：[音高, 第幾拍, 長幾拍]
function seq(inst, notes, bpm, t0, v) { const b = 60 / bpm; for (const [m, at, len = 1] of notes) if (m) inst(m, t0 + at * b, len * b, v); }

// ── 舊的 blip() 都轉到這裡：對到五聲音階的音樂盒，整個遊戲聽起來同一個調 ──
const PENTA = [0, 2, 4, 7, 9];
function snap(f) { let m = Math.round(69 + 12 * Math.log2(f / 440)); m = Math.max(60, Math.min(96, m)); while (!PENTA.includes(m % 12)) m--; return m; }
export function blip(f = 660, d = 0.12, type = 'sine') {
  if (!ready()) return;
  const t = ac.currentTime + .01;
  if (f < 350) { // 睡著、醉倒、弓弦：低低的木頭聲往下滑
    kalimba(snap(f * 2), t, .9); if (d >= .3) kalimba(snap(f * 2) - 5, t + .22, .7); return;
  }
  if (type === 'square') return kalimba(snap(f), t, .7); // 快門、魚咬鉤：短促一聲
  const m = snap(f); box(m, t); if (d >= .15) box(m + 7, t + .09, .6);
}

// ── 各種時刻 ──
export function tick() { if (ready()) kalimba(84, ac.currentTime + .005, .35); }
export function chime() { // 成就章、獎勵
  if (!ready()) return; const t = ac.currentTime + .02;
  [72, 76, 79, 84].forEach((m, i) => box(m, t + i * .09, .9));
}
export function fanfare(kind = 'map') { // 小號／法國號：新地圖、成就階段完成
  if (!ready()) return; const t = ac.currentTime + .05;
  if (kind === 'map') {
    seq(horn, [[67, 0, .5], [72, .5, .5], [76, 1, .5], [79, 1.5, 2]], 132, t);
    seq(horn, [[60, 1.5, 2]], 132, t, .06); seq(tuba, [[48, 0, 1.5], [43, 1.5, 2]], 132, t);
    box(91, t + 1.5 * 60 / 132, .6);
  } else {
    seq(horn, [[72, 0, .33], [72, .33, .33], [72, .67, .33], [76, 1, 1], [74, 2, .5], [76, 2.5, .5], [79, 3, 2.5]], 140, t);
    seq(horn, [[64, 3, 2.5]], 140, t, .06); seq(tuba, [[48, 0, 1], [55, 1, 1], [43, 2, 1], [48, 3, 2.5]], 140, t);
    drum(t + 3 * 60 / 140, 'kick', .35);
  }
}
export function flutePhrase(kind = 'lv') { // 長笛：親密度升級、新朋友放進農場
  if (!ready()) return; const t = ac.currentTime + .05;
  if (kind === 'lv') { seq(flute, [[76, 0, .5], [79, .5, .5], [81, 1, .5], [84, 1.5, 1.5]], 120, t); box(88, t + 1.5 * .5, .5); }
  else {
    seq(flute, [[79, 0, .5], [81, .5, .5], [84, 1, .5], [86, 1.5, .5], [88, 2, 2]], 112, t);
    [60, 64, 67, 72].forEach((m, i) => box(m, t + i * .27, .55));
  }
}
export function band(kind = 'dance') { // 整個管樂團：跳舞（'birthday' 轉給鈴鐺版生日快樂歌）
  if (!ready()) return; const t = ac.currentTime + .08;
  if (kind === 'birthday') return bdaySong();
  // 跳舞：輕快的兩小節進行曲，大約 4 秒
  const b = 60 / 150;
  seq(horn, [[72, 0, .5], [76, .5, .5], [79, 1, 1], [76, 2, .5], [79, 2.5, .5], [84, 3, 1], [81, 4, .5], [79, 4.5, .5], [76, 5, .5], [79, 5.5, .5], [84, 6, 2]], 150, t, .07);
  seq(flute, [[84, 0, 1], [88, 1, 1], [91, 3, 1], [88, 6, 2]], 150, t, .06);
  seq(tuba, [[48, 0], [55, 1], [48, 2], [55, 3], [53, 4], [55, 5], [48, 6, 2]], 150, t);
  for (let k = 0; k < 8; k++) { drum(t + k * b, k % 2 ? 'snare' : 'kick', .3); drum(t + (k + .5) * b, 'hat', .25); }
}
// ── 生日開場：聖誕風的鈴鐺 ──
// 不一次把整首歌排進聲音時鐘：iPhone 剛解鎖時時鐘會突然往前跳，一次排好的音符就會全部擠在同一瞬間響（一陣很亂的聲音）。
// 改成「邊播邊排」：用畫面的時鐘對時，每 0.09 秒只排接下來 0.35 秒的音；已經來不及的音直接跳過，不補播。
// 同一時間只會有一條生日音軌：開始新的就先停掉舊的（前奏不會疊到主旋律上）。
let track = null;
function playTrack(evs, from = 0) {
  stopTrack(); evs.sort((a, b) => a[0] - b[0]);
  const t0 = performance.now() - from * 1000 + 100, me = { i: 0, id: 0 };
  const step = () => {
    if (track !== me) return;
    if (ready()) {
      const now = performance.now(), ct = ac.currentTime;
      while (me.i < evs.length) {
        const [at, fn] = evs[me.i], d = (t0 + at * 1000 - now) / 1000;
        if (d > .35) break;
        me.i++;
        if (d > -.08) fn(ct + Math.max(.03, d));
      }
    }
    if (me.i < evs.length) me.id = setTimeout(step, 90); else track = null;
  };
  track = me; step();
}
export function stopTrack() { if (track) clearTimeout(track.id); track = null; }
// 前奏（第一張字卡）：鈴鐺一拍一個音往上爬、雪橇鈴輕輕跟著拍子，大約 3 秒，留一點餘音接到第二張卡的主旋律。
// from：第一張卡已經出現幾秒了（晚一點才解鎖聲音時，從同一個位置接著放，不會拖到主旋律）
export function bdayIntro(from = 0) {
  if (!ready()) return; const ev = [], b = .5; // 和主旋律同一個速度（每拍 0.5 秒）
  // 鈴鐺慢慢往上爬：Do Mi Sol Do，再 Si Re，停在 Sol 前面等主旋律進來
  [[72, 1], [76, 2], [79, 3], [84, 4], [83, 5.5], [86, 6]].forEach(([m, at]) => ev.push([at * b, t => bell(m + 12, t, .6)]));
  ev.push([1 * b, t => piano(48, t, .45)], [5.5 * b, t => piano(43, t, .45)]);
  for (let k = 2; k <= 7; k++) { const v = .3 + k * .06; ev.push([k * b, t => jingle(t, v)]); }
  playTrack(ev, from);
}
// 生日快樂歌（公版旋律），3/4 拍、每分鐘 120 拍，大約 13 秒：鈴鐺唱主旋律，音樂盒和鋼琴墊華爾滋伴奏，每拍搖雪橇鈴
export function bdaySong() {
  if (!ready()) return; const b = 60 / 120, ev = [];
  const mel = [[67, 0, .75], [67, .75, .25], [69, 1], [67, 2], [72, 3], [71, 4, 2],
    [67, 6, .75], [67, 6.75, .25], [69, 7], [67, 8], [74, 9], [72, 10, 2],
    [67, 12, .75], [67, 12.75, .25], [79, 13], [76, 14], [72, 15], [71, 16], [69, 17, 2],
    [77, 19, .75], [77, 19.75, .25], [76, 20], [72, 21], [74, 22], [72, 23, 3]];
  for (const [m, at] of mel) ev.push([at * b, t => { bell(m + 12, t, .9); box(m, t, .35); }]);
  // 每小節：第一拍低音，第二、三拍和弦（C / G / F）
  const C = [60, 64, 67], G = [59, 62, 67], F = [60, 65, 69];
  const bars = [[1, 48, C], [4, 43, G], [7, 43, G], [10, 48, C], [13, 48, C], [16, 41, F], [20, 48, C], [22, 43, G]];
  for (const [at, root, ch] of bars) {
    ev.push([at * b, t => piano(root, t, .55)]);
    const n = at === 20 || at === 22 ? 2 : 3;
    for (let k = 1; k < n; k++) ev.push([(at + k) * b, t => ch.forEach(m => box(m, t, .16))]);
  }
  ev.push([23 * b, t => piano(48, t, .6)]);
  [72, 76, 79, 84].forEach((m, i) => ev.push([(23 + i * .12) * b, t => bell(m + 12, t, .45)]));
  const down = [1, 4, 7, 10, 13, 16, 20, 23];
  for (let k = 1; k <= 25; k++) { const v = down.includes(k) ? .9 : .45; ev.push([k * b, t => jingle(t, v)]); }
  playTrack(ev);
}
export function soft(kind) { // 輕音樂：相簿＝鋼琴、日記＝吉他
  if (!ready()) return; const t = ac.currentTime + .03;
  if (kind === 'album') [60, 64, 67, 71, 74].forEach((m, i) => piano(m, t + i * .16, .9));
  else [55, 59, 62, 67, 71].forEach((m, i) => guitar(m, t + i * .11, .9));
}

// ── 環境音：每個生態區一組配方（風、水、溪、雨 是持續的；鳥、蟲、蛙 是隨機冒出來的） ──
const MIX = {
  snow: { wind: .9 }, taiga: { wind: .55, bird: .3 }, house: { wind: .12, bird: .35 },
  meadow: { wind: .22, bird: .4, bug: .4 }, forest: { wind: .35, bird: .9 }, swamp: { water: .35, frog: .7 },
  river: { stream: .9, bird: .25 }, pond: { water: .55, frog: .35, bird: .2 }, savanna: { wind: .5, bug: .55 }, desert: { wind: .65 },
};
let layers = null, want = { id: null, night: false, rain: false }, cur = '', timer = null, lastPiano = 0;
function noiseLayer(type, f, q, lfoHz, lfoAmt) {
  const n = ac.createBufferSource(), flt = ac.createBiquadFilter(), g = ac.createGain(), mod = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain();
  n.buffer = noiseBuf; n.loop = true; flt.type = type; flt.frequency.value = f; flt.Q.value = q; g.gain.value = 0; mod.gain.value = 1 - lfoAmt;
  lfo.frequency.value = lfoHz; lg.gain.value = lfoAmt; lfo.connect(lg).connect(mod.gain);
  n.connect(flt).connect(mod).connect(g).connect(amb); n.start(0, Math.random() * 2); lfo.start();
  return { g, stop: () => { try { n.stop(); lfo.stop(); } catch { } } };
}
function buildLayers() {
  layers = {
    wind: noiseLayer('bandpass', 420, .6, .11, .6),
    water: noiseLayer('lowpass', 520, .5, .3, .35),
    stream: noiseLayer('bandpass', 1500, .8, 1.7, .3),
    rain: noiseLayer('highpass', 2600, .3, .05, .1),
  };
}
// 鳥叫：低一點、柔一點的「啾—啾」，沒有尖銳的高頻
function chirp(t, v) { const f = 1500 + Math.random() * 700, o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(); o.type = 'sine'; lp.type = 'lowpass'; lp.frequency.value = 2600; const n = 1 + (Math.random() * 2 | 0); for (let k = 0; k < n; k++) { const s = t + k * .32; o.frequency.setValueAtTime(f, s); o.frequency.linearRampToValueAtTime(f * 1.18, s + .12); o.frequency.linearRampToValueAtTime(f * 1.05, s + .22); g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(.022 * v, s + .05); g.gain.linearRampToValueAtTime(0.0001, s + .24); } o.connect(lp).connect(g).connect(amb); o.start(t); o.stop(t + n * .32 + .1); }
// 蟋蟀：用帶通的雜訊做沙沙的「唧唧」，不是純音
function cricket(t, v) { const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseBuf; bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 6; g.gain.value = 0; for (let k = 0; k < 3; k++) { const s = t + k * .09; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(.05 * v, s + .02); g.gain.linearRampToValueAtTime(0, s + .06); } n.connect(bp).connect(g).connect(amb); n.start(t, Math.random()); n.stop(t + .35); }
function frog(t, v) { const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(110, t + .18); lp.type = 'lowpass'; lp.frequency.value = 600; env(g, t, .01, .09 * v, .2); o.connect(lp).connect(g).connect(amb); o.start(t); o.stop(t + .25); if (Math.random() < .5) frog(t + .28, v * .8); }
// 草叢：原本的高音「嗶—」換成輕輕的草葉沙沙聲
function bug(t, v) { const n = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseBuf; bp.type = 'bandpass'; bp.frequency.value = 1800 + Math.random() * 800; bp.Q.value = .9; env(g, t, .35, .05 * v, 1); n.connect(bp).connect(g).connect(amb); n.start(t, Math.random()); n.stop(t + 1.5); }
function applyScene() {
  if (!ac || ac.state !== 'running' || !on()) return;
  if (!want.id) { if (layers) for (const k in layers) layers[k].g.gain.setTargetAtTime(0, ac.currentTime, .5); return; }
  if (!layers) buildLayers();
  const m = MIX[want.id] || {}, t = ac.currentTime;
  for (const k of ['wind', 'water', 'stream']) layers[k].g.gain.setTargetAtTime((m[k] || 0) * (k === 'wind' && want.night ? .7 : 1), t, .8);
  layers.rain.g.gain.setTargetAtTime(want.rain ? .35 : 0, t, .8);
  timer ||= setInterval(sprinkle, 400);
}
// 每 0.4 秒擲一次骰子，決定要不要冒出一聲鳥叫、蟲鳴、蛙聲；夜裡偶爾有幾個鋼琴音
function sprinkle() {
  if (!want.id || !ready() || !ambOn() || document.hidden) return;
  const m = MIX[want.id] || {}, t = ac.currentTime + .05, r = Math.random;
  if (!want.night && !want.rain && m.bird && r() < .05 * m.bird) chirp(t, m.bird);
  if (!want.night && m.bug && r() < .06 * m.bug) bug(t, m.bug);
  if (m.frog && r() < .05 * m.frog * (want.night ? 1.6 : 1)) frog(t, m.frog);
  if (want.night && want.id !== 'snow' && r() < .25) cricket(t, .8);
  if (want.night && t - lastPiano > 22 && r() < .04) {
    lastPiano = t; const root = [60, 62, 65, 67][r() * 4 | 0];
    [0, 4, 7, 12].slice(0, 2 + (r() * 3 | 0)).forEach((iv, i) => piano(root + iv + (iv === 4 && root % 12 !== 0 ? -1 : 0), t + i * .5, .45, amb));
  }
}
// 農場每一幀呼叫：畫面中間是哪一區、是不是晚上、有沒有下雨。沒變就什麼都不做
export function scene(id, night = false, rain = false) {
  const k = `${id}|${night}|${rain}`; if (k === cur) return; cur = k;
  want = { id, night, rain }; applyScene();
}
export function stopScene() { scene(null); }
// 開場動畫用：現在能不能出聲；在點擊當下叫醒聲音（iPhone 要使用者手勢）
export const audioOn = () => ready();
export async function wakeAudio() {
  const c = ctx(); if (!c) return false;
  if (c.state !== 'running') { try { await c.resume(); } catch { } }
  // iPhone 剛恢復時，聲音的時鐘可能還停著；等它真的開始走（最多 0.3 秒）再放音樂
  const t0 = c.currentTime;
  for (let k = 0; k < 10 && c.state === 'running' && c.currentTime === t0; k++) await new Promise(r => setTimeout(r, 30));
  return ready();
}
// 開場時把環境音（風、水、蟲）先關小，結束再放回來；使用者自己有沒有開聲音
export function hush(b) { hushed = b; applyVol(); }
export const soundWanted = () => on();
