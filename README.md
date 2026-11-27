# Cartos

**49 juegos de fiesta** en español para jugar en grupo con uno o varios móviles: ¿Quién soy?, El impostor, Lobos y aldeanos, Trivial, ¿Qué prefieres?…

**En vivo:** https://cartjos.pages.dev

![Captura](docs/captura.png)

## Cómo funciona

- **PWA en JavaScript sin frameworks**: módulos compartidos (`web/shared`), un juego por carpeta (`web/games`) y un service worker para jugar sin conexión.
- **Salas multimóvil**: cada móvil se une a la partida con un código. Las salas son un worker de Cloudflare con **Durable Objects** (`rooms/`) que reenvía el estado del anfitrión al resto de jugadores.
- **Telemetría anónima** de errores y uso en **Cloudflare D1** (`functions/api/log.js`).
- **Tests end‑to‑end con Playwright** en Chromium y WebKit, con pantalla de móvil (`tests/`).
- **Android**: envoltorio WebView (`android/`). En `legacy/` están los prototipos nativos en Kotlin de los que salió el proyecto.

## Desarrollo

```bash
npx wrangler pages dev web     # web + functions en local
cd rooms && npx wrangler dev   # worker de salas
cd tests && npm i && npx playwright test
```

## Licencia

[PolyForm Noncommercial 1.0.0](LICENSE.md). Puedes estudiar el código y usarlo para fines no comerciales. **Para cualquier uso comercial necesitas mi permiso**: escríbeme a través de GitHub.
