// Recibe lotes de eventos anónimos (errores, clics, pantallas) y los guarda en D1. Ver db/logs.sql.
const TIPOS = new Set(['error', 'click', 'pantalla', 'visita', 'lento']);
const cut = (v, n) => (v == null ? null : String(v).slice(0, n));

export async function onRequestPost({ request, env }) {
  if (!env.LOGS) return new Response(null, { status: 204 });
  let body;
  try { body = await request.json(); } catch { return new Response('JSON inválido', { status: 400 }); }
  const evs = Array.isArray(body.e) ? body.e.slice(0, 100) : [];
  const ahora = Date.now(), ua = cut(request.headers.get('user-agent'), 300);
  const stmt = env.LOGS.prepare('INSERT INTO eventos (ts, recibido, dispositivo, sesion, plataforma, juego, tipo, datos, ua) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const filas = evs.filter(e => e && TIPOS.has(e.t)).map(e => stmt.bind(
    Number(e.ts) || ahora, ahora, cut(body.d, 40), cut(body.s, 40), cut(body.p, 20), cut(e.g, 40), e.t, cut(JSON.stringify(e.x ?? null), 2000), ua));
  if (filas.length) await env.LOGS.batch(filas);
  return new Response(null, { status: 204 });
}
