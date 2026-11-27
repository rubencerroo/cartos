// Módulo del hub: tarjeta "🎉 Modo fiesta" en #hubSlots y su configuración (jugadores y duración). Usa C.fiesta.
(() => {
  const css = document.createElement('style');
  css.textContent = `
.fiestah-card{display:flex;align-items:center;gap:14px;width:100%;margin:10px 0;border:0;border-radius:20px;padding:18px;color:#fff;text-align:left;
 background:linear-gradient(135deg,#8E24AA,#E53935 60%,#FB8C00);box-shadow:0 6px 18px #0003}
.fiestah-card .e{font-size:44px}.fiestah-card b{font-size:21px;display:block}.fiestah-card span{opacity:.9;font-size:14px}
.fiestah-ov{position:fixed;inset:0;z-index:940;background:var(--bg);color:var(--fg);overflow:auto;
 padding:calc(14px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:14px}
.fiestah-ov h2{margin:0;font-size:24px}.fiestah-ov h3{margin:6px 0 0;font-size:16px;color:var(--muted)}
.fiestah-add{display:flex;gap:8px}.fiestah-add .btn{width:auto}`;
  document.head.append(css);

  const LIM = [['juegos', 3, '3 juegos'], ['juegos', 5, '5 juegos'], ['juegos', 10, '10 juegos'], ['minutos', 30, '30 min'], ['minutos', 60, '1 hora'], ['', 0, 'Sin límite']];
  let games = [];
  const slot = document.createElement('div');
  document.getElementById('hubSlots')?.append(slot);
  document.addEventListener('cartos:games', e => { games = e.detail || []; });
  document.addEventListener('cartos:fiesta', () => card());

  function card() {
    const on = C.fiesta?.active();
    slot.innerHTML = `<button class="fiestah-card"><span class="e">🎉</span><div><b>Modo fiesta</b>
      <span>${on ? `Fiesta en curso · juego ${C.fiesta.state().round} · toca para seguir` : 'Juegos encadenados con marcador global'}</span></div></button>`;
    slot.firstElementChild.onclick = () => on ? resume() : setup();
  }

  function resume() {
    const s = C.fiesta.state(), g = s.games.find(x => x.id === s.current);
    const ov = document.createElement('div'); ov.className = 'fiestah-ov';
    ov.innerHTML = `<a class="home" href="#">‹ Cartos</a><h2>🎉 Fiesta en curso</h2>
      ${g ? `<a class="btn" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="games/${g.id}/?fiesta=1">Volver a ${g.emoji} ${C.esc(g.name)}</a>`
        : '<button class="btn" data-a="go">Seguir con un juego</button>'}
      <button class="btn sec" data-a="panel">Marcador y puntos</button>`;
    ov.querySelector('.home').onclick = e => { e.preventDefault(); ov.remove(); card(); };
    ov.querySelector('[data-a=go]')?.addEventListener('click', () => { ov.remove(); C.fiesta.go(); });
    ov.querySelector('[data-a=panel]').onclick = () => { ov.remove(); C.fiesta.open(); };
    document.body.append(ov);
  }

  function setup() {
    let sel = [...C.players()], lim = 1, beber = false;
    const ov = document.createElement('div'); ov.className = 'fiestah-ov';
    ov.innerHTML = `<a class="home" href="#">‹ Cartos</a><h2>🎉 Modo fiesta</h2>
      <h3>Jugadores</h3><div class="fiestah-pl"></div>
      <h3>Duración</h3><div class="chips fiestah-r">${LIM.map(([k, n, t], i) => `<button class="chip" data-v="${i}">${t}</button>`).join('')}</div>
      <div class="muted fiestah-gn" style="font-size:13px"></div>
      ${C.setting('adult') ? `<div class="chips"><button class="chip fiestah-beber">🍻 Fiesta con tragos</button></div>
      <div class="card fiestah-aviso" hidden style="font-size:14px">🔞 <b>Solo mayores de 18.</b> El marcador cuenta tragos y entran los juegos de beber.
      Bebed con moderación: nadie tiene que beber, vale con agua o refresco, y que nadie conduzca.</div>` : ''}
      <div style="flex:1"></div><button class="btn fiestah-go">¡Empezar fiesta!</button>`;
    const close = () => { ov.remove(); card(); };
    ov.querySelector('.home').onclick = e => { e.preventDefault(); close(); };
    const pl = ov.querySelector('.fiestah-pl');
    let picked = false;
    if (typeof C.playerPicker === 'function') {
      try {
        const el = C.playerPicker({ selected: sel, onChange: v => { sel = [...v]; } });
        if (el instanceof Node) { pl.append(el); picked = true; }
      } catch {}
    }
    if (!picked) {
      const draw = () => {
        const all = [...new Set([...C.players(), ...sel])];
        pl.innerHTML = `<div class="chips">${all.map(p => `<button class="chip ${sel.includes(p) ? 'sel' : ''}" data-p="${C.esc(p)}">${C.esc(p)}</button>`).join('')}</div>
          <div class="fiestah-add" style="margin-top:8px"><input class="field" placeholder="Añadir jugador" maxlength="20"><button class="btn sec">+</button></div>`;
        pl.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const p = b.dataset.p; sel = sel.includes(p) ? sel.filter(x => x !== p) : [...sel, p]; draw(); });
        const inp = pl.querySelector('input'), add = () => { const n = inp.value.trim(); if (!n) return;
          if (!C.players().includes(n)) C.setPlayers([...C.players(), n]); if (!sel.includes(n)) sel.push(n); draw(); pl.querySelector('input').focus(); };
        pl.querySelector('.fiestah-add .btn').onclick = add; inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add(); } };
      };
      draw();
    }
    const pool = () => games.filter(g => C.fiesta.RONDAS[g.id]?.fiesta !== false && (beber || !g.beber));
    const sync = () => { ov.querySelectorAll('.fiestah-r .chip').forEach(c => c.classList.toggle('sel', +c.dataset.v === lim));
      ov.querySelector('.fiestah-gn').textContent = `${pool().length} juegos de 1 móvil entran en la fiesta${beber ? ' (los de beber salen más)' : ''}; cada uno arranca solo y rota al acabar.`; };
    ov.querySelector('.fiestah-r').onclick = e => { const c = e.target.closest('.chip'); if (c) { lim = +c.dataset.v; sync(); } };
    sync();
    const bb = ov.querySelector('.fiestah-beber');
    if (bb) bb.onclick = () => {
      // Sin confirm() (el WebView de Android lo ignora): el aviso se queda visible mientras esté activa
      C.set('beber.aviso', 1); beber = !beber; bb.classList.toggle('sel', beber);
      ov.querySelector('.fiestah-aviso').hidden = !beber; sync();
    };
    if (!games.length) C.json('games.json').then(g => { games = g; sync(); }).catch(() => {});
    ov.querySelector('.fiestah-go').onclick = () => {
      if (sel.length < 2) return C.toast('Elige al menos 2 jugadores');
      const g = pool(); if (!g.length) return C.toast('No hay juegos');
      C.fiesta.start({ players: sel, games: g.map(({ id, name, emoji, color, beber }) => ({ id, name, emoji, color, ...(beber ? { beber } : {}) })), limit: LIM[lim][0] ? { [LIM[lim][0]]: LIM[lim][1] } : {}, beber });
    };
    document.body.append(ov);
  }

  C.ready.then(card);
  addEventListener('pageshow', () => C.fiesta && card());
})();
