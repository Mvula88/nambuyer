#!/bin/sh
# Renders every ad here to out/<name>.png (1080x1350). Needs Google Chrome.
cd "$(dirname "$0")" && mkdir -p out
CHROME="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
for f in [0-9]-*.html; do
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --allow-file-access-from-files \
    --window-size=1080,1350 --screenshot="$(pwd -W 2>/dev/null || pwd)/out/${f%.html}.png" "file://$(pwd -W 2>/dev/null || pwd)/$f" >/dev/null 2>&1
done
ls out
