// ============ CONFIGURACIÓN ============
const WHATSAPP = "570000000000"; // <-- Cambiar por el número de WhatsApp con indicativo 57

// ============ PROCESAMIENTO DE CATÁLOGO ============
// Precios al detal: Frasco 1.1 = precio proveedor + $25.000
// Decants proporcionales: 30 ml -> $25.000, 50 ml -> $35.000, 100 ml -> $45.000 (base proveedor 20k)
const GANANCIA_REPLICA = 25000;
const GANANCIA_DECANTS = {
  "30 ml": 16000,
  "50 ml": 23000,
  "100 ml": 25000
};

const productos = CATALOGO.map(([marca, nombre, genero, p11, singleIdx, acordes, agotado], i) => {
  const esNicho = MARCAS_NICHO.includes(marca);
  const pres = [
    {
      n: "Frasco 1.1",
      corto: "1.1",
      tipo: "frasco",
      sub: "Frasco 1.1 completo",
      precio: p11 + GANANCIA_REPLICA
    }
  ];
  if (singleIdx !== null && singleIdx !== undefined) {
    ["30 ml", "50 ml", "100 ml"].forEach((t, k) => {
      const base = SINGLES[singleIdx][k];
      if (base) {
        pres.push({
          n: "Decant " + t,
          corto: t,
          tipo: "decant",
          sub: "Decant atomizador " + t,
          precio: base + (GANANCIA_DECANTS[t] || 20000)
        });
      }
    });
  }
  nombre = nombre.replace(/\s*\([^)]*\)/g, "").trim();
  const slug = (marca + "-" + nombre).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return {
    id: i,
    marca,
    nombre,
    genero,
    slug,
    pres,
    arabe: MARCAS_ARABES.includes(marca),
    nicho: esNicho,
    agotado: !!agotado,
    acordes: Array.isArray(acordes) ? acordes : []
  };
});

let texto = "";
let carrito = []; // { nombre, pres, precio }
const elegida = {};
let perfumeModalActual = null;
let animandoCambioModal = false;
let fotoActivaModalIdx = 0;

const $ = (s) => document.querySelector(s);
const cop = (n) => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const frasco = `<svg viewBox="0 0 120 170" aria-hidden="true"><rect x="48" y="6" width="24" height="22" rx="3" fill="#d4af6a"/><rect x="53" y="28" width="14" height="10" fill="#a8812f"/><rect x="20" y="38" width="80" height="124" rx="12" fill="#1d1812" stroke="#d4af6a" stroke-width="2"/><rect x="32" y="84" width="56" height="34" fill="none" stroke="#d4af6a" stroke-opacity=".6"/></svg>`;

// ============ TARJETA DE PRODUCTO ============
function tarjeta(p) {
  const t = elegida[p.id] ?? 0;
  const tieneDecants = p.pres.length > 1;

  let selectorHTML = "";
  if (tieneDecants) {
    const btn11 = `<button class="talla talla-11 ${t === 0 ? "activo" : ""}" data-id="${p.id}" data-t="0">1.1</button>`;
    const btnsDecants = p.pres.slice(1).map((x, idx) => {
      const realIdx = idx + 1;
      return `<button class="talla ${realIdx === t ? "activo" : ""}" data-id="${p.id}" data-t="${realIdx}">${x.corto}</button>`;
    }).join("");

    selectorHTML = `
      <div class="selector-pres" role="group" aria-label="Presentación">
        <div class="col-pres col-11">
          <span class="rotulo-pres">Frasco</span>
          ${btn11}
        </div>
        <div class="col-pres col-decants">
          <span class="rotulo-pres">✦ Decants</span>
          <div class="btns-decants">${btnsDecants}</div>
        </div>
      </div>
    `;
  } else {
    selectorHTML = `
      <div class="selector-pres solo-11" role="group" aria-label="Presentación">
        <div class="col-pres col-11" style="width: 100%;">
          <span class="rotulo-pres">Frasco 1.1</span>
          <button class="talla talla-11 activo" data-id="${p.id}" data-t="0">1.1</button>
        </div>
      </div>
    `;
  }

  const subTexto = p.pres[t].sub || p.pres[t].n;

  const fotosP = (typeof GALERIA_FOTOS !== "undefined" && GALERIA_FOTOS[p.slug]) ? GALERIA_FOTOS[p.slug] : [
    { tipo: "estudio", label: "Frasco y Caja", url: `images/${p.slug}.webp` }
  ];
  const badgeMulti = fotosP.length > 1 ? `<span class="badge-multi-foto">✦ ${fotosP.length} Fotos</span>` : "";

  return `<article class="tarjeta" data-perfume="${p.id}">
    <div class="foto" data-abrir="${p.id}" role="button" tabindex="0" title="Ver notas y galería de ${esc(p.marca + " " + p.nombre)}">
      ${badgeMulti}
      <img src="${fotosP[0].url}" alt="${esc(p.marca + " " + p.nombre)}" loading="lazy" decoding="async" onerror="this.remove()">
      ${frasco}
      <span class="foto-hint">✦ Ver fotos y notas</span>
    </div>
    <span class="marca">${esc(p.marca)}</span>
    <h3 data-abrir="${p.id}" class="tarjeta-titulo" role="button" tabindex="0" title="Ver notas y acordes">${esc(p.nombre)}</h3>
    ${selectorHTML}
    <div class="precio-bloque">
      <span class="precio">${cop(p.pres[t].precio)}</span>
      <span class="sub-presentacion">${esc(subTexto)}</span>
    </div>
    ${p.agotado ? '<button class="btn" disabled>Agotado</button>' : `<button class="btn" data-add="${p.id}">Agregar al carrito</button>`}
  </article>`;
}

