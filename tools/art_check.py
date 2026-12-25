#!/usr/bin/env python3
"""새로 들어온 그림이 게임에서 제대로 잘리고 겹치는지 검사한다.

  python3 tools/art_check.py                    들어온 그림만 규격 검사
  python3 tools/art_check.py --preview out.png  실제 게임 크기로 합성한 미리보기까지 저장
  python3 tools/art_check.py --only home,daily  이름을 골라 검사
  python3 tools/art_check.py --slim             큰 그림을 눈에 안 띄게 가볍게 다시 저장 (한 번만)
  python3 tools/art_check.py --register         통과한 그림을 게임에 등록 (artlist.js 를 고쳐 쓴다)

그림은 game/assets/이름.webp 에 넣는다. 스토어 그림(icon-front, feature)은 store/art/ 에 넣고 등록하지 않는다. 등록하면 game/screen/artlist.js 가 바뀌고, 등록한 그림만 게임과 앱에 들어간다.
어느 폴더에서 돌려도 이 파일이 있는 저장소의 그림을 본다.
필요한 것은 Pillow 하나다(python3 -m pip install pillow). 요구사항은 docs/art-request.md 에 있다.
"""
import argparse
import io
import re
import sys
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent / 'game'
ASSETS = ROOT / 'assets'
STORE = ROOT.parent / 'store' / 'art'

