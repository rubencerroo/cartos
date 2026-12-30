// Módulo del hub: ajustes. Botón "⚙️ Ajustes" en #hubBar y pantalla #setS (usa features/settings.js).
(() => {
  const css = document.createElement('style');
  css.textContent = `.set-list{display:flex;flex-direction:column;gap:10px;margin-top:8px}
.set-row{display:flex;align-items:center;gap:12px;padding:12px 14px}
.set-row span{flex:1;min-width:0}.set-row b{display:block;font-size:16px}.set-row small{color:var(--muted);font-size:13px}
.set-sw{appearance:none;-webkit-appearance:none;flex:none;width:52px;height:32px;border-radius:16px;background:var(--line);position:relative;margin:0;transition:background .2s;cursor:pointer}
.set-sw::after{content:'';position:absolute;top:3px;left:3px;width:26px;height:26px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.3);transition:transform .2s}
.set-sw:checked{background:var(--primary)}.set-sw:checked::after{transform:translateX(20px)}
.set-seg{display:flex;gap:6px}.set-seg .chip{padding:6px 10px;font-size:14px}
.set-foot{color:var(--muted);font-size:13px;text-align:center;margin:16px 0 8px}
.set-apk{display:none;text-decoration:none;color:var(--fg)}.set-apk.on{display:flex}`;
  document.head.append(css);

  const rows = [
    ['sound', '🔊 Sonido', 'Pitidos y efectos de los juegos'],
    ['vibration', '📳 Vibración', 'Al acertar, fallar o acabar el tiempo'],
    ['adult', '👤 Adultos', 'Necesita contraseña'],
    ['theme', '🌗 Tema', '', [['auto', 'Auto'], ['light', 'Claro'], ['dark', 'Oscuro']]],
    ['textSize', '🔠 Texto', '', [['normal', 'Normal'], ['big', 'Grande']]],
    ['reduceMotion', '🐢 Reducir animaciones', 'Menos movimiento en pantalla'],
    ['keepAwake', '💡 Pantalla siempre encendida', 'No se apaga mientras juegas'],
    ['telemetria', '🛠️ Enviar fallos anónimos', 'Ayuda a arreglar errores: se guardan clics y errores, nunca lo que escribes'],
  ];
  const s = document.createElement('section');
  s.className = 'screen'; s.id = 'setS';
  s.innerHTML = `<a class="home" href="#" id="setBack">‹ Volver</a><h1>Ajustes</h1>
<div class="set-list">${rows.map(([k, t, d, opts]) => `<label class="card set-row"><span><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span>${opts
    ? `<div class="set-seg" data-k="${k}">${opts.map(([v, l]) => `<button class="chip" data-v="${v}">${l}</button>`).join('')}</div>`
    : `<input type="checkbox" class="set-sw" data-k="${k}">`}</label>`).join('')}
<a class="card set-row set-apk" id="setApk" href="cartos.apk" download="Cartos.apk"><span><b>📲 Descargar la app Android</b><small>Instala el APK de Cartos</small></span>›</a></div>
<p class="set-foot" id="setVer"></p>`;
  document.body.append(s);

  const paint = () => {
    s.querySelectorAll('.set-sw').forEach(i => { i.checked = !!C.setting(i.dataset.k); });
    s.querySelectorAll('.set-seg').forEach(g => g.querySelectorAll('.chip').forEach(b => b.classList.toggle('sel', C.setting(g.dataset.k) === b.dataset.v)));
  };
  s.addEventListener('change', async e => {
    if (e.target.dataset.k !== 'adult') return;
    if (e.target.checked) { e.target.checked = false; return C.pedirAdulto(); }
    if (await C.bloquearAdulto()) return location.reload();
    paint(); C.toast('Sin conexión: no se ha podido bloquear');
  });
  s.addEventListener('change', e => { if (e.target.dataset.k && e.target.dataset.k !== 'adult') C.setSetting(e.target.dataset.k, e.target.checked); });
  s.addEventListener('click', e => {
    const b = e.target.closest('.set-seg .chip'); if (!b) return;
    e.preventDefault(); C.setSetting(b.parentNode.dataset.k, b.dataset.v); paint();
  });
  s.querySelector('#setBack').onclick = e => { e.preventDefault(); C.show('hub'); };
  if (/Android/i.test(navigator.userAgent) && !window.CartosNative) s.querySelector('#setApk').classList.add('on');

  const btn = document.createElement('button');
  btn.textContent = '⚙️ Ajustes';
  btn.onclick = () => C.ready.then(() => { if (!C.setting) return; paint(); C.show('setS'); });
  C.$('#hubBar').append(btn);
  C.ready.then(() => { s.querySelector('#setVer').textContent = `Cartos ${C.VERSION || ''}${window.CartosNative ? ' · app Android' : ''}`; });
})();
