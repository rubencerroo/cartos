// Funcionalidad común: ajustes generales. Se carga en todas las páginas tras cartos.js.
// API:
//   C.SETTINGS                  valores por defecto: { sound: true, vibration: true, adult: false,
//                               theme: 'auto' | 'light' | 'dark', textSize: 'normal' | 'big',
//                               reduceMotion: (según el sistema), keepAwake: false }
//   C.setting(key)              valor actual (o el por defecto). Se guarda en localStorage 'cartos.settings'.
//   C.setSetting(key, value)    guarda, aplica y lanza document → 'cartos:settings' (detail = { key, value, all }).
//   C.VERSION                   versión de la app (texto).
// Efectos automáticos al cargar cada página y al cambiar algo:
//   - sound / vibration: C.beep y C.vibrate quedan envueltos y no hacen nada si están desactivados.
//     OJO: los juegos con su propio AudioContext (headup, bomba) deben consultar C.setting('sound')
//     antes de sonar (o escuchar 'cartos:settings') en su integración.
//   - adult: false oculta el contenido +18; cada juego debe filtrar su contenido con C.setting('adult').
//   - theme: <html data-theme="light|dark"> (sin atributo = auto) con los tokens de cartos.css forzados.
//   - textSize: <html data-text="big"> escala la interfaz (zoom 1.15).
//   - reduceMotion: <html data-motion="reduce"> quita transiciones y animaciones; los juegos pueden
//     consultar C.setting('reduceMotion') para sus efectos en JS.
//   - keepAwake: Wake Lock API (si existe) mientras la página está visible.
(() => {
  C.VERSION = '1.1';
  C.SETTINGS = {
    sound: true, vibration: true, adult: false, theme: 'auto', textSize: 'normal',
    reduceMotion: !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches, keepAwake: false, telemetria: true,
  };
  const all = () => ({ ...C.SETTINGS, ...C.get('settings', {}) });
  C.setting = k => all()[k];
  C.setSetting = (k, v) => {
    C.set('settings', { ...C.get('settings', {}), [k]: v });
    apply();
    document.dispatchEvent(new CustomEvent('cartos:settings', { detail: { key: k, value: v, all: all() } }));
  };

  const beep = C.beep, vibrate = C.vibrate;
  C.beep = (...a) => { if (C.setting('sound')) beep(...a); };
  C.vibrate = (...a) => { if (C.setting('vibration')) vibrate(...a); };

  const light = '--bg:#fafafa;--fg:#1c1c1e;--muted:#6b6b70;--card:#fff;--primary:#5E35B1';
  const dark = '--bg:#000;--fg:#f2f2f7;--muted:#98989f;--card:#1c1c1e;--primary:#B39DDB';
  const st = document.createElement('style');
  st.textContent = `:root[data-theme=light]{${light};color-scheme:light}:root[data-theme=dark]{${dark};color-scheme:dark}
:root[data-text=big] body{zoom:1.15}
:root[data-motion=reduce] *,:root[data-motion=reduce] *::before,:root[data-motion=reduce] *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}`;
  document.head.append(st);

  let lock = null;
  const wake = async () => {
    if (!C.setting('keepAwake') || document.hidden) { lock?.release().catch(() => {}); lock = null; return; }
    if (lock || !navigator.wakeLock) return;
    try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch {}
  };
  document.addEventListener('visibilitychange', wake);

  function apply() {
    const s = all(), h = document.documentElement;
    s.theme === 'auto' ? h.removeAttribute('data-theme') : h.setAttribute('data-theme', s.theme);
    s.textSize === 'big' ? h.setAttribute('data-text', 'big') : h.removeAttribute('data-text');
    s.reduceMotion ? h.setAttribute('data-motion', 'reduce') : h.removeAttribute('data-motion');
    wake();
  }
  apply();
})();
