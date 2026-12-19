#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
sdk="${TIZEN_SDK:-$PWD/work/sdk}"
mkdir -p work/home dist
stage=$(mktemp -d "$PWD/work/dusk.XXXXXX")
ui="$stage/ui"
mkdir -p "$ui/images/apps" "$ui/images/backdrops"
node --check standalone/home.js
node --check standalone/opening.js
node --check standalone/discovery.js
if [[ "${1:-}" != "--preview" ]]; then
    test -f work/charts/seed.js || python3 tools/refresh-charts.py
fi
mkdir -p "$ui/charts"
if [[ -f work/charts/seed.js ]]; then
    cp work/charts/seed.js "$ui/charts/"
else
    echo 'window.DUSK_CHART=[];' > "$ui/charts/seed.js"
fi
node -e 'global.window=global;require(process.argv[1]+"/charts/seed.js");for(const item of DUSK_CHART){const art=item[2].art;if(!/^charts\/nf-[0-9]+\.jpg$/.test(art))throw Error("Invalid artwork");require("fs").copyFileSync("work/"+art,process.argv[1]+"/"+art)}' "$ui"
cp standalone/{config.xml,index.html,home.css,home.js,discovery.js,opening.js} launcher/{icon.png,js/catalog.js} "$ui/"
if [[ -f standalone/castle.local.jpg ]]; then cp standalone/castle.local.jpg "$ui/"; fi
if [[ -f standalone/opening.local.wav ]]; then cp standalone/opening.local.wav "$ui/"; fi
cp launcher/images/apps/*-tile.png "$ui/images/apps/"
if [[ "${1:-}" == "--preview" ]]; then
    echo "Preview directory: $ui"
    echo "Run: python3 -m http.server 8746 --bind 127.0.0.1 --directory $ui"
    exit 0
fi
(cd "$ui" && zip -qr "$stage/app.wgt" .)
HOME="$PWD/work/home" "$sdk/tools/tizen-core/tz" pack -t wgt -b "$stage/app.wgt" -o "$stage/dusk.wgt"
unzip -tq "$stage/dusk.wgt"
cp "$stage/dusk.wgt" dist/dusk-dev.wgt
echo "Preview directory: $ui"
