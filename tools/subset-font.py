# 產生自架的芫荽字型子集：只收遊戲裡用到的字（js/、index.html、style.css）
# 用法：pip install fonttools brotli && python3 tools/subset-font.py
# 加了新文字後重跑；沒收到的字（例如玩家自己打的字）會自動改用 Google 的完整芫荽字型。
# 芫荽（Iansui）採 SIL Open Font License 1.1，見 fonts/OFL.txt
import glob, os, urllib.request
from fontTools import subset
from fontTools.ttLib import TTFont
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = 'https://fonts.gstatic.com/s/iansui/v14/w8gbH2UoTuUp5bOajQ.ttf'
cache = '/tmp/Iansui.ttf'
if not os.path.exists(cache): urllib.request.urlretrieve(SRC, cache)
chars = {chr(c) for c in range(0x20, 0x7f)}
for f in glob.glob(f'{ROOT}/js/*.js') + [f'{ROOT}/index.html', f'{ROOT}/style.css']:
    chars |= set(open(f, encoding='utf-8').read())
cmap = TTFont(cache).getBestCmap()
cps = sorted(ord(c) for c in chars if ord(c) >= 0x20 and ord(c) in cmap)
opt = subset.Options(); opt.flavor = 'woff2'; opt.layout_features = ['*']; opt.hinting = False
font = TTFont(cache); s = subset.Subsetter(opt); s.populate(unicodes=cps); s.subset(font)
subset.save_font(font, f'{ROOT}/fonts/iansui-sub.woff2', opt)
rng, a = [], cps[0]
for i in range(1, len(cps) + 1):
    if i == len(cps) or cps[i] != cps[i - 1] + 1:
        b = cps[i - 1]; rng.append(f'U+{a:X}' + (f'-{b:X}' if b != a else '')); a = cps[i] if i < len(cps) else 0
css = ('/* 由 tools/subset-font.py 產生，別手改。遊戲用到的字走這個檔，其他字由 Google 芫荽補上（後宣告的優先） */\n'
       "@font-face { font-family: 'Iansui'; font-style: normal; font-weight: 400; font-display: swap;\n"
       "  src: url(iansui-sub.woff2) format('woff2');\n  unicode-range: " + ','.join(rng) + '; }\n')
open(f'{ROOT}/fonts/iansui.css', 'w', encoding='utf-8').write(css)
print(len(cps), 'chars,', os.path.getsize(f'{ROOT}/fonts/iansui-sub.woff2') // 1024, 'KB')
