#!/usr/bin/env bash
# Comprueba un juego, despliega la web y pasa sus tests contra producción. Uso: scripts/ship.sh <id>
set -e
cd "$(dirname "$0")/.."
id="$1"
for j in web/games/$id/*.json; do [ -f "$j" ] && python -I -c "import json,sys;json.load(open(sys.argv[1],encoding='utf-8'))" "$j"; done
node -e "const h=require('fs').readFileSync('web/games/$id/index.html','utf8');new Function([...h.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n'))"
n=$(grep -oE "cartos-v[0-9]+" web/sw.js | grep -oE "[0-9]+"); sed -i -E "s/cartos-v[0-9]+/cartos-v$((n+1))/" web/sw.js
wrangler pages deploy --branch main --commit-dirty=true 2>&1 | grep -i "complete\|error"
cd tests && BASE_URL=https://cartjos.pages.dev npx playwright test --project=chromium -g "$id|carga" --output="${TMPDIR:-/tmp}/pw-ship" --reporter=line 2>&1 | grep -E "^\s+[0-9]+\) |failed|passed" | tail -6