// ============ PINTAR CARRUSELES Y BÚSQUEDA ============
function pintar() {
  const q = texto.trim().toLowerCase();

  // Búsqueda en vivo
  const contBusqueda = $("#busqueda-resultados");
  if (q.length > 0) {
    if (contBusqueda) contBusqueda.hidden = false;
    const coincidencias = productos.filter((p) =>
      (p.marca + " " + p.nombre).toLowerCase().includes(q)
    );
    const conteo = $("#busqueda-conteo");
    if (conteo) {
      conteo.textContent = coincidencias.length
        ? `${coincidencias.length} perfume${coincidencias.length > 1 ? "s" : ""} encontrado${coincidencias.length > 1 ? "s" : ""} para "${esc(texto)}":`
        : `No encontramos perfumes que coincidan con "${esc(texto)}".`;
    }
    const grillaB = $("#grilla-busqueda");
    if (grillaB) {
      grillaB.innerHTML = coincidencias.length
        ? coincidencias.map(tarjeta).join("")
        : '<p class="vacio">Intenta buscando por otra marca o nombre.</p>';
    }
  } else {
    if (contBusqueda) contBusqueda.hidden = true;
  }

  // Carruseles organizados por género y categoría
  const categorias = [
    { cat: "arabe", fn: (p) => p.arabe },
    { cat: "disenador", fn: (p) => !p.arabe && !p.nicho },
    { cat: "nicho", fn: (p) => p.nicho }
  ];

  for (const g of ["H", "D"]) {
    const prodsGenero = productos.filter((p) => p.genero === g || p.genero === "U");
    for (const c of categorias) {
      const pista = document.getElementById(`carrusel-${g}-${c.cat}`);
      if (pista) {
        const lista = prodsGenero.filter(c.fn);
        pista.innerHTML = lista.map(tarjeta).join("");
      }
    }
  }
}

// ============ ANIMACIÓN FLUIDA Y ELEGANTE DE CARRUSELES ============
const animacionesCarrusel = new WeakMap();

