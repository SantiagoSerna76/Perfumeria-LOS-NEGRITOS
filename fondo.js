// ===== FONDO DE NEBULOSA DE HUMO Y ESTRELLAS (L-AIR PERFUMES) =====
// Recrea exactamente el fondo oscuro con textura orgánica de humo blanco/crema y sutil movimiento elegante.
(() => {
  const neb = document.getElementById("nebulosa");
  const cv = document.getElementById("estrellas");
  if (!neb || !cv) return;

  const SEMILLA = 7.3;

  // ---------- Generador de Ruido Procedural Fractal ----------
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
    for (let i = 0; i < 5; i++) {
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

  // ---------- 1. Pintar Textura de Humo / Nebulosa (Fondo Oscuro con Vetas de Seda) ----------
  let lastNebW = 0, lastNebH = 0;
  function pintarNebulosa(forzar = false) {
    const w = window.innerWidth || document.documentElement.clientWidth || 1200;
    const h = window.innerHeight || document.documentElement.clientHeight || 800;
    // En móvil la barra del navegador cambia ligeramente la altura; evitar borrar el canvas por micro-resizes
    if (!forzar && lastNebW > 0 && Math.abs(w - lastNebW) <= 2 && Math.abs(h - lastNebH) <= 120) {
      return;
    }
    lastNebW = w;
    lastNebH = h;
    const nw = Math.ceil(w / 3);
    const nh = Math.ceil(h / 3);

    neb.width = nw;
    neb.height = nh;
    const ctxNeb = neb.getContext("2d");
    if (!ctxNeb) return;

    const img = ctxNeb.createImageData(nw, nh);
    const k = 2.6 / nh;

    for (let y = 0; y < nh; y++) {
      for (let x = 0; x < nw; x++) {
        const px = x * k, py = y * k;
        const qx = fbm(px + 1.7, py + 9.2);
        const qy = fbm(px + 8.3, py + 2.8);
        const nube = fbm(px + 2.4 * qx, py + 2.4 * qy);
        const fil = Math.pow(1 - Math.abs(2 * fbm(px * 1.6 + 3 * qy, py * 1.6 + 3 * qx) - 1), 5);
        const dx = x / nw - 0.5;
        const dy = y / nh - 0.5;
        const borde = suave(0.18, 0.62, Math.sqrt(dx * dx + dy * dy));

        let i = (suave(0.42, 0.85, nube) * 0.55 + fil * 0.75) * (0.25 + 0.75 * borde);
        i = Math.min(1, i) * 0.5;

        const o = (y * nw + x) * 4;
        // Humo blanco marfil sedoso sobre negro puro (exacto como la primera foto)
        img.data[o] = i * 255;
        img.data[o + 1] = i * 243;
        img.data[o + 2] = i * 222;
        img.data[o + 3] = 255;
      }
    }
    ctxNeb.putImageData(img, 0, 0);
  }

  // ---------- 2. Estrellas Nítidas y Destellos con Movimiento Continuo ----------
  const ctx = cv.getContext("2d");
  let w = 0, h = 0, estrellas = [], meteoros = [], proximoMeteoro = 1200, raf = null;

  function medir(forzar = false) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    const nw = window.innerWidth || document.documentElement.clientWidth || 1200;
    const nh = window.innerHeight || document.documentElement.clientHeight || 800;
    if (!forzar && w > 0 && Math.abs(nw - w) <= 2 && Math.abs(nh - h) <= 120) {
      return;
    }
    w = nw;
    h = nh;

    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const n = Math.min(Math.floor((w * h) / 7000), 240);
    estrellas = Array.from({ length: n }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 0.85 + 0.35,
      fase: Math.random() * Math.PI * 2,
      vel: Math.random() * 0.025 + 0.008,
      dx: -(Math.random() * 0.08 + 0.02), // Deriva sutil lateral
      dy: -(Math.random() * 0.04 + 0.01), // Deriva suave hacia arriba
      oro: Math.random() < 0.15, // 15% doradas, 85% blancas
      destello: i < 8 // Estrellas con cruceta de luz brillante
    }));

    estrellas.forEach((s) => {
      if (s.destello) s.r = Math.random() * 0.7 + 1.3;
    });
  }

  // Cubetas pre-asignadas para renderizado por lotes ultra-eficiente (0 micro-pausas)
  const bucketsBlanco = [[], [], [], []];
  const bucketsOro = [[], [], [], []];
  const destellos = [];
  const alphas = [0.4, 0.62, 0.82, 1.0];

  function dibujar(t) {
    ctx.clearRect(0, 0, w, h);

    // Vaciar lotes sin crear nuevos arrays
    bucketsBlanco[0].length = 0; bucketsBlanco[1].length = 0; bucketsBlanco[2].length = 0; bucketsBlanco[3].length = 0;
    bucketsOro[0].length = 0; bucketsOro[1].length = 0; bucketsOro[2].length = 0; bucketsOro[3].length = 0;
    destellos.length = 0;

    // Actualizar física y clasificar en lotes de brillo
    for (let i = 0; i < estrellas.length; i++) {
      const s = estrellas[i];
      s.x += s.dx;
      s.y += s.dy;
      s.fase += s.vel;

      if (s.x < -20) s.x = w + 20;
      if (s.y < -20) s.y = h + 20;

      const brillo = 0.35 + 0.65 * Math.abs(Math.sin(s.fase));
      const bIdx = Math.min(3, Math.floor(brillo * 4));

      if (s.oro) {
        bucketsOro[bIdx].push(s);
      } else {
        bucketsBlanco[bIdx].push(s);
      }

      if (s.destello) destellos.push(s);
    }

    // 1. Dibujar estrellas blancas agrupadas (solo 4 llamadas a fill() en vez de 200+)
    ctx.fillStyle = "#ffffff";
    for (let b = 0; b < 4; b++) {
      const arr = bucketsBlanco[b];
      if (!arr.length) continue;
      ctx.globalAlpha = alphas[b];
      ctx.beginPath();
      for (let j = 0; j < arr.length; j++) {
        const s = arr[j];
        ctx.moveTo(s.x + s.r, s.y);
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    // 2. Dibujar estrellas doradas agrupadas
    ctx.fillStyle = "rgb(241, 217, 160)";
    for (let b = 0; b < 4; b++) {
      const arr = bucketsOro[b];
      if (!arr.length) continue;
      ctx.globalAlpha = alphas[b];
      ctx.beginPath();
      for (let j = 0; j < arr.length; j++) {
        const s = arr[j];
        ctx.moveTo(s.x + s.r, s.y);
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      }
      ctx.fill();
    }

    // 3. Destellos luminosos en 1 solo trazo vectorizado
    if (destellos.length) {
      ctx.strokeStyle = "rgba(241, 217, 160, 0.75)";
      ctx.lineWidth = 0.7;
      ctx.globalAlpha = 1;
      ctx.beginPath();
      for (let j = 0; j < destellos.length; j++) {
        const s = destellos[j];
        const L = 9 + 5 * Math.abs(Math.sin(s.fase));
        ctx.moveTo(s.x - L, s.y);
        ctx.lineTo(s.x + L, s.y);
        ctx.moveTo(s.x, s.y - L);
        ctx.lineTo(s.x, s.y + L);
      }
      ctx.stroke();
    }

    // Generar asteroides / estrellas fugaces más frecuentes pero elegantes (cada 2.2 a 4.2 segundos)
    if (t > proximoMeteoro && meteoros.length < 2) {
      const vel = 8 + Math.random() * 4;
      const vx = -(vel * (0.85 + Math.random() * 0.15));
      const vy = vel * (0.4 + Math.random() * 0.15);
      const longitud = 85 + Math.random() * 55;

      meteoros.push({
        x: Math.random() * w * 0.75 + w * 0.25,
        y: Math.random() * h * 0.45,
        vx,
        vy,
        longitud,
        grosor: 1.2 + Math.random() * 0.6,
        vida: 0,
        maxVida: 42 + Math.floor(Math.random() * 18)
      });

      // Intervalo entre asteroides: frecuente pero sin saturar (2.2 a 4.2 segundos)
      proximoMeteoro = t + 2200 + Math.random() * 2000;
    }

    // Dibujar y animar asteroides activos con estela dorada y núcleo brillante
    for (let i = meteoros.length - 1; i >= 0; i--) {
      const m = meteoros[i];
      m.x += m.vx;
      m.y += m.vy;
      m.vida++;

      const progreso = m.vida / m.maxVida;
      const opacidad = progreso < 0.2
        ? (progreso / 0.2)
        : Math.max(0, 1 - (progreso - 0.2) / 0.8);

      const norma = Math.hypot(m.vx, m.vy) || 1;
      const colaX = m.x - (m.vx / norma) * m.longitud;
      const colaY = m.y - (m.vy / norma) * m.longitud;

      // Estela con gradiente dorado de lujo
      const grad = ctx.createLinearGradient(m.x, m.y, colaX, colaY);
      grad.addColorStop(0, `rgba(255, 255, 255, ${opacidad * 0.95})`);
      grad.addColorStop(0.2, `rgba(241, 217, 160, ${opacidad * 0.85})`);
      grad.addColorStop(0.7, `rgba(212, 175, 106, ${opacidad * 0.35})`);
      grad.addColorStop(1, "rgba(212, 175, 106, 0)");

      ctx.globalAlpha = 1;
      ctx.strokeStyle = grad;
      ctx.lineWidth = m.grosor;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(colaX, colaY);
      ctx.stroke();

      // Núcleo brillante en la cabeza del asteroide
      ctx.fillStyle = `rgba(255, 255, 255, ${opacidad})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.grosor * 0.85, 0, Math.PI * 2);
      ctx.fill();

      if (m.vida >= m.maxVida || m.x < -100 || m.y > h + 100) {
        meteoros.splice(i, 1);
      }
    }

    ctx.globalAlpha = 1;
  }

  function ciclo(t) {
    dibujar(t);
    raf = requestAnimationFrame(ciclo);
  }

  // Inicialización inmediata y garantizada
  medir(true);
  raf = requestAnimationFrame(ciclo);
  pintarNebulosa(true);
  setTimeout(() => pintarNebulosa(false), 60);

  let temporizador;
  window.addEventListener("resize", () => {
    medir();
    clearTimeout(temporizador);
    temporizador = setTimeout(pintarNebulosa, 350);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
    } else {
      raf = requestAnimationFrame(ciclo);
    }
  });
})();
