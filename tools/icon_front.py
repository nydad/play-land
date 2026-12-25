"""앱 아이콘의 사람을 게임 그림으로 짠다. 학사모를 쓴 아이 하나가 가운데에 크게 있다.
    python3 tools/icon_front.py [저장할 파일=store/art/icon-front.webp]
학사모는 예전 아이콘 그림(store/art/icon-cap.webp)에서 오린 것이다. 새 그림을 받으면 이 파일은 필요 없다."""
import sys
from pathlib import Path
from PIL import Image

home = Path(__file__).resolve().parent.parent
cell = lambda name, x, y: (lambda i: i.crop((x * i.width // 4, y * i.height // 2, (x + 1) * i.width // 4, (y + 1) * i.height // 2)))(Image.open(home / f'game/assets/{name}.webp').convert('RGBA'))
clean = lambda i: i.crop(i.getbbox())
def fit(i, w):
    i = clean(i)
    return i.resize((w, round(i.height * w / i.width)), Image.LANCZOS)
out = Image.new('RGBA', (1024, 1024))
put = lambda i, x, y: out.alpha_composite(i, (x, y))
kid, cap = fit(cell('cheer', 3, 0), 700), Image.open(home / 'store/art/icon-cap.webp').convert('RGBA')
put(kid, 150, 316)
# 어깨가 아래 끝에서 끊기지 않게 맨 끝 줄을 늘인다. 표지판과 화면 밖에 가려진다.
foot = 316 + kid.height
if foot < 1024:
    put(out.crop((0, foot - 3, 1024, foot - 2)).resize((1024, 1024 - foot + 2)), 0, foot - 2)
cap = clean(cap.resize((430, round(cap.height * 430 / cap.width)), Image.LANCZOS).rotate(5, Image.BICUBIC, True))
put(cap, 286, 192)
file = Path(sys.argv[1]) if len(sys.argv) > 1 else home / 'store/art/icon-front.webp'
out.save(file, lossless=True)
