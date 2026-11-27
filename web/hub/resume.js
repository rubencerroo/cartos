// Módulo del hub: resume. Tarjetas "▶️ Continuar partida de <juego>" en #hubSlots (una por partida guardada).
(() => {
  const st = document.createElement('style');
  st.textContent = `.rs-list{display:flex;flex-direction:column;gap:8px;margin:8px 0}
.rs-card{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:16px;color:#fff;text-decoration:none;font-weight:600}
.rs-card span{flex:1}.rs-card small{display:block;font-weight:400;opacity:.85}
.rs-x{background:rgba(0,0,0,.2);border:0;color:#fff;border-radius:50%;width:32px;height:32px;font-size:1rem;cursor:pointer}`;
  document.head.append(st);
  const box = document.createElement('div'); box.className = 'rs-list'; box.id = 'rsList';
  document.getElementById('hubSlots')?.append(box);

  Promise.all([C.ready, C.json('games.json').catch(() => [])]).then(([, games]) => {
    if (!C.savedGames) return;
    const paint = () => {
      box.innerHTML = C.savedGames().map(s => {
        const g = games.find(g => g.id === s.id); if (!g) return '';
        return `<a class="rs-card" data-id="${C.esc(s.id)}" href="games/${C.esc(s.id)}/" style="background:${C.esc(g.color)}">
<span>▶️ Continuar partida de ${C.esc(g.name)}<small>${C.ago(s.at)}</small></span>
<button class="rs-x" aria-label="Descartar">✕</button></a>`;
      }).join('');
    };
    box.onclick = e => {
      if (!e.target.closest('.rs-x')) return;
      e.preventDefault();
      C.clearGame(e.target.closest('.rs-card').dataset.id); paint();
    };
    paint();
    addEventListener('pageshow', paint);
  });
})();
