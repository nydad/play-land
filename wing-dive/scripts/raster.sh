#!/bin/sh
# Zig 0.14.1, or set ZIG to the path to that executable.
# The compiled freestanding module is checked in so normal web builds need
# no C toolchain, network access, or extra HTTP requests at runtime.
set -eu
cd "$(dirname "$0")/.."
"${ZIG:-zig}" cc -target wasm32-freestanding -O3 -mbulk-memory -msimd128 -mnontrapping-fptoint -ffast-math -fno-builtin -nostdlib \
  -Wl,--no-entry -Wl,--export-memory -Wl,--strip-all \
  -o src/flight/raster.wasm src/flight/raster.c
