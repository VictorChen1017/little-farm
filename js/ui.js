import { S } from './store.js';
import { el as artEl } from './art.js';
export const ib = (name, text, size = 22) => [artEl(name, size, 'bi'), text];
export const $ = (s, r = document) => r.querySelector(s);
export function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (v !== false && v != null) e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k.nodeType ? k : document.createTextNode(k));
  return e;
}
let pages = {}, cur = null;
export let current = '';
export function registerPages(p) { pages = p; }
export function go(name, arg) {
  try { cur?.unmount?.(); } catch (e) { console.error(e); }
  document.querySelectorAll('.sheet-back').forEach(e => e.remove());
  const view = $('#view'); view.innerHTML = ''; current = name;
  document.body.classList.toggle('editing', name === 'editor' || name === 'wardrobe-edit');
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === name));
  cur = pages[name].mount(view, arg) || {};
}
export function toast(msg) {
  const t = h('div', { class: 'toast' }, msg);
  document.body.append(t);
  setTimeout(() => t.classList.add('out'), 2000);
  setTimeout(() => t.remove(), 2500);
}
export function sheet(content, { onClose } = {}) {
  const back = h('div', { class: 'sheet-back' });
  const box = h('div', { class: 'sheet card' }, h('i', { class: 'tape tl' }), h('i', { class: 'tape tr' }), content);
  back.append(box);
  const close = () => { back.remove(); onClose?.(); };
  back.addEventListener('pointerdown', e => { if (e.target === back) close(); });
  document.body.append(back);
  return { close, box };
}
export function confirmSheet(text, okText, onOk) {
  const s = sheet(h('div', {}, h('p', { class: 'big' }, text),
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: () => s.close() }, '取消'),
      h('button', { class: 'btn warn', onclick: () => { s.close(); onOk(); } }, okText))));
}
let ac;
export function blip(f = 660, d = 0.12, type = 'sine') {
  if (!S.meta?.sound) return;
  try {
    ac ||= new AudioContext();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + d);
    g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
  } catch { }
}
export const fmtDate = t => { const d = new Date(t); return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`; };
