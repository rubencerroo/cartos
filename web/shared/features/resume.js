// Funcionalidad común: partidas que no se pierden. Guarda la partida en curso de cada juego (localStorage,
// clave "cartos.resume.<id>", el id sale de la ruta games/<id>/) y permite retomarla durante 12 h.
//
// API (disponible tras C.ready):
//   C.saveGame(state)   guarda una copia del estado (serializable a JSON) con la fecha. Vuelve a guardar
//                       el último estado al ocultarse/cerrarse la página.
//   C.loadGame()        → state | null (null si no hay o tiene más de 12 h).
//   C.clearGame()       borra la partida guardada (llamar al terminar la partida o al empezar otra).
//   C.savedGames()      → [{ id, at, state }] de todos los juegos con partida vigente (lo usa el hub).
//   C.resumePrompt({ onResume(state), onNew() })
//                       si hay partida guardada muestra "Tienes una partida a medias de hace X min:
//                       ¿continuar?" y llama a onResume(state) u onNew() (que antes borra la guardada).
//                       Sin partida llama directamente a onNew(). Devuelve true si mostró el diálogo.
//
// Integración en un juego (3-4 líneas):
//   const S = { ... };                                   // todo el estado de la partida en un objeto
//   function save() { C.saveGame(S); }                   // llamar tras cada cambio (punto, ronda, turno...)
//   C.ready.then(() => C.resumePrompt({
//     onResume: s => { Object.assign(S, s); C.show(s.screen); pintar(); },
//     onNew: () => C.show('setup'),
//   }));
//   // al acabar: C.clearGame();
//
// Qué guardar según el tipo de juego (solo datos, nunca nodos del DOM ni funciones):
//   - Marcador/equipos: jugadores o equipos, puntos, turno actual, ronda y nº de rondas/objetivo.
//   - Mazo de cartas/preguntas: índices o textos del mazo RESTANTE ya barajado (así no se repiten),
//     y la carta actual si estaba a la vista.
//   - Roles secretos (impostor, mentira...): reparto de roles y palabra/secreto, quién ya lo ha visto.
//   - Con temporizador: no guardar los segundos; al retomar, volver al inicio de la ronda/turno.
//   - Siempre: la pantalla en la que estaba (screen) para volver a ella.
// Salas multi-móvil: el anfitrión ya guarda el estado en el servidor (room.setState), así que basta con
// recordar el código: C.saveGame({ sala: code }) y en onResume reconectar con ese código
// (o redirigir a ?sala=CODE). Los invitados no necesitan guardar nada más.
(() => {
  const MAX = 12 * 3600e3, PRE = 'resume.';
  const gameId = () => (location.pathname.match(/\/games\/([^/]+)/) || [])[1] || null;
  const fresh = r => r && r.at && Date.now() - r.at < MAX ? r : null;
  let last = null;

  C.saveGame = state => {
    const id = gameId(); if (!id) return;
    last = state;
    C.set(PRE + id, { at: Date.now(), state });
  };
  C.loadGame = () => {
    const id = gameId(); if (!id) return null;
    const r = fresh(C.get(PRE + id));
    if (!r) { C.clearGame(); return null; }
    return r.state;
  };
  C.clearGame = id => {
    id = typeof id === 'string' ? id : gameId(); if (!id) return;
    if (!id || id === gameId()) last = null;
    try { localStorage.removeItem('cartos.' + PRE + id); } catch {}
  };
  C.savedGames = () => {
    const out = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i); if (!k.startsWith('cartos.' + PRE)) continue;
        const id = k.slice(('cartos.' + PRE).length), r = fresh(C.get(PRE + id));
        if (r) out.push({ id, at: r.at, state: r.state });
      }
    } catch {}
    return out.sort((a, b) => b.at - a.at);
  };
  C.ago = at => {
    const m = Math.max(1, Math.round((Date.now() - at) / 60e3));
    return m < 60 ? `hace ${m} min` : `hace ${Math.round(m / 60)} h`;
  };

  C.resumePrompt = ({ onResume, onNew } = {}) => {
    const id = gameId(), r = id && fresh(C.get(PRE + id));
    if (!r) { onNew && onNew(); return false; }
    if (!document.getElementById('rsStyle')) {
      const st = document.createElement('style'); st.id = 'rsStyle';
      st.textContent = `.rs-bg{position:fixed;inset:0;z-index:999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:20px}
.rs-box{background:var(--card,#fff);color:var(--fg,#111);border-radius:20px;padding:22px;max-width:340px;width:100%;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.3)}
.rs-box p{font-size:1.1rem;margin:6px 0 18px}.rs-box .btn{width:100%;margin-top:8px}`;
      document.head.append(st);
    }
    const bg = document.createElement('div'); bg.className = 'rs-bg';
    bg.innerHTML = `<div class="rs-box"><div style="font-size:2.4rem">▶️</div>
<p>Tienes una partida a medias de ${C.ago(r.at)}: ¿continuar?</p>
<button class="btn" data-a="go">Continuar</button><button class="btn sec" data-a="new">Nueva partida</button></div>`;
    bg.onclick = e => {
      const a = e.target.dataset && e.target.dataset.a; if (!a) return;
      bg.remove();
      if (a === 'go') { last = r.state; onResume && onResume(r.state); }
      else { C.clearGame(); onNew && onNew(); }
    };
    document.body.append(bg);
    return true;
  };

  const flush = () => { if (last) C.saveGame(last); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
  addEventListener('pagehide', flush);
})();
