"""Rebuild the first-paint Jua subset from shipped text (FontTools with Brotli)."""
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

game = Path(__file__).resolve().parents[1]
sources = [game / "index.html", *(p for p in (game / "src").rglob("*") if p.suffix in {".js", ".css"})]
characters = set(range(32, 127))
for source in sources:
    characters.update(map(ord, source.read_text(encoding="utf-8")))
font = TTFont(game / "public/jua.woff2", recalcTimestamp=False)
expected = characters.intersection(font.getBestCmap())
subsetter = subset.Subsetter()
subsetter.populate(unicodes=expected)
subsetter.subset(font)
output = game / "src/ui/jua-hud.woff2"
font.save(output)
assert expected == set(TTFont(output).getBestCmap())
