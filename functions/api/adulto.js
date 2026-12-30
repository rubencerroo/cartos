// POST { pass } desbloquea el +18 en este móvil; DELETE lo vuelve a bloquear. Ver functions/_lib/adulto.js.
import { probar, cookiesOff } from '../_lib/adulto.js';

const responde = (estado, cuerpo, cookies = []) => {
  const h = new Headers({ 'content-type': 'application/json', 'cache-control': 'no-store' });
  cookies.forEach(c => h.append('set-cookie', c));
  return new Response(JSON.stringify(cuerpo), { status: estado, headers: h });
};

export async function onRequestPost({ request, env }) {
  let pass;
  try { pass = (await request.json()).pass; } catch { return responde(400, { error: 'mal' }); }
  if (typeof pass !== 'string' || pass.length > 200) return responde(400, { error: 'mal' });
  const r = await probar(request, env, pass);
  return r.ok ? responde(200, { ok: true }, r.cookies) : responde({ mal: 403, espera: 429, sin: 503 }[r.error], { error: r.error });
}

export const onRequestDelete = ({ request }) => responde(200, { ok: true }, cookiesOff(request));
