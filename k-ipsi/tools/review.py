"""Build a portable Korean checklist from the release workbook. Python stdlib only."""

import argparse
from base64 import b64encode
from pathlib import Path
from zipfile import ZipFile
import json
import re
import xml.etree.ElementTree as ET

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
DOCS = ROOT / "docs"
NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def sheets():
    with ZipFile(DOCS / "Events.xlsx") as z:
        strings = ["".join(t.itertext()) for t in ET.fromstring(z.read("xl/sharedStrings.xml"))]

        def value(c):
            if c is None:
                return ""
            ref = c.find("m:v", NS)
            if ref is None:
                return "".join(c.itertext())
            return strings[int(ref.text)] if c.attrib.get("t") == "s" else ref.text

        def read(i, cols, size):
            root = ET.fromstring(z.read(f"xl/worksheets/sheet{i}.xml"))
            cells = {c.attrib["r"]: value(c) for c in root.findall(".//m:c", NS)}
            records = [
                [cells.get(chr(65 + j) + str(k), "") for j in range(cols)] for k in range(4, 4 + size)
            ]
            assert all(x[0] for x in records)
            assert not cells.get("A" + str(size + 4))
            return records

        tasks = read(18, 8, 42)
        refs = read(19, 9, 79)
        scenes = read(4, 13, 224)
        choices = read(5, 10, 448)
        for i, row in enumerate(scenes):
            result = choices[i * 2 : i * 2 + 2]
            assert [k[3] for k in result] == row[7:9]
            assert all(k[0] == row[0] and k[9] == "통과" for k in result)
            row.append([k[3:9] for k in result])
        ids = {t[0] for t in tasks}
        assert all(
            r[-1].startswith(("http://", "https://")) and set(r[6].split(" · ")) <= ids for r in refs
        )
        assert all(
            t[4] == "확인" and (ROOT / t[-1]).resolve().is_relative_to(ROOT.parent) for t in tasks
        )
        samples = (ROOT / "game.js").read_text().split("const samplesList = [", 1)[1].split("\n]", 1)[0]
        names = re.findall(r"\['(.+?)', \d+, '[^']+'\]", samples)
        keys = "A05 C01 C04 C02 C05 C06 C07 C07 B03 C09 B05 D03 B07 C03 B04 E03 D06 D08 D07 D10 D12 D11".split()
        assert len(names) == len(keys) == 22 and set(keys) <= ids
        return dict(tasks=tasks, refs=refs, scenes=scenes, samples=list(zip(keys, names)))


def render():
    data = json.dumps(sheets(), ensure_ascii=False, separators=(",", ":")).replace("<", r"\u003c")
    out = (HERE / "review.template.html").read_text()
    for key, item in [
        ("COVER", b64encode((ROOT / "card.webp").read_bytes()).decode()),
        ("DATA", data),
        ("STYLE", (HERE / "review.css").read_text()),
        ("SCRIPT", (HERE / "review.js").read_text()),
    ]:
        assert out.count("@@" + key + "@@") == 1
        out = out.replace("@@" + key + "@@", item)
    return out.encode()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    target = DOCS / "QA.html"
    data = render()
    if args.check:
        assert target.read_bytes() == data, "데이터북과 검색표가 다릅니다. python tools/review.py"
    else:
        target.write_bytes(data)
    print("검색표 · 요청 42 · 조사 79 · 사건 224 · 선택 448 · 바로 체험 22 ·", len(data), "bytes")