function desplazarCarruselSuave(pista, dir) {
  if (!pista) return;

  if (animacionesCarrusel.has(pista)) {
    cancelAnimationFrame(animacionesCarrusel.get(pista));
  }

  const tarjetaEl = pista.querySelector(".tarjeta");
  const gap = 20;
  const anchoTarjeta = tarjetaEl ? (tarjetaEl.offsetWidth + gap) : 260;

  const tarjetasVisibles = Math.max(1, Math.floor(pista.clientWidth / anchoTarjeta));
  const cantidadMover = tarjetasVisibles >= 4 ? 3 : (tarjetasVisibles >= 2 ? 2 : 1);
  const distanciaPaso = cantidadMover * anchoTarjeta;

  const inicio = pista.scrollLeft;
  const maxScroll = pista.scrollWidth - pista.clientWidth;

  let destino = inicio + (dir * distanciaPaso);

  if (dir > 0 && inicio >= maxScroll - 15) {
    destino = 0;
  } else if (dir < 0 && inicio <= 15) {
    destino = maxScroll;
  } else {
    destino = Math.max(0, Math.min(destino, maxScroll));
  }

  const delta = destino - inicio;
  if (Math.abs(delta) < 2) return;

  const duracion = Math.min(800, Math.max(680, Math.abs(delta) * 0.52));
  const tiempoInicio = performance.now();

  pista.style.scrollSnapType = "none";
  pista.style.scrollBehavior = "auto";

  function easeOutQuint(t) {
    return 1 - Math.pow(1 - t, 5);
  }

  function animar(tiempoActual) {
    const transcurrido = tiempoActual - tiempoInicio;
    const progreso = Math.min(transcurrido / duracion, 1);
    const factor = easeOutQuint(progreso);

    pista.scrollLeft = Math.round(inicio + (delta * factor));

    if (progreso < 1) {
      const id = requestAnimationFrame(animar);
      animacionesCarrusel.set(pista, id);
    } else {
      pista.scrollLeft = destino;
      pista.style.scrollSnapType = "x mandatory";
      animacionesCarrusel.delete(pista);
    }
  }

  const animId = requestAnimationFrame(animar);
  animacionesCarrusel.set(pista, animId);
}

// ============ MODAL DE DETALLE: ACORDES PRINCIPALES Y COMPRA ============
function renderizarAcordes(acordes) {
  if (!acordes || acordes.length === 0) {
    return `<div class="modal-acorde-vacio">Notas olfativas en formulación exclusiva.</div>`;
  }

  const total = acordes.length;
  return acordes.map((acorde, i) => {
    const defCol = { bg: "#82573e", text: "#ffffff" };
    const col = (typeof PALETA_ACORDES !== "undefined" && PALETA_ACORDES[acorde]) ? PALETA_ACORDES[acorde] : defCol;
    
    // Ancho escalonado proporcional al orden olfativo (estilo Fragrantica / Catálogo oficial)
    const anchoPct = total <= 1 ? 100 : Math.max(38, Math.round(100 - (i * (60 / (total - 1)))));
    
    return `<div class="acorde-item" style="--ancho: ${anchoPct}%; --bg: ${col.bg}; --col: ${col.text}; --i: ${i};">
      <div class="acorde-barra">
        <span class="acorde-nombre">${esc(acorde)}</span>
      </div>
    </div>`;
  }).join("");
}

