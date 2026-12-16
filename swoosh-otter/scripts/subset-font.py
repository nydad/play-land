# Jua 글꼴에서 이 게임이 쓰는 글자만 남겨 src/jua-ui.woff2를 만든다(빌드가 HTML 안에 넣는다).
# 화면 글씨를 바꾸면 다시 돌린다:  python3 scripts/subset-font.py [원본 woff2]
# 필요: pip install fonttools brotli
import pathlib, re, sys
from fontTools import subset

here = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else here.parent / 'acorn-guard' / 'public' / 'jua.woff2'
text = set()
for path in [here / 'index.html', *sorted((here / 'src').rglob('*.js'))]:
    body = path.read_text(encoding='utf-8')
    # 주석의 글자는 화면에 나오지 않는다
    body = re.sub(r'<!--.*?-->', '', body, flags=re.S)
    body = re.sub(r'/\*.*?\*/', '', body, flags=re.S)
    body = re.sub(r'(^|[^:\\])//[^\n]*', r'\1', body)
    text |= set(body)
text |= set(chr(c) for c in range(0x20, 0x7f))
text |= set('·…→←▶×—')
chars = ''.join(sorted(ch for ch in text if ord(ch) >= 0x20))
hangul = sum(1 for ch in chars if 0xAC00 <= ord(ch) <= 0xD7A3)
opts = subset.Options()
opts.flavor = 'woff2'
opts.layout_features = ['*']
font = subset.load_font(str(src), opts)
sub = subset.Subsetter(opts)
sub.populate(text=chars)
sub.subset(font)
out = here / 'src' / 'jua-ui.woff2'
subset.save_font(font, str(out), opts)
print(f'{out.relative_to(here)}: {len(chars)} glyphs ({hangul} hangul), {out.stat().st_size // 1024} KB')
