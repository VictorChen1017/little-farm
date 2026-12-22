# 由 icon.svg 產生主畫面圖示 PNG（iPhone 的主畫面不吃 SVG；Android 安裝要 192、512）
# 用法：pip install cairosvg && python3 tools/make-icons.py ；改了 icon.svg 後重跑
# iPhone 的圖示自己會裁圓角，透明的角會變黑，所以 apple-touch-icon 用滿版方形底
import os, cairosvg
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
svg = open(f'{ROOT}/icon.svg', encoding='utf-8').read()
square = svg.replace('rx="28" fill="#f6efe2"', 'fill="#f6efe2"', 1)
os.makedirs(f'{ROOT}/icons', exist_ok=True)
for n in (192, 512): cairosvg.svg2png(bytestring=svg.encode(), write_to=f'{ROOT}/icons/icon-{n}.png', output_width=n, output_height=n)
cairosvg.svg2png(bytestring=square.encode(), write_to=f'{ROOT}/icons/apple-touch-icon.png', output_width=180, output_height=180)
print('icons ok')
