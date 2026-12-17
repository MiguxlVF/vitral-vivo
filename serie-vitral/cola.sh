#!/usr/bin/env bash
# Overnight queue: build, check, render and mix each reel folder given, one after another.
# Run from the vitral folder: bash serie-vitral/cola.sh reel-a reel-b ...   (log: serie-vitral/cola.log)
# A reel that fails is logged and skipped; the rest keep going. Leftover render.mp4/render.log go to the Recycle Bin.
cd "$(dirname "$0")/.." || exit 1
LOG=serie-vitral/cola.log
for r in "$@"; do
  echo "== $(date '+%F %T') $r" >> "$LOG"
  (
    cd "$r" &&
    python ../serie-vitral/build.py >> "../$LOG" 2>&1 &&
    npx --yes hyperframes@0.9.91 check --json > check.json 2>&1
    errs=$(grep -c '"severity": *"error"' check.json)
    safe=$(grep -c '"outside_safe_zone"' check.json)
    echo "   check: $errs errors, $safe text outside safe area" >> "../$LOG"
    [ "$errs" = 0 ] || exit 1
    npx --yes hyperframes@0.9.91 render -o render.mp4 > render.log 2>&1 &&
    python ../serie-vitral/mezcla.py >> "../$LOG" 2>&1 &&
    powershell -NoProfile -Command "Add-Type -AssemblyName Microsoft.VisualBasic; foreach(\$f in 'render.mp4','render.log','check.json'){ if(Test-Path \$f){[Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile((Resolve-Path \$f).Path,'OnlyErrorDialogs','SendToRecycleBin')} }"
  ) && echo "   OK $(date '+%T')" >> "$LOG" || echo "   FAILED $(date '+%T') (see $r/render.log or $r/check.json)" >> "$LOG"
done
