#!/bin/sh
# Makes the zip to upload to a hosting panel. It includes the packages, so nothing is installed there.
# Uses the committed files. Usage: ./make-panel-zip.sh /full/path/orpulus-games.zip
set -eu
out=$1
cd "$(dirname "$0")"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
root=$tmp/orpulus-games
mkdir -p "$root/app"
git archive HEAD . | tar xf - -C "$root/app"
(cd "$root/app" && npm ci --omit=dev --ignore-scripts --no-bin-links --no-audit --no-fund)
mv "$root/app/app.cjs" "$root/app/.htaccess" "$root/app/README.md" "$root/"
rm -rf "$root/app/tests" "$root/app/make-panel-zip.sh"
rm -f "$out"
(cd "$tmp" && zip -qr "$out" orpulus-games)
