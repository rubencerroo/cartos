// Módulo del hub: botón "👥 Jugadores" que abre el gestor del roster compartido (C.playerPicker).
(() => {
  const s = document.createElement('section');
  s.className = 'screen'; s.id = 'playersS';
  s.innerHTML = `<a class="home" href="#" id="playersBack">‹ Volver</a>
    <h1>Jugadores</h1>
    <p class="sub">Tus amigos se guardan una vez y valen para todos los juegos.</p>
    <div id="playersBox"></div>
    <div class="dock"><button class="btn" id="playersOk">Listo</button></div>`;
  document.body.append(s);
  const b = document.createElement('button');
  b.id = 'playersBtn'; b.textContent = '👥 Jugadores';
  document.getElementById('hubBar').append(b);
  const close = e => { e && e.preventDefault(); C.show('hub'); };
  s.querySelector('#playersBack').onclick = close;
  s.querySelector('#playersOk').onclick = close;
  b.onclick = () => C.ready.then(() => {
    if (!C.playerPicker) return C.toast('No se pudo cargar');
    const box = s.querySelector('#playersBox');
    if (!box.firstChild) C.playerPicker(box);
    C.show('playersS');
  });
})();