function abrirModalPerfume(id, dirAnim = 0) {
  const p = productos[id];
  if (!p) return;

  perfumeModalActual = id;
  const t = elegida[p.id] ?? 0;
  const modal = $("#modal-perfume");
  const contenedor = $("#modalContenido");
  if (!modal || !contenedor) return;

  const catBadge = p.nicho ? "Alta Gama & Nicho" : (p.arabe ? "Colección Árabe" : "Diseñador Internacional");
  const generoBadge = p.genero === "H" ? "Caballero" : (p.genero === "D" ? "Dama" : "Unisex");

  const botonesTalla = p.pres.map((x, i) =>
    `<button class="modal-talla ${i === t ? "activo" : ""}" data-modal-talla="${i}">
      ${x.n}
    </button>`).join("");

  const fotosModal = (typeof GALERIA_FOTOS !== "undefined" && GALERIA_FOTOS[p.slug]) ? GALERIA_FOTOS[p.slug] : [
    { tipo: "estudio", label: "Frasco y Caja", url: `images/${p.slug}.webp` }
  ];
  fotoActivaModalIdx = 0;

  const animClase = dirAnim > 0 ? "deslizar-desde-der" : (dirAnim < 0 ? "deslizar-desde-izq" : "aparicion-suave");

  contenedor.innerHTML = `
    <div class="modal-rejilla ${animClase}">
      <div class="modal-col-visual">
        <div class="modal-galeria-wrap">
          <div class="modal-foto-caja">
            ${fotosModal.length > 1 ? `<span class="modal-foto-badge-tipo" id="modalFotoBadge">✦ ${esc(fotosModal[0].label)}</span>` : ""}
            <img id="modalFotoImg" src="${fotosModal[0].url}" alt="${esc(p.marca + " " + p.nombre)}" loading="lazy" decoding="async" onerror="this.remove()">
            ${frasco}
            ${fotosModal.length > 1 ? `
              <button class="modal-foto-flecha modal-foto-flecha-prev" id="modalFotoPrev" aria-label="Foto anterior" title="Foto anterior">‹</button>
              <button class="modal-foto-flecha modal-foto-flecha-next" id="modalFotoNext" aria-label="Siguiente foto" title="Siguiente foto">›</button>
            ` : ""}
          </div>
          ${fotosModal.length > 1 ? `
            <div class="modal-galeria-tabs" id="modalGaleriaTabs" role="tablist">
              ${fotosModal.map((f, i) => `
                <button class="modal-tab-foto ${i === 0 ? "activa" : ""}" data-idx-foto="${i}">
                  ${esc(f.label)}
                </button>
              `).join("")}
            </div>
          ` : ""}
        </div>
        <div class="modal-badges">
          <span class="modal-badge-cat">✦ ${generoBadge} · ${catBadge}</span>
        </div>
      </div>

      <div class="modal-col-info">
        <div class="modal-cab-info">
          <span class="modal-marca">${esc(p.marca)}</span>
          <h2 class="modal-nombre">${esc(p.nombre)}</h2>
        </div>

        <div class="modal-seccion-acordes">
          <div class="modal-acordes-cab">
            <span class="acordes-titulo">Acordes Principales</span>
            <span class="acordes-sub">Pirámide olfativa 1.1</span>
          </div>
          <div class="modal-acordes-pila">
            ${renderizarAcordes(p.acordes)}
          </div>
        </div>

        <div class="modal-seccion-compra">
          <span class="modal-label-presentacion">Selecciona presentación:</span>
          <div class="modal-tallas-selector" role="group" aria-label="Presentación">
            ${botonesTalla}
          </div>

          <div class="modal-precio-row">
            <div class="modal-precio-wrap">
              <span class="modal-precio-valor" id="modalPrecioValor">${cop(p.pres[t].precio)}</span>
              <span class="modal-sub-presentacion" id="modalSubPresentacion">${p.pres[t].sub}</span>
            </div>
            <span class="modal-fijacion-tag">+8H Fijación Molecular</span>
          </div>

          <button class="btn modal-btn-carrito" id="modalBtnAdd" data-modal-add="${p.id}" ${p.agotado ? "disabled" : ""}>
            ${p.agotado ? "Agotado" : "Agregar al carrito"}
          </button>
        </div>
      </div>
    </div>
  `;

  modal.hidden = false;
  requestAnimationFrame(() => {
    modal.classList.add("abierto");
    document.body.style.overflow = "hidden";
  });
}

function cambiarPerfumeModal(dir) {
  if (perfumeModalActual === null || animandoCambioModal) return;
  animandoCambioModal = true;

  const total = productos.length;
  let siguiente = (perfumeModalActual + dir + total) % total;

  abrirModalPerfume(siguiente, dir);

  setTimeout(() => {
    animandoCambioModal = false;
  }, 420);
}

function cerrarModalPerfume() {
  const modal = $("#modal-perfume");
  if (!modal) return;
  modal.classList.remove("abierto");
  document.body.style.overflow = "";
  setTimeout(() => {
    modal.hidden = true;
    perfumeModalActual = null;
  }, 300);
}


function cambiarFotoModal(idx) {
  const p = productos[perfumeModalActual];
  if (!p) return;
  const fotos = (typeof GALERIA_FOTOS !== "undefined" && GALERIA_FOTOS[p.slug]) ? GALERIA_FOTOS[p.slug] : [
    { tipo: "estudio", label: "Frasco y Caja", url: `images/${p.slug}.webp` }
  ];
  if (!fotos || fotos.length <= 1) return;
  const total = fotos.length;
  fotoActivaModalIdx = (idx + total) % total;

  const imgEl = $("#modalFotoImg");
  const badgeEl = $("#modalFotoBadge");
  const tabs = document.querySelectorAll(".modal-tab-foto");

  if (imgEl) {
    imgEl.style.opacity = "0.2";
    imgEl.style.transform = "scale(0.96)";
    setTimeout(() => {
      imgEl.src = fotos[fotoActivaModalIdx].url;
      imgEl.style.opacity = "1";
      imgEl.style.transform = "scale(1)";
    }, 120);
  }
  if (badgeEl) {
    badgeEl.textContent = `✦ ${fotos[fotoActivaModalIdx].label}`;
  }
  tabs.forEach((t, i) => {
    t.classList.toggle("activa", i === fotoActivaModalIdx);
  });
}

