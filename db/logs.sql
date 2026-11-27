-- Registro anónimo de uso y errores de Cartos (D1 "cartos-logs"). Se aplica con:
--   wrangler d1 execute cartos-logs --remote --file db/logs.sql
CREATE TABLE IF NOT EXISTS eventos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,          -- ms del cliente
  recibido INTEGER NOT NULL,    -- ms del servidor
  dispositivo TEXT,             -- id aleatorio persistente (sin datos personales)
  sesion TEXT,                  -- id aleatorio por apertura de la app
  plataforma TEXT,              -- app-android | pwa-ios | ios | android | escritorio
  juego TEXT,                   -- id del juego o 'hub'
  tipo TEXT NOT NULL,           -- error | click | pantalla | visita | lento
  datos TEXT,                   -- JSON con el detalle
  ua TEXT
);
CREATE INDEX IF NOT EXISTS ev_tipo_ts ON eventos (tipo, ts);
CREATE INDEX IF NOT EXISTS ev_juego_ts ON eventos (juego, ts);
CREATE INDEX IF NOT EXISTS ev_sesion ON eventos (sesion, ts);
