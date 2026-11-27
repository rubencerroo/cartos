#!/usr/bin/env bash
# Consulta el registro anónimo de uso (D1 cartos-logs). Uso:
#   scripts/logs.sh errores [horas]     errores agrupados (por defecto, últimas 24 h)
#   scripts/logs.sh resumen [horas]     eventos por juego, plataforma y tipo
#   scripts/logs.sh sesion <id>         todo lo que hizo una sesión, en orden (para reproducir un fallo)
#   scripts/logs.sh juego <id> [horas]  últimos clics y pantallas de un juego
#   scripts/logs.sh sql "SELECT ..."    consulta libre
cd "$(dirname "$0")/.."
h=${2:-24}; desde="(strftime('%s','now') - $h*3600) * 1000"
q() { wrangler d1 execute cartos-logs --remote --json --command "$1" 2>/dev/null | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const r=JSON.parse(s)[0].results;r.length?console.table(r):console.log('(sin resultados)')})"; }
case "$1" in
  errores) q "SELECT juego, plataforma, json_extract(datos,'$.msg') AS msg, json_extract(datos,'$.src') AS fichero, json_extract(datos,'$.l') AS linea, count(*) AS veces, count(DISTINCT dispositivo) AS dispositivos, max(sesion) AS ejemplo_sesion FROM eventos WHERE tipo='error' AND ts > $desde GROUP BY 1,2,3,4,5 ORDER BY veces DESC LIMIT 50" ;;
  resumen) q "SELECT juego, plataforma, tipo, count(*) AS n, count(DISTINCT dispositivo) AS dispositivos FROM eventos WHERE ts > $desde GROUP BY 1,2,3 ORDER BY n DESC LIMIT 100" ;;
  sesion)  q "SELECT datetime(ts/1000,'unixepoch','localtime') AS hora, juego, tipo, datos FROM eventos WHERE sesion='$2' ORDER BY ts LIMIT 500" ;;
  juego)   h=${3:-24}; q "SELECT datetime(ts/1000,'unixepoch','localtime') AS hora, plataforma, tipo, datos FROM eventos WHERE juego='$2' AND ts > (strftime('%s','now') - $h*3600)*1000 ORDER BY ts DESC LIMIT 200" ;;
  sql)     q "$2" ;;
  *) sed -n '2,8p' "$0" ;;
esac
