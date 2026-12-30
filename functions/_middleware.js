// Sin desbloquear el +18: los juegos de beber no se sirven y los datos del resto salen sin contenido adulto.
// Pasa por aquí todo menos lo excluido en web/_routes.json: ahí solo ficheros sueltos, nunca carpetas con *
// (/shared/..%2fgames/... se colaría sin pasar por el filtro).
import { desbloqueado, cookie, cookiesOff } from './_lib/adulto.js';
import { limpiarFichero } from './_lib/filtro.js';

// Categorías enteras que no llevan "+18" en el nombre pero van de borracheras y ligues
const EXTRA = { yonunca: ['fiesta'], verdadreto: ['fiesta'], quien: ['fiesta'], quienlodijo: ['fiesta'] };
let beber = null; // ids de los juegos de beber, de games.json

const ruta = url => {
  let p = new URL(url).pathname;
  for (let i = 0; i < 3; i++) { try { p = decodeURIComponent(p); } catch { break; } }
  const partes = [];
  for (const x of p.toLowerCase().split(/[\\/]+/)) { if (x === '..') partes.pop(); else if (x && x !== '.') partes.push(x); }
  return '/' + partes.join('/');
};

export async function onRequest({ request, env, next }) {
  const p = ruta(request.url);
  if (p.startsWith('/api/')) return next();
  const libre = await desbloqueado(request, env);
  const juego = (p.match(/^\/games\/([^/]+)/) || [])[1];

  if (!libre && juego) {
    beber ||= new Set((await (await env.ASSETS.fetch(new URL('/games.json', request.url))).json()).filter(g => g.beber).map(g => g.id));
    if (beber.has(juego)) {
      if (/\.\w+$/.test(p) && !p.endsWith('.html')) return new Response('No encontrado', { status: 404, headers: { 'cache-control': 'no-store' } });
      return new Response(null, { status: 302, headers: { location: '/', 'cache-control': 'no-store' } }); // al menú, sin explicar por qué
    }
  }

  const datos = p === '/games.json' || (juego && /\.(json|js)$/.test(p));
  if (!datos) {
    const r = await next();
    // Contraseña cambiada o cookie inventada: fuera la marca que lee la interfaz
    if (libre || !cookie(request, 'cartos_18') || !(r.headers.get('content-type') || '').includes('text/html')) return r;
    const out = new Response(r.body, r);
    cookiesOff(request).forEach(c => out.headers.append('set-cookie', c));
    return out;
  }

  // Sin cabeceras condicionales: un 304 dejaría en el móvil la versión equivocada (con o sin +18)
  const h = new Headers(request.headers);
  ['if-none-match', 'if-modified-since', 'range'].forEach(k => h.delete(k));
  const r = await next(new Request(request, { headers: h }));
  const out = new Headers(r.headers);
  ['etag', 'last-modified', 'content-length', 'content-encoding'].forEach(k => out.delete(k));
  out.set('cache-control', 'no-store');
  if (libre || !r.ok || !/^\/games\.json$|\.json$|\/decks\.js$/.test(p) || request.method !== 'GET') return new Response(r.body, { status: r.status, headers: out });
  let txt = await r.text();
  if (EXTRA[juego]) { const d = JSON.parse(txt); EXTRA[juego].forEach(k => delete d[k]); txt = JSON.stringify(d); }
  return new Response(limpiarFichero(txt), { status: 200, headers: out });
}
