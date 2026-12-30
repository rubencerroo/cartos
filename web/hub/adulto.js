// Módulo del hub: pantalla #adultoS que pide la contraseña del contenido +18 (lo comprueba /api/adulto).
// La abre el interruptor «Adultos» de Ajustes. Mientras esté bloqueado nada visible debe decir qué hay detrás:
// solo textos que pueda leer un niño.
(() => {
  const css = document.createElement('style');
  css.textContent = '.adulto-err{color:#C62828;font-weight:700;min-height:1.4em;margin:10px 0}:root[data-theme=dark] .adulto-err{color:#EF9A9A}@media(prefers-color-scheme:dark){:root:not([data-theme=light]) .adulto-err{color:#EF9A9A}}';
  document.head.append(css);

  const s = document.createElement('section');
  s.className = 'screen'; s.id = 'adultoS';
  s.innerHTML = `<a class="home" href="#" id="adultoBack">‹ Volver</a><h1>Adultos</h1>
<label for="adultoPass" class="sub">Escribe la contraseña</label>
<input class="field" id="adultoPass" type="password" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="200" aria-describedby="adultoErr">
<p class="adulto-err" id="adultoErr" role="alert"></p>
<div class="dock"><button class="btn" id="adultoGo">Aceptar</button></div>`;
  document.body.append(s);

  const inp = s.querySelector('#adultoPass'), err = s.querySelector('#adultoErr'), go = s.querySelector('#adultoGo');
  C.pedirAdulto = () => { inp.value = err.textContent = ''; C.show('adultoS'); inp.focus(); };
  s.querySelector('#adultoBack').onclick = e => { e.preventDefault(); inp.value = ''; C.show('hub'); };
  go.onclick = async () => {
    if (!inp.value.trim()) return inp.focus();
    go.disabled = true; err.textContent = '';
    const r = await C.desbloquearAdulto(inp.value);
    if (r === 'ok') return location.reload();
    go.disabled = false;
    err.textContent = { mal: 'Contraseña incorrecta', espera: 'Demasiados intentos. Prueba dentro de 15 minutos', sin: 'No disponible ahora mismo' }[r] || 'Sin conexión. Inténtalo de nuevo';
    if (r === 'mal') inp.select();
  };
})();
