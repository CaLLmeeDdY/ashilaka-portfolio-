#!/usr/bin/env bash
set -euo pipefail
test -f public/avatar-clean.jpg
for width in 480 960; do
  convert public/avatar-clean.jpg -auto-orient -resize "${width}x>" -strip -quality 81 "public/portrait-$width.webp"
done
VITE_STAGE_IMAGES=yes npm run build
