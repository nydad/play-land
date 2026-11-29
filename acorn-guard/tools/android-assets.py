# Regenerates the Android launcher icons and splash screens from public/icon-512.png and public/logo.webp,
# keeping every file's size: python3 tools/android-assets.py (after `npx cap add android`).
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parent.parent
res = root / 'android/app/src/main/res'
icon = Image.open(root / 'public/icon-512.png').convert('RGBA')
logo = Image.open(root / 'public/logo.webp').convert('RGBA')
CREAM, YELLOW = (255, 246, 223, 255), (255, 220, 142, 255)

def flat(size):
    """The icon on its own yellow, without the transparent rounded corners."""
    base = Image.new('RGBA', icon.size, YELLOW)
    base.alpha_composite(icon)
    return base.resize((size, size), Image.LANCZOS)

for path in res.glob('mipmap-*/ic_launcher*.png'):
    size = Image.open(path).size[0]
    if path.name == 'ic_launcher.png':
        out = icon.resize((size, size), Image.LANCZOS)
    elif path.name == 'ic_launcher_round.png':
        out = Image.new('RGBA', (size, size), (0, 0, 0, 0))
        mask = Image.new('L', (size, size), 0)
        ImageDraw.Draw(mask).ellipse((0, 0, size - 1, size - 1), fill=255)
        out.paste(flat(size), (0, 0), mask)
    else:  # adaptive foreground: 108 dp canvas, the launcher shows the middle 72 dp
        out = Image.new('RGBA', (size, size), (0, 0, 0, 0))
        inner = round(size * 76 / 108)
        out.alpha_composite(icon.resize((inner, inner), Image.LANCZOS), ((size - inner) // 2, (size - inner) // 2))
    out.save(path)

for path in res.glob('drawable*/splash.png'):
    w, h = Image.open(path).size
    out = Image.new('RGBA', (w, h), CREAM)
    scale = min(w * 0.7 / logo.width, h * 0.45 / logo.height)
    mark = logo.resize((round(logo.width * scale), round(logo.height * scale)), Image.LANCZOS)
    out.alpha_composite(mark, ((w - mark.width) // 2, (h - mark.height) // 2))
    out.convert('RGB').save(path)

(res / 'values/ic_launcher_background.xml').write_text(
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#FFDC8E</color>\n</resources>\n')
print('icons and splash screens written')
