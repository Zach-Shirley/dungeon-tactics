#!/usr/bin/env bash
# Measures a frozen copy of the rules with two workers. Usage: bash tools/batch.sh <tag> <skill> <depth> <seconds>
tag=$1; root=$(pwd); dir=.shots/frozen-$tag; mkdir -p "$dir" results; cp -r src tools package.json "$dir/"; cd "$dir"
for w in 1 2; do CAP=${4:-240} node tools/trips.mjs 100000 $2 $3 $((w * 1000 + $2 * 10 + $3)) w$w.json & done; wait
{ echo "skill $2, depth $3, $(date +%F)"; node tools/report.mjs w1.json w2.json; } > "$root/results/$tag.txt"
