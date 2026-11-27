export async function onRequest({ request, env, params }) {
  const code = String(params.code).toUpperCase();
  if (!/^[A-Z]{4}$/.test(code)) return new Response('Código inválido', { status: 400 });
  if (request.headers.get('Upgrade') !== 'websocket') return new Response('Se esperaba WebSocket', { status: 426 });
  return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request);
}
