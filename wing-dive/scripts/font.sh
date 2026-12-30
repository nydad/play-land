#!/bin/sh
# Build a Korean UI subset from the Noto Sans CJK installation on Debian.
set -eu
mkdir -p artifacts
cat index.html src/sim/*.js src/flight/pilot-canvas.js | LC_ALL=C.UTF-8 grep -oP '[가-힣]' | sort -u | tr -d '\n' > artifacts/korean.txt
pyftsubset /usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc --font-number=1 --text-file=artifacts/korean.txt --output-file=assets/kr.otf --no-hinting --layout-features=""
