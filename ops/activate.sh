#!/usr/bin/env bash
set -euo pipefail
src=$1
tag=$2
[[ $tag =~ ^deploy-[0-9]+-[0-9]+$ ]]
base=/var/www/sib-live
dest="$base/releases/$tag"
test -s "$src/index.html"
grep -q '/siblions/assets/' "$src/index.html"
mkdir "$dest"
cp -R "$src/index.html" "$src/assets" "$dest/"
chmod -R u=rwX,go=rX "$dest"
old=$(readlink -f "$base/siblions")
switch() {
  ln -s "$1" "$base/next.$$"
  mv -Tf "$base/next.$$" "$base/siblions"
}
if [[ ${3:-} == --check ]]; then
  test -n "$(find "$dest/assets" -name '*.js' -print -quit)"
  echo 'Staged; no switch'
  exit 0
fi
switch "$dest"
trap 'switch "$old"; echo "Restored $old" >&2' ERR
url=https://153.51.178.217
get() { curl --fail --silent --show-error --max-time 12 --resolve 153.51.178.217:443:127.0.0.1 "$url$1"; }
get /siblions/events | cmp - "$dest/index.html"
for f in "$dest"/assets/*.{js,css}; do
  get "/siblions/assets/${f##*/}" | cmp - "$f"
done
test "$(curl -sS --max-time 12 --resolve 153.51.178.217:443:127.0.0.1 -o /dev/null -w '%{http_code}' "$url/api/events")" = 401
trap - ERR
echo "$old" > "$base/previous"
