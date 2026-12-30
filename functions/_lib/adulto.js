// Desbloqueo del contenido +18. La contraseña es el secreto ADULT_PASSWORD de Pages (nunca en el repo).
// Al acertarla, el móvil recibe dos cookies:
//   cartos_a18  (HttpOnly) firma que valida el servidor; es la que da acceso.
//   cartos_18=1 (legible)  solo para que la interfaz sepa que está desbloqueado; por sí sola no da nada.
// La firma depende de la contraseña y de una clave aleatoria guardada en D1: al cambiar la contraseña
// se bloquean todos los móviles. Sin contraseña configurada o sin D1, todo queda bloqueado.
const enc = new TextEncoder();
let clave = null;

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function hmac(k, txt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(k), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(txt)));
}
const igual = (a, b) => { let d = a.length ^ b.length; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

// Sin distinguir mayúsculas, tildes ni espacios de más: los teclados de móvil los cambian solos
export const normal = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim().replace(/\s+/g, ' ');

async function claveServidor(db) {
  if (clave) return clave;
  await db.batch([
    db.prepare('CREATE TABLE IF NOT EXISTS adulto_clave (id INTEGER PRIMARY KEY CHECK (id = 1), clave TEXT NOT NULL)'),
    db.prepare('CREATE TABLE IF NOT EXISTS adulto_intentos (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, quien TEXT NOT NULL)'),
    db.prepare('INSERT OR IGNORE INTO adulto_clave (id, clave) VALUES (1, ?)').bind(hex(crypto.getRandomValues(new Uint8Array(32)))),
  ]);
  return clave = (await db.prepare('SELECT clave FROM adulto_clave WHERE id = 1').first()).clave;
}
const configurado = env => !!(env.LOGS && normal(env.ADULT_PASSWORD));
const firma = async env => hmac(await claveServidor(env.LOGS), 'v1|' + normal(env.ADULT_PASSWORD));

export const cookie = (req, n) => (req.headers.get('cookie') || '').split(/;\s*/).find(c => c.startsWith(n + '='))?.slice(n.length + 1) || '';

export async function desbloqueado(request, env) {
  const c = cookie(request, 'cartos_a18');
  if (!c || !configurado(env)) return false;
  try { return igual(c, await firma(env)); } catch { return false; }
}

const poner = (request, valor, seg) => {
  const s = `; Path=/; Max-Age=${seg}; SameSite=Lax${new URL(request.url).protocol === 'https:' ? '; Secure' : ''}`;
  return [`cartos_a18=${valor}; HttpOnly${s}`, `cartos_18=${valor ? 1 : ''}${s}`];
};
export const cookiesOff = request => poner(request, '', 0);

const VENTANA = 15 * 60e3, MAX = 8, MAX_TOTAL = 150;
// → { ok, cookies } | { error: 'mal' | 'espera' | 'sin' }
export async function probar(request, env, pass) {
  if (!configurado(env)) return { error: 'sin' };
  const db = env.LOGS, k = await claveServidor(db), ahora = Date.now();
  const quien = (await hmac(k, 'ip|' + (request.headers.get('cf-connecting-ip') || ''))).slice(0, 24);
  // Se apunta el intento antes de comprobarlo para que muchos a la vez no se cuelen
  const [, ins] = await db.batch([
    db.prepare('DELETE FROM adulto_intentos WHERE ts < ?').bind(ahora - VENTANA),
    db.prepare('INSERT INTO adulto_intentos (ts, quien) VALUES (?, ?)').bind(ahora, quien),
  ]);
  const id = ins.meta.last_row_id;
  const n = await db.prepare('SELECT COUNT(*) AS total, COALESCE(SUM(quien = ?), 0) AS mios FROM adulto_intentos').bind(quien).first();
  if (n.mios > MAX || n.total > MAX_TOTAL) {
    await db.prepare('DELETE FROM adulto_intentos WHERE id = ?').bind(id).run();
    return { error: 'espera' };
  }
  if (!igual(await hmac(k, normal(pass)), await hmac(k, normal(env.ADULT_PASSWORD)))) return { error: 'mal' };
  await db.prepare('DELETE FROM adulto_intentos WHERE id = ?').bind(id).run();
  return { ok: true, cookies: poner(request, await firma(env), 400 * 86400) };
}
