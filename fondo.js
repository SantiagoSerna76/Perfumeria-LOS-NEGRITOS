// Fondo espacial generado por código: nítido en cualquier resolución (incluido 4K).
// Capa 1: nebulosa procedural (suave, se dibuja una vez). Capa 2: estrellas nítidas a resolución real de pantalla.
(() => {
  const neb = document.getElementById("nebulosa");
  const cv = document.getElementById("estrellas");
  if (!neb || !cv) return;
  const quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SEMILLA = 7.3; // cambia este número para otra forma de nebulosa

  // ---------- Ruido ----------
  const hash = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7 + SEMILLA) * 43758.5453; return n - Math.floor(n); };
  function ruido(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y) {
    let s = 0, a = 0.5;
    for (let i = 0; i < 5; i++) { s += a * ruido(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5; }
    return s;
  }
  const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // ---------- Nebulosa ----------
  function pintarNebulosa() {
    const w = window.innerWidth, h = window.innerHeight;
    const nw = Math.ceil(w / 3), nh = Math.ceil(h / 3); // baja resolución: las nubes son suaves y se escalan sin perder calidad
    neb.width = nw; neb.height = nh;
    const ctx = neb.getContext("2d");
    const img = ctx.createImageData(nw, nh);
    const k = 2.6 / nh;
    for (let y = 0; y < nh; y++) {
      for (let x = 0; x < nw; x++) {
        const px = x * k, py = y * k;
        const qx = fbm(px + 1.7, py + 9.2), qy = fbm(px + 8.3, py + 2.8);
        const nube = fbm(px + 2.4 * qx, py + 2.4 * qy);
        const fil = Math.pow(1 - Math.abs(2 * fbm(px * 1.6 + 3 * qy, py * 1.6 + 3 * qx) - 1), 5);
        const dx = x / nw - 0.5, dy = y / nh - 0.5;
        const borde = suave(0.18, 0.62, Math.sqrt(dx * dx + dy * dy)); // centro más oscuro, bordes con nebulosa
        let i = (suave(0.42, 0.85, nube) * 0.55 + fil * 0.75) * (0.25 + 0.75 * borde);
        i = Math.min(1, i) * 0.5;
        const o = (y * nw + x) * 4;
        img.data[o] = i * 255; img.data[o + 1] = i * 243; img.data[o + 2] = i * 222; img.data[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    neb.classList.add("lista");
  }

  // ---------- Estrellas ----------
  const ctx = cv.getContext("2d");
  let w, h, estrellas = [], fugaz = null, proxima = 4000, raf;

  function medir() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    w = window.innerWidth; h = window.innerHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.min(Math.floor((w * h) / 6000), 320);
    estrellas = Array.from({ length: n }, (_, i) => ({
      x: Math.random() * w, y: Math.random() * h,
      r: Math.random() * 0.9 + 0.3,
      fase: Math.random() * 6.283, vel: Math.random() * 0.02 + 0.006,
      dx: -(Math.random() * 0.05 + 0.01), dy: -(Math.random() * 0.025),
      oro: Math.random() < 0.12, destello: i < 7, // las 7 primeras son estrellas brillantes con destello
    }));
    estrellas.forEach((s) => { if (s.destello) s.r = Math.random() * 0.8 + 1.4; });
  }

  function dibujar(t) {
    ctx.clearRect(0, 0, w, h);
    for (const s of estrellas) {
      if (!quieto) {
        s.x += s.dx; s.y += s.dy; s.fase += s.vel;
        if (s.x < -20) s.x = w + 20;
        if (s.y < -20) s.y = h + 20;
      }
      const brillo = quieto ? 0.75 : 0.35 + 0.65 * Math.abs(Math.sin(s.fase));
      const color = s.oro ? "241,217,160" : "255,255,255";
      ctx.globalAlpha = brillo;
      ctx.fillStyle = `rgb(${color})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
      if (s.destello) { // cruz de luz fina, como las estrellas brillantes de las fotos astronómicas
        const L = 9 + 9 * brillo;
        ctx.globalAlpha = brillo * 0.55; ctx.strokeStyle = `rgb(${color})`; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.moveTo(s.x - L, s.y); ctx.lineTo(s.x + L, s.y); ctx.moveTo(s.x, s.y - L); ctx.lineTo(s.x, s.y + L); ctx.stroke();
      }
    }
    if (!quieto) {
      if (!fugaz && t > proxima) fugaz = { x: Math.random() * w * 0.8 + w * 0.2, y: Math.random() * h * 0.4, vida: 0 };
      if (fugaz) {
        fugaz.x -= 9; fugaz.y += 4; fugaz.vida++;
        const a = Math.max(0, 1 - fugaz.vida / 45);
        const g = ctx.createLinearGradient(fugaz.x, fugaz.y, fugaz.x + 90, fugaz.y - 40);
        g.addColorStop(0, `rgba(241,217,160,${a})`); g.addColorStop(1, "rgba(241,217,160,0)");
        ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(fugaz.x, fugaz.y); ctx.lineTo(fugaz.x + 90, fugaz.y - 40); ctx.stroke();
        if (fugaz.vida > 45) { fugaz = null; proxima = t + 7000 + Math.random() * 9000; }
      }
    }
    ctx.globalAlpha = 1;
  }
  const ciclo = (t) => { dibujar(t); raf = requestAnimationFrame(ciclo); };

  // ---------- Inicio ----------
  medir();
  if (quieto) dibujar(0); else raf = requestAnimationFrame(ciclo);
  setTimeout(pintarNebulosa, 30);
  let temporizador;
  window.addEventListener("resize", () => {
    medir(); if (quieto) dibujar(0);
    clearTimeout(temporizador); temporizador = setTimeout(pintarNebulosa, 400);
  });
  document.addEventListener("visibilitychange", () => {
    if (quieto) return;
    if (document.hidden) cancelAnimationFrame(raf); else raf = requestAnimationFrame(ciclo);
  });
})();
