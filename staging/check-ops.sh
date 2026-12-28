#!/usr/bin/env bash
set -euo pipefail
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
for i in {1..10}; do echo "{\"timeMs\":$i,\"status\":502}"; done | env -u STAGE_ALERT_URL node staging/monitor.mjs 2>"$temp/log"
test "$(grep -c threshold "$temp/log")" = 1
mkdir -p "$temp/staging" "$temp/dist"
cp staging/{snapshot,rollback}.sh "$temp/staging"
cd "$temp"
git init -q
for rev in 1 2; do
 echo "$rev" > dist/index.html
 git add dist/index.html
 git -c user.name=Stage -c user.email=demo@example.invalid commit -qm build
 bash staging/snapshot.sh
done
bash staging/rollback.sh
test "$(cat .stage-builds/current/index.html)" = 1
echo bad > .stage-builds/previous/index.html
if bash staging/rollback.sh 2>/dev/null; then exit 1; fi
echo 'PASS alerts and static rollback'
