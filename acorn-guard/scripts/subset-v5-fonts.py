"""Cut the v5 screens' fonts to the letters they use (FontTools with Brotli).

Full fonts: art-src/fonts/ (Hahmlet 700, IBM Plex Sans KR 500 and 700, from @fontsource 6.0.1, SIL OFL 1.1; see public/*-OFL.txt).
Output: src/ui/v5/fonts/*.woff2. The families are renamed ("Acorn Title", "Acorn Text"): the OFL keeps the name Plex for the original.
Run it again after a new letter: a missing one falls back to the phone's own Korean font.
"""
from pathlib import Path
import re
from fontTools import subset
from fontTools.ttLib import TTFont

game = Path(__file__).resolve().parents[1]
sources = [game / "index.html", game / "docs/V5.md", game / "src/data/enemies.js", game / "src/ui/v5.css",
           *sorted((game / "src/ui/v5").glob("*.js")), *sorted((game / "src/data/v5").glob("*.js"))]
text = "".join(p.read_text(encoding="utf-8") for p in sources if p.exists())
wanted = set(range(32, 127)) | {ord(c) for c in text if ord(c) > 126}
# Only what is drawn in the title face: names and headings. It keeps every letter too, so a name may move.
for source, name, family in [("hahmlet-700", "title-700", "Acorn Title"), ("plex-kr-500", "text-500", "Acorn Text"), ("plex-kr-700", "text-700", "Acorn Text")]:
    font = TTFont(game / f"art-src/fonts/{source}.woff2", recalcTimestamp=False)
    options = subset.Options()
    options.flavor = "woff2"
    options.name_IDs = [0, 1, 2, 4, 6, 13, 14]
    options.hinting = False
    cut = subset.Subsetter(options)
    cut.populate(unicodes=wanted & set(font.getBestCmap()))
    cut.subset(font)
    for record in font["name"].names:
        if record.nameID in (1, 4):
            record.string = family
        elif record.nameID == 6:
            record.string = re.sub(r"\s", "", family) + "-" + name.split("-")[1]
    font.flavor = "woff2"
    out = game / f"src/ui/v5/fonts/{name}.woff2"
    out.parent.mkdir(exist_ok=True)
    font.save(out)
    missing = sorted(c for c in wanted if 0xAC00 <= c <= 0xD7A3 and c not in TTFont(out).getBestCmap())
    print(out.relative_to(game), out.stat().st_size, "bytes", len(font.getBestCmap()), "letters", "missing " + "".join(map(chr, missing)) if missing else "")
