/**
 * Scan caméra via html5-qrcode (moteur ZXing en JavaScript),
 * compatible iOS Safari. L'API native BarcodeDetector est désactivée.
 */
const Scanner = (() => {
  let reader = null;
  let running = false;
  let onCode = () => {};
  const lastSeen = new Map();   // code -> horodatage de la dernière lecture

  /** Anti-doublon : ignore un code relu avant dedupMs. */
  function isDuplicate(code) {
    const now = Date.now();
    const prev = lastSeen.get(code);
    lastSeen.set(code, now);    // le délai repart tant que le code est visible
    return prev !== undefined && now - prev < window.APP_CONFIG.scanner.dedupMs;
  }

  async function start(elementId, callback) {
    if (running) return;
    onCode = callback;
    const cfg = window.APP_CONFIG.scanner;
    const formats = cfg.formats.map((f) => Html5QrcodeSupportedFormats[f]).filter((f) => f !== undefined);
    reader = reader || new Html5Qrcode(elementId, {
      formatsToSupport: formats,
      useBarCodeDetectorIfSupported: false,
      verbose: false,
    });
    await reader.start(
      { facingMode: 'environment' },
      {
        fps: cfg.fps,
        // Cadre large et bas : adapté aux codes-barres 1D comme aux QR.
        qrbox: (w, h) => ({ width: Math.floor(w * 0.88), height: Math.floor(Math.min(h * 0.6, w * 0.5)) }),
        aspectRatio: 1.6,
        disableFlip: true,
      },
      (text) => { if (!isDuplicate(text)) onCode(text); },
      () => { /* aucune lecture sur cette image : normal */ },
    );
    running = true;
  }

  async function stop() {
    if (!running || !reader) return;
    try { await reader.stop(); reader.clear(); } catch (e) { console.warn(e); }
    running = false;
  }

  return { start, stop, get running() { return running; } };
})();

/**
 * Retours au scan : bip (Web Audio), vibration, flash visuel.
 * iOS Safari ne gère pas navigator.vibrate : on tente un retour haptique
 * via un interrupteur <input switch> (iOS 18+), sans effet ailleurs.
 */
const Feedback = (() => {
  let ctx = null;

  /** À appeler sur un geste utilisateur (iOS exige un clic pour l'audio). */
  function unlock() {
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
    } catch { /* audio indisponible */ }
  }

  function beep(ok = true) {
    if (!window.APP_CONFIG.scanner.beep || !ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.value = ok ? 1850 : 380;
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (ok ? 0.12 : 0.3));
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + (ok ? 0.13 : 0.32));
  }

  let haptic = null;
  function vibrate() {
    if (!window.APP_CONFIG.scanner.vibrate) return;
    if (navigator.vibrate) { navigator.vibrate(80); return; }
    if (!haptic) {
      const label = document.createElement('label');
      label.style.cssText = 'position:fixed;opacity:0;pointer-events:none;width:1px;height:1px;overflow:hidden';
      label.setAttribute('aria-hidden', 'true');
      label.innerHTML = '<input type="checkbox" switch tabindex="-1">';
      document.body.appendChild(label);
      haptic = label;
    }
    haptic.click();
  }

  function flash(el, cls = 'flash-ok') {
    el.classList.remove(cls);
    void el.offsetWidth;          // relance l'animation CSS
    el.classList.add(cls);
  }

  return { unlock, beep, vibrate, flash };
})();