# 이름: (종류, 가로 칸, 세로 칸, 묶음). 한 판에 많이 나오는 순서다.
SPEC = {
    # 먼저 만들 12장
    'daily': ('scene', 3, 3, 1),
    'mini-girl1': ('mini', 4, 2, 1),
    'mini-boy1': ('mini', 4, 2, 1),
    'mini-girl2': ('mini', 4, 2, 1),
    'mini-boy2': ('mini', 4, 2, 1),
    'mini-girl3': ('mini', 4, 2, 1),
    'mini-boy3': ('mini', 4, 2, 1),
    'home': ('portrait', 4, 2, 1),
    'moments': ('scene', 3, 3, 1),
    'momdad2': ('portrait', 4, 2, 1),
    'momdad1': ('portrait', 4, 2, 1),
    'title': ('single', 1, 1, 1),
    # 이어서 10장
    'rooms': ('scene', 3, 3, 2),
    'cards': ('scene', 3, 3, 2),
    'regions': ('scene', 3, 3, 2),
    'icons': ('icon', 8, 4, 2),
    'mini-parents': ('mini', 4, 2, 2),
    'giggle': ('portrait', 4, 2, 2),
    'buddy': ('portrait', 4, 2, 2),
    'proud': ('portrait', 4, 2, 2),
    'people1': ('portrait', 4, 2, 2),
    'uneasy': ('portrait', 4, 2, 2),
    # 여유가 있으면 8장
    'homefocus': ('portrait', 4, 2, 3),
    'outing': ('scene', 3, 3, 3),
    'moments2': ('scene', 3, 3, 3),
    'startled': ('portrait', 4, 2, 3),
    'sleepy': ('portrait', 4, 2, 3),
    'campus': ('scene', 3, 3, 3),
    'sulky': ('portrait', 4, 2, 3),
    'momdad3': ('portrait', 4, 2, 3),
    # 맨 나중 6장
    'moments3': ('scene', 3, 3, 4),
    'momdad4': ('portrait', 4, 2, 4),
    'people2': ('portrait', 4, 2, 4),
    'buddy2': ('portrait', 4, 2, 4),
    'grown': ('portrait', 4, 2, 4),
    'works': ('scene', 3, 3, 4),
    # 두 번째 요청서(docs/history/art/art-brief-2.md) 11장
    'teachers': ('portrait', 4, 2, 5),
    'house': ('scene', 3, 3, 5),
    'places': ('scene', 3, 3, 5),
    'mini-girl4': ('mini', 4, 2, 5),
    'mini-boy4': ('mini', 4, 2, 5),
    'moments4': ('scene', 3, 3, 5),
    'mini-parents2': ('mini', 4, 2, 5),
    'momdad5': ('portrait', 4, 2, 5),
    'crush': ('portrait', 4, 2, 5),
    'buddy3': ('portrait', 4, 2, 5),
    'people3': ('portrait', 4, 2, 5),
    # 출시판 요청서(docs/art-request.md) 23장, 그 문서의 차례대로.
    # 물건은 story/thinglist.js 의 차례이고 동물은 screen/shelf.js 의 petRows, petCols 차례다.
    'worried': ('portrait', 4, 2, 6),
    'icon-front': ('mark', 1, 1, 6),
    'feature': ('wide', 1, 1, 6),
    'meals': ('scene', 3, 3, 6),
    'house2': ('scene', 3, 3, 6),
    'pals-girl': ('portrait', 4, 2, 6),
    'pals-boy': ('portrait', 4, 2, 6),
    'troubles': ('tall', 4, 2, 6),
    'winter': ('portrait', 4, 2, 6),
    'examcrowd': ('mini', 4, 2, 6),
    'bowed': ('portrait', 4, 2, 6),
    'uniform': ('portrait', 4, 2, 6),
    'elder': ('portrait', 4, 2, 6),
    'second': ('portrait', 4, 2, 6),
    'outside': ('scene', 3, 3, 6),
    'cards2': ('scene', 3, 3, 6),
    'crush2': ('portrait', 4, 2, 6),
    'moments5': ('scene', 3, 3, 6),
    'grow': ('mini', 4, 2, 6),
    'things1': ('thing', 8, 3, 6),
    'things2': ('thing', 8, 3, 6),
    'pets': ('thing', 4, 6, 6),
    'noodles': ('single', 1, 1, 6),
    # 5.0 출시 검수. 담임의 차례는 teachers, 두 여름 판의 차례는 screen/art.js 의 spare 에 맞춘다.
    'teachers2': ('portrait', 4, 2, 7),
    'moments6': ('scene', 3, 3, 7),
    'moments7': ('scene', 3, 3, 7),
    'moments8': ('scene', 3, 3, 7),
    'moments9': ('scene', 3, 3, 7),
    'moments10': ('scene', 3, 3, 7),
}
GROUPS = ['먼저 만들 12장', '이어서 만들 10장', '여유가 있을 때 만들 8장', '맨 나중 6장', '두 번째 요청서 11장', '출시판 요청서 23장', '5.0 검수 3장']
RATIO = {'portrait': 2.0, 'mini': 2.0, 'icon': 2.0, 'scene': 16 / 9, 'single': 16 / 9, 'tall': 9 / 8, 'mark': 1.0, 'wide': 2.048}
MIN_WIDTH = {'portrait': 1760, 'mini': 1760, 'icon': 1020, 'scene': 1660, 'single': 1660, 'tall': 1800, 'mark': 1024, 'wide': 2048}
# 이 크기(KB)를 넘는 그림만 줄인다. 줄인 그림에는 표시를 남겨, 다시 돌려도 또 줄이지 않는다.
SLIM_OVER = {'portrait': 300, 'mini': 160, 'icon': 240, 'thing': 350, 'scene': 400, 'single': 300, 'tall': 600}
# 폴더 이름이 k-ipsi 이던 때에 줄인 그림에 이 글이 적혀 있다. 바꾸면 그 그림들을 한 번 더 뭉갠다.
SLIM_MARK = 'k-ipsi slim q85'
# 스토어에만 쓰는 그림. 게임에 등록하지 않고 줄이지도 않는다.
OUTSIDE = ('mark', 'wide')


def file_of(name):
    return (STORE if name in SPEC and SPEC[name][0] in OUTSIDE else ASSETS) / f'{name}.webp'


def cells(im, cols, rows):
    w, h = im.width / cols, im.height / rows
    for r in range(rows):
        for c in range(cols):
            yield r, c, im.crop((round(c * w), round(r * h), round((c + 1) * w), round((r + 1) * h)))


def solid(alpha, box):
    """box 안에서 눈에 보이는(알파 60 이상) 점의 비율"""
    part = alpha.crop(box)
    total = part.width * part.height
    return sum(part.histogram()[60:]) / total if total else 0


