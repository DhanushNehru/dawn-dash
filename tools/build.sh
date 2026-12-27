#!/usr/bin/env bash
# Builds the game: web/dawn-dash.wasm, then dist/index.html, one file that plays anywhere.
set -euo pipefail
cd -- "$(dirname -- "$0")/.."
blood build --release --emit cdylib --target wasm32-unknown-unknown dawn_dash.dd_root -o web/dawn-dash.wasm
node tools/pack.mjs
