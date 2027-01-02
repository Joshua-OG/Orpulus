#!/bin/bash
# Keeps the website's pages, scripts, styles and pictures the same as the main branch on GitHub.
#
# Upload this file to the home folder (the one that contains public_html, not public_html itself)
# and add a cron job that runs every 5 minutes:   bash $HOME/update-site.sh >/dev/null 2>&1
#
# It changes only what is listed in PAGES and FOLDERS. It never touches admin/, api/, db/, games or
# anything else on the server, and it never deletes a page. Files it replaces are kept in
# orpulus-updater/before/. What it did is in orpulus-updater/log.txt.
# Anyone who can change main can change the website.
#
# If it cannot find the website folder by itself, name it:   bash $HOME/update-site.sh public_html
set -u -o pipefail
umask 022

PAGES="404.html favicon.svg robots.txt sitemap.xml privacy.html instructions.html index.html"   # index.html last
FOLDERS="fonts img video css js"

REPO=${ORPULUS_REPO:-https://github.com/Joshua-OG/Orpulus}
WORK="$HOME/orpulus-updater"
NEW="$WORK/new"
mkdir -p "$WORK" || exit 1
touch "$WORK/log.txt"

say() {   # the same message twice in a row is written once
  echo "$1"
  [ "$(tail -n 1 "$WORK/log.txt" | cut -d' ' -f3-)" = "$1" ] || echo "$(date -u '+%F %TZ') $1" >> "$WORK/log.txt"
  tail -n 300 "$WORK/log.txt" > "$WORK/log.tmp" && mv -f "$WORK/log.tmp" "$WORK/log.txt"
}
stop() { say "$1"; exit 1; }

# One at a time. A lock left by a run that was cut off is ignored after 30 minutes.
[ -d "$WORK/lock" ] && [ -n "$(find "$WORK/lock" -maxdepth 0 -mmin +30)" ] && rmdir "$WORK/lock"
mkdir "$WORK/lock" 2>/dev/null || exit 0
trap 'rm -rf "$NEW"; rmdir "$WORK/lock" 2>/dev/null' EXIT

# The website folder is the one with the Suite demo and the admin page in it.
if [ $# -gt 0 ]; then
  case "$1" in /*) SITE=$1 ;; *) SITE="$HOME/$1" ;; esac
  [ -f "$SITE/index.html" ] || stop "STOPPED: there is no index.html in $SITE."
else
  FOUND=$(find "$HOME" -maxdepth 5 -path "$WORK" -prune -o -path '*/js/suite-app.js' -print 2>/dev/null | sed 's#/js/suite-app.js$##' | while read -r d; do [ -f "$d/index.html" ] && [ -f "$d/admin/index.php" ] && (cd "$d" && pwd -P); done | sort -u)
  [ -n "$FOUND" ] || stop "STOPPED: website folder not found. Add its name to the end of the command."
  [ "$(echo "$FOUND" | wc -l)" = 1 ] || stop "STOPPED: more than one website folder found. Add the right name to the end of the command: $(echo $FOUND)"
  SITE=$FOUND
fi

COMMIT=$(curl -fsSL -m 60 "$REPO/info/refs?service=git-upload-pack" | tr -d '\0' | grep -a ' refs/heads/main$' | head -n 1 | sed -E 's/.*([0-9a-f]{40}) refs.*/\1/')
[ ${#COMMIT} = 40 ] || stop "Could not reach GitHub. Trying again at the next run."

done_file() { printf 'version %s\nchecked %s\n' "${COMMIT:0:7}" "$(date -u '+%F %TZ')" > "$SITE/site-version.tmp" && mv -f "$SITE/site-version.tmp" "$SITE/site-version.txt"; }
[ "$(cat "$WORK/commit" 2>/dev/null)" = "$COMMIT $SITE" ] && { done_file; exit 0; }

rm -rf "$NEW"; mkdir -p "$NEW"
curl -fsSL -m 240 "$REPO/archive/$COMMIT.tar.gz" | tar -xzf - -C "$NEW" --strip-components=1 --no-same-owner || stop "The download of ${COMMIT:0:7} was cut off. Nothing was changed."

# Look at the new version before anything is changed.
for f in $PAGES js/site.js js/suite-app.js css/site.css; do [ -s "$NEW/$f" ] || stop "STOPPED: $f is missing in ${COMMIT:0:7}. Nothing was changed."; done
for f in index.html privacy.html instructions.html; do tail -c 200 "$NEW/$f" | grep -qi '</html>' || stop "STOPPED: $f is not complete in ${COMMIT:0:7}. Nothing was changed."; done

# Scripts and pictures first, pages last, each file swapped in one step.
cd "$NEW" || exit 1
CHANGED=0; BACKUP="$WORK/before.new"; rm -rf "$BACKUP"; mkdir -p "$BACKUP"
while IFS= read -r f; do
  cmp -s "$f" "$SITE/$f" && continue
  if [ -f "$SITE/$f" ]; then mkdir -p "$BACKUP/$(dirname "$f")" && cp -p "$SITE/$f" "$BACKUP/$f" || stop "Could not keep a copy of $f. Stopped after $CHANGED files."; fi
  mkdir -p "$SITE/$(dirname "$f")" && cp "$f" "$SITE/$f.new~" && chmod 644 "$SITE/$f.new~" && mv -f "$SITE/$f.new~" "$SITE/$f" || { rm -f "$SITE/$f.new~"; stop "Could not write $f. Is the disk full? Stopped after $CHANGED files; trying again at the next run."; }
  CHANGED=$((CHANGED + 1))
done < <(find $FOLDERS -type f ! -name '*.php' ! -name '.*'; printf '%s\n' $PAGES)
if [ $CHANGED -gt 0 ]; then rm -rf "$WORK/before"; mv "$BACKUP" "$WORK/before"; else rm -rf "$BACKUP"; fi

echo "$COMMIT $SITE" > "$WORK/commit"
done_file
say "Updated to ${COMMIT:0:7}: $CHANGED files changed in $SITE."