def check(name, path):
    kind, cols, rows, _ = SPEC[name]
    im = Image.open(path)
    faults = []
    ratio = im.width / im.height
    # 물건과 동물은 한 칸이 정사각형이고 192px 이상이다.
    need, least = (cols / rows, cols * 192) if kind == 'thing' else (RATIO[kind], MIN_WIDTH[kind])
    if abs(ratio - need) > 0.02:
        faults.append(f'가로세로 비율 {ratio:.3f} (필요 {need:.3f})')
    if im.width < least:
        faults.append(f'가로 {im.width}px (최소 {least}px)')
    if path.stat().st_size > 1_100_000:
        faults.append(f'용량 {path.stat().st_size // 1024}KB (1,000KB 이하로)')
    if kind in ('scene', 'single', 'tall', 'wide'):
        if 'A' in im.getbands() and im.getchannel('A').getextrema()[0] < 255:
            faults.append('꽉 찬 그림인데 비치는 곳이 있음 (RGB 로 저장)')
        return im, faults
    if im.mode != 'RGBA' or im.getchannel('A').getextrema()[0] > 0:
        return im, faults + ['배경이 투명하지 않음 (RGBA, 빈 곳 알파 0)']
    if kind == 'mark':
        # 어깨가 캔버스 끝까지 이어지지 않으면 아이콘에 잘린 단면이 보인다.
        a, (w, h) = im.getchannel('A'), im.size
        if solid(a, (0, h - 2, w, h)) < 0.9:
            faults.append('어깨와 옷이 아래 끝까지 이어지지 않음')
        if solid(a, (0, h - 60, 2, h)) < 0.5 or solid(a, (w - 2, h - 60, w, h)) < 0.5:
            faults.append('어깨와 옷이 양옆 끝에 닿지 않음')
        if solid(a, (0, 0, w, 60)) > 0:
            faults.append('위쪽 60px 안에 그림이 있음')
        return im, faults
    bottoms = []
    for r, c, cell in cells(im, cols, rows):
        a = cell.getchannel('A')
        w, h = cell.size
        where = f'{r + 1}행 {c + 1}열'
        box = a.point(lambda v: 255 if v > 60 else 0).getbbox()
        if not box:
            faults.append(where + ' 비어 있음')
            continue
        bottoms.append(h - box[3])
        if solid(a, (0, 0, w, 3)) > 0.01:
            faults.append(where + ' 위쪽 경계에 옆 칸 그림이나 머리가 걸림')
        if kind == 'portrait':
            # 게임은 칸의 맨 아래를 화면 바닥에 붙인다. 몸이 떠 있으면 잘린 단면이 보인다.
            if h - box[3] > 10:
                faults.append(f'{where} 몸통이 바닥에서 {h - box[3]}px 떠 있음')
            head = round(h * 0.45)
            if solid(a, (0, 0, 2, head)) > 0.12 or solid(a, (w - 2, 0, w, head)) > 0.12:
                faults.append(where + ' 얼굴 높이에서 좌우 칸을 침범')
        elif box[0] < 4 or box[2] > w - 4:
            faults.append(where + ' 좌우 여백이 4px보다 좁음')
        # 물건은 칸의 맨 아래가 책상이나 바닥에 닿게 놓인다. 떠 있으면 허공에 뜬 것처럼 보인다.
        if kind == 'thing' and not 2 <= h - box[3] <= h * 0.08:
            faults.append(f'{where} 바닥에서 {h - box[3]}px 떠 있음 (2~{int(h * 0.08)}px)')
    if kind == 'mini' and bottoms and max(bottoms) - min(bottoms) > 8:
        faults.append(f'발 높이가 칸마다 다름 (차이 {max(bottoms) - min(bottoms)}px)')
    return im, faults


