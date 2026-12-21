"""Compare shipped data sheets with the checklists and the text of the same edition."""

import re
from collections import Counter
from zipfile import ZipFile
import xml.etree.ElementTree as ET
from pathlib import Path

p = Path(__file__).resolve().parents[1] / "docs" / "Events.xlsx"
docs = p.parent
checklist = (docs / "checklist.md").read_text()
research = (docs / "research-todo.md").read_text()
tasks = dict(re.findall(r"^- \[x\] ([A-E]\d\d) · \*\*(.+?)\*\*\.", checklist, re.M))
links = dict(re.findall(r"^- \[x\] (R\d\d) · \[[^\]]+\]\((https?://[^)]+)\)", research, re.M))
assert len(links) == 79 and len(tasks) == 42
n = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
with ZipFile(p) as z:
    assert not z.testzip()
    sheets = ET.fromstring(z.read("xl/workbook.xml")).findall("m:sheets/m:sheet", n)
    assert len(sheets) == 21
    strings = ["".join(t.itertext()) for t in ET.fromstring(z.read("xl/sharedStrings.xml"))]

    def parse(c):
        v = c.find("m:v", n)
        if v is None:
            return "".join(c.itertext())
        return strings[int(v.text)] if c.attrib.get("t") == "s" else v.text

    for i, s in enumerate(sheets, 1):
        ws = ET.fromstring(z.read(f"xl/worksheets/sheet{i}.xml"))
        vals = {c.attrib["r"]: parse(c) for c in ws.findall(".//m:c", n)}
        formulas = ws.findall(".//m:f", n)
        assert not ws.findall('.//m:c[@t="e"]', n)
        row = len(ws.findall("m:sheetData/m:row", n))
        print(i, s.attrib["name"], row, len(formulas), end=" | ")
        if i == 2:
            assert len(formulas) == 9
            assert [vals[f"F{p}"] for p in (9, 10, 11)] == ["미달", "충족", "미달"]
        if i == 3:
            assert row == 20 and vals["C6"] == "68" and vals["D6"] == "72" and vals["D7"] == "67"
            assert [vals[k] for k in ["C4", "D4", "C8", "D8", "C10", "D10"]] == [
                "93",
                "32",
                "35",
                "67",
                "94",
                "55",
            ]
        if i == 4:
            assert row == 227 and all(
                vals["J" + str(r)].endswith("월") and 0 <= int(vals["K" + str(r)]) < 360
                for r in range(4, 228)
            )
            ids = {vals[f"A{j}"] for j in range(4, 228)}
            assert len(ids) == 224
            assert Counter(k[0] for k in ids) == {"A": 46, "B": 80, "C": 74, "D": 24}
            scenes = {
                vals["A" + str(j)]: [vals["D" + str(j)], vals["H" + str(j)], vals["I" + str(j)]]
                for j in range(4, 228)
            }
            assert all(vals["L" + str(j)] and vals["M" + str(j)] for j in range(4, 228))
        if i == 5:
            assert row == 451 and all(vals["J" + str(j)] == "통과" for j in range(4, 452))
            assert all(
                vals[f"A{j}"] == vals[f"A{j+1}"] and vals[f"A{j}"] in ids for j in range(4, 452, 2)
            )
            assert Counter(vals[f"A{j}"] for j in range(4, 452)) == {k: 2 for k in ids}
            for j in range(4, 452, 2):
                assert scenes[vals[f"A{j}"]] == [vals[f"C{j}"], vals[f"D{j}"], vals[f"D{j+1}"]]
                assert vals[f"E{j}"] != vals[f"E{j+1}"]
        if i == 6:
            assert row == 135 and all(int(vals[f"A{j}"]) == j - 3 for j in range(4, 136))
        if i == 12:
            assert row == 14
        if i == 13:
            assert row == 39 and len({vals[f"A{j}"] for j in range(4, 40)}) == 27
        if i == 14:
            assert sum(int(vals[f"C{j}"]) for j in range(4, 11)) == 2100
        if i == 16:
            assert row == 53
        if i == 17:
            assert row == 82 and all(vals[f"E{j}"].startswith("http") for j in range(4, 83))
        if i == 17:
            assert list(links.values()) == [vals["E" + str(j)] for j in range(4, 83)]
        if i == 18:
            assert row == 45 and len(set(vals["A" + str(j)] for j in range(4, 46))) == 42
            assert all(vals["E" + str(j)] == "확인" for j in range(4, 46))
            assert {vals["A" + str(j)]: vals["C" + str(j)] for j in range(4, 46)} == tasks
            assert all(vals["G" + str(j)] in checklist for j in range(4, 46))
        if i == 19:
            assert row == 82 and all(
                vals["A" + str(j)] == "R" + str(j - 3).zfill(2) and vals["I" + str(j)].startswith("http")
                for j in range(4, 83)
            )
            for j in range(4, 83):
                assert links[vals[f"A{j}"]] == vals[f"I{j}"]
                assert set(vals[f"G{j}"].split(" · ")) <= set(tasks)
                assert vals[f"E{j}"] in research and vals[f"F{j}"] in research
        if i == 20:
            assert (
                row == 48
                and float(vals["D23"]) == 7
                and float(vals["D28"]) == 68.9
                and float(vals["D33"]) == 95.8
            )
        if i == 21:
            assert row == 15 and sum(vals["F" + str(j)] == "다시 확인" for j in range(4, 16)) == 8
    print()
