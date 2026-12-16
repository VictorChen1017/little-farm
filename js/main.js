import { load, S } from './store.js';
import { registerPages, go } from './ui.js';
import * as farm from './farm.js';
import * as draw from './draw.js';
import * as codex from './codex.js';
import * as wardrobe from './wardrobe.js';
import * as editor from './editor.js';
import * as bag from './bag.js';
import { intro } from './intro.js';
import { syncTime } from './hunt.js';

registerPages({ farm, draw, codex, wardrobe, editor, bag });
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
document.querySelectorAll('#tabs button').forEach(b => b.addEventListener('click', () => go(b.dataset.tab)));
(async () => {
  try { await navigator.storage?.persist?.(); } catch { }
  await load();
  try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); } catch { }
  document.getElementById('loading')?.remove();
  go('farm');
  if (!S.meta.owner || !S.meta.tut) intro(() => go('farm'));
  syncTime();
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