// ============ MANEJADOR GLOBAL DE CLICS ============
document.addEventListener("click", (e) => {
  // 1. Abrir modal al hacer clic en foto o título de tarjeta
  const abrir = e.target.closest("[data-abrir]");
  if (abrir) {
    const id = +abrir.dataset.abrir;
    abrirModalPerfume(id, 0);
    return;
  }

  // 2. Cambio de presentación en tarjeta principal (Optimizado: 0.1ms sin reconstruir el DOM)
  const t = e.target.closest(".talla");
  if (t) {
    const id = +t.dataset.id;
    const idxTalla = +t.dataset.t;
    elegida[id] = idxTalla;
    
    const cardEl = t.closest(".tarjeta");
    if (cardEl) {
      cardEl.querySelectorAll(".talla").forEach((b, i) => {
        b.classList.toggle("activa", i === idxTalla);
      });
      const p = productos[id];
      if (p && p.pres[idxTalla]) {
        const precioEl = cardEl.querySelector(".precio");
        if (precioEl) precioEl.textContent = cop(p.pres[idxTalla].precio);
        const subEl = cardEl.querySelector(".sub");
        if (subEl) subEl.textContent = p.pres[idxTalla].sub || p.pres[idxTalla].n;
      }
    }
    return;
  }

  // 3. Cambio de presentación dentro del modal
  const mt = e.target.closest("[data-modal-talla]");
  if (mt && perfumeModalActual !== null) {
    const idxTalla = +mt.dataset.modalTalla;
    elegida[perfumeModalActual] = idxTalla;
    
    // Actualizar botones de talla en modal
    document.querySelectorAll("[data-modal-talla]").forEach((b, i) => {
      b.classList.toggle("activo", i === idxTalla);
    });

    // Actualizar precio en modal con pulso elegante
    const p = productos[perfumeModalActual];
    const precioEl = $("#modalPrecioValor");
    if (precioEl) {
      precioEl.textContent = cop(p.pres[idxTalla].precio);
      precioEl.classList.remove("pulso-precio");
      void precioEl.offsetWidth; // Forzar reflow
      precioEl.classList.add("pulso-precio");
    }
    const subEl = $("#modalSubPresentacion");
    if (subEl) subEl.textContent = p.pres[idxTalla].sub;

        // Reflejar en tarjeta de fondo (Optimizado: solo la tarjeta activa)
    const cardEl = document.querySelector(`.tarjeta[data-perfume="${perfumeModalActual}"]`);
    if (cardEl) {
      cardEl.querySelectorAll(".talla").forEach((b, i) => {
        b.classList.toggle("activa", i === idxTalla);
      });
      const precioEl = cardEl.querySelector(".precio");
      if (precioEl) precioEl.textContent = cop(p.pres[idxTalla].precio);
      const subEl = cardEl.querySelector(".sub");
      if (subEl) subEl.textContent = p.pres[idxTalla].sub || p.pres[idxTalla].n;
    }
    return;
  }

  // 4. Agregar al carrito desde tarjeta principal
  const a = e.target.closest("[data-add]");
  if (a) {
    const p = productos[+a.dataset.add], x = p.pres[elegida[p.id] ?? 0];
    carrito.push({ nombre: p.marca + " " + p.nombre, pres: x.n, precio: x.precio });
    pintarCarrito();
    $("#panel").hidden = false;
    return;
  }

  // 5. Agregar al carrito desde el modal
  const ma = e.target.closest("[data-modal-add]");
  if (ma && perfumeModalActual !== null) {
    const p = productos[perfumeModalActual], x = p.pres[elegida[p.id] ?? 0];
    carrito.push({ nombre: p.marca + " " + p.nombre, pres: x.n, precio: x.precio });
    pintarCarrito();
    
    // Efecto visual de agregado
    const btnAdd = $("#modalBtnAdd");
    if (btnAdd) {
      const origText = btnAdd.textContent;
      btnAdd.textContent = "Agregado al carrito";
      btnAdd.style.background = "linear-gradient(120deg, #d4af6a, #ffffff)";
      setTimeout(() => {
        btnAdd.textContent = origText;
        btnAdd.style.background = "";
      }, 1200);
    }

    $("#panel").hidden = false;
    return;
  }

  // 5.5 Galería de fotos en modal: cambio por tab o flechas
  const tabF = e.target.closest("[data-idx-foto]");
  if (tabF) {
    cambiarFotoModal(+tabF.dataset.idxFoto);
    return;
  }
  if (e.target.closest("#modalFotoPrev")) {
    cambiarFotoModal(fotoActivaModalIdx - 1);
    return;
  }
  if (e.target.closest("#modalFotoNext")) {
    cambiarFotoModal(fotoActivaModalIdx + 1);
    return;
  }

  // 6. Navegación en modal (anterior / siguiente)
  if (e.target.closest("#modalPrev") || e.target.closest("#modalPrevMini")) {
    cambiarPerfumeModal(-1);
    return;
  }
  if (e.target.closest("#modalNext") || e.target.closest("#modalNextMini")) {
    cambiarPerfumeModal(1);
    return;
  }

  // 7. Cerrar modal (botón o clic en backdrop exterior)
  if (e.target.closest("#cerrarModal") || e.target.id === "modal-perfume") {
    cerrarModalPerfume();
    return;
  }

  // 8. Flechas de navegación de carruseles con animación sedosa
  const flecha = e.target.closest(".flecha-carrusel");
  if (flecha) {
    const fila = flecha.closest(".fila-categoria");
    const pista = fila ? fila.querySelector(".carrusel-pista") : null;
    if (pista) {
      const dir = flecha.classList.contains("flecha-prev") ? -1 : 1;
      desplazarCarruselSuave(pista, dir);
    }
    return;
  }
});

