// Funcionalidad común: Estadísticas tontas. Todo en local (C.get/C.set, clave 'stats').
//
// Automático (sin tocar los juegos): en páginas games/<id>/ cuenta partidas abiertas y tiempo
// visible (visibilitychange/pagehide); en cualquier página, primer día de uso y racha de días.
//
// API:
//   C.stat(game, key, n = 1)                 suma n a un contador del juego.
//   C.statMax(game, key, value)              guarda value si supera el récord; devuelve true si es récord nuevo.
//   C.statPlayer(game, name, key, n = 1)     suma n a un contador de ese jugador en ese juego.
//   C.statsData()                            { first, lastDay, streak, bestStreak, days,
//                                              games: { <id>: { opens, ms, c: {key:n}, max: {key:v}, p: {name: {key:n}} } } }
//   C.statsReset()                           borra todo.
//   C.statGame                               id del juego de la página actual (o null).
//
// Claves sugeridas para integrar (las marcadas * las pinta el hub):
//   comunes:     c.rondas, c.partidas (partida terminada), p.<nombre>.gana*
//   quien:       p.<nombre>.votos*   (votos recibidos)
//   impostor:    p.<nombre>.impostor (veces que fue impostor), p.<nombre>.pillado* (le descubrieron)
//   yonunca:     p.<nombre>.bebe*    (tragos/dedos bajados)
//   verdadreto:  c.verdad, c.reto, p.<nombre>.rajado* (se negó)
//   mentira:     p.<nombre>.cuela   (mentiras que colaron)
//   bomba:       p.<nombre>.explota* (le explotó)
//   tabu, mimica, headup, emojis: max.aciertos* (récord por turno), c.aciertos, c.pases
//   tres:        max.racha*
//   escala, ranking, dilema, queprefieres, quienlodijo, subasta: c.rondas, p.<nombre>.gana
(() => {
  const K = 'stats';
  const day = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const load = () => C.get(K, null) || { first: day(), lastDay: null, streak: 0, bestStreak: 0, days: 0, games: {} };
  const edit = fn => { const s = load(); const r = fn(s); C.set(K, s); return r; };
  const g = (s, id) => s.games[id] ||= { opens: 0, ms: 0, c: {}, max: {}, p: {} };

  C.statsData = load;
  C.statsReset = () => { try { localStorage.removeItem('cartos.' + K); } catch {} };
  C.stat = (game, key, n = 1) => edit(s => { const o = g(s, game).c; o[key] = (o[key] || 0) + n; return o[key]; });
  C.statMax = (game, key, v) => edit(s => { const o = g(s, game).max; if (o[key] == null || v > o[key]) { o[key] = v; return true; } return false; });
  C.statPlayer = (game, name, key, n = 1) => {
    name = String(name || '').trim(); if (!name) return 0;
    return edit(s => { const p = (g(s, game).p[name] ||= {}); p[key] = (p[key] || 0) + n; return p[key]; });
  };

  edit(s => {
    const t = day(); if (s.lastDay === t) return;
    const y = new Date(); y.setDate(y.getDate() - 1);
    s.streak = s.lastDay === day(y) ? s.streak + 1 : 1;
    s.bestStreak = Math.max(s.bestStreak, s.streak); s.days++; s.lastDay = t;
  });

  const m = location.pathname.match(/\/games\/([^/]+)\//);
  C.statGame = m ? decodeURIComponent(m[1]) : null;
  if (!C.statGame) return;
  edit(s => { g(s, C.statGame).opens++; });
  let t0 = document.hidden ? 0 : Date.now();
  const flush = () => { if (!t0) return; const d = Date.now() - t0; t0 = 0; if (d > 0 && d < 6 * 3600e3) edit(s => { g(s, C.statGame).ms += d; }); };
  document.addEventListener('visibilitychange', () => document.hidden ? flush() : (t0 = Date.now()));
  addEventListener('pagehide', flush);
})();
