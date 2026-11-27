// Funcionalidad común: Compartir resultados. Genera una imagen PNG 1080x1350 con el ranking de la partida
// (color y emoji del juego, podio con avatares, resto de la lista, fecha y marca) y abre un panel con vista
// previa y botones Compartir (C.shareFile → WhatsApp, etc.) y Guardar (C.saveFile → galería en la app).
//
// API:
//   C.shareResults({ game, title, subtitle, rows, highlight, note }) → Promise<Blob> (y abre el panel).
//     game: id de games.json · title: por defecto el nombre del juego · subtitle: p. ej. "Ganador: Ana"
//     rows: [{ name, value, label? }] ya ordenadas (1º primero); value = número o texto, label = unidad ("pts")
//     highlight: nombre a destacar (p. ej. el ganador; por defecto rows[0]) · note: línea final opcional.
//   C.shareImage(data)  → Promise<Blob> solo genera el PNG, sin panel.
//   C.shareButton(container, getData) → añade a `container` (elemento o selector) un botón
//     "📤 Compartir resultado" que llama a shareResults(getData()). Si ya existe solo cambia getData (se puede
//     llamar en cada final de partida). Devuelve el botón.
//     Con el modo fiesta en curso no pone nada (la fiesta tiene su propio podio, que sí lo lleva).
//
// INTEGRACIÓN EN UN JUEGO (2 líneas, en la pantalla final):
//   C.ready.then(() => C.shareButton('#end .dock', () => ({ game: 'bomba',
//     rows: Object.entries(scores).sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value, label: 'pts' })) })));
(() => {
  const W = 1080, H = 1350, FONT = '-apple-system, "Segoe UI", Roboto, "Noto Color Emoji", "Apple Color Emoji", sans-serif';
  let games = null;
  const meta = async id => {
    try { games = games || await C.json(new URL('../games.json', C._base).href); } catch { games = []; }
    return games.find(g => g.id === id) || { name: 'Cartos', emoji: '🎉', color: '#5E35B1' };
  };
  const info = n => (C.playerInfo ? C.playerInfo(n) : null) || { emoji: '🙂', color: '#78909C' };
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = s => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f))); return `rgb(${c(16)},${c(8)},${c(0)})`; };
  const fit = (x, s, max) => { let t = String(s); if (x.measureText(t).width <= max) return t; while (t.length > 1 && x.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; };
  const val = r => r.value == null ? '' : `${r.value}${r.label ? ' ' + r.label : ''}`;

  async function shareImage({ game, title, subtitle, rows = [], highlight, note } = {}) {
    const g = await meta(game), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d'), col = /^#[0-9a-f]{6}$/i.test(g.color) ? g.color : '#5E35B1';
    const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, col); bg.addColorStop(1, shade(col, .45));
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.globalAlpha = .08; x.font = `160px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let i = 0; i < 12; i++) x.fillText(g.emoji, (i % 3) * 420 + (i / 3 % 2 ? 200 : 0), (i / 3 | 0) * 380 + 120);
    x.globalAlpha = 1; x.fillStyle = '#fff';
    x.font = `110px ${FONT}`; x.fillText(g.emoji, W / 2, 120);
    x.font = `bold 72px ${FONT}`; x.fillText(fit(x, title || g.name, W - 120), W / 2, 240);
    const hl = highlight ?? rows[0]?.name;
    x.font = `40px ${FONT}`; x.globalAlpha = .9;
    x.fillText(fit(x, subtitle || (hl ? `🏆 ${hl}` : ''), W - 120), W / 2, 310); x.globalAlpha = 1;
    // Podio
    const base = 800, PH = [200, 150, 105], PC = ['#F9A825', '#B0BEC5', '#BC8F6F'], M = ['🥇', '🥈', '🥉'];
    [1, 0, 2].forEach((i, k) => { const r = rows[i]; if (!r) return;
      const cx = W / 2 + (k - 1) * 300, top = base - PH[i], p = info(r.name);
      x.fillStyle = PC[i]; x.beginPath(); x.roundRect ? x.roundRect(cx - 130, top, 260, PH[i], [24, 24, 0, 0]) : x.rect(cx - 130, top, 260, PH[i]); x.fill();
      x.fillStyle = 'rgba(0,0,0,.35)'; x.font = `bold 44px ${FONT}`; x.fillText(fit(x, val(r), 240), cx, top + PH[i] / 2 + 10);
      const ay = top - 105;
      x.fillStyle = p.color; x.beginPath(); x.arc(cx, ay, 62, 0, Math.PI * 2); x.fill();
      if (r.name === hl) { x.strokeStyle = '#FFD54F'; x.lineWidth = 10; x.stroke(); }
      x.fillStyle = '#fff'; x.font = `68px ${FONT}`; x.fillText(p.emoji, cx, ay + 4);
      x.font = `54px ${FONT}`; x.fillText(M[i], cx + 55, ay + 45);
      x.font = `bold 40px ${FONT}`; x.fillText(fit(x, r.name, 270), cx, ay - 92);
    });
    // Resto
    const rest = rows.slice(3), n = rest.length > 5 ? 4 : rest.length, rh = 56;
    x.textBaseline = 'middle';
    rest.slice(0, n).forEach((r, i) => { const y = base + 30 + i * (rh + 8);
      x.fillStyle = 'rgba(255,255,255,.16)'; x.beginPath(); x.roundRect ? x.roundRect(90, y, W - 180, rh, 18) : x.rect(90, y, W - 180, rh); x.fill();
      x.fillStyle = '#fff'; x.textAlign = 'left'; x.font = `bold 34px ${FONT}`;
      x.fillText(fit(x, `${i + 4}. ${info(r.name).emoji} ${r.name}`, 600), 120, y + rh / 2);
      x.textAlign = 'right'; x.fillText(fit(x, val(r), 260), W - 120, y + rh / 2);
    });
    x.textAlign = 'center';
    if (rest.length > n) { x.font = `30px ${FONT}`; x.fillText(`y ${rest.length - n} más`, W / 2, base + 30 + n * (rh + 8) + 20); }
    x.font = `32px ${FONT}`; x.globalAlpha = .85;
    if (note) x.fillText(fit(x, note, W - 120), W / 2, H - 150);
    x.fillText(new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }), W / 2, H - 100);
    x.globalAlpha = 1; x.font = `bold 36px ${FONT}`; x.fillText('Cartos · cartjos.pages.dev', W / 2, H - 50);
    return new Promise(res => cv.toBlob(res, 'image/png'));
  }

  function css() {
    if (C.$('#share-css')) return;
    const s = document.createElement('style'); s.id = 'share-css';
    s.textContent = `.share-ov{position:fixed;inset:0;z-index:1000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;
      padding:calc(16px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom))}
      .share-panel{background:var(--bg,#fff);color:var(--fg,#111);border-radius:20px;padding:16px;width:100%;max-width:420px;max-height:100%;
      display:flex;flex-direction:column;gap:12px;box-shadow:0 10px 40px rgba(0,0,0,.4)}
      .share-panel img{width:100%;min-height:0;flex:1;object-fit:contain;border-radius:12px;background:rgba(127,127,127,.15)}
      .share-row{display:flex;gap:10px}.share-btn{height:56px;border:0;border-radius:18px;background:var(--line);color:var(--fg);font-size:18px;font-weight:800;padding:0 20px;width:100%;font-family:inherit}
      :not(.dock)>.share-btn{margin-top:12px}.share-row .btn{flex:1}
      @media (prefers-color-scheme:dark){:root:not([data-theme=light]) .share-panel{background:var(--bg,#1b1b1f);color:var(--fg,#eee)}}
      :root[data-theme=dark] .share-panel{background:var(--bg,#1b1b1f);color:var(--fg,#eee)}`;
    document.head.append(s);
  }

  async function shareResults(data = {}) {
    css(); C.$('.share-ov')?.remove();
    const blob = await shareImage(data), url = URL.createObjectURL(blob), name = `cartos-${data.game || 'resultado'}-${Date.now()}.png`;
    const ov = document.createElement('div'); ov.className = 'share-ov';
    ov.innerHTML = `<div class="share-panel"><img alt="Resultado"><div class="share-row">
      <button class="btn" data-a="share">📤 Compartir</button><button class="btn sec" data-a="save">💾 Guardar</button></div>
      <button class="btn sec" data-a="close">Cerrar</button></div>`;
    ov.querySelector('img').src = url;
    const close = () => { ov.remove(); URL.revokeObjectURL(url); };
    ov.addEventListener('click', async e => {
      if (e.target === ov) return close();
      const a = e.target.closest('[data-a]')?.dataset.a;
      if (a === 'close') close();
      if (a === 'share') await C.shareFile(blob, name, 'Resultado de Cartos');
      if (a === 'save' && await C.saveFile(blob, name) !== false) C.toast('Imagen guardada');
    });
    document.body.append(ov); return blob;
  }

  function shareButton(container, getData) {
    const el = typeof container === 'string' ? C.$(container) : container; if (!el || C.fiesta?.active()) return null; css();
    let b = el.querySelector('.share-btn');
    if (!b) { b = document.createElement('button'); b.className = 'share-btn'; b.textContent = '📤 Compartir resultado';
      b.addEventListener('click', () => { const d = b._get(); if (d) shareResults(d); }); el.append(b); }
    b._get = getData; return b;
  }

  Object.assign(C, { shareResults, shareImage, shareButton });
})();
