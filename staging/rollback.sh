#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.stage-builds"
test -L current && test -L previous || exit 1
old=$(readlink previous)
[[ "$old" =~ ^[a-f0-9]{40}$ ]] && test ! -L "$old" && test -s "$old/index.html" || exit 1
(cd "$old" && sha256sum -c ../"$old".manifest >/dev/null)
ln -s "$old" "next.$$"
mv -Tf "next.$$" current
