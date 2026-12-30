# Cartos

Colección de juegos de fiesta en español. Una sola web (PWA) en Cloudflare Pages; la app Android es un WebView que la carga.

## Estructura
- `web/` — sitio estático (lo que se publica en Pages).
  - `index.html` — hub: lista de juegos (lee `games.json`) y "Unirme a una sala".
  - `games.json` — registro de juegos (id, nombre, emoji, color, desc, móviles). No tocar desde las sesiones de cada juego.
  - `shared/cartos.css` — estilos base (`.screen`, `.btn`, `.dock`, `.field`, `.chip`, `.card`, `.code`, tokens claro/oscuro).
  - `shared/cartos.js` — objeto global `C`: `$`, `$$`, `show(id)`, `shuffle`, `pick`, `vibrate`, `esc`, `get/set` (localStorage), `players()/setPlayers()` (nombres compartidos entre juegos), `myName()/setMyName()`, `toast`, `json`, `beep`. Registra el service worker.
  - `shared/room.js` — objeto global `Room` para salas multi-móvil (ver comentario de cabecera). Requiere cartos.js antes.
  - `games/<id>/index.html` (+ ficheros de datos `.json` propios) — un juego por carpeta, autocontenido.
  - `sw.js` — network-first con caché; no hace falta listar ficheros nuevos.
- `functions/api/room/[code].js` — Pages Function que pasa el WebSocket al Durable Object.
- `rooms/` — worker `cartos-rooms` que solo aloja el Durable Object `Room` (relé: host = primer jugador, guarda el `state` del host y retransmite `msg`).
- `wrangler.toml` (raíz) — config de Pages (`pages_build_output_dir = "web"`, binding `ROOMS` → `cartos-rooms`).
- `android/` — envoltorio WebView (`es.cartos.app`) que carga `https://cartjos.pages.dev/`.
- `legacy/` — apps Android nativas antiguas de ¿Quién soy? y ¿Qué prefieres? (solo referencia).

## Convenciones de juego
- Cada juego empieza con `<link rel="stylesheet" href="../../shared/cartos.css">`, `<script src="../../shared/cartos.js"></script>` (y `room.js` si usa salas) y un enlace `<a class="home" href="../../">‹ Cartos</a>`.
- Pantallas = `<section class="screen" id="...">`, se cambian con `C.show(id)`. Mobile-first, vertical, respeta `env(safe-area-inset-*)`.
- Español de España, contenido propio (no copiar juegos comerciales).
- Salas: el host crea el código con `Room.newCode()` y publica `room.setState({ game: '<id>', ... })` (el campo `game` es obligatorio: el hub lo usa para redirigir a `games/<id>/?sala=CODE`). Los invitados mandan votos/respuestas con `room.send(data)` y el host los recoge en `onMsg`. Al abrir con `?sala=CODE` el juego debe entrar directo como invitado (pidiendo nombre si `C.myName()` está vacío).

## Probar y desplegar
- Local: `cd rooms && npx wrangler dev --port 8787` y en la raíz `npx wrangler pages dev --port 8788`. En localhost:8788 `room.js` se conecta directo a 8787.
- Tests (Playwright, Chromium + WebKit 390x844): `cd tests && npm i && npx playwright install chromium webkit` una vez; luego `npx playwright test` (arranca solo rooms en 8787 y Pages en 8788 si no están). Contra producción: `BASE_URL=https://cartjos.pages.dev npx playwright test --project=chromium -g "carga|campos|hub|data"`. Juegos a medias: `PENDING=id1,id2`.
- Desplegar web: en la raíz `wrangler pages deploy --branch main --commit-dirty=true`. Salas: `cd rooms && npx wrangler deploy`.
- APK: `cd android && ./gradlew assembleDebug` y `adb install -r app/build/outputs/apk/debug/app-debug.apk`.
- Ojo: algunas redes españolas bloquean Cloudflare (LaLiga) en días de partido; si `*.pages.dev` no carga, probar en local o con datos móviles.

## Funcionalidades generales de la app (una sesión por funcionalidad)
- Cada funcionalidad tiene DOS ficheros propios y no toca los de las demás:
  - `web/shared/features/<x>.js` — se carga en todas las páginas (lo inyecta `cartos.js`, después de él, en orden `settings, players, stats, resume, qr, fiesta`; espera a `C.ready` si lo necesitas). Extiende `C` con su API y documenta la API en la cabecera del fichero.
  - `web/hub/<x>.js` — UI en el hub (`web/index.html`): botón en `#hubBar`, bloque en `#hubSlots` y/o sus propias `<section class="screen">` añadidas al body. Los estilos van inyectados desde el propio JS (con un `<style>` creado por código, clases con prefijo de la funcionalidad).
  - El hub lanza `document` → evento `cartos:games` (detail = lista de games.json) tras pintar `#games` (cada `<a class="game" data-id>`).
- No editar `web/index.html`, `shared/cartos.js`, `cartos.css` ni `room.js` salvo que sea imprescindible (y entonces cambios mínimos y avisándolo). No editar los juegos: la integración en cada juego se hace después, juego a juego, usando la API documentada.
- API compatible hacia atrás: `C.players()` sigue devolviendo un array de nombres (string) porque los juegos ya lo usan.

## Registro automático de fallos y uso
- `shared/cartos.js` envía por lotes a `/api/log` (`functions/api/log.js` → D1 `cartos-logs`, esquema en `db/logs.sql`): errores JS, clics (elemento + texto corto, nunca lo escrito en inputs), cambios de pantalla y visitas, con plataforma (app-android, pwa-ios, ios…) e ids anónimos de dispositivo y sesión. `C.log(tipo, datos)` para eventos propios. No envía nada en localhost ni con `navigator.webdriver` (tests). Ajuste `telemetria` para desactivarlo.
- Consultar: `scripts/logs.sh errores [horas]`, `resumen`, `sesion <id>` (reproduce lo que hizo alguien), `juego <id>`, `sql "..."`.

## Contenido +18 (bloqueado con contraseña)
- El servidor no entrega nada +18 a un móvil sin desbloquear: `functions/_middleware.js` manda al menú los juegos `beber: true` y filtra los datos del resto con `functions/_lib/filtro.js` (marcas `adult`/`adulto`/`adultos`, categorías con "+18" y lista de palabras). Al añadir contenido adulto, márcalo así.
- Se activa en Ajustes → «Adultos» con la contraseña (secreto `ADULT_PASSWORD` de Pages, nunca en el repo: es público). Cambiarla bloquea todos los móviles. Límite de 8 fallos por IP cada 15 min (D1 `LOGS`).
- Con el +18 apagado, ningún texto visible debe delatarlo (lo comprueba `tests/adulto.spec.js`). En los juegos: `C.setting('adult')`.
- `web/_routes.json`: excluir solo ficheros sueltos, nunca carpetas con `*` (permitiría saltarse el filtro).

## Modo fiesta
- Un juego solo arranca en modo fiesta si lo abrió la propia fiesta: URL con `?fiesta=1` y `fiesta.current` igual al juego. Abierto a mano desde el menú, se juega normal. Una fiesta sin actividad caduca a las 6 h.