def slim(name, path):
    """품질 85 로 다시 저장한다. 투명한 정도(알파)는 한 점도 바뀌지 않게 그대로 둔다."""
    before = path.stat().st_size
    im = Image.open(path)
    im.load()
    if before <= SLIM_OVER[SPEC[name][0]] * 1024 or im.getexif().get(305) == SLIM_MARK:
        return None
    exif = Image.Exif()
    exif[305] = SLIM_MARK
    out = io.BytesIO()
    im.save(out, 'WEBP', quality=85, alpha_quality=100, method=6, exif=exif)
    if out.tell() >= before:
        return None
    # 쓰다 만 파일을 게임이 읽지 않게, 다 쓴 뒤에 이름을 바꾼다.
    part = path.with_suffix('.part')
    part.write_bytes(out.getvalue())
    part.replace(path)
    return before, out.tell()


def stage(place=21):
    names = ['town', 'after', 'dream', 'season']
    im = Image.open(ASSETS / (names[place // 9] + '.webp')).convert('RGBA')
    w, h = im.width / 3, im.height / 3
    x, y = (place % 3) * w, (place % 9) // 3 * h
    return im.crop((round(x) + 2, round(y) + 2, round(x + w) - 2, round(y + h) - 2)).resize((560, 315), Image.NEAREST)


def bust(im, idx, size):
    """art.js 의 portrait() 와 같은 자르기"""
    w, h = im.width / 4, im.height / 2
    x, y = idx % 4 * w + 4, idx // 4 * h + 5
    return im.crop((round(x), round(y), round(x + w - 8), round(y + h - 9))).resize((size, size), Image.NEAREST)


def preview(found, out):
    tiles = []
    for name, im in found:
        kind, cols, rows, _ = SPEC[name]
        rgba = im.convert('RGBA')
        if kind == 'mark':
            # 동그랗게 오린 모습, 휴대폰에 보이는 크기(48px), 그대로
            bg = Image.new('RGBA', (560, 315), '#c9d3dc')
            icon = Image.new('RGBA', im.size, '#62b8ee')
            icon.alpha_composite(rgba)
            side = im.width * 72 // 108
            cut = icon.crop(((im.width - side) // 2,) * 2 + ((im.width + side) // 2,) * 2).resize((240, 240))
            ring = Image.new('L', (240, 240), 0)
            ImageDraw.Draw(ring).ellipse((0, 0, 239, 239), fill=255)
            bg.paste(cut, (12, 38), ring)
            bg.paste(cut.resize((48, 48)), (262, 134), ring.resize((48, 48)))
            bg.paste(icon.resize((236, 236)), (318, 40))
            tiles.append((name, bg))
        elif kind == 'wide':
            tiles.append((name, rgba.resize((560, 273))))
        elif kind == 'portrait':
            for i in range(8):
                bg = stage([21, 0, 10, 1][i % 4])
                b = bust(rgba, i, 240)
                bg.alpha_composite(b, (45, 76))
                bg.alpha_composite(b.transpose(Image.FLIP_LEFT_RIGHT), (300, 76))
                tiles.append((f'{name} {i // 4 + 1}-{i % 4 + 1}', bg))
        elif kind in ('mini', 'icon'):
            for r, c, cell in cells(rgba, cols, rows):
                bg = stage(16)
                cell.thumbnail((150, 150), Image.NEAREST)
                bg.alpha_composite(cell, (205, 150))
                tiles.append((f'{name} {r + 1}-{c + 1}', bg))
        elif kind == 'thing':
            # 방에 놓이는 크기(왼쪽)와 수첩에서 크게 보는 크기(오른쪽)를 나란히 본다.
            for r, c, cell in cells(rgba, cols, rows):
                bg = stage(1)
                bg.alpha_composite(cell.resize((72, 72), Image.NEAREST), (120, 200))
                bg.alpha_composite(cell.resize((200, 200), Image.NEAREST), (300, 80))
                tiles.append((f'{name} {r + 1}-{c + 1}', bg))
        else:
            kids = Image.open(ASSETS / 'kids.webp').convert('RGBA')
            for r, c, cell in cells(rgba, cols, rows):
                if kind == 'tall':
                    # 세로 그림은 가운데에 세워 둔다. 옆은 비운다.
                    bg = Image.new('RGBA', (560, 315), '#262340')
                    part = cell.resize((177, 315), Image.NEAREST)
                    bg.alpha_composite(part, (191, 0))
                    tiles.append((f'{name} {r + 1}-{c + 1}', bg))
                    continue
                bg = cell.resize((560, 315), Image.NEAREST)
                if kind == 'scene':
                    bg.alpha_composite(bust(kids, 2 + 4 * (c % 2), 235), (45, 81))
                tiles.append((f'{name} {r + 1}-{c + 1}' if kind == 'scene' else name, bg))
    if not tiles:
        return
    cols = 4
    sheet = Image.new('RGB', (cols * 568, (len(tiles) + cols - 1) // cols * 340), '#2a2433')
    pen = ImageDraw.Draw(sheet)
    for i, (label, tile) in enumerate(tiles):
        x, y = i % cols * 568 + 4, i // cols * 340 + 20
        sheet.paste(tile.convert('RGB'), (x, y))
        pen.text((x + 2, y - 15), label, fill='#ffffff')
    sheet.save(out)
    print('미리보기', out)


def listed():
    """지금 artlist.js 에 적힌 이름"""
    text = (ROOT / 'screen' / 'artlist.js').read_text(encoding='utf-8')
    return re.findall(r"^\s*'([\w-]+)',", text, re.M)


def register(names):
    """게임은 여기 적힌 이름만 불러온다. 없는 그림은 원래 있던 그림으로 대신한다."""
    old = listed()
    # 요청서 표에 없는 이름을 손으로 적어 둔 것이면 파일이 있는 한 지우지 않는다.
    names = names + [n for n in old if n not in SPEC and (ASSETS / f'{n}.webp').exists()]
    for n in names:
        if n not in old:
            print('새로 등록', n)
    for n in old:
        if n not in names:
            print('등록에서 뺌', n)
    body = ''.join(f"  '{n}',\n" for n in names)
    (ROOT / 'screen' / 'artlist.js').write_text(
        "'use strict'\n"
        '// tools/art_check.py --register 가 고쳐 쓴다. assets/ 에 새로 들어와 검사를 통과한 그림의 이름이다.\n'
        + (f'const extraArt = [\n{body}]\n' if names else 'const extraArt = []\n'),
        encoding='utf-8',
    )
    print(f'artlist.js 에 {len(names)}장을 등록했다.')


def main():
    ap = argparse.ArgumentParser(description='학부모 1회차 새 그림 검사')
    ap.add_argument('--preview', help='합성 미리보기를 저장할 PNG 경로')
    ap.add_argument('--only', help='쉼표로 나눈 이름만 검사')
    ap.add_argument('--slim', action='store_true', help='큰 그림을 품질 85 로 한 번만 다시 저장')
    ap.add_argument('--register', action='store_true', help='통과한 그림을 artlist.js 에 등록')
    args = ap.parse_args()
    names = args.only.split(',') if args.only else list(SPEC)
    if args.slim:
        for name in names:
            path = file_of(name)
            if name in SPEC and SPEC[name][0] not in OUTSIDE and path.exists() and (done := slim(name, path)):
                print(f'줄임   {name}.webp {done[0] // 1024}KB → {done[1] // 1024}KB', flush=True)
    found, passed, bad, missing = [], [], 0, {n + 1: [] for n in range(len(GROUPS))}
    for name in names:
        if name not in SPEC:
            sys.exit(f'요청서에 없는 이름: {name}')
        path = file_of(name)
        if not path.exists():
            missing[SPEC[name][3]].append(name)
            continue
        im, faults = check(name, path)
        found.append((name, im))
        bad += bool(faults)
        if not faults and SPEC[name][0] not in OUTSIDE:
            passed.append(name)
        print(('통과  ' if not faults else '고칠 것') + f' {name}.webp {im.width}×{im.height}')
        for line in faults:
            print('        -', line)
    for step, rest in missing.items():
        if rest:
            print(f'{GROUPS[step - 1]} 가운데 아직 없는 그림 {len(rest)}장:', ', '.join(rest))
    if args.preview and found:
        preview(found, args.preview)
    if args.register and args.only:
        sys.exit('--register 는 --only 없이 전체를 검사할 때만 쓴다.')
    if args.register:
        register(passed)
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()
