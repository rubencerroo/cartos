#!/usr/bin/env bash
# Registra un juego en games.json y crea su placeholder. Uso: scripts/newgame.sh id "Nombre" emoji "#color" "desc" "móviles" [beber]
set -e
cd "$(dirname "$0")/.."
python -I - "$@" <<'PY'
import json,sys
i,n,e,c,d,ph=sys.argv[1:7]; beber=len(sys.argv)>7
p='web/games.json'; g=json.load(open(p,encoding='utf-8'))
if not any(x['id']==i for x in g):
  x=dict(id=i,name=n,emoji=e,color=c,desc=d,phones=ph)
  if beber: x['beber']=True
  g.append(x); json.dump(g,open(p,'w',encoding='utf-8'),ensure_ascii=False,indent=0)
PY
mkdir -p "web/games/$1"
[ -f "web/games/$1/index.html" ] || printf '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../../shared/cartos.css"><section class="screen on"><a class="home" href="../../">‹ Cartos</a><h1>Próximamente</h1><p class="sub">Este juego está en construcción.</p></section><script src="../../shared/cartos.js"></script>\n' > "web/games/$1/index.html"
