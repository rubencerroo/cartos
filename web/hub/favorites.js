// Módulo del hub: favoritos (estrella en cada tarjeta), últimos jugados (5), buscador y filtro por móviles.
// Guarda en C.get/C.set: 'favorites' (ids) y 'recent' (ids, más reciente primero).
(() => {
  const st = document.createElement('style');
  st.textContent = `
.fav-star{position:absolute;top:8px;right:8px;width:36px;height:36px;border:0;border-radius:50%;background:rgba(0,0,0,.18);color:#fff;font-size:18px;line-height:36px;padding:0;opacity:.75}
.fav-star.on{opacity:1;background:rgba(0,0,0,.28)}
.game{position:relative}
.fav-row{margin:4px 0 10px}.fav-row h3{font-size:14px;margin:0 0 6px;opacity:.8}
.fav-scroll{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}.fav-scroll::-webkit-scrollbar{display:none}
.fav-mini{flex:0 0 auto;display:flex;align-items:center;gap:6px;padding:8px 12px;border-radius:14px;color:#fff;text-decoration:none;font-weight:700;font-size:14px;white-space:nowrap}
.fav-tools{display:flex;gap:6px;align-items:center;margin:4px 0 10px;flex-wrap:wrap}
.fav-tools input{flex:1 1 140px;min-width:0;height:38px;border-radius:12px;border:1px solid var(--line);background:transparent;color:var(--fg);padding:0 12px;font-size:15px}
.fav-tools button{height:38px;border:0;border-radius:12px;background:var(--line);color:var(--fg);font-weight:700;font-size:13px;padding:0 10px}
.fav-tools button.on{background:var(--primary);color:#fff}
.fav-none{display:none;opacity:.7;text-align:center;margin:10px 0}`;
  document.head.appendChild(st);

  let games = [], q = '', ph = '';
  const favs = () => C.get('favorites', []), recent = () => C.get('recent', []);
  const byId = id => games.find(g => g.id === id);
  const fits = (g, f) => !f || (f === '1' ? /1 (o varios )?móvil/i.test(g.phones) : /varios/i.test(g.phones));

  const slots = document.createElement('div');
  slots.id = 'favSlots';
  const tools = document.createElement('div');
  tools.className = 'fav-tools';
  tools.innerHTML = `<input type="search" id="favQ" placeholder="🔎 Buscar juego"><button data-ph="1">1 móvil</button><button data-ph="n">Varios móviles</button>`;
  const none = document.createElement('p');
  none.className = 'fav-none'; none.textContent = 'Ningún juego coincide';

  function row(title, ids) {
    const list = ids.map(byId).filter(Boolean);
    if (!list.length) return '';
    return `<div class="fav-row"><h3>${title}</h3><div class="fav-scroll">${list.map(g =>
      `<a class="fav-mini" data-fav-id="${g.id}" href="games/${g.id}/" style="background:${g.color}${g.color === '#FDD835' ? ';color:#222' : ''}">${g.emoji} ${C.esc(g.name)}</a>`).join('')}</div></div>`;
  }
  function paintRows() { slots.innerHTML = row('⭐ Favoritos', favs()) + row('🕘 Últimos jugados', recent()); }
  function paintStars() {
    const f = favs();
    C.$$('#games .game').forEach(a => {
      let b = a.querySelector('.fav-star');
      if (!b) { b = document.createElement('button'); b.className = 'fav-star'; b.type = 'button'; a.appendChild(b); }
      const on = f.includes(a.dataset.id);
      b.classList.toggle('on', on); b.textContent = on ? '★' : '☆';
      b.setAttribute('aria-label', on ? 'Quitar de favoritos' : 'Añadir a favoritos');
    });
  }
  function filter() {
    const n = q.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    let shown = 0;
    C.$$('#games .game').forEach(a => {
      const g = byId(a.dataset.id); if (!g) return;
      const txt = (g.name + ' ' + g.desc).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      const ok = (!n || txt.includes(n)) && fits(g, ph);
      a.style.display = ok ? '' : 'none'; if (ok) shown++;
    });
    none.style.display = shown ? 'none' : 'block';
  }

  function remember(id) { C.set('recent', [id, ...recent().filter(x => x !== id)].slice(0, 5)); }

  document.addEventListener('click', e => {
    const star = e.target.closest('.fav-star');
    if (star) {
      e.preventDefault(); e.stopPropagation();
      const id = star.closest('.game').dataset.id, f = favs();
      C.set('favorites', f.includes(id) ? f.filter(x => x !== id) : [...f, id]);
      C.vibrate && C.vibrate(15);
      paintStars(); paintRows();
      return;
    }
    const a = e.target.closest('#games .game, .fav-mini');
    if (a && !e.defaultPrevented) remember(a.dataset.id || a.dataset.favId);
  }, true);

  tools.addEventListener('input', e => { if (e.target.id === 'favQ') { q = e.target.value.trim(); filter(); } });
  tools.addEventListener('click', e => {
    const b = e.target.closest('button[data-ph]'); if (!b) return;
    ph = ph === b.dataset.ph ? '' : b.dataset.ph;
    C.$$('.fav-tools button[data-ph]').forEach(x => x.classList.toggle('on', x.dataset.ph === ph));
    filter();
  });

  document.addEventListener('cartos:games', e => {
    games = e.detail || [];
    const host = C.$('#hubSlots'), grid = C.$('#games');
    if (host && !slots.isConnected) host.appendChild(slots);
    if (grid && !tools.isConnected) { grid.before(tools); grid.after(none); }
    paintRows(); paintStars(); filter();
  });
  // Al volver con "atrás" (bfcache) refresca los últimos jugados
  addEventListener('pageshow', () => games.length && paintRows());
})();
