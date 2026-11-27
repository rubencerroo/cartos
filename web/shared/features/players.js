// Funcionalidad común: jugadores compartidos (roster de amigos guardado una vez para todos los juegos).
// Se guarda en localStorage `cartos.roster` = [{id, name, emoji, color, active}] (orden = orden de juego).
// `cartos.players` sigue siendo un array de nombres (los ACTIVOS) para que cartos.js y los juegos
// antiguos lo lean aunque este módulo aún no haya cargado. El formato antiguo se migra solo.
//
// API (espera a `C.ready` si la usas nada más cargar la página):
//   C.playerList()            → [{id, name, emoji, color, active}] todos los del roster, en orden.
//   C.setPlayerList(list)     → guarda el roster completo (rellena id/emoji/color/active si faltan).
//   C.players()               → array de nombres de los que juegan hoy (activos), como siempre.
//   C.setPlayers(names)       → esos nombres pasan a ser los activos, en ese orden; conserva emoji y
//                               color de los existentes, crea los nuevos y deja al resto como no activos.
//   C.playerInfo(name)        → {emoji, color} (si no está en el roster, uno estable derivado del nombre).
//   C.avatar(name, size=36)   → HTML de un círculo con el emoji sobre su color.
//   C.playerPicker(el, {min, onChange}) → pinta en `el` el gestor: añadir (Intro o botón), borrar,
//                               reordenar (▲▼), marcar quién juega hoy y cambiar avatar (toca el círculo).
//                               onChange(activeNames) en cada cambio. Devuelve {refresh(), names()}.
//   Evento `document` → `cartos:players` (detail = playerList()) cada vez que cambia el roster.
(() => {
  const EMOJIS = ['😀','😎','🤠','🥳','🤓','😺','🐶','🦊','🐼','🐸','🐵','🦁','🐯','🐨','🐙','🦄','🐝','🐧','🦖','🐳','👻','👽','🤖','🎃','🌵','🍕','🍩','🌈','⚡','🔥','⭐','🎸'];
  const COLORS = ['#E53935','#D81B60','#8E24AA','#5E35B1','#3949AB','#1E88E5','#00897B','#43A047','#7CB342','#F4511E','#FB8C00','#6D4C41','#546E7A','#C0CA33'];
  const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7) >>> 0;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const fresh = (name, used = []) => {
    const free = COLORS.filter(c => !used.includes(c));
    return { id: uid(), name, emoji: C.pick(EMOJIS), color: C.pick(free.length ? free : COLORS), active: true };
  };
  const norm = list => {
    const seen = new Set(), out = [];
    for (const p of list || []) {
      const o = typeof p === 'string' ? { name: p } : { ...p };
      o.name = String(o.name || '').trim();
      if (!o.name || seen.has(o.name.toLowerCase())) continue;
      seen.add(o.name.toLowerCase());
      const f = fresh(o.name, out.map(x => x.color));
      out.push({ id: o.id || f.id, name: o.name, emoji: o.emoji || f.emoji, color: o.color || f.color, active: o.active !== false });
    }
    return out;
  };
  const load = () => {
    let r = C.get('roster', null);
    if (!Array.isArray(r)) { r = norm(C.get('players', [])); C.set('roster', r); }
    return r;
  };
  const save = list => {
    const r = norm(list);
    C.set('roster', r);
    C.set('players', r.filter(p => p.active).map(p => p.name));
    document.dispatchEvent(new CustomEvent('cartos:players', { detail: r }));
    return r;
  };

  C.playerList = () => load().map(p => ({ ...p }));
  C.setPlayerList = list => { save(list); };
  C.players = () => load().filter(p => p.active).map(p => p.name);
  C.setPlayers = names => {
    const r = load(), by = n => r.find(p => p.name.toLowerCase() === String(n).trim().toLowerCase());
    const act = (names || []).map(n => ({ ...(by(n) || { name: n }), active: true }));
    const ids = new Set(act.map(p => p.id).filter(Boolean));
    save([...act, ...r.filter(p => !ids.has(p.id)).map(p => ({ ...p, active: false }))]);
  };
  C.playerInfo = name => {
    const p = load().find(p => p.name.toLowerCase() === String(name).trim().toLowerCase());
    if (p) return { emoji: p.emoji, color: p.color };
    const h = hash(name);
    return { emoji: EMOJIS[h % EMOJIS.length], color: COLORS[h % COLORS.length] };
  };
  C.avatar = (name, size = 36) => {
    const i = C.playerInfo(name);
    return `<span class="pl-av" style="width:${size}px;height:${size}px;font-size:${Math.round(size * .55)}px;background:${i.color}" title="${C.esc(name)}">${i.emoji}</span>`;
  };

  const st = document.createElement('style');
  st.textContent = `
.pl-av{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;flex:none;line-height:1}
.pl-pick{display:flex;flex-direction:column;gap:10px;width:100%}
.pl-add{display:flex;gap:8px}.pl-add .field{flex:1;min-width:0}.pl-add .btn{width:auto;height:50px;border-radius:14px;padding:0 16px}
.pl-list{display:flex;flex-direction:column;gap:8px}
.pl-row{display:flex;align-items:center;gap:8px;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:8px}
.pl-row.off{opacity:.5}
.pl-row .pl-n{flex:1;min-width:0;font-weight:700;font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pl-row button{border:0;background:none;color:var(--fg);font-size:18px;padding:6px;min-width:34px;height:40px;border-radius:10px}
.pl-row button:disabled{opacity:.25}
.pl-row .pl-on{background:var(--line);font-size:13px;font-weight:700;padding:0 10px}
.pl-row:not(.off) .pl-on{background:var(--ok);color:#fff}
.pl-ed{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:10px;display:flex;flex-direction:column;gap:8px}
.pl-ed .pl-g{display:flex;flex-wrap:wrap;gap:6px}
.pl-ed .pl-g button{border:2px solid transparent;background:var(--line);border-radius:12px;width:40px;height:40px;font-size:22px;padding:0}
.pl-ed .pl-g button.sel{border-color:var(--primary)}
.pl-ed .pl-c button{border-radius:50%}
.pl-msg{color:var(--muted);font-size:14px;margin:0}`;
  document.head.append(st);

  C.playerPicker = (el, { min = 0, onChange } = {}) => {
    let editing = null;
    el.innerHTML = `<div class="pl-pick">
      <div class="pl-add"><input class="field" placeholder="Nombre" maxlength="20" enterkeyhint="done" autocomplete="off"><button class="btn" type="button">Añadir</button></div>
      <p class="pl-msg"></p><div class="pl-list"></div></div>`;
    const inp = el.querySelector('input'), list = el.querySelector('.pl-list'), msg = el.querySelector('.pl-msg');
    const changed = r => { draw(); onChange && onChange(r.filter(p => p.active).map(p => p.name)); };
    const update = fn => { const r = C.playerList(); fn(r); changed(save(r)); };
    const add = () => {
      const n = inp.value.trim(); if (!n) return;
      const r = C.playerList(), ex = r.find(p => p.name.toLowerCase() === n.toLowerCase());
      if (ex) { ex.active = true; C.toast(`${ex.name} ya estaba`); } else r.push(fresh(n, r.map(p => p.color)));
      inp.value = ''; changed(save(r)); inp.focus();
    };
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); add(); } };
    el.querySelector('.pl-add .btn').onclick = add;
    const draw = () => {
      const r = C.playerList(), n = r.filter(p => p.active).length;
      msg.textContent = !r.length ? 'Añade a tus amigos: se guardan para todos los juegos.'
        : n < min ? `Hacen falta al menos ${min} jugadores activos (hay ${n}).`
        : `Juegan hoy ${n} de ${r.length}. Toca un avatar para cambiarlo.`;
      list.innerHTML = r.map((p, i) => `<div class="pl-row${p.active ? '' : ' off'}" data-id="${p.id}">
        <button data-a="av" aria-label="Cambiar avatar">${C.avatar(p.name, 40)}</button>
        <span class="pl-n">${C.esc(p.name)}</span>
        <button class="pl-on" data-a="on">${p.active ? 'Juega' : 'No'}</button>
        <button data-a="up" aria-label="Subir" ${i ? '' : 'disabled'}>▲</button>
        <button data-a="dn" aria-label="Bajar" ${i < r.length - 1 ? '' : 'disabled'}>▼</button>
        <button data-a="del" aria-label="Borrar">✕</button></div>
        ${editing === p.id ? `<div class="pl-ed">
          <div class="pl-g">${EMOJIS.map(e => `<button data-e="${e}" class="${e === p.emoji ? 'sel' : ''}">${e}</button>`).join('')}</div>
          <div class="pl-g pl-c">${COLORS.map(c => `<button data-c="${c}" class="${c === p.color ? 'sel' : ''}" style="background:${c}"></button>`).join('')}</div>
        </div>` : ''}`).join('');
    };
    list.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.e || b.dataset.c) {
        const id = b.closest('.pl-ed').previousElementSibling.dataset.id;
        return update(r => { const p = r.find(p => p.id === id); b.dataset.e ? p.emoji = b.dataset.e : p.color = b.dataset.c; });
      }
      const id = b.closest('.pl-row').dataset.id, a = b.dataset.a;
      if (a === 'av') { editing = editing === id ? null : id; return draw(); }
      update(r => {
        const i = r.findIndex(p => p.id === id);
        if (a === 'on') r[i].active = !r[i].active;
        else if (a === 'del') { r.splice(i, 1); if (editing === id) editing = null; }
        else { const j = a === 'up' ? i - 1 : i + 1; if (r[j]) [r[i], r[j]] = [r[j], r[i]]; }
      });
    };
    document.addEventListener('cartos:players', () => { if (el.isConnected) draw(); });
    draw();
    return { refresh: draw, names: () => C.players() };
  };
})();
