// Módulo del hub: qr — botón "📷 Escanear QR" en #joinS. Lee el QR con BarcodeDetector
// o, si no existe, con shared/vendor/jsQR.js, y navega al enlace de sala de Cartos.
(() => {
  const join = C.$('#joinS'); if (!join) return;
  const css = document.createElement('style');
  css.textContent = `.qrs-btn{width:100%;margin-top:14px}
#qrScan{position:fixed;inset:0;z-index:50;background:#000;display:none;flex-direction:column;align-items:center;justify-content:center}
#qrScan.on{display:flex}
#qrScan video{width:100%;height:100%;object-fit:cover}
.qrs-frame{position:absolute;width:64vmin;height:64vmin;border:4px solid #fff;border-radius:20px;box-shadow:0 0 0 100vmax rgba(0,0,0,.45)}
.qrs-close{position:absolute;top:calc(env(safe-area-inset-top) + 14px);right:16px;width:44px;height:44px;border-radius:50%;border:0;font-size:22px;background:rgba(255,255,255,.9)}
.qrs-tip{position:absolute;bottom:calc(env(safe-area-inset-bottom) + 28px);color:#fff;font-weight:700;text-align:center;padding:0 16px}`;
  document.head.append(css);

  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'btn sec qrs-btn'; btn.id = 'qrScanBtn'; btn.textContent = '📷 Escanear QR';
  join.querySelector('#code').after(btn);

  const ov = document.createElement('div'); ov.id = 'qrScan';
  ov.innerHTML = '<video playsinline muted></video><div class="qrs-frame"></div><button type="button" class="qrs-close" aria-label="Cerrar">✕</button><div class="qrs-tip">Apunta al QR del móvil del anfitrión</div>';
  document.body.append(ov);
  const video = ov.querySelector('video');
  let stream, raf, detect;

  // Devuelve la ruta relativa al hub si es un enlace de sala de Cartos.
  const target = text => {
    try {
      const u = new URL(text, location.href);
      const ok = u.host === location.host || /(^|\.)cartjos\.pages\.dev$/.test(u.hostname);
      const m = u.pathname.match(/\/games\/([a-z0-9_-]+)\/?$/i), code = (u.searchParams.get('sala') || '').toUpperCase();
      if (ok && m && /^[A-Z]{4}$/.test(code)) return `games/${m[1]}/?sala=${code}`;
    } catch (e) {}
  };

  const stop = () => {
    cancelAnimationFrame(raf); stream?.getTracks().forEach(t => t.stop()); stream = null;
    video.srcObject = null; ov.classList.remove('on');
  };
  const found = text => {
    const t = target(text);
    if (t) { stop(); C.vibrate?.(60); location.href = t; return true; }
    if (/^[A-Za-z]{4}$/.test(text.trim())) { stop(); C.$('#code').value = text.trim().toUpperCase(); C.$('#go').click(); return true; }
  };

  const loadJsQR = () => window.jsQR ? Promise.resolve() : new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = new URL('vendor/jsQR.js', C._base).href; s.onload = res; s.onerror = rej; document.head.append(s);
  });

  async function makeDetector() {
    if ('BarcodeDetector' in window) {
      try {
        if ((await BarcodeDetector.getSupportedFormats()).includes('qr_code')) {
          const d = new BarcodeDetector({ formats: ['qr_code'] });
          return async () => (await d.detect(video))[0]?.rawValue;
        }
      } catch (e) {}
    }
    await loadJsQR();
    const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
    return () => {
      const s = Math.min(640 / video.videoWidth, 1);
      cv.width = video.videoWidth * s | 0; cv.height = video.videoHeight * s | 0;
      cx.drawImage(video, 0, 0, cv.width, cv.height);
      return jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' })?.data;
    };
  }

  let warned = 0;
  async function tick() {
    if (!stream) return;
    if (video.readyState >= 2) {
      try {
        const text = await detect();
        if (text && !found(text) && Date.now() - warned > 2500) { warned = Date.now(); C.toast('Ese QR no es de una sala de Cartos'); }
      } catch (e) {}
    }
    if (stream) raf = requestAnimationFrame(tick);
  }

  btn.onclick = async () => {
    if (!navigator.mediaDevices?.getUserMedia) return C.toast('Este navegador no permite usar la cámara');
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    } catch (e) { return C.toast('No se pudo abrir la cámara'); }
    ov.classList.add('on');
    video.srcObject = stream; video.play().catch(() => {});
    try { detect = detect || await makeDetector(); } catch (e) { stop(); return C.toast('No se pudo cargar el lector de QR'); }
    tick();
  };
  ov.querySelector('.qrs-close').onclick = stop;
  document.addEventListener('visibilitychange', () => { if (document.hidden && stream) stop(); });
})();