// Teclado: accesibilidad para cerrar con Escape o navegar con Flechas
document.addEventListener("keydown", (e) => {
  const modal = $("#modal-perfume");
  if (!modal || modal.hidden || !modal.classList.contains("abierto")) return;

  if (e.key === "Escape") {
    cerrarModalPerfume();
  } else if (e.key === "ArrowLeft") {
    cambiarPerfumeModal(-1);
  } else if (e.key === "ArrowRight") {
    cambiarPerfumeModal(1);
  }
});

// Búsqueda (Debounce para evitar tirones al escribir)
let searchDebounceTimer = null;
$("#buscar").addEventListener("input", (e) => {
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    texto = e.target.value;
    pintar();
  }, 120);
});

// ============ CARRITO Y CÁLCULO DE PROMOCIONES ============
function pintarCarrito() {
  const n = carrito.length;
  $("#contador").textContent = n;
  const total = carrito.reduce((s, it) => s + it.precio, 0);

  $("#items").innerHTML = n ? carrito.map((it, i) => `<li>
    <span>${esc(it.nombre)} · ${it.pres}<br><strong>${cop(it.precio)}</strong></span>
    <button data-quitar="${i}">Quitar</button></li>`).join("") : "<li>Tu carrito está vacío.</li>";
  $("#total").textContent = cop(total);
  $("#nota").textContent = n >= 6 ? "¿Compras al por mayor? Escríbenos por WhatsApp y te damos precios especiales." : "";

  const msg = "Hola L-air, quiero cotizar y confirmar el siguiente pedido:\n\n" +
    carrito.map((it) => `• ${it.nombre} (${it.pres}) - ${cop(it.precio)}`).join("\n") +
    `\n\nTotal: ${cop(total)}\n\n📍 Ciudad de envío:\n👤 Nombre:\n\n¿Me confirman disponibilidad y medios de pago (Nequi / Daviplata / Contraentrega)?`;

  $("#pedir").href = n ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}` : "#";
  $("#pedir").hidden = !n;
  pintar();
}

$("#abrirCarrito").addEventListener("click", () => ($("#panel").hidden = false));
$("#cerrarCarrito").addEventListener("click", () => ($("#panel").hidden = true));
$("#items").addEventListener("click", (e) => {
  const q = e.target.closest("[data-quitar]");
  if (q) { carrito.splice(+q.dataset.quitar, 1); pintarCarrito(); }
});
$("#formClub").addEventListener("submit", (e) => {
  e.preventDefault(); $("#msgClub").textContent = "Listo, te avisaremos de las novedades."; e.target.reset();
});

pintarCarrito();
