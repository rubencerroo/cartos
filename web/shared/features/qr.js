// Funcionalidad común: qr — QR y botón "Compartir" bajo el código de sala.
// API:
//   C.qr(el, text)       → pinta en `el` un QR (SVG) de `text`. Devuelve una promesa.
//   C.roomLink(code, id) → enlace de invitación https://cartjos.pages.dev/games/<id>/?sala=CODE
//                          (id por defecto: el de la ruta actual; en localhost usa el origen local).
//   C.shareLink(url, title) → navigator.share o, si no hay, copia al portapapeles con un toast.
// Automático: en las páginas de juego, todo `.code` con 4 letras recibe debajo un `.qr-box`
// (QR + "Compartir"). Para no añadirlo a un `.code` concreto: `data-noqr`.
(() => {
  const css = document.createElement('style');
  css.textContent = `.qr-box{display:flex;flex-direction:column;align-items:center;gap:10px;margin:10px auto 4px}
.qr-img{width:168px;height:168px;background:#fff;border-radius:12px;padding:8px;box-sizing:border-box}
.qr-img svg{width:100%;height:100%;display:block}
.qr-share{min-height:40px;padding:0 18px;border-radius:999px;border:0;font:inherit;font-weight:700;background:var(--primary,#5b5bd6);color:#fff;cursor:pointer}`;
  document.head.append(css);

  let lib;
  const load = () => lib || (lib = window.qrcode ? Promise.resolve() : new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = new URL('vendor/qrcode.js', C._base).href;
    s.onload = res; s.onerror = rej; document.head.append(s);
  }));

  C.qr = (el, text) => load().then(() => {
    const q = qrcode(0, 'M'); q.addData(text); q.make();
    el.innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  });

  const gameId = () => (location.pathname.match(/\/games\/([^/]+)/) || [])[1];
  const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  C.roomLink = (code, id = gameId()) => `${local ? location.origin : 'https://cartjos.pages.dev'}/games/${id}/?sala=${code}`;

  C.shareLink = async (url, title = 'Cartos') => {
    if (navigator.share) { try { await navigator.share({ title, text: '¡Únete a mi sala de Cartos!', url }); } catch (e) {} return; }
    try { await navigator.clipboard.writeText(url); C.toast('Enlace copiado'); }
    catch (e) { prompt('Copia el enlace:', url); }
  };

  if (!gameId()) return;
  const scan = () => C.$$('.code').forEach(el => {
    if (el.hasAttribute('data-noqr')) return;
    const code = el.textContent.trim().toUpperCase();
    let box = el.nextElementSibling?.classList.contains('qr-box') ? el.nextElementSibling : null;
    if (!/^[A-Z]{4}$/.test(code)) { box?.remove(); return; }
    if (box?.dataset.code === code) return;
    box?.remove();
    box = document.createElement('div'); box.className = 'qr-box'; box.dataset.code = code;
    box.innerHTML = '<div class="qr-img"></div><button type="button" class="qr-share">📤 Compartir</button>';
    const url = C.roomLink(code);
    C.qr(box.firstChild, url).catch(() => box.firstChild.remove());
    box.lastChild.onclick = () => C.shareLink(url);
    el.after(box);
  });
  let t;
  new MutationObserver(() => { clearTimeout(t); t = setTimeout(scan, 50); })
    .observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  scan();
})();
