// Módulo del hub: Estadísticas tontas (botón en #hubBar + pantalla #statsS). Datos: C.statsData().
(() => {
  const st = document.createElement('style');
  st.textContent = `
#statsS .stats-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding-bottom:12px}
#statsS .stats-card{padding:14px;border-radius:16px;background:var(--card,rgba(127,127,127,.1));display:flex;flex-direction:column;gap:4px;min-width:0}
#statsS .stats-card.wide{grid-column:1/-1}
#statsS .stats-ico{font-size:28px}
#statsS .stats-big{font-size:22px;font-weight:800;overflow-wrap:anywhere}
#statsS .stats-lbl{font-size:13px;opacity:.7}
#statsS .stats-empty{text-align:center;opacity:.7;padding:30px 10px}`;
  document.head.append(st);

  let names = {};
  const loadNames = () => C.json ? C.json('games.json').then(l => { (l || []).forEach(x => names[x.id] = x); }).catch(() => {}) : Promise.resolve();
  document.addEventListener('cartos:games', e => (e.detail || []).forEach(x => names[x.id] = x));
  const gname = id => names[id] ? `${names[id].emoji || ''} ${names[id].nombre || id}`.trim() : id;

  const sec = document.createElement('section');
  sec.className = 'screen'; sec.id = 'statsS';
  sec.innerHTML = `<a class="home" href="#" data-back>‹ Cartos</a><h1>📊 Estadísticas</h1><div class="stats-grid"></div>
<div class="dock"><button class="btn sec" data-reset>🗑️ Borrar estadísticas</button></div>`;
  document.body.append(sec);
  sec.querySelector('[data-back]').onclick = e => { e.preventDefault(); C.show('hub'); };
  sec.querySelector('[data-reset]').onclick = () => {
    if (!confirm('¿Borrar todas las estadísticas? No hay vuelta atrás.')) return;
    C.statsReset(); C.toast('Estadísticas borradas'); render();
  };

  const dur = ms => { const m = Math.round(ms / 60000); return m < 60 ? `${m} min` : `${(m / 60).toFixed(m < 600 ? 1 : 0).replace('.', ',')} h`; };
  const fecha = d => new Date(d + 'T12:00').toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  // Jugador con más <key> sumando todos los juegos (o solo `only`)
  const top = (s, key, only) => {
    const t = {};
    for (const [id, gm] of Object.entries(s.games)) if (!only || id === only)
      for (const [n, p] of Object.entries(gm.p || {})) if (p[key]) t[n] = (t[n] || 0) + p[key];
    const e = Object.entries(t).sort((a, b) => b[1] - a[1])[0];
    return e && { name: e[0], n: e[1] };
  };

  function render() {
    const s = C.statsData(), gs = Object.entries(s.games), cards = [];
    const card = (ico, big, lbl, wide) => cards.push(`<div class="stats-card${wide ? ' wide' : ''}"><div class="stats-ico">${ico}</div><div class="stats-big">${C.esc(String(big))}</div><div class="stats-lbl">${C.esc(lbl)}</div></div>`);
    const opens = gs.reduce((a, [, g]) => a + g.opens, 0), ms = gs.reduce((a, [, g]) => a + g.ms, 0);
    const fav = gs.filter(([, g]) => g.opens).sort((a, b) => b[1].opens - a[1].opens || b[1].ms - a[1].ms)[0];
    if (fav) card('🏆', gname(fav[0]), `Juego favorito (${fav[1].opens} ${fav[1].opens === 1 ? 'vez' : 'veces'})`, true);
    if (ms >= 60000) card('⏱️', dur(ms), ms > 36e5 * 5 ? 'Jugados. Deberíais salir más' : 'Jugados en total');
    if (opens) card('🎲', opens, opens === 1 ? 'Partida abierta' : 'Partidas abiertas');
    if (s.streak > 1) card('🔥', `${s.streak} días`, 'Racha actual jugando');
    if (s.bestStreak > 1 && s.bestStreak > s.streak) card('📈', `${s.bestStreak} días`, 'Mejor racha');
    if (s.days > 1) card('📅', s.days, 'Días de fiesta');
    const fun = [
      ['votos', '🗳️', 'El más votado de la historia', null, 'votos'],
      ['pillado', '🕵️', 'El impostor más pillado', 'impostor', 'veces'],
      ['impostor', '🎭', 'Más veces impostor', 'impostor', 'veces'],
      ['bebe', '🍻', 'El que más ha bebido en Yo nunca', 'yonunca', 'tragos'],
      ['explota', '💣', 'Le explota todo', 'bomba', 'explosiones'],
      ['rajado', '🐔', 'El más rajado', 'verdadreto', 'veces'],
      ['cuela', '🤥', 'El mejor mentiroso', 'mentira', 'mentiras coladas'],
      ['gana', '👑', 'El que más gana', null, 'victorias']
    ];
    for (const [k, ico, lbl, only, u] of fun) { const t = top(s, k, only); if (t) card(ico, t.name, `${lbl} (${t.n} ${u})`, true); }
    for (const [id, g] of gs) for (const [k, v] of Object.entries(g.max || {})) card('🥇', v, `Récord de ${k} en ${gname(id)}`);
    if (s.first && s.days > 1) card('🐣', fecha(s.first), 'Primer día con Cartos', true);
    sec.querySelector('.stats-grid').innerHTML = cards.join('') || '<div class="stats-empty wide" style="grid-column:1/-1">Aún no hay estadísticas.<br>¡Jugad algo y volved!</div>';
  }

  const b = document.createElement('button');
  b.className = 'chip'; b.id = 'statsBtn'; b.textContent = '📊 Estadísticas';
  b.onclick = () => { render(); C.show('statsS'); loadNames().then(render); };
  const add = () => { const bar = document.getElementById('hubBar'); bar ? bar.append(b) : setTimeout(add, 50); };
  (C.ready || Promise.resolve()).then(add);
})();
