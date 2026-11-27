// Durable Object de las salas multi-móvil. La web (Pages) le pasa los WebSocket desde functions/api/room/[code].js.
// Cada sala retransmite mensajes; el estado del juego lo decide el host en el cliente.
// Sin ruta pública (workers_dev = false); /api/room/CODE solo sirve para probar en local con `wrangler dev`.
export default {
  fetch(req, env) {
    const m = new URL(req.url).pathname.match(/^\/api\/room\/([A-Z]{4})$/);
    if (!m || req.headers.get('Upgrade') !== 'websocket') return new Response('cartos-rooms', { status: 404 });
    return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
  },
};

const IDLE_MS = 6 * 60 * 60 * 1000;

export class Room {
  constructor(ctx) {
    this.ctx = ctx;
    this.players = new Map(); // id -> {id, name, online}
    this.host = null;
    this.state = null;
    ctx.blockConcurrencyWhile(async () => {
      const s = await ctx.storage.get(['players', 'host', 'state']);
      this.players = new Map(s.get('players') || []);
      this.host = s.get('host') || null;
      this.state = s.get('state') ?? null;
      const live = new Set(ctx.getWebSockets().map(ws => ws.deserializeAttachment()?.id));
      for (const p of this.players.values()) p.online = live.has(p.id);
    });
  }

  async fetch(req) {
    const url = new URL(req.url);
    const id = (url.searchParams.get('id') || '').slice(0, 20);
    const name = (url.searchParams.get('name') || 'Jugador').slice(0, 24);
    if (!id) return new Response('Falta id', { status: 400 });
    const [client, server] = Object.values(new WebSocketPair());
    for (const ws of this.ctx.getWebSockets()) if (ws.deserializeAttachment()?.id === id) ws.close(1000, 'reconnected');
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ id });
    this.players.set(id, { id, name, online: true });
    if (!this.host || !this.players.get(this.host)?.online) this.host = id;
    server.send(JSON.stringify({ t: 'hello', you: id, host: this.host, players: this.list(), state: this.state }));
    this.broadcast({ t: 'players', host: this.host, players: this.list() }, id);
    await this.persist();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    const id = ws.deserializeAttachment()?.id;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (m.t === 'state' && id === this.host) {
      this.state = m.state;
      this.broadcast({ t: 'state', state: this.state }, id);
      await this.persist();
    } else if (m.t === 'msg') {
      const out = JSON.stringify({ t: 'msg', from: id, data: m.data });
      for (const w of this.ctx.getWebSockets()) {
        const wid = w.deserializeAttachment()?.id;
        if (!m.to || wid === m.to) try { w.send(out); } catch {}
      }
    }
  }

  async webSocketClose(ws) { await this.gone(ws); }
  async webSocketError(ws) { await this.gone(ws); }

  async gone(ws) {
    const id = ws.deserializeAttachment()?.id;
    if (this.ctx.getWebSockets().some(w => w !== ws && w.deserializeAttachment()?.id === id)) return;
    const p = this.players.get(id); if (p) p.online = false;
    if (this.host === id) this.host = [...this.players.values()].find(p => p.online)?.id || this.host;
    this.broadcast({ t: 'players', host: this.host, players: this.list() });
    await this.persist();
  }

  async alarm() {
    if (this.ctx.getWebSockets().length) return this.ctx.storage.setAlarm(Date.now() + IDLE_MS);
    await this.ctx.storage.deleteAll();
  }

  list() { return [...this.players.values()]; }

  broadcast(m, except) {
    const s = JSON.stringify(m);
    for (const w of this.ctx.getWebSockets()) if (w.deserializeAttachment()?.id !== except) try { w.send(s); } catch {}
  }

  async persist() {
    await this.ctx.storage.put({ players: [...this.players], host: this.host, state: this.state });
    await this.ctx.storage.setAlarm(Date.now() + IDLE_MS);
  }
}
