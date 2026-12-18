// 開場動畫（可重用）：全螢幕米白遮罩上只有文字，兩行一組淡入淡出自動輪播，點畫面可以快轉。
// 最後一組出現時遮罩慢慢變透明，浮現後面的農場；之後點一下畫面結束。
// 用法：opening({ slides: [['第一行', '第二行'], ['第一行', { text: '小一號的署名', small: true }]], intro, music, musicAt: 1, note: '最後顯示的小字', onEnd })
//   intro：第一張字卡出現時放的前奏；music：主旋律，在第 musicAt 張字卡出現時開始（沒給就等最後浮現畫面時）。
//   開場期間會把環境音（風、水、蟲）關小。iPhone 要先點過畫面才能出聲：還不能出聲時，第一下點擊只用來打開音樂、不快轉。
// 想用在別的場合，換 slides 文案就好；reveal: false 則最後不浮現畫面，直接淡出。
import { h } from './ui.js';
import { audioOn, wakeAudio, hush, soundWanted } from './sound.js';

const IN = 1100, HOLD = 2600, OUT = 900, REVEAL = 3600;
let running = false;
export const openingOn = () => running;

export async function opening({ slides, intro, music, musicAt = slides.length, note, reveal = true, onEnd }) {
  if (running) return; running = true;
  hush(true); wakeAudio(); // 電腦、或之前點過畫面的手機，這裡就能直接出聲
  const txt = h('div', { class: 'op-txt' }), hint = h('div', { class: 'op-hint' }), noteEl = h('div', { class: 'op-note' });
  const bg = h('div', { class: 'op-bg' }), root = h('div', { class: 'opening' }, bg, h('div', { class: 'op-box' }, txt, noteEl), hint);
  document.body.append(root); document.body.classList.add('opening-on');
  // 等字型（新文字可能要從網路補字），最多等 2 秒
  try { const all = slides.flat().map(l => typeof l === 'string' ? l : l.text).join(''); await Promise.race([document.fonts.load('24px Iansui', all), new Promise(r => setTimeout(r, 2000))]); } catch { }
  let i = -1, timer = 0, shownAt = 0, phase = 'wait', introDone = !intro, musicDone = !music, asked = false;
  const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
  const locked = () => !!(intro || music) && soundWanted() && !audioOn();
  // 看現在播到哪一張，決定放前奏還是主旋律；還不能出聲就先不放，等點一下再補
  function sound() {
    if (!audioOn()) return;
    if (phase === 'reveal' || phase === 'end' || i >= musicAt) { if (!musicDone) { musicDone = introDone = true; try { music(); } catch { } } }
    else if (!introDone && i >= 0) { introDone = true; try { intro((performance.now() - shownAt) / 1000); } catch { } } // 晚解鎖就從前奏的同一個位置接著放
  }
  function show(k) {
    i = k; shownAt = performance.now(); const last = i === slides.length - 1;
    txt.replaceChildren(...slides[i].map(l => typeof l === 'string' ? h('p', {}, l) : h('p', { class: l.small ? 'small' : '' }, l.text)));
    txt.classList.remove('on'); void txt.offsetWidth; txt.classList.add('on'); phase = 'in'; sound();
    if (locked() && !asked) { hint.textContent = '點一下畫面，打開音樂 ♪'; hint.classList.add('on'); }
    if (last) return later(startReveal, IN);
    later(() => { phase = 'hold'; later(next, HOLD); }, IN);
  }
  function next() { phase = 'out'; txt.classList.remove('on'); later(() => show(i + 1), OUT); }
  function startReveal() {
    phase = 'reveal'; sound();
    if (!reveal) return later(end, HOLD);
    root.classList.add('reveal');
    later(revealed, REVEAL);
  }
  function revealed() {
    phase = 'end'; root.classList.add('revealed');
    if (note) noteEl.textContent = note;
    hint.textContent = locked() && !asked ? '點一下畫面 ♪' : '點一下畫面繼續'; hint.classList.add('on');
  }
  function end() {
    clearTimeout(timer); phase = 'gone'; root.classList.add('bye'); hush(false);
    setTimeout(() => { root.remove(); document.body.classList.remove('opening-on'); running = false; try { onEnd?.(); } catch { } }, 500);
  }
  root.addEventListener('pointerdown', async e => {
    e.preventDefault(); e.stopPropagation();
    if (phase === 'gone') return;
    // 還不能出聲（iPhone 要先點過畫面）：這一下只打開音樂，接著放現在該放的那段，不快轉
    if (locked() && !asked) {
      asked = true; await wakeAudio(); sound();
      if (phase === 'end') hint.textContent = '點一下畫面繼續'; else hint.classList.remove('on');
      return;
    }
    if (phase === 'wait') return;
    if (phase === 'end') return end();
    if (phase === 'reveal') { clearTimeout(timer); root.classList.add('fast'); return revealed(); }
    if (phase === 'out') return; // 已經在換下一組
    if (i === slides.length - 1) { clearTimeout(timer); return startReveal(); }
    clearTimeout(timer); txt.classList.add('quick'); phase = 'out'; txt.classList.remove('on');
    setTimeout(() => { txt.classList.remove('quick'); show(i + 1); }, 300);
  });
  later(() => show(0), 500);
}
