from pathlib import Path
from PIL import Image, ImageDraw

size = 256
scale = 4
image = Image.new('RGBA', (size * scale, size * scale), (0, 0, 0, 0))
draw = ImageDraw.Draw(image)
draw.rounded_rectangle((8*scale, 8*scale, 248*scale, 248*scale), radius=54*scale, fill='#073d78')
draw.rounded_rectangle((18*scale, 18*scale, 238*scale, 238*scale), radius=46*scale, outline='#2164aa', width=8*scale)
draw.arc((50*scale, 49*scale, 206*scale, 205*scale), 35, 325, fill='#e4bb68', width=14*scale)
draw.polygon([(108*scale, 83*scale), (108*scale, 173*scale), (179*scale, 128*scale)], fill='#f1ce85')
image = image.resize((size, size), Image.Resampling.LANCZOS)
target = Path(__file__).resolve().parents[1] / 'assets' / 'obedeplay.ico'
target.parent.mkdir(exist_ok=True)
image.save(target, format='ICO', sizes=[(16,16), (24,24), (32,32), (48,48), (64,64), (128,128), (256,256)])
print(target)
