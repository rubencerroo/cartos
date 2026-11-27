// Utilidades comunes a todos los juegos de Cartos. Uso: <script src="../../shared/cartos.js"></script>
const C = {
  _base: document.currentScript.src,
  $: s => document.querySelector(s),
  $$: s => [...document.querySelectorAll(s)],
  show(id) { C.$$('.screen').forEach(s => s.classList.toggle('on', s.id === id)); },
  shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; },
  pick: a => a[Math.random() * a.length | 0],
  vibrate(ms) { try { window.CartosNative ? CartosNative.vibrate(ms) : navigator.vibrate && navigator.vibrate(ms); } catch {} },
  esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]),
  // localStorage con try/catch; las claves se guardan con prefijo "cartos."
  get(k, d) { try { const v = localStorage.getItem('cartos.' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cartos.' + k, JSON.stringify(v)); } catch {} },
  // Jugadores compartidos entre juegos (lista de nombres) y nombre propio para salas
  players() { return C.get('players', []); },
  setPlayers(p) { C.set('players', p); },
  myName() { return C.get('name', ''); },
  setMyName(n) { C.set('name', n); },
  toast(msg, ms = 1800) {
    let t = C.$('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.append(t); }
    t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), ms);
  },
  async json(url) { return (await fetch(url)).json(); },
  // Guardar / compartir un archivo (Blob). En la app Android usa el puente nativo (el WebView no descarga blobs
  // ni comparte archivos); en el navegador, descarga normal y navigator.share.
  async _b64(blob) { const r = new FileReader(); return new Promise(res => { r.onload = () => res(String(r.result).split(',')[1]); r.readAsDataURL(blob); }); },
  async saveFile(blob, name) {
    if (window.CartosNative && CartosNative.saveFile) return CartosNative.saveFile(await C._b64(blob), name, blob.type || 'application/octet-stream');
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
  },
  // Bloquea la pantalla en horizontal (on) o la libera. En la app es nativo; en el navegador solo funciona
  // en Android a pantalla completa (iOS no lo permite), así que el juego debe pedir girar el móvil igualmente.
  async lockLandscape(on) {
    if (window.CartosNative && CartosNative.setOrientation) return CartosNative.setOrientation(on ? 'landscape' : 'auto');
    try {
      if (on) { if (!document.fullscreenElement && document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen(); await screen.orientation.lock('landscape'); }
      else { screen.orientation.unlock(); if (document.fullscreenElement) await document.exitFullscreen(); }
    } catch {}
  },
  async shareFile(blob, name, title = 'Cartos') {
    if (window.CartosNative && CartosNative.shareFile) return CartosNative.shareFile(await C._b64(blob), name, blob.type || 'application/octet-stream');
    const f = new File([blob], name, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title }); return true; } catch { return false; } }
    return C.saveFile(blob, name);
  },
  // Sonidos simples con WebAudio: C.beep(880, 0.15)
  beep(freq = 660, dur = .15, type = 'sine') {
    if (document.hidden) return;
    try {
      C._ac = C._ac || new (window.AudioContext || window.webkitAudioContext)();
      const o = C._ac.createOscillator(), g = C._ac.createGain();
      o.type = type; o.frequency.value = freq; g.gain.value = .15;
      o.connect(g).connect(C._ac.destination); o.start(); o.stop(C._ac.currentTime + dur);
    } catch {}
  },
};
// Intro en un campo pulsa el botón principal de su pantalla
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.target.tagName !== 'INPUT' || e.target.onkeydown || e.defaultPrevented) return;
  const b = e.target.closest('.screen')?.querySelector('.dock .btn:not(.sec)'); if (b) { e.preventDefault(); b.click(); }
});
// iOS (sobre todo la PWA) deja la ventana desplazada al cerrar el teclado y los toques caen más arriba
// de donde se ve: al salir de un campo se vuelve a colocar la página en su sitio.
const fixScroll = () => setTimeout(() => {
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
  if (window.scrollY || document.documentElement.scrollTop) window.scrollTo(0, 0);
}, 120);
document.addEventListener('focusout', fixScroll);
window.visualViewport?.addEventListener('resize', fixScroll);
// Sin sonido con la pestaña/app en segundo plano
document.addEventListener('visibilitychange', () => { if (C._ac) document.hidden ? C._ac.suspend() : C._ac.resume(); });
// Registro automático y anónimo de errores, clics y pantallas (para encontrar fallos sin que nadie tenga que
// explicarlos). Se envía por lotes a /api/log (D1 "cartos-logs", ver db/logs.sql). No guarda lo que se escribe
// en los campos de texto. Se desactiva con el ajuste "telemetria" = false.
(() => {
  const API = location.protocol === 'file:' ? 'https://cartjos.pages.dev' : location.origin;
  const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const dev = C.get('dev', '') || (C.set('dev', rid()), C.get('dev', 'x'));
  const ses = (() => { try { let x = sessionStorage.getItem('cartos.ses'); if (!x) sessionStorage.setItem('cartos.ses', x = rid()); return x; } catch { return rid(); } })();
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const plat = window.CartosNative ? 'app-android' : ios ? (navigator.standalone ? 'pwa-ios' : 'ios')
    : /Android/.test(navigator.userAgent) ? (matchMedia('(display-mode: standalone)').matches ? 'pwa-android' : 'android') : 'escritorio';
  const game = (location.pathname.match(/\/games\/([^/]+)/) || [])[1] || 'hub';
  const off = () => { try { return C.setting && C.setting('telemetria') === false; } catch { return false; } };
  let q = [], n = 0;
  const screen = () => C.$('.screen.on')?.id || '';
  C.log = (t, x) => { if (n++ > 400 || off()) return; q.push({ ts: Date.now(), g: game, t, x: { ...x, pant: screen() } }); if (t === 'error' || q.length >= 20) flush(); };
  const flush = () => {
    if (!q.length || /^(localhost|127\.)/.test(location.hostname) || navigator.webdriver) { q = []; return; }
    const body = JSON.stringify({ d: dev, s: ses, p: plat, e: q.splice(0) });
    try { navigator.sendBeacon ? navigator.sendBeacon(API + '/api/log', new Blob([body], { type: 'application/json' })) : fetch(API + '/api/log', { method: 'POST', body, keepalive: true }); } catch {}
  };
  setInterval(flush, 15000);
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => document.hidden && flush());
  addEventListener('error', e => C.log('error', { msg: String(e.message).slice(0, 300), src: (e.filename || '').split('/').slice(-3).join('/'), l: e.lineno, c: e.colno, stack: String(e.error?.stack || '').slice(0, 800) }));
  addEventListener('unhandledrejection', e => C.log('error', { msg: 'promesa: ' + String(e.reason?.message || e.reason).slice(0, 300), stack: String(e.reason?.stack || '').slice(0, 800) }));
  // Clics: qué se tocó (id, clase, texto corto). Nunca el contenido de inputs.
  document.addEventListener('click', e => {
    const el = e.target.closest('button,a,[onclick],.chip,.deck,.game,.pl,[data-id],input[type=checkbox],input[type=radio]') || e.target;
    if (el.matches?.('input:not([type=checkbox]):not([type=radio]),textarea')) return;
    C.log('click', { el: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList?.length ? '.' + [...el.classList].slice(0, 3).join('.') : ''),
      txt: (el.innerText || el.getAttribute?.('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 30), x: Math.round(e.clientX), y: Math.round(e.clientY) });
  }, true);
  // Cambios de pantalla (las de C.show y las que cada juego hace a mano con la clase "on")
  let last = '';
  new MutationObserver(() => { const s = screen(); if (s && s !== last) { last = s; C.log('pantalla', { a: s }); } })
    .observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ['class'] });
  addEventListener('load', () => C.log('visita', { url: location.pathname + location.search, w: innerWidth, h: innerHeight, dpr: devicePixelRatio,
    ms: Math.round(performance.now()), ref: document.referrer ? new URL(document.referrer).pathname : '' }));
})();
// Módulos comunes cargados en TODAS las páginas (web/shared/features/<x>.js), uno por funcionalidad.
// Se cargan en orden y sin bloquear; cada uno extiende C (ver la cabecera de cada fichero).
C.FEATURES = ['settings', 'players', 'stats', 'resume', 'qr', 'fiesta', 'share'];
C.ready = C.FEATURES.reduce((p, f) => p.then(() => new Promise(res => {
  const s = document.createElement('script'); s.src = new URL(`features/${f}.js`, C._base).href; s.onload = s.onerror = res; document.head.append(s);
})), Promise.resolve());
if ('serviceWorker' in navigator) navigator.serviceWorker.register(new URL('../sw.js', document.currentScript.src).href, { scope: new URL('../', document.currentScript.src).href });
