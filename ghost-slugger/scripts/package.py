"""Assemble the tested offline release, its editable sources and its licenses."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZIP_STORED
from hashlib import sha256
from io import BytesIO

root = Path(__file__).resolve().parents[1]
output = root / "release" / "GhostSlugger-Full.zip"
files = [
    root / rel for rel in (
        "README.md", ".prettierrc", ".gitignore", "package.json", "package-lock.json",
        "release/GhostSlugger.html", "release/Gameplay.mp4",
    )
]
for directory in ("assets", "docs", "licenses", "scripts", "src", "tests", "web"):
    files.extend(p for p in sorted((root / directory).rglob("*"))
                 if p.is_file() and "__pycache__" not in p.parts)
paths = {p.relative_to(root).as_posix(): p for p in files}
assert len(paths) == len(files)
assert all(p.is_file() and p.stat().st_size for p in files)
assert all(p.name in (root / "docs/ART.md").read_text(encoding="utf-8")
           for p in (root / "assets").glob("*.png"))
# Batch file writes so the package also builds quickly on a network drive.
buffer = BytesIO()
with ZipFile(buffer, "w", compression=ZIP_DEFLATED, compresslevel=6) as out:
    for name, p in paths.items():
        out.writestr(name, p.read_bytes(), compress_type=ZIP_STORED if p.suffix in {".png", ".mp4"} else ZIP_DEFLATED)
temporary = output.with_suffix(".tmp")
temporary.write_bytes(buffer.getbuffer())
buffer.close()
with ZipFile(temporary) as archive:
    assert archive.testzip() is None
    assert set(archive.namelist()) == set(paths)
    for name, p in paths.items():
        assert sha256(archive.read(name)).digest() == sha256(p.read_bytes()).digest(), name
output.with_suffix(".tmp").replace(output)
print(f"{output.name}   {len(paths)} files verified   {output.stat().st_size / 2**20:.2f} MiB")
