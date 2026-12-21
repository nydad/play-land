"""Compare public files against the web release built by hub/build.mjs. No writes to the site."""

from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from sys import argv
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
DIST = Path(argv[1]).resolve() if len(argv) > 1 else ROOT / "site-dist"
ORIGIN = "https://nydad.github.io/play-land/"
FILES = ["index.html", "hub.css", "manifest.webmanifest", "sw.js"]
GAME = sorted(p.relative_to(DIST).as_posix() for p in (DIST / "k-ipsi").rglob("*") if p.is_file())
assert len(GAME) == 18, "먼저 허브에서 npm run site를 실행하세요."


def compare(name):
    local = (DIST / name).read_bytes()
    url = ORIGIN + name.removesuffix("index.html")
    request = Request(
        url, headers={"Cache-Control": "no-cache", "User-Agent": "play-land release check"}
    )
    with urlopen(request, timeout=45) as response:
        assert response.status == 200, (name, response.status)
        body = response.read()
    assert body == local, (name, sha256(body).hexdigest(), sha256(local).hexdigest())
    return [name, len(local), sha256(body).hexdigest()]


with ThreadPoolExecutor(max_workers=3) as pool:
    checks = list(pool.map(compare, FILES + GAME))
for name, length, digest in checks:
    print(name, length, digest)
print("Play Land 공개 파일", len(FILES), "개와 K-입시", len(GAME), "개 일치")
