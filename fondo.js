// ===== FONDO DE NEBULOSA DE HUMO Y ESTRELLAS (L-AIR PERFUMES) — ULTRA OPTIMIZADO =====
// Máximo rendimiento: bajo consumo de CPU/GPU, sin bloqueos de renderizado.
(() => {
  const neb = document.getElementById("nebulosa");
  const cv = document.getElementById("estrellas");
  if (!neb || !cv) return;

  const SEMILLA = 7.3;

  // ---------- 1. Generador de Ruido Procedural Fractal (Ejecutado solo 1 vez) ----------
  const hash = (x, y) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + SEMILLA) * 43758.5453;
    return n - Math.floor(n);
  };

  function ruido(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  function fbm(x, y) {
    let s = 0, a = 0.5;
    for (let i = 0; i < 4; i++) { // Reducido a 4 octavas para velocidad instantánea
      s += a * ruido(x, y);
      x = x * 2.03 + 17.1;
      y = y * 2.03 + 9.7;
      a *= 0.5;
    }
    return s;
  }

  const suave = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  let nebulosaPintada = false;
  function pintarNebulosa() {
    if (nebulosaPintada) return; // Pintar solo una vez, no en cada frame ni resize constante
    const nw = 320;
    const nh = 200;

    neb.width = nw;
    neb.height = nh;
    const ctxNeb = neb.getContext("2d", { alpha: false });
    if (!ctxNeb) return;

    const img = ctxNeb.createImageData(nw, nh);
    const k = 2.6 / nh;

    for (let y = 0; y < nh; y++) {
      for (let x = 0; x < nw; x++) {
        const px = x * k, py = y * k;
        const qx = fbm(px + 1.7, py + 9.2);
        const qy = fbm(px + 8.3, py + 2.8);
        const nube = fbm(px + 2.4 * qx, py + 2.4 * qy);
        const fil = Math.pow(1 - Math.abs(2 * fbm(px * 1.6 + 3 * qy, py * 1.6 + 3 * qx) - 1), 4);
        const dx = x / nw - 0.5;
        const dy = y / nh - 0.5;
        const borde = suave(0.18, 0.62, Math.sqrt(dx * dx + dy * dy));

        let i = (suave(0.42, 0.85, nube) * 0.55 + fil * 0.75) * (0.25 + 0.75 * borde);
        i = Math.min(1, i) * 0.45;

        const o = (y * nw + x) * 4;
        img.data[o] = i * 255;
        img.data[o + 1] = i * 243;
        img.data[o + 2] = i * 222;
        img.data[o + 3] = 255;
      }
    }
    ctxNeb.putImageData(img, 0, 0);
    nebulosaPintada = true;
  }

  // ---------- 2. Estrellas y Destellos con Tasa de Cuadros Eficiente (30-40 FPS) ----------
  const ctx = cv.getContext("2d", { alpha: true });
  let w = 0, h = 0, estrellas = [], meteoros = [], proximoMeteoro = 2500, raf = null;
  let ultimoCuadro = 0;
  const INTERVALO_FRAME = 1000 / 35; // Cap a 35 FPS para uso de GPU < 2%

  function medir() {
    w = window.innerWidth || document.documentElement.clientWidth || 1200;
    h = window.innerHeight || document.documentElement.clientHeight || 800;

    // DPR fijado en 1 para evitar texturas 4K monstruosas en GPU
    cv.width = w;
    cv.height = h;

    // Número moderado y elegante de estrellas (65 estrellas en vez de 280)
    const n = Math.min(Math.floor((w * h) / 18000), 70);
    estrellas = Array.from({ length: n }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 0.8 + 0.4,
      fase: Math.random() * Math.PI * 2,
      vel: Math.random() * 0.02 + 0.008,
      dx: -(Math.random() * 0.06 + 0.02),
      dy: -(Math.random() * 0.03 + 0.01),
      oro: Math.random() < 0.20,
      destello: i < 5
    }));

    estrellas.forEach((s) => {
      if (s.destello) s.r = Math.random() * 0.6 + 1.2;
    });
  }

  function dibujar(t) {
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < estrellas.length; i++) {
      const s = estrellas[i];
      s.x += s.dx;
      s.y += s.dy;
      s.fase += s.vel;

      if (s.x < -10) s.x = w + 10;
      if (s.y < -10) s.y = h + 10;

      const brillo = 0.35 + 0.65 * Math.abs(Math.sin(s.fase));
      const color = s.oro ? "241, 217, 160" : "255, 255, 255";

      ctx.globalAlpha = brillo;
      ctx.fillStyle = `rgb(${color})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();

      if (s.destello) {
        const L = 6 + 6 * brillo;
        ctx.globalAlpha = brillo * 0.5;
        ctx.strokeStyle = `rgb(${color})`;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(s.x - L, s.y);
        ctx.lineTo(s.x + L, s.y);
        ctx.moveTo(s.x, s.y - L);
        ctx.lineTo(s.x, s.y + L);
        ctx.stroke();
      }
    }

    // Meteoros esporádicos y ligeros
    if (t > proximoMeteoro && meteoros.length < 1) {
      const vel = 7 + Math.random() * 3;
      const vx = -(vel * 0.9);
      const vy = vel * 0.45;
      const longitud = 70 + Math.random() * 40;

      meteoros.push({
        x: Math.random() * w * 0.7 + w * 0.3,
        y: Math.random() * h * 0.35,
        vx,
        vy,
        longitud,
        grosor: 1.2,
        vida: 0,
        maxVida: 35
      });
      proximoMeteoro = t + 3500 + Math.random() * 3000;
    }

    for (let i = meteoros.length - 1; i >= 0; i--) {
      const m = meteoros[i];
      m.x += m.vx;
      m.y += m.vy;
      m.vida++;

      const progreso = m.vida / m.maxVida;
      const opacidad = progreso < 0.2 ? (progreso / 0.2) : Math.max(0, 1 - progreso);
      const colaX = m.x - (m.vx / 8) * m.longitud;
      const colaY = m.y - (m.vy / 8) * m.longitud;

      const grad = ctx.createLinearGradient(m.x, m.y, colaX, colaY);
      grad.addColorStop(0, `rgba(255, 255, 255, ${opacidad * 0.9})`);
      grad.addColorStop(0.3, `rgba(241, 217, 160, ${opacidad * 0.6})`);
      grad.addColorStop(1, "rgba(212, 175, 106, 0)");

      ctx.globalAlpha = 1;
      ctx.strokeStyle = grad;
      ctx.lineWidth = m.grosor;
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(colaX, colaY);
      ctx.stroke();

      if (m.vida >= m.maxVida || m.x < -100 || m.y > h + 100) {
        meteoros.splice(i, 1);
      }
    }
  }

  function ciclo(t) {
    raf = requestAnimationFrame(ciclo);
    // Throttle de frames: evita saturar el bus gráfico de la GPU
    if (t - ultimoCuadro < INTERVALO_FRAME) return;
    ultimoCuadro = t;
    dibujar(t);
  }

  // Inicialización
  medir();
  pintarNebulosa();
  raf = requestAnimationFrame(ciclo);

  let temporizadorResize;
  window.addEventListener("resize", () => {
    clearTimeout(temporizadorResize);
    temporizadorResize = setTimeout(medir, 200);
  }, { passive: true });

  // Pausar completamente cuando la pestaña no esté visible
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
    } else {
      ultimoCuadro = performance.now();
      raf = requestAnimationFrame(ciclo);
    }
  });
})();
