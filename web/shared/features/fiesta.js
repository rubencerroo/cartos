// Funcionalidad común: Modo fiesta. Noche de juegos encadenados con marcador global, puntos automáticos y rotación sola.
//
// RECETA DE INTEGRACIÓN EN UN JUEGO (id = el de games.json):
//   1. Al cargar:   const F = C.fiesta?.active() && C.fiesta.config('<id>');
//   2. Si F:        usa F.players (y F.rondas, F.equipos, F.tiempo… ver RONDAS) y salta directo a la partida, sin configuración.
//   3. Al acabar la ronda de fiesta:  if (F) return C.fiesta.roundDone({ Ana: 3, Luis: 1 });   // puntos por jugador
//      (juegos por equipos: reparte los puntos del equipo a cada miembro; sin ganador claro: roundDone({}))
//   4. Nada más: roundDone suma, enseña el marcador con cuenta atrás de 5 s y navega solo al siguiente juego.
//
// API:
//   C.fiesta.active()              → true si hay una fiesta en curso.
//   C.fiesta.players()             → nombres de los jugadores de la fiesta ([] si no hay).
//   C.fiesta.config(gameId)        → { players, rondas: 1, ...opciones de RONDAS[gameId] } o null sin fiesta.
//   C.fiesta.roundDone({nombre:pts}) → suma los puntos y lanza la transición al siguiente juego (nunca repite el anterior).
//   C.fiesta.skip()                → pasa al siguiente juego sin sumar nada.
//   C.fiesta.addPoints({nombre:pts}) → solo suma (corrección), sin cambiar de juego. Devuelve el marcador.
//   C.fiesta.scores() / state()    → marcador {nombre:pts} / copia del estado guardado.
//   C.fiesta.start({players, games, limit, beber}) → (lo usa el hub) limit = {juegos:n} | {minutos:n} | {} (sin límite).
//     beber: true → MODO TRAGOS (solo con C.setting('adult')): config(id) trae beber: true, el marcador cuenta tragos,
//     los juegos de beber (games.json beber:true; solo entran así) pesan ×3 en el sorteo y el podio es "el más bebido / el más sobrio".
//     roundDone en modo tragos: los juegos de beber y los de MODO_BEBER mandan tragos tal cual; en los demás los puntos se
//     convierten (aPuntosTragos): quien queda último bebe 2 y el resto por debajo del ganador 1 (tope TOPE por ronda y jugador).
//     Cada trago se apunta en C.statPlayer('fiesta', nombre, 'tragosFiesta', n).
//   C.fiesta.go()                  → (hub) retoma la fiesta con la transición a un juego al azar.
//   C.fiesta.end()                 → podio con confeti y borra la fiesta.   C.fiesta.open() → panel.
//   C.fiesta.RONDAS                → tabla de qué es "una ronda" en cada juego; fiesta:false = fuera de la fiesta.
// En páginas de juego con fiesta activa se inyecta un botón flotante "🎉" arrastrable (marcador, corrección +/−, saltar, terminar).
(() => {
  const RONDAS = {
    headup:       { desc: '1 turno de 60 s por jugador', tiempo: 60 },
    queprefieres: { desc: '5 preguntas', preguntas: 5 },
    tabu:         { desc: '1 turno de 60 s por equipo', equipos: 2, tiempo: 60 },
    quien:        { desc: '5 frases (1 móvil)', preguntas: 5, moviles: 1 },
    bomba:        { desc: '1 explosión', partidas: 1 },
    escala:       { desc: '1 pista por jugador (1 móvil)', moviles: 1 },
    mentira:      { desc: '5 datos (1 móvil)', preguntas: 5, moviles: 1 },
    ranking:      { desc: '3 rankings', preguntas: 3 },
    impostor:     { desc: '1 partida (1 móvil)', partidas: 1, moviles: 1 },
    yonunca:      { desc: '8 frases (1 móvil)', preguntas: 8, moviles: 1 },
    verdadreto:   { desc: '1 verdad o reto por jugador' },
    mimica:       { desc: '1 turno de 60 s por equipo', equipos: 2, tiempo: 60 },
    tres:         { desc: '1 turno por jugador' },
    quienlodijo:  { desc: 'solo varios móviles', fiesta: false },
    subasta:      { desc: '3 subastas', preguntas: 3 },
    dilema:       { desc: '3 dilemas (1 móvil)', preguntas: 3, moviles: 1 },
    emojis:       { desc: '1 turno de 60 s por equipo', equipos: 2, tiempo: 60 },
    traidor:      { desc: 'solo varios móviles', fiesta: false },
    falsas:       { desc: 'solo varios móviles', fiesta: false },
    memes:        { desc: 'solo varios móviles', fiesta: false },
    termina:      { desc: 'solo varios móviles', fiesta: false },
    mayoria:      { desc: '5 preguntas (1 móvil)', preguntas: 5, moviles: 1 },
    trivial:      { desc: '5 preguntas por equipos (1 móvil)', preguntas: 5, equipos: 2, moviles: 1 },
    lobo:         { desc: 'solo varios móviles', fiesta: false },
    tararea:      { desc: '1 turno de 60 s por equipo', equipos: 2, tiempo: 60 },
    precio:       { desc: '5 productos (1 móvil)', preguntas: 5, moviles: 1 },
    crono:        { desc: '1 intento por jugador' },
    cartasbeber:  { desc: '1 vuelta de cartas por jugador (puntos = tragos)' },
    ruleta:       { desc: '1 tirada por jugador (puntos = tragos)' },
    reglas:       { desc: '6 reglas (puntos = tragos)', preguntas: 6 },
    reyvaso:      { desc: '1 vuelta por jugador (puntos = tragos)' },
    mayormenor:   { desc: '1 turno por jugador (puntos = mejor racha)' },
    piramide:     { desc: 'una pirámide completa (puntos = tragos repartidos)' },
    bus:          { desc: 'hasta que el jugador baja del bus (puntos = menos intentos)' },
    reflejos:     { desc: '5 rondas de reflejos (puntos = rondas ganadas)', rondas: 5 },
    brindis:      { desc: '8 brindis (puntos = tragos)', preguntas: 8 },
    cadena:       { desc: 'juego de sala para toda la noche', fiesta: false },
    apuestas:     { desc: 'acompañante de la noche (apuestas)', fiesta: false },
    espia:        { desc: '1 partida de 5 min (1 móvil)', partidas: 1, moviles: 1, tiempo: 300 },
    subastaciega: { desc: 'solo varios móviles', fiesta: false },
    detective:    { desc: 'caso cooperativo de deducción (10-20 min)', fiesta: false },
    encuesta:     { desc: '3 preguntas (1 móvil)', preguntas: 3, moviles: 1 },
    pasa:         { desc: '1 pillado (1 móvil)', partidas: 1, moviles: 1 },
    selfie:       { desc: '1 foto por jugador (1 móvil)', moviles: 1 },
    acentos:      { desc: '1 frase por jugador (1 móvil)', moviles: 1 },
    intruso:      { desc: '5 rondas todos a la vez (1 móvil)', preguntas: 5, moviles: 1 },
    dnis:         { desc: '3 preguntas y votación (1 móvil)', preguntas: 3, moviles: 1 },
    famoso:       { desc: '2 vueltas de preguntas (1 móvil)', preguntas: 5, vueltas: 2, moviles: 1 },
    retos1:       { desc: '1 reto por equipo (1 móvil)', equipos: 2, moviles: 1 },
  };
  // Juegos que con config().beber ya mandan tragos en roundDone
  const MODO_BEBER = ['bomba', 'quien', 'tres', 'verdadreto', 'yonunca'];
  const TOPE = 3;
  const K = 'fiesta';
  // Una fiesta abandonada (p. ej. se cerró la PWA sin terminarla) caduca sola tras 6 h sin actividad.
  const CADUCA = 6 * 3600e3;
  const st = () => C.get(K, null);
  // Se comprueba al cargar la página, nunca a mitad de una partida.
  { const s = st(); if (s && Date.now() - (s.touched || s.started) > CADUCA) C.set(K, null); }
  const save = s => { if (s) s.touched = Date.now(); C.set(K, s); };
  // Los juegos solo entran en modo fiesta si los abrió la propia fiesta (?fiesta=1) y son el juego en curso:
  // abrir un juego a mano desde el menú lo juega normal aunque haya una fiesta guardada.
  const url = id => new URL(`../games/${id}/?fiesta=1`, C._base).href;
  const enJuego = () => { const id = (location.pathname.match(/\/games\/([^/]+)/) || [])[1]; return id ? id : null; };
  const deFiesta = s => { const id = enJuego(); return !id || (new URLSearchParams(location.search).has('fiesta') && s.current === id); };
  const ranked = s => s.players.map(p => [p, s.scores[p] || 0]).sort((a, b) => b[1] - a[1]);
  const gameId = () => (location.pathname.match(/\/games\/([^/]+)/) || [])[1];
  const over = s => s.limit.juegos ? s.round >= s.limit.juegos : s.limit.minutos ? Date.now() >= s.started + s.limit.minutos * 60000 : false;
  const label = s => s.limit.juegos ? `Juego ${s.round} de ${s.limit.juegos}`
    : s.limit.minutos ? `Juego ${s.round} · quedan ${Math.max(0, Math.ceil((s.started + s.limit.minutos * 60000 - Date.now()) / 60000))} min` : `Juego ${s.round}`;
  const pickNext = s => {
    let pool = s.games.filter(g => g.id !== s.current && (s.beber || !g.beber)); if (!pool.length) pool = s.games;
    return C.pick(s.beber ? pool.flatMap(g => g.beber ? [g, g, g] : [g]) : pool);
  };
  const unit = s => s?.beber ? 'tragos' : 'pts';
  const nativo = (s, id) => !!s.games.find(g => g.id === id)?.beber || MODO_BEBER.includes(id) || /tragos/.test(RONDAS[id]?.desc || '');
  // Puntos de la ronda → tragos para los que pierden: último 2, resto por debajo del mejor 1 (todos iguales: nadie bebe)
  function aPuntosTragos(players, pts) {
    const v = p => +pts[p] || 0, best = Math.max(...players.map(v)), worst = Math.min(...players.map(v)), out = {};
    if (best === worst) return out;
    players.forEach(p => { if (v(p) < best) out[p] = v(p) === worst ? 2 : 1; });
    return out;
  }

  const css = document.createElement('style');
  css.textContent = `
.fiesta-fab{position:fixed;z-index:900;right:calc(8px + env(safe-area-inset-right));top:calc(70px + env(safe-area-inset-top));
 width:44px;height:44px;border:0;border-radius:999px;font-size:22px;background:var(--primary);color:#fff;opacity:.8;box-shadow:0 4px 14px #0004;touch-action:none;user-select:none}
.fiesta-ov{position:fixed;inset:0;z-index:950;background:#0008;display:flex;align-items:flex-end;justify-content:center}
.fiesta-panel{background:var(--bg);color:var(--fg);width:100%;max-width:520px;max-height:88vh;overflow:auto;border-radius:22px 22px 0 0;
 padding:18px 16px calc(18px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:12px}
.fiesta-panel h2,.fiesta-tr h2{margin:0;font-size:22px}
.fiesta-row{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)}
.fiesta-row b{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fiesta-row .fiesta-t{min-width:40px;text-align:center;font-weight:800}
.fiesta-pm{width:38px;height:38px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--fg);font-size:20px;font-weight:800}
.fiesta-btns{display:flex;gap:8px}
.fiesta-tr{position:fixed;inset:0;z-index:960;background:var(--bg);color:var(--fg);display:flex;flex-direction:column;gap:10px;
 padding:calc(24px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom));overflow:auto}
.fiesta-bar{display:flex;align-items:center;gap:8px;transition:transform .5s}
.fiesta-bar b{width:84px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fiesta-bar i{display:block;height:26px;border-radius:9px;background:var(--primary);width:0;transition:width 1s ease-out}
.fiesta-bar em{font-style:normal;font-weight:800;min-width:32px}.fiesta-bar small{color:var(--ok);font-weight:800}
.fiesta-next{margin-top:auto;text-align:center;display:flex;flex-direction:column;gap:6px;align-items:center}
.fiesta-next .fiesta-e{font-size:64px;line-height:1}.fiesta-next .fiesta-n{font-size:24px;font-weight:900}
.fiesta-next .fiesta-c{font-size:40px;font-weight:900;color:var(--primary)}
.fiesta-pod{display:flex;align-items:flex-end;justify-content:center;gap:8px;margin:10px 0}
.fiesta-pod div{flex:1;max-width:110px;border-radius:14px 14px 0 0;color:#fff;font-weight:800;text-align:center;padding:8px 4px;display:flex;flex-direction:column;gap:4px;overflow:hidden}
.fiesta-conf{position:fixed;top:-12px;width:9px;height:14px;z-index:970;pointer-events:none;animation:fiesta-fall linear forwards}
@keyframes fiesta-fall{to{transform:translateY(110vh) rotate(720deg)}}`;
  document.head.append(css);

  // Pantalla de transición: marcador animado + "Siguiente juego: X" con cuenta atrás de 5 s
  function transition(s, gained, first) {
    C.$('.fiesta-tr')?.remove(); C.$('.fiesta-ov')?.remove();
    const g = pickNext(s), max = Math.max(1, ...s.players.map(p => s.scores[p] || 0));
    const ov = document.createElement('div'); ov.className = 'fiesta-tr';
    ov.innerHTML = `<h2>${s.beber ? '🍻' : '🎉'} ${first ? '¡Empieza la fiesta!' : s.beber ? 'Marcador de tragos' : 'Marcador'}</h2><div class="muted">${label(s)}</div>
      ${ranked(s).map(([p, v]) => `<div class="fiesta-bar"><b>${C.esc(p)}</b><i data-w="${v / max * 100}"></i><em>${v}</em>${gained[p] ? `<small>+${gained[p]}${s.beber ? ' 🍺' : ''}</small>` : ''}</div>`).join('')}
      <div class="fiesta-next"><div class="muted">Siguiente juego</div><div class="fiesta-e">${g.emoji}</div>
      <div class="fiesta-n" style="color:${g.color}">${C.esc(g.name)}</div><div class="fiesta-c">5</div>
      <div class="fiesta-btns" style="width:100%"><button class="btn sec" data-a="end">Terminar</button><button class="btn" data-a="go">¡Ya!</button></div></div>`;
    document.body.append(ov);
    requestAnimationFrame(() => requestAnimationFrame(() => ov.querySelectorAll('i').forEach(i => i.style.width = `calc((100% - 140px) * ${i.dataset.w / 100})`)));
    let n = 5; const c = ov.querySelector('.fiesta-c');
    const go = () => { clearInterval(h); s.current = g.id; save(s); location.href = url(g.id); };
    const h = setInterval(() => { c.textContent = --n; C.beep(n ? 520 : 880, .08); if (n <= 0) go(); }, 1000);
    ov.querySelector('[data-a=go]').onclick = go;
    ov.querySelector('[data-a=end]').onclick = () => { clearInterval(h); ov.remove(); C.fiesta.end(); };
    return g;
  }

  function confetti() {
    const cols = ['#E53935', '#FDD835', '#43A047', '#1E88E5', '#8E24AA', '#FB8C00'];
    for (let i = 0; i < 90; i++) {
      const c = document.createElement('div'); c.className = 'fiesta-conf';
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = C.pick(cols);
      c.style.animationDuration = 2 + Math.random() * 2.5 + 's'; c.style.animationDelay = Math.random() * .8 + 's';
      document.body.append(c); setTimeout(() => c.remove(), 5500);
    }
  }

  function overlay(html) {
    C.$('.fiesta-ov')?.remove();
    const ov = document.createElement('div'); ov.className = 'fiesta-ov';
    ov.innerHTML = `<div class="fiesta-panel">${html}</div>`;
    ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
    document.body.append(ov); return ov;
  }

  const share = (ov, rank, label) => C.shareButton?.(ov.querySelector('.fiesta-panel'), () => ({ game: 'fiesta', title: label === 'tragos' ? '🍻 Fin de la fiesta' : '🏆 Fin de la fiesta', rows: rank.map(([name, value]) => ({ name, value, label })) }));
  function podium(rank, beber) {
    C.$('.fiesta-tr')?.remove();
    if (beber) {
      const ov = overlay(`<h2>🍻 ¡Fin de la fiesta!</h2>
        <div class="fiesta-pod"><div style="height:150px;background:#E65100"><span style="font-size:30px">🍺</span><span>El más bebido</span><span>${C.esc(rank[0][0])}</span><span>${rank[0][1]} tragos</span></div>
        <div style="height:150px;background:#0277BD"><span style="font-size:30px">💧</span><span>El más sobrio</span><span>${C.esc(rank.at(-1)[0])}</span><span>${rank.at(-1)[1]} tragos</span></div></div>
        <div class="fiesta-list">${rank.map((r, i) => `<div class="fiesta-row"><b>${i + 1}. ${C.esc(r[0])}</b><span>${r[1]} tragos</span></div>`).join('')}</div>
        <div class="muted" style="font-size:13px;text-align:center">Bebed agua y que nadie conduzca. 💧</div>
        <a class="btn" href="${new URL('../', C._base).href}" style="display:flex;align-items:center;justify-content:center;text-decoration:none">Volver a Cartos</a>`);
      ov.classList.add('fiesta-beber'); share(ov, rank, 'tragos'); confetti(); C.beep(660, .15); setTimeout(() => C.beep(990, .3), 160); return;
    }
    const ov = overlay(`<h2>🏆 ¡Fin de la fiesta!</h2><div class="fiesta-pod"></div><div class="fiesta-list"></div>
      <a class="btn" href="${new URL('../', C._base).href}" style="display:flex;align-items:center;justify-content:center;text-decoration:none">Volver a Cartos</a>`);
    const pod = ov.querySelector('.fiesta-pod'), H = [150, 110, 80], col = ['#F9A825', '#90A4AE', '#A1887F'], medal = ['🥇', '🥈', '🥉'];
    [1, 0, 2].forEach(i => { const r = rank[i]; if (!r) return;
      const d = document.createElement('div'); d.style.height = H[i] + 'px'; d.style.background = col[i];
      d.innerHTML = `<span style="font-size:26px">${medal[i]}</span><span>${C.esc(r[0])}</span><span>${r[1]} pts</span>`; pod.append(d); });
    ov.querySelector('.fiesta-list').innerHTML = rank.slice(3).map((r, i) => `<div class="fiesta-row"><b>${i + 4}. ${C.esc(r[0])}</b><span>${r[1]} pts</span></div>`).join('');
    share(ov, rank, 'pts');
    confetti(); C.beep(660, .15); setTimeout(() => C.beep(990, .3), 160);
  }

  function open() {
    const s = st(); if (!s) return;
    const g = s.games.find(x => x.id === s.current);
    const ov = overlay(`<h2>${s.beber ? '🍻 Fiesta con tragos' : '🎉 Modo fiesta'}</h2>
      <div class="muted">${label(s)}${g ? ' · ' + g.emoji + ' ' + C.esc(g.name) : ''}</div>
      <div class="muted" style="font-size:13px">Los ${unit(s)} se suman solos al acabar cada juego. Aquí solo para corregir.</div>
      <div class="fiesta-rows">${ranked(s).map(([p, v]) => `<div class="fiesta-row" data-p="${C.esc(p)}"><b>${C.esc(p)}</b>
        <button class="fiesta-pm" data-d="-1">−</button><span class="fiesta-t">${v}</span><button class="fiesta-pm" data-d="1">+</button></div>`).join('')}</div>
      <div class="fiesta-btns"><button class="btn sec" data-a="end">Terminar</button><button class="btn sec" data-a="skip">Saltar juego</button></div>
      <button class="btn" data-a="close">Seguir jugando</button>`);
    ov.querySelector('.fiesta-rows').addEventListener('click', e => {
      const b = e.target.closest('[data-d]'); if (!b) return;
      const row = b.closest('[data-p]'); row.querySelector('.fiesta-t').textContent = C.fiesta.addPoints({ [row.dataset.p]: +b.dataset.d })[row.dataset.p]; C.vibrate(15);
    });
    ov.querySelector('[data-a=close]').onclick = () => ov.remove();
    ov.querySelector('[data-a=skip]').onclick = () => C.fiesta.skip();
    // Sin confirm(): en el WebView de Android devuelve false sin preguntar. Doble toque para confirmar.
    const end = ov.querySelector('[data-a=end]');
    end.onclick = () => end.dataset.ok ? C.fiesta.end() : (end.dataset.ok = 1, end.textContent = '¿Seguro? Toca otra vez', end.style.background = 'var(--bad)', end.style.color = '#fff');
  }

  function fab() {
    const b = document.createElement('button'); b.className = 'fiesta-fab'; b.textContent = '🎉'; b.setAttribute('aria-label', 'Fiesta');
    const pos = C.get('fiesta.pos', null);
    if (pos) Object.assign(b.style, { left: Math.min(pos.x, innerWidth - 44) + 'px', top: Math.min(pos.y, innerHeight - 44) + 'px', right: 'auto' });
    let sx, sy, ox, oy, moved;
    b.addEventListener('pointerdown', e => { sx = e.clientX; sy = e.clientY; const r = b.getBoundingClientRect(); ox = r.left; oy = r.top; moved = false; b.setPointerCapture(e.pointerId); });
    b.addEventListener('pointermove', e => { if (sx == null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy; if (!moved && Math.hypot(dx, dy) < 8) return; moved = true;
      Object.assign(b.style, { left: Math.max(0, Math.min(innerWidth - 44, ox + dx)) + 'px', top: Math.max(0, Math.min(innerHeight - 44, oy + dy)) + 'px', right: 'auto' }); });
    b.addEventListener('pointerup', () => { sx = null;
      if (moved) { const r = b.getBoundingClientRect(); C.set('fiesta.pos', { x: r.left, y: r.top }); } else open(); });
    document.body.append(b);
  }

  C.fiesta = {
    RONDAS,
    active: () => { const s = st(); return !!s && deFiesta(s); },
    state: () => st(),
    players: () => st()?.players || [],
    scores: () => { const s = st(); return s ? Object.fromEntries(ranked(s)) : {}; },
    config(id) { const s = st(); if (!s || !deFiesta(s)) return null; s.cfg = id; save(s); const { desc, fiesta, ...o } = RONDAS[id] || {}; return { players: [...s.players], rondas: 1, ...o, ...(s.beber ? { beber: true } : {}) }; },
    addPoints(pts) {
      const s = st(); if (!s) return {};
      for (const [p, v] of Object.entries(pts || {})) { if (!s.players.includes(p)) s.players.push(p); s.scores[p] = (s.scores[p] || 0) + (+v || 0); }
      save(s); return C.fiesta.scores();
    },
    roundDone(pts = {}) {
      // Una sola vez por juego: los juegos pueden llamarlo dos veces (setTimeout + botón) mientras dura la transición.
      const s = st(); if (!s || (s.current && s._done === s.current)) return;
      if (s.beber) {
        if (!nativo(s, s.current)) pts = aPuntosTragos(s.players, pts);
        pts = Object.fromEntries(Object.entries(pts).map(([p, v]) => [p, Math.max(0, Math.min(TOPE * 3, Math.round(+v || 0)))]).filter(([, v]) => v));
        if (!nativo(s, s.current)) pts = Object.fromEntries(Object.entries(pts).map(([p, v]) => [p, Math.min(TOPE, v)]));
        Object.entries(pts).forEach(([p, v]) => C.statPlayer?.('fiesta', p, 'tragosFiesta', v));
      }
      C.fiesta.addPoints(pts); const t = st(); t._done = t.current;
      (t.log = t.log || []).push({ id: t.current, pts });
      if (over(t)) { save(t); return C.fiesta.end(); }
      t.round++; save(t); transition(t, pts);
    },
    skip() {
      const s = st(); if (!s || (s.current && s._done === s.current)) return;
      if (over(s)) return C.fiesta.end();
      s._done = s.current; s.round++; save(s); transition(s, {});
    },
    start({ players, games, limit = {}, beber = false }) {
      beber = !!beber && !!C.setting?.('adult');
      if (!beber) games = games.filter(g => !g.beber);
      const s = { players: [...players], games, limit, beber, round: 1, started: Date.now(), current: null, scores: {} };
      save(s); transition(s, {}, true);
    },
    // Retoma una fiesta que se quedó sin juego (p. ej. se cerró la app en la cuenta atrás inicial).
    go() { const s = st(); if (s) transition(s, {}, !s.current); },
    end() {
      const s = st(); if (!s) return;
      const rank = ranked(s); C.set(K, null); C.$('.fiesta-fab')?.remove(); podium(rank, s.beber);
      document.dispatchEvent(new CustomEvent('cartos:fiesta', { detail: { ended: true, rank } }));
    },
    open,
  };

  const boot = () => { const s = st(); if (s && gameId() && deFiesta(s)) fab(); };
  document.body ? boot() : document.addEventListener('DOMContentLoaded', boot);
})();
