#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
test -s dist/index.html
id=$(git rev-parse HEAD)
mkdir -p .stage-builds
cd .stage-builds
test ! -e "$id"
cp -r ../dist "$id"
(cd "$id" && find . -type f -print0 | sort -z | xargs -0 sha256sum) > "$id.manifest"
if test -L current; then ln -sfn "$(readlink current)" previous; fi
ln -s "$id" "next.$$"
mv -Tf "next.$$" current
