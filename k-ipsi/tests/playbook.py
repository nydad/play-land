"""Check page-level chapter correspondence, table of contents and source links with PyMuPDF."""

from pathlib import Path
import re

import fitz

docs = Path(__file__).resolve().parents[1] / "docs"
notes = (docs / "fieldnotes.md").read_text(encoding="utf8")
chapters = re.split(r"^## \d+  /  ", notes, flags=re.M)[1:]
assert len(chapters) == 28


def plain(s):
    return re.sub(r"\s+", "", s)


def refs(md):
    return set(re.findall(r"\]\((https?://[^)]+)\)", md))


with fitz.open(docs / "K-ipsi.pdf") as pdf:
    assert len(pdf) == 32
    all_sources = refs(notes)
    assert len(all_sources) == 79
    targets = set()
    actual = set()
    for n, page in enumerate(pdf, 1):
        content = plain(page.get_text())
        assert len(content) > 60 and not any(s in content for s in ("�", "undefined", "@FONT@", "NaN"))
        assert page.rect.width < page.rect.height
        for b in page.get_text("blocks"):
            assert (
                b[0] >= -1
                and b[1] >= -1
                and b[2] <= page.rect.width + 1
                and b[3] <= page.rect.height + 1
            ), (n, b[:4])
        links = page.get_links()
        urls = {x["uri"] for x in links if "uri" in x}
        actual.update(urls)
        urls.discard("https://github.com/nydad/play-land/tree/feature/k-ipsi-road-to-univ/k-ipsi")
        if n == 1:
            assert "2026.12.22" in content
            game = "https://nydad.github.io/play-land/k-ipsi/"
            assert sum(x.get("uri") == game for x in links) == 3
            assert game.removeprefix("https://") in content
        if n == 2:
            assert "2026년12월22일한국시각기준" in content
            targets = {x["page"] + 1 for x in links if x.get("page", -1) >= 0}
        if 3 <= n <= 30:
            ch = chapters[n - 3]
            title = plain(ch.splitlines()[0])
            assert title in content and title in plain(pdf[1].get_text()), (n, title)
            assert refs(ch) == urls, (n, refs(ch) ^ urls)
    assert all_sources <= actual
    assert set(range(3, 31)) <= targets, targets
    print("32쪽 PDF · 표지 게임 링크와 조사일 · 목차에서 28개 장으로 이동 · 본문과 같은 79개 출처 · 장별 위치 및 용지 경계 확인")
