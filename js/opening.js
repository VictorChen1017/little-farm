// 開場動畫（可重用）：全螢幕米白遮罩上只有文字，兩行一組淡入淡出自動輪播，點畫面可以快轉。
// 最後一組出現時遮罩慢慢變透明，浮現後面的農場；之後點一下畫面結束。
// 用法：opening({ slides: [['第一行', '第二行'], ['第一行', { text: '小一號的署名', small: true }]], music: () => band('birthday'), note: '最後顯示的小字', onEnd })
// 想用在別的場合，換 slides 文案就好；reveal: false 則最後不浮現畫面，直接淡出。
import { h } from './ui.js';
import { audioOn, wakeAudio } from './sound.js';

const IN = 1100, HOLD = 2600, OUT = 900, REVEAL = 3600;
let running = false;
export const openingOn = () => running;

export async function opening({ slides, music, note, reveal = true, onEnd }) {
  if (running) return; running = true;
  const txt = h('div', { class: 'op-txt' }), hint = h('div', { class: 'op-hint' }), noteEl = h('div', { class: 'op-note' });
  const bg = h('div', { class: 'op-bg' }), root = h('div', { class: 'opening' }, bg, h('div', { class: 'op-box' }, txt, noteEl), hint);
  document.body.append(root); document.body.classList.add('opening-on');
  // 等字型（新文字可能要從網路補字），最多等 2 秒
  try { const all = slides.flat().map(l => typeof l === 'string' ? l : l.text).join(''); await Promise.race([document.fonts.load('24px Iansui', all), new Promise(r => setTimeout(r, 2000))]); } catch { }
  let i = -1, timer = 0, phase = 'wait', musicDone = !music;
  const later = (fn, ms) => { clearTimeout(timer); timer = setTimeout(fn, ms); };
  const playMusic = () => { if (musicDone || !audioOn()) return; musicDone = true; try { music(); } catch { } };
  function show(k) {
    i = k; const last = i === slides.length - 1;
    txt.replaceChildren(...slides[i].map(l => typeof l === 'string' ? h('p', {}, l) : h('p', { class: l.small ? 'small' : '' }, l.text)));
    txt.classList.remove('on'); void txt.offsetWidth; txt.classList.add('on'); phase = 'in';
    if (last) return later(startReveal, IN);
    later(() => { phase = 'hold'; later(next, HOLD); }, IN);
  }
  function next() { phase = 'out'; txt.classList.remove('on'); later(() => show(i + 1), OUT); }
  function startReveal() {
    phase = 'reveal'; playMusic();
    if (!reveal) return later(end, HOLD);
    root.classList.add('reveal');
    later(revealed, REVEAL);
  }
  function revealed() {
    phase = 'end'; root.classList.add('revealed');
    if (note) noteEl.textContent = note;
    hint.textContent = musicDone || !music ? '點一下畫面繼續' : '點一下畫面 ♪'; hint.classList.add('on');
  }
  function end() {
    clearTimeout(timer); phase = 'gone'; root.classList.add('bye');
    setTimeout(() => { root.remove(); document.body.classList.remove('opening-on'); running = false; try { onEnd?.(); } catch { } }, 500);
  }
  root.addEventListener('pointerdown', async e => {
    e.preventDefault(); e.stopPropagation();
    if (phase === 'wait' || phase === 'gone') return;
    if (phase === 'end') {
      // 還沒播到音樂（iPhone 要先點過畫面才能出聲）：這一下先播音樂，再點一下才結束
      if (!musicDone && music && await wakeAudio()) { playMusic(); hint.textContent = '點一下畫面繼續'; return; }
      return end();
    }
    if (phase === 'reveal') { await wakeAudio(); playMusic(); clearTimeout(timer); root.classList.add('fast'); return revealed(); }
    if (phase === 'out') return; // 已經在換下一組
    if (i === slides.length - 1) { await wakeAudio(); clearTimeout(timer); return startReveal(); }
    clearTimeout(timer); txt.classList.add('quick'); phase = 'out'; txt.classList.remove('on');
    setTimeout(() => { txt.classList.remove('quick'); show(i + 1); }, 300);
  });
  later(() => show(0), 500);
}
