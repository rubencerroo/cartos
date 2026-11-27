// Salas multi-móvil sin cuentas. El servidor (worker/src/index.js) solo retransmite:
// el primer jugador es el anfitrión (host) y es quien manda el estado compartido.
//
//   const room = Room.join('ABCD', 'Rubén', {
//     onPlayers(players, hostId) {},   // [{id, name, online}]
//     onState(state) {},               // último estado publicado por el host
//     onMsg(data, fromId) {},          // mensajes sueltos (votos, respuestas...)
//     onStatus(s) {},                  // 'open' | 'closed'
//   });
//   room.me, room.isHost, room.players
//   room.setState(obj)  (solo host)     room.send(data, toId?)     room.leave()
const Room = {
  API: location.protocol === 'file:' ? 'https://cartjos.pages.dev' : location.port === '8788' ? 'http://127.0.0.1:8787' : location.origin,
  newCode() { const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; return Array.from({ length: 4 }, () => L[Math.random() * L.length | 0]).join(''); },
  clientId() {
    let id = C.get('clientId', ''); if (!id) { id = Math.random().toString(36).slice(2, 10); C.set('clientId', id); }
    return id;
  },
  join(code, name, h = {}) {
    code = code.toUpperCase().trim();
    const r = { code, me: Room.clientId(), host: null, players: [], state: null, ws: null, closed: false,
      get isHost() { return r.host === r.me; },
      setState(s) { r.state = s; r._send({ t: 'state', state: s }); },
      send(data, to) { r._send({ t: 'msg', data, to }); },
      leave() { r.closed = true; r.ws && r.ws.close(); },
      _q: [],
      _send(m) { const s = JSON.stringify(m); r.ws && r.ws.readyState === 1 ? r.ws.send(s) : r._q.push(s); },
    };
    let tries = 0;
    const connect = () => {
      const url = Room.API.replace(/^http/, 'ws') + `/api/room/${code}?id=${r.me}&name=${encodeURIComponent(name)}`;
      const ws = r.ws = new WebSocket(url);
      ws.onopen = () => { tries = 0; h.onStatus && h.onStatus('open'); r._q.splice(0).forEach(s => ws.send(s)); };
      ws.onmessage = e => {
        const m = JSON.parse(e.data);
        if (m.t === 'hello' || m.t === 'players') { r.host = m.host; r.players = m.players; h.onPlayers && h.onPlayers(r.players, r.host); }
        if ((m.t === 'hello' && m.state) || m.t === 'state') { r.state = m.state; h.onState && h.onState(r.state); }
        if (m.t === 'msg') h.onMsg && h.onMsg(m.data, m.from);
      };
      ws.onclose = () => {
        h.onStatus && h.onStatus('closed');
        if (!r.closed) setTimeout(connect, Math.min(5000, 500 * 2 ** tries++));
      };
    };
    connect();
    return r;
  },
};
