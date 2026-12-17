import { load, S } from './store.js';
import { registerPages, go } from './ui.js';
import { el as artEl } from './art.js';
import * as farm from './farm.js';
import * as draw from './draw.js';
import * as codex from './codex.js';
import * as wardrobe from './wardrobe.js';
import * as editor from './editor.js';
import * as bag from './bag.js';
import { intro } from './intro.js';
import { syncTime } from './hunt.js';
import { whatsNew } from './devtools.js';
import { IS_BETA } from './version.js';

registerPages({ farm, draw, codex, wardrobe, editor, bag });
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
const TAB_ART = { farm: 'sprout', draw: 'pencil', bag: 'backpack', codex: 'book', wardrobe: 'dress' };
document.querySelectorAll('#tabs button').forEach(b => { b.querySelector('b').replaceChildren(artEl(TAB_ART[b.dataset.tab], 26)); b.addEventListener('click', () => go(b.dataset.tab)); });
(async () => {
  try { await navigator.storage?.persist?.(); } catch { }
  await load();
  try { await Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]); } catch { }
  document.getElementById('loading')?.remove();
  go('farm');
  if (!S.meta.owner || !S.meta.tut) intro(() => go('farm')); else whatsNew();
  if (IS_BETA) document.body.classList.add('beta');
  syncTime();
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
