#!/bin/bash
# Birth months, measured. Builds the patched scratch copy outside the repo, then measures one household in it.
#   scripts/birth-month/run.sh <scratch folder> <household> '<rules>|<month A>,<month B>[|sweep]' ...
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd); APP=$(cd "$HERE/../.." && pwd); DIR=$1; shift
# The commit the patch was cut from. The rest of the repo may move on without it.
BASE=9a0e3c4f1090347a23f8c67f5ecd58dc23fcb6bd
if [ ! -d "$DIR/src" ]; then
  mkdir -p "$DIR"
  git -C "$(git -C "$APP" rev-parse --show-toplevel)" archive "$BASE:projects/the-back-nine" src scripts tsconfig.json package.json vite-env.d.ts | tar x -C "$DIR"
  ln -s "$APP/node_modules" "$DIR/node_modules"
  patch -s -d "$DIR" -p1 < "$HERE/engine.patch"
fi
cp "$HERE/measure.ts" "$DIR/scripts/measure.ts"
cd "$DIR"
OUT=$(mktemp); node_modules/.bin/tsx scripts/measure.ts "$OUT" "$@"; rm -f "$OUT"
