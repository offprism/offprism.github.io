#!/bin/bash
set -eu
cd "$(dirname "$0")"
shopt -s globstar
for src in pages/en/**/*.html; do
    rel=${src#pages/en/}
    out="../$rel"
    case "$rel" in
      index.html) path="/";;
      */index.html) path="/${rel%index.html}";;
      *) path="/$rel";;
    esac
    title=$(head -1 "$src" | sed 's/^<!-- title: \(.*\) -->$/\1/')
    nav=$(sed -n 2p "$src" | sed -n 's/^<!-- nav: \(.*\) -->$/\1/p')
    mkdir -p "$(dirname "$out")"
    {
      sed -e "s|{{TITLE}}|$title|g" \
          -e "s|data-nav=\"$nav\"|data-nav=\"$nav\" class=\"active\"|" head.en.html
      if [[ "$rel" == download/* ]]; then
        sed '1,2d; /<!-- platforms -->/ {
          r platforms.html
          d
        }' "$src" | sed "s|<a href=\"$path\"><svg|<a href=\"$path\" aria-current=\"page\"><svg|"
      else
        tail -n +3 "$src"
      fi
      cat foot.en.html
    } > "$out"

    # Keep existing bookmarks working without serving a second locale.
    if [[ -f "../ru/$rel" ]]; then
      cat > "../ru/$rel" <<EOF
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>OffPrism</title>
<link rel="canonical" href="https://offprism.github.io$path">
<script>location.replace("$path" + location.search + location.hash)</script>
<noscript><meta http-equiv="refresh" content="0;url=$path"></noscript>
<a href="$path">Continue to OffPrism</a>
</html>
EOF
    fi
done
