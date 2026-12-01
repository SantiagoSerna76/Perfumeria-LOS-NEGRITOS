// ============ CONFIGURACIÓN DE WHATSAPP & PROMOCIONES ============
const ASSETS_VER = "20261201_v66";
const WHATSAPP_CONFIG = {
  numero: "573122422393",
  nombreTienda: "L-air",
  mensajeGeneral: "Hola, estoy viendo su catálogo web y me gustaría recibir asesoría."
};
const WHATSAPP = WHATSAPP_CONFIG.numero;

// ============ MENÚ HAMBURGUESA MOBILE ============
(function() {
  document.addEventListener("DOMContentLoaded", function() {
    const btn = document.getElementById("btnHamburguesa");
    const menu = document.getElementById("menuNav");
    if (!btn || !menu) return;
    btn.addEventListener("click", function() {
      const abierto = menu.classList.toggle("abierto");
      btn.classList.toggle("activa", abierto);
      btn.setAttribute("aria-expanded", abierto);
    });
    // Cerrar menú al hacer clic en un link
    menu.querySelectorAll("a").forEach(function(a) {
      a.addEventListener("click", function() {
        menu.classList.remove("abierto");
        btn.classList.remove("activa");
        btn.setAttribute("aria-expanded", "false");
      });
    });
  });
})();

function obtenerNumeroWhatsApp() {
  return String(WHATSAPP_CONFIG.numero || WHATSAPP || "").replace(/\D/g, "");
}

function generarLinkWhatsApp(mensaje = WHATSAPP_CONFIG.mensajeGeneral) {
  return `https://wa.me/${obtenerNumeroWhatsApp()}?text=${encodeURIComponent(mensaje)}`;
}

function inicializarLinksWhatsApp() {
  document.querySelectorAll("[data-wa-msg]").forEach((el) => {
    const msg = el.getAttribute("data-wa-msg") || WHATSAPP_CONFIG.mensajeGeneral;
    el.setAttribute("href", generarLinkWhatsApp(msg));
  });
}

// Precios al detal: Frasco 1.1 = precio proveedor + $25.000
// Decants proporcionales: 30 ml -> $25.000, 50 ml -> $35.000, 100 ml -> $45.000 (base proveedor 20k)
const GANANCIA_REPLICA = 25000;
const GANANCIA_DECANTS = {
  "30 ml": 16000,
  "50 ml": 23000,
  "100 ml": 25000
};

// Reglas Comerciales de Descuentos (sin envío gratis nacional para proteger márgenes)
const PROMOS_CONFIG = {
  DESCUENTO_MAX_COMBO: 45000
};

const productos = CATALOGO.map(([marca, nombre, genero, p11, singleIdx, acordes, agotado], i) => {
  const esNicho = MARCAS_NICHO.includes(marca);
  const pres = [
    {
      n: "Frasco 1.1 Premium",
      corto: "1.1 Premium",
      tipo: "frasco",
      sub: "Frasco 1.1 Premium completo",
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

// Estado de filtros
const filtros = {
  genero: "",
  precioMin: 0,
  precioMax: 0,
  olores: new Set()
};

// Familias olfativas mapeadas a los acordes principales reales (top 3 del perfume)
const FAMILIAS_OLFATIVAS = {
  amaderado: ["amaderado", "leñoso"],
  dulce: ["dulce", "avainillado", "caramelo", "cacao", "chocolate", "amielado", "miel"],
  floral: ["florales", "floral blanco", "rosas", "floral amarillo", "violeta", "iris", "lavanda", "nardos", "tuberosa"],
  fresco: ["fresco", "aromático", "verde", "ozónico"],
  citrico: ["cítrico", "agrios"],
  especiado: ["cálido especiado", "fresco especiado", "picante fresco", "especiado suave"],
  ambar: ["ámbar", "oud", "balsámico", "ahumado", "tabaco"],
  frutal: ["afrutados", "frutos rojos", "cereza", "mango", "melón", "tropical", "coco"],
  cuero: ["cuero"],
  acuatico: ["acuático", "marino"]
};

const NOMBRES_FAMILIAS = {
  amaderado: "Amaderado",
  dulce: "Dulce",
  floral: "Floral",
  fresco: "Fresco",
  citrico: "Cítrico",
  especiado: "Especiado",
  ambar: "Ámbar / Oud",
  frutal: "Frutal",
  cuero: "Cuero",
  acuatico: "Acuático"
};
let perfumeModalActual = null;
let listaModalActual = [];
let animandoCambioModal = false;
let fotoActivaModalIdx = 0;

const $ = (s) => document.querySelector(s);
const cop = (n) => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const frasco = `<svg viewBox="0 0 120 170" aria-hidden="true"><rect x="48" y="6" width="24" height="22" rx="3" fill="#d4af6a"/><rect x="53" y="28" width="14" height="10" fill="#a8812f"/><rect x="20" y="38" width="80" height="124" rx="12" fill="#1d1812" stroke="#d4af6a" stroke-width="2"/><rect x="32" y="84" width="56" height="34" fill="none" stroke="#d4af6a" stroke-opacity=".6"/></svg>`;

// ============ CÁLCULO DE PRECIO DE REFERENCIA Y DESCUENTO DINÁMICO ============
// Los más famosos tienen descuentos del 20% al 29%; los menos conocidos / estándar del 30% al 42%
const FAMOSOS_KEYWORDS = [
  "sauvage", "bleu", "one million", "million", "invictus", "black xs", "phantom", "le beau", "le male",
  "ultra male", "scandal", "good girl", "bad boy", "212", "eros", "dylan", "bright crystal", "khamrah",
  "yara", "asad", "fakhar", "qaed al fursan", "club de nuit", "9pm", "9am", "amber oud", "aqua dubai",
  "hawas", "double black", "baccarat", "aventus", "layton", "delina", "erba pura", "naxos", "cloud",
  "la vie est belle", "toy boy", "legend", "acqua di gio", "profondo", "maahir", "sublime", "bourbon",
  "olympea", "fame", "libre", "mon paris", "black opium", "si ", "ch ", "myslf", "boss", "polo"
];

function esFamoso(p) {
  if (!p) return false;
  const txt = (p.marca + " " + p.nombre).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return FAMOSOS_KEYWORDS.some(k => txt.includes(k));
}

function calcularPrecioRef(p, precioActual, tipo, idxTalla = 0) {
  const famoso = esFamoso(p);
  // Los más famosos varían entre 21% y 29%
  const pctFamosos = [21, 23, 24, 25, 26, 28, 29];
  // Los menos vendidos o estándar tienen descuentos del 30% en adelante (32% al 42%)
  const pctMenosFamosos = [32, 34, 35, 36, 38, 40, 42];

  const pool = famoso ? pctFamosos : pctMenosFamosos;
  const seed = Math.abs((p ? p.id : 1) * 19 + (idxTalla || 0) * 31) % pool.length;
  const targetPct = pool[seed];

  // Calcular precio tachado de referencia rounded a miles
  const pRef = Math.round((precioActual / (1 - targetPct / 100)) / 1000) * 1000;
  // Recalcular porcentaje exacto para consistencia visual perfecta con el precio tachado
  const pct = Math.round(((pRef - precioActual) / pRef) * 100);

  return { pRef, pct, famoso };
}

// ============ TARJETA DE PRODUCTO ============
function tarjeta(p, idxEnFila = 0, opciones = {}) {
  const { altaPrioridad = false, eagerCount = 6 } = opciones;
  const t = elegida[p.id] ?? 0;
  const presActual = p.pres[t];
  const tieneDecants = p.pres.length > 1;

  let selectorHTML = "";
  if (tieneDecants) {
    const btn11 = `<button class="talla talla-11 ${t === 0 ? "activo" : ""}" data-id="${p.id}" data-t="0">${p.pres[0].corto}</button>`;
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
          <span class="rotulo-pres">Frasco 1.1 Premium</span>
          <button class="talla talla-11 activo" data-id="${p.id}" data-t="0">${p.pres[0].corto}</button>
        </div>
      </div>
    `;
  }

  const subTexto = presActual.sub || presActual.n;
  const ref = calcularPrecioRef(p, presActual.precio, presActual.tipo, t);

  const loadAttr = idxEnFila < eagerCount ? 'loading="eager"' : 'loading="lazy"';
  const prioAttr = (altaPrioridad && idxEnFila < 4) ? ' fetchpriority="high"' : "";

  return `<article class="tarjeta" data-perfume="${p.id}">
    <span class="badge-oferta">Oferta -${ref.pct}%</span>
    <div class="foto" data-abrir="${p.id}" role="button" tabindex="0" title="Ver notas de ${esc(p.marca + " " + p.nombre)}">
      <img src="images/${p.slug}.webp?v=${ASSETS_VER}" alt="${esc(p.marca + " " + p.nombre)}" width="600" height="600" ${loadAttr}${prioAttr} decoding="async" onerror="this.remove()">
      ${frasco}
      <span class="foto-hint">✦ Ver notas</span>
    </div>
    <span class="marca">${esc(p.marca)}</span>
    <h3 data-abrir="${p.id}" class="tarjeta-titulo" role="button" tabindex="0" title="Ver notas y acordes">${esc(p.nombre)}</h3>
    ${selectorHTML}
    <div class="precio-bloque">
      <div class="precios-fila">
        <span class="precio-tachado">${cop(ref.pRef)}</span>
        <span class="precio">${cop(presActual.precio)}</span>
      </div>
      <span class="sub-presentacion">${esc(subTexto)}</span>
    </div>
    ${p.agotado ? '<button class="btn" disabled>Agotado</button>' : `<button class="btn" data-add="${p.id}">Agregar al carrito</button>`}
  </article>`;
}

// ============ PINTAR CARRUSELES Y BÚSQUEDA ============
function hayFiltrosActivos() {
  return filtros.genero || filtros.precioMin > 0 || filtros.precioMax > 0 || filtros.olores.size > 0;
}

function relevanciaOlfativa(p) {
  if (filtros.olores.size === 0) return 0;
  const topAcordes = (p.acordes || []).slice(0, 3).map(a => a.toLowerCase());
  let mejorPos = 99;
  for (const fam of filtros.olores) {
    const acordesFamilia = FAMILIAS_OLFATIVAS[fam] || [];
    const idx = topAcordes.findIndex(ac => acordesFamilia.includes(ac));
    if (idx !== -1 && idx < mejorPos) mejorPos = idx;
  }
  return mejorPos;
}

function productoPassaFiltros(p) {
  // Género
  if (filtros.genero) {
    if (filtros.genero === "U") {
      if (p.genero !== "U") return false;
    } else {
      if (p.genero !== filtros.genero && p.genero !== "U") return false;
    }
  }

  // Precio (Frasco 1.1)
  const precioBase = p.pres[0]?.precio || 0;
  if (filtros.precioMin > 0 && precioBase < filtros.precioMin) return false;
  if (filtros.precioMax > 0 && precioBase > filtros.precioMax) return false;

  // Familias olfativas (solo entre los 3 acordes principales visibles del perfume)
  if (filtros.olores.size > 0) {
    if (relevanciaOlfativa(p) >= 99) return false;
  }

  return true;
}

const ALIAS_NOTAS_TEXTO = {
  "vainilla": "avainillado",
  "madera": "amaderado",
  "maderas": "amaderado",
  "fruta": "afrutados",
  "frutas": "afrutados",
  "frutal": "afrutados",
  "flor": "floral",
  "flores": "floral",
  "rosa": "rosas",
  "almizcle": "almizclado",
  "almendra": "almendrado",
  "nuez": "nueces",
  "humo": "ahumado",
  "mar": "marino",
  "agua": "acuatico",
  "especia": "especiado",
  "especias": "especiado"
};

function normalizarTextoBusqueda(t) {
  return (t || "")
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function coincidenciaTextoProducto(p, qNorm) {
  const nombreCompleto = normalizarTextoBusqueda(p.marca + " " + p.nombre);
  if (nombreCompleto.includes(qNorm)) {
    return { coincide: true, tier: 0, acordePos: 0 };
  }

  if (qNorm.length >= 3 && Array.isArray(p.acordes) && p.acordes.length) {
    const qAlias = ALIAS_NOTAS_TEXTO[qNorm] || qNorm;
    const pos = p.acordes.findIndex((a) => {
      const aNorm = normalizarTextoBusqueda(a);
      return aNorm.includes(qNorm) || aNorm.includes(qAlias);
    });
    if (pos !== -1) {
      return { coincide: true, tier: 1, acordePos: pos };
    }
  }

  return { coincide: false, tier: 99, acordePos: 99 };
}

function pintarBusqueda() {
  const qNorm = normalizarTextoBusqueda(texto);
  const contBusqueda = $("#busqueda-resultados");
  const tieneTexto = qNorm.length > 0;
  const tieneFiltros = hayFiltrosActivos();

  if (tieneTexto || tieneFiltros) {
    if (contBusqueda) contBusqueda.hidden = false;

    let coincidencias = productos;
    const infoTextoPorId = new Map();

    // Filtro de texto (marca, nombre y notas/acordes)
    if (tieneTexto) {
      coincidencias = coincidencias.filter((p) => {
        const res = coincidenciaTextoProducto(p, qNorm);
        if (res.coincide) infoTextoPorId.set(p.id, res);
        return res.coincide;
      });
    }

    // Aplicar filtros
    if (tieneFiltros) {
      coincidencias = coincidencias.filter(productoPassaFiltros);
    }

    // Ordenar: 1) nombre/marca antes que nota, 2) posición del acorde buscado/filtrado, 3) precio
    coincidencias.sort((a, b) => {
      if (tieneTexto) {
        const infoA = infoTextoPorId.get(a.id);
        const infoB = infoTextoPorId.get(b.id);
        if (infoA && infoB) {
          if (infoA.tier !== infoB.tier) return infoA.tier - infoB.tier;
          if (infoA.tier === 1 && infoA.acordePos !== infoB.acordePos) {
            return infoA.acordePos - infoB.acordePos;
          }
        }
      }
      if (filtros.olores.size > 0) {
        const diffRel = relevanciaOlfativa(a) - relevanciaOlfativa(b);
        if (diffRel !== 0) return diffRel;
      }
      return (a.pres[0]?.precio || 0) - (b.pres[0]?.precio || 0);
    });

    const conteo = $("#busqueda-conteo");
    if (conteo) {
      const partes = [];
      if (tieneTexto) partes.push(`"${esc(texto)}"`);
      if (filtros.genero) {
        const nombres = { H: "Caballero", D: "Dama", U: "Unisex" };
        partes.push(nombres[filtros.genero] || filtros.genero);
      }
      if (filtros.olores.size > 0) {
        partes.push([...filtros.olores].map(f => NOMBRES_FAMILIAS[f] || f).join(", "));
      }
      if (filtros.precioMin > 0 || filtros.precioMax > 0) {
        const rango = filtros.precioMin > 0 && filtros.precioMax > 0
          ? `${cop(filtros.precioMin)} - ${cop(filtros.precioMax)}`
          : filtros.precioMin > 0 ? `desde ${cop(filtros.precioMin)}` : `hasta ${cop(filtros.precioMax)}`;
        partes.push(rango);
      }
      const desc = partes.length ? ` para ${partes.join(" · ")}` : "";

      conteo.textContent = coincidencias.length
        ? `${coincidencias.length} perfume${coincidencias.length > 1 ? "s" : ""} encontrado${coincidencias.length > 1 ? "s" : ""}${desc}:`
        : `No encontramos perfumes${desc}.`;
    }
    const grillaB = $("#grilla-busqueda");
    if (grillaB) {
      grillaB.innerHTML = coincidencias.length
        ? coincidencias.map((p, i) => tarjeta(p, i, { eagerCount: 12 })).join("")
        : '<p class="vacio">Intenta ajustando los filtros o buscando otra marca.</p>';
    }
  } else {
    if (contBusqueda) contBusqueda.hidden = true;
  }
}

function pintarCarruseles() {
  const categorias = [
    { cat: "arabe", fn: (p) => p.arabe },
    { cat: "disenador", fn: (p) => !p.arabe && !p.nicho },
    { cat: "nicho", fn: (p) => p.nicho }
  ];

  let esPrimerCarrusel = true;
  for (const g of ["H", "D"]) {
    const prodsGenero = productos.filter((p) => p.genero === g || p.genero === "U");
    for (const c of categorias) {
      const pista = document.getElementById(`carrusel-${g}-${c.cat}`);
      if (pista) {
        // Ordenar: los más económicos de primero y los más exclusivos al final
        const lista = prodsGenero.filter(c.fn).sort((a, b) => (a.pres[0]?.precio || 0) - (b.pres[0]?.precio || 0));
        const altaPrioridad = esPrimerCarrusel;
        pista.innerHTML = lista.map((p, i) => tarjeta(p, i, { altaPrioridad, eagerCount: 6 })).join("");
        esPrimerCarrusel = false;
      }
    }
  }
}

function pintar() {
  pintarBusqueda();
  pintarCarruseles();
}

// ============ SCROLL SUAVE — SINCRONIZACIÓN PERFECTA BARRA + BOTONES ============
// Flag para bloquear doble-click rápido mientras anima
const _carruselAnimando = new WeakMap();

function desplazarCarruselSuave(pista, dir) {
  if (!pista) return;
  if (_carruselAnimando.get(pista)) return;

  const tarjetaEl = pista.querySelector(".tarjeta");
  if (!tarjetaEl) return;

  const gap = parseFloat(getComputedStyle(pista).gap) || 22;
  const anchoTarjeta = tarjetaEl.offsetWidth + gap;
  const maxScroll = pista.scrollWidth - pista.clientWidth;
  if (maxScroll <= 0) return;

  const posActual = pista.scrollLeft;

  let scrollDestino;
  if (dir > 0) {
    if (posActual >= maxScroll - 8) {
      scrollDestino = 0; // Wrap al inicio
    } else {
      const idxSiguiente = Math.floor((posActual + 5) / anchoTarjeta) + 1;
      scrollDestino = Math.min(maxScroll, idxSiguiente * anchoTarjeta);
    }
  } else {
    if (posActual <= 8) {
      scrollDestino = maxScroll; // Wrap al final
    } else {
      const idxAnterior = Math.ceil((posActual - 5) / anchoTarjeta) - 1;
      scrollDestino = Math.max(0, idxAnterior * anchoTarjeta);
    }
  }

  _carruselAnimando.set(pista, true);
  if (typeof precargarVentanaPista === "function") {
    precargarVentanaPista(pista, 1100, 450, scrollDestino);
  }
  pista.scrollTo({ left: scrollDestino, behavior: "smooth" });

  const liberar = () => {
    _carruselAnimando.set(pista, false);
    pista.removeEventListener("scrollend", liberar);
  };
  pista.addEventListener("scrollend", liberar, { once: true });
  setTimeout(() => {
    _carruselAnimando.set(pista, false);
  }, 400);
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

function obtenerListaModalParaProducto(id, contenedorLista = null) {
  if (contenedorLista) {
    const ids = Array.from(contenedorLista.querySelectorAll(".tarjeta[data-perfume]"))
      .map((el) => +el.dataset.perfume);
    if (ids.includes(id)) return ids;
  }
  const p = productos[id];
  if (p) {
    const gen = p.genero === "U" ? "H" : p.genero;
    const cat = p.nicho ? "nicho" : (p.arabe ? "arabe" : "disenador");
    const pista = document.getElementById(`carrusel-${gen}-${cat}`);
    if (pista) {
      const ids = Array.from(pista.querySelectorAll(".tarjeta[data-perfume]"))
        .map((el) => +el.dataset.perfume);
      if (ids.includes(id)) return ids;
    }
  }
  return productos.map((x) => x.id);
}

function abrirModalPerfume(id, dirAnim = 0, contenedorLista = null) {
  const p = productos[id];
  if (!p) return;

  if (contenedorLista || !listaModalActual.includes(id)) {
    listaModalActual = obtenerListaModalParaProducto(id, contenedorLista);
  }
  perfumeModalActual = id;
  const t = elegida[p.id] ?? 0;
  const presModal = p.pres[t];
  const refModal = calcularPrecioRef(p, presModal.precio, presModal.tipo, t);
  const modal = $("#modal-perfume");
  const contenedor = $("#modalContenido");
  if (!modal || !contenedor) return;

  const catBadge = p.nicho ? "Alta Gama & Nicho" : (p.arabe ? "Colección Árabe" : "Diseñador Internacional");
  const generoBadge = p.genero === "H" ? "Caballero" : (p.genero === "D" ? "Dama" : "Unisex");

  const botonesTalla = p.pres.map((x, i) =>
    `<button class="modal-talla ${i === t ? "activo" : ""}" data-modal-talla="${i}">
      ${x.n}
    </button>`).join("");

  const rawFotos = (typeof GALERIA_FOTOS !== "undefined" && GALERIA_FOTOS[p.slug]) ? GALERIA_FOTOS[p.slug] : [
    `images/${p.slug}.webp`
  ];
  const fotosModal = rawFotos.map(src => {
    const base = (src.startsWith("images/") || src.startsWith("http") || src.startsWith("/")) ? src : `images/${src}`;
    return base.startsWith("http") || base.includes("?") ? base : `${base}?v=${ASSETS_VER}`;
  });
  fotoActivaModalIdx = 0;

  const animClase = dirAnim > 0 ? "deslizar-desde-der" : (dirAnim < 0 ? "deslizar-desde-izq" : "aparicion-suave");

  contenedor.innerHTML = `
    <div class="modal-rejilla ${animClase}">
      <div class="modal-col-visual">
        <div class="modal-galeria-wrap">
          <div class="modal-foto-stage">
            ${fotosModal.length > 1 ? `
              <button class="modal-foto-flecha modal-foto-flecha-prev" id="modalFotoPrev" aria-label="Foto anterior" title="Foto anterior">‹</button>
            ` : ""}
            <div class="modal-foto-caja ${fotosModal.length > 1 ? "con-galeria" : ""}" id="modalFotoCaja">
              ${fotosModal.map((src, i) => `
                <img class="modal-foto-slide ${i === 0 ? "activa" : ""}" data-slide="${i}" src="${src}" alt="${esc(p.marca + " " + p.nombre)} ${i + 1}" loading="eager" decoding="sync" onerror="this.remove()">
              `).join("")}
              ${frasco}
            </div>
            ${fotosModal.length > 1 ? `
              <button class="modal-foto-flecha modal-foto-flecha-next" id="modalFotoNext" aria-label="Siguiente foto" title="Siguiente foto">›</button>
            ` : ""}
          </div>
          ${fotosModal.length > 1 ? `
            <div class="modal-dots-bar" id="modalDotsBar" role="tablist">
              ${fotosModal.map((_, i) => `
                <span class="modal-dot ${i === 0 ? "activa" : ""}" data-idx-foto="${i}" title="Foto ${i + 1}"></span>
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
              <div class="modal-precios-linea">
                <span class="modal-badge-oferta" id="modalBadgeOferta">Oferta -${refModal.pct}%</span>
                <span class="modal-precio-tachado" id="modalPrecioTachado">${cop(refModal.pRef)}</span>
                <span class="modal-precio-valor" id="modalPrecioValor">${cop(presModal.precio)}</span>
              </div>
              <span class="modal-sub-presentacion" id="modalSubPresentacion">${presModal.sub}</span>
            </div>
            <span class="modal-fijacion-tag" id="modalFijacionTag">${presModal.tipo === "decant" ? "Decant Puro · Vidrio" : "1.1 Premium · Sellado de Fábrica"}</span>
          </div>

          <div class="modal-acciones-compra">
            <button class="btn modal-btn-carrito" id="modalBtnAdd" data-modal-add="${p.id}" ${p.agotado ? "disabled" : ""}>
              ${p.agotado ? "Agotado" : "Agregar al carrito"}
            </button>
            <a class="btn btn-claro modal-btn-wa" id="modalBtnWa" href="${generarLinkWhatsApp(`Hola, me interesa el perfume *${p.marca} ${p.nombre}* (${presModal.n} - ${cop(presModal.precio)}). ¿Me confirman disponibilidad, por favor?`)}" target="_blank" rel="noopener">
              Consultar o pedir por WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  `;

  const yaEstabaAbierto = !modal.hidden && !modal.dataset.cerrando;
  delete modal.dataset.cerrando;
  modal.hidden = false;
  if (!yaEstabaAbierto) {
    empujarHistorialOverlay("modal");
  }
  requestAnimationFrame(() => {
    modal.classList.add("abierto");
    document.body.style.overflow = "hidden";
  });
}

const HASH_MODAL = "#perfume";
const HASH_CARRITO = "#carrito";

// Limpiar hashes huérfanos de overlays si la página se recargó con uno abierto
if (window.location.hash === HASH_MODAL || window.location.hash === HASH_CARRITO) {
  try {
    history.replaceState(null, "", window.location.pathname + window.location.search);
  } catch (_) {
    window.location.hash = "";
  }
}

function empujarHistorialOverlay(tipo) {
  const targetHash = tipo === "carrito" ? HASH_CARRITO : HASH_MODAL;
  if (window.location.hash === targetHash) return;
  try {
    // Cambiar el hash nativamente garantiza que WebViews (como Instagram) registren canGoBack()
    window.location.hash = targetHash;
  } catch (_) {
    try {
      history.pushState({ lAirOverlay: tipo }, "", targetHash);
    } catch (__) {}
  }
}

function abrirCarrito() {
  const panel = $("#panel");
  if (!panel || !panel.hidden) return;
  panel.hidden = false;
  empujarHistorialOverlay("carrito");
}

function cerrarCarrito(desdeHistorial = false) {
  const panel = $("#panel");
  if (!panel || panel.hidden) return;
  panel.hidden = true;
  if (!desdeHistorial && window.location.hash === HASH_CARRITO) {
    try {
      history.back();
    } catch (_) {}
  }
}

function cambiarPerfumeModal(dir) {
  if (perfumeModalActual === null || animandoCambioModal) return;

  const lista = (listaModalActual && listaModalActual.length)
    ? listaModalActual
    : obtenerListaModalParaProducto(perfumeModalActual);
  if (lista.length <= 1) return;

  const idxActual = lista.indexOf(perfumeModalActual);
  if (idxActual === -1) return;

  animandoCambioModal = true;
  const siguienteIdx = (idxActual + dir + lista.length) % lista.length;
  abrirModalPerfume(lista[siguienteIdx], dir);

  setTimeout(() => {
    animandoCambioModal = false;
  }, 420);
}

function cerrarModalPerfume(desdeHistorial = false) {
  const modal = $("#modal-perfume");
  if (!modal) return;
  const estabaAbierto = !modal.hidden && !modal.dataset.cerrando;
  modal.dataset.cerrando = "1";
  modal.classList.remove("abierto");
  document.body.style.overflow = "";
  setTimeout(() => {
    if (!modal.classList.contains("abierto")) {
      modal.hidden = true;
      delete modal.dataset.cerrando;
      perfumeModalActual = null;
      listaModalActual = [];
    }
  }, 300);

  if (estabaAbierto && !desdeHistorial && window.location.hash === HASH_MODAL) {
    try {
      history.back();
    } catch (_) {}
  }
}


function cambiarFotoModal(idx) {
  const slides = document.querySelectorAll("#modalFotoCaja .modal-foto-slide");
  if (!slides || slides.length <= 1) return;
  const total = slides.length;
  fotoActivaModalIdx = (idx + total) % total;

  slides.forEach((s, i) => {
    s.classList.toggle("activa", i === fotoActivaModalIdx);
  });
  document.querySelectorAll(".modal-dot").forEach((d, i) => {
    d.classList.toggle("activa", i === fotoActivaModalIdx);
  });
}

// ============ MANEJADOR GLOBAL DE CLICS ============
document.addEventListener("click", (e) => {
  // 1. Abrir modal al hacer clic en foto o título de tarjeta
  const abrir = e.target.closest("[data-abrir]");
  if (abrir) {
    const id = +abrir.dataset.abrir;
    const contenedorLista = abrir.closest(".carrusel-pista, #grilla-busqueda");
    abrirModalPerfume(id, 0, contenedorLista);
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
        b.classList.toggle("activo", i === idxTalla);
      });
      const p = productos[id];
      if (p && p.pres[idxTalla]) {
        const presActual = p.pres[idxTalla];
        const ref = calcularPrecioRef(p, presActual.precio, presActual.tipo, idxTalla);
        const badgeEl = cardEl.querySelector(".badge-oferta");
        if (badgeEl) badgeEl.textContent = `Oferta -${ref.pct}%`;
        const tachadoEl = cardEl.querySelector(".precio-tachado");
        if (tachadoEl) tachadoEl.textContent = cop(ref.pRef);
        const precioEl = cardEl.querySelector(".precio");
        if (precioEl) precioEl.textContent = cop(presActual.precio);
        const subEl = cardEl.querySelector(".sub-presentacion");
        if (subEl) subEl.textContent = presActual.sub || presActual.n;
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

    const p = productos[perfumeModalActual];
    const presActual = p.pres[idxTalla];
    const ref = calcularPrecioRef(p, presActual.precio, presActual.tipo, idxTalla);

    // Actualizar precios y etiquetas en modal
    const badgeModal = $("#modalBadgeOferta");
    if (badgeModal) badgeModal.textContent = `Oferta -${ref.pct}%`;
    const tachadoModal = $("#modalPrecioTachado");
    if (tachadoModal) tachadoModal.textContent = cop(ref.pRef);
    const precioEl = $("#modalPrecioValor");
    if (precioEl) {
      precioEl.textContent = cop(presActual.precio);
      precioEl.classList.remove("pulso-precio");
      void precioEl.offsetWidth; // Forzar reflow
      precioEl.classList.add("pulso-precio");
    }
    const subEl = $("#modalSubPresentacion");
    if (subEl) subEl.textContent = presActual.sub;
    const tagEl = $("#modalFijacionTag");
    if (tagEl) tagEl.textContent = presActual.tipo === "decant" ? "Decant Puro · Vidrio" : "1.1 Premium · Sellado de Fábrica";
    const waEl = $("#modalBtnWa");
    if (waEl) {
      waEl.href = generarLinkWhatsApp(
        `Hola, me interesa el perfume *${p.marca} ${p.nombre}* (${presActual.n} - ${cop(presActual.precio)}). ¿Me confirman disponibilidad, por favor?`
      );
    }

    // Reflejar en tarjeta de fondo (Optimizado: solo la tarjeta activa)
    const cardEl = document.querySelector(`.tarjeta[data-perfume="${perfumeModalActual}"]`);
    if (cardEl) {
      cardEl.querySelectorAll(".talla").forEach((b, i) => {
        b.classList.toggle("activo", i === idxTalla);
      });
      const badgeEl = cardEl.querySelector(".badge-oferta");
      if (badgeEl) badgeEl.textContent = `Oferta -${ref.pct}%`;
      const tachadoEl = cardEl.querySelector(".precio-tachado");
      if (tachadoEl) tachadoEl.textContent = cop(ref.pRef);
      const cardPrecioEl = cardEl.querySelector(".precio");
      if (cardPrecioEl) cardPrecioEl.textContent = cop(presActual.precio);
      const cardSubEl = cardEl.querySelector(".sub-presentacion");
      if (cardSubEl) cardSubEl.textContent = presActual.sub || presActual.n;
    }
    return;
  }

  // 4. Agregar al carrito desde tarjeta principal
  const a = e.target.closest("[data-add]");
  if (a) {
    const p = productos[+a.dataset.add], x = p.pres[elegida[p.id] ?? 0];
    carrito.push({ id: p.id, nombre: p.marca + " " + p.nombre, pres: x.n, tipo: x.tipo, precio: x.precio });
    pintarCarrito();
    abrirCarrito();
    return;
  }

  // 5. Agregar al carrito desde el modal
  const ma = e.target.closest("[data-modal-add]");
  if (ma && perfumeModalActual !== null) {
    const p = productos[perfumeModalActual], x = p.pres[elegida[p.id] ?? 0];
    carrito.push({ id: p.id, nombre: p.marca + " " + p.nombre, pres: x.n, tipo: x.tipo, precio: x.precio });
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

    abrirCarrito();
    return;
  }

  // 5.5 Galería de fotos en modal: cambio por puntos, flechas o clic en imagen
  const dotF = e.target.closest("[data-idx-foto]");
  if (dotF) {
    cambiarFotoModal(+dotF.dataset.idxFoto);
    return;
  }
  if (e.target.closest("#modalFotoPrev")) {
    cambiarFotoModal(fotoActivaModalIdx - 1);
    return;
  }
  if (e.target.closest("#modalFotoNext") || e.target.closest(".modal-foto-slide")) {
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
  const panel = $("#panel");
  if (e.key === "Escape" && panel && !panel.hidden) {
    cerrarCarrito();
    return;
  }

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

// Botón "Atrás" del celular / WebView de Instagram / navegador: cierra carrito o modal antes de salir
function manejarCambioHistorial() {
  const h = window.location.hash;
  const panel = $("#panel");
  if (panel && !panel.hidden && h !== HASH_CARRITO) {
    cerrarCarrito(true);
  }

  const modal = $("#modal-perfume");
  if (modal && !modal.hidden && !modal.dataset.cerrando && h !== HASH_MODAL && h !== HASH_CARRITO) {
    cerrarModalPerfume(true);
  }
}
window.addEventListener("popstate", manejarCambioHistorial);
window.addEventListener("hashchange", manejarCambioHistorial);

// Búsqueda (Debounce para evitar tirones al escribir)
let searchDebounceTimer = null;
$("#buscar").addEventListener("input", (e) => {
  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(() => {
    texto = e.target.value;
    pintarBusqueda();
  }, 120);
});

// ============ FILTROS DE BÚSQUEDA ============
function actualizarBotonLimpiar() {
  const btn = $("#filtroLimpiar");
  if (btn) btn.hidden = !hayFiltrosActivos();
}

// Filtro de género
const filtroGeneroEl = $("#filtroGenero");
if (filtroGeneroEl) {
  filtroGeneroEl.addEventListener("change", () => {
    filtros.genero = filtroGeneroEl.value;
    actualizarBotonLimpiar();
    pintarBusqueda();
  });
}

// Filtro de precio
const filtroPrecioMinEl = $("#filtroPrecioMin");
const filtroPrecioMaxEl = $("#filtroPrecioMax");
let precioDebounce = null;
function actualizarFiltroPrecio() {
  clearTimeout(precioDebounce);
  precioDebounce = setTimeout(() => {
    filtros.precioMin = parseInt(filtroPrecioMinEl?.value) || 0;
    filtros.precioMax = parseInt(filtroPrecioMaxEl?.value) || 0;
    actualizarBotonLimpiar();
    pintarBusqueda();
  }, 300);
}
if (filtroPrecioMinEl) filtroPrecioMinEl.addEventListener("input", actualizarFiltroPrecio);
if (filtroPrecioMaxEl) filtroPrecioMaxEl.addEventListener("input", actualizarFiltroPrecio);

// Filtro de familias olfativas (toggle)
const filtroOloresEl = $("#filtroOlores");
if (filtroOloresEl) {
  filtroOloresEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".filtro-olor");
    if (!btn) return;
    const fam = btn.dataset.familia;
    if (filtros.olores.has(fam)) {
      filtros.olores.delete(fam);
      btn.classList.remove("activo");
    } else {
      filtros.olores.add(fam);
      btn.classList.add("activo");
    }
    actualizarBotonLimpiar();
    pintarBusqueda();
  });
}

// Limpiar todos los filtros
const filtroLimpiarEl = $("#filtroLimpiar");
if (filtroLimpiarEl) {
  filtroLimpiarEl.addEventListener("click", () => {
    filtros.genero = "";
    filtros.precioMin = 0;
    filtros.precioMax = 0;
    filtros.olores.clear();
    if (filtroGeneroEl) filtroGeneroEl.value = "";
    if (filtroPrecioMinEl) filtroPrecioMinEl.value = "";
    if (filtroPrecioMaxEl) filtroPrecioMaxEl.value = "";
    document.querySelectorAll(".filtro-olor.activo").forEach(b => b.classList.remove("activo"));
    actualizarBotonLimpiar();
    pintarBusqueda();
  });
}

// ============ LÓGICA COMERCIAL: CÁLCULO DE TOTALES ============
function calcularPromociones() {
  const n = carrito.length;
  if (!n) {
    return {
      subtotal: 0,
      descuentoCombo: 0,
      motivoCombo: "",
      totalDescuento: 0,
      totalFinal: 0,
      frascos: 0,
      decants: 0
    };
  }

  const subtotal = carrito.reduce((s, it) => s + it.precio, 0);
  const frascos = carrito.filter(it => it.tipo === "frasco" || (it.pres && it.pres.includes("1.1"))).length;
  const decants = carrito.filter(it => it.tipo === "decant" || (it.pres && it.pres.includes("Decant"))).length;

  return {
    subtotal,
    descuentoCombo: 0,
    motivoCombo: "",
    totalDescuento: 0,
    totalFinal: subtotal,
    frascos,
    decants
  };
}

// ============ UBICACIÓN Y CÁLCULO DE ENVÍO (ORIENTE ANTIOQUEÑO vs NACIONAL) ============
const envioEstado = {
  departamento: "",
  ciudad: "",
  direccion: ""
};

function normalizarUbicacion(txt) {
  return (txt || "")
    .toString()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const ALIAS_ORIENTE = {
  "carmen de viboral": "El Carmen de Viboral",
  "el carmen": "El Carmen de Viboral",
  "retiro": "El Retiro",
  "penol": "El Peñol",
  "santuario": "El Santuario",
  "san vicente": "San Vicente Ferrer",
  "la ceja del tambo": "La Ceja"
};

function obtenerCatalogoUbicaciones() {
  if (typeof COLOMBIA_UBICACIONES === "undefined") return [];
  const lista = [];
  Object.entries(COLOMBIA_UBICACIONES).forEach(([departamento, municipios]) => {
    municipios.forEach((municipio) => {
      lista.push({
        municipio,
        departamento,
        normMuni: normalizarUbicacion(municipio),
        normDepto: normalizarUbicacion(departamento),
        oriente: esOrienteAntioqueno(departamento, municipio)
      });
    });
  });
  return lista;
}

function esOrienteAntioqueno(departamento, ciudad) {
  const normDepto = normalizarUbicacion(departamento);
  if (normDepto && normDepto !== "antioquia") return false;
  const normCiudad = normalizarUbicacion(ciudad);
  if (!normCiudad) return false;
  if (typeof ORIENTE_ANTIOQUENO_MUNICIPIOS === "undefined") return false;

  const aliasResuelto = ALIAS_ORIENTE[normCiudad] ? normalizarUbicacion(ALIAS_ORIENTE[normCiudad]) : normCiudad;
  return ORIENTE_ANTIOQUENO_MUNICIPIOS.some((m) => normalizarUbicacion(m) === aliasResuelto);
}

function calcularEnvio() {
  return {
    definido: Boolean(envioEstado.departamento.trim() && envioEstado.ciudad.trim()),
    esLocal: false,
    costo: 0,
    etiqueta: "Envío",
    textoValor: "Se coordina por chat",
    notaTotal: ""
  };
}

function actualizarZonaBadge() {
  const badge = $("#envioZonaBadge");
  if (badge) badge.hidden = true;
}

function inicializarSelectorEnvio() {
  const selDepto = $("#envioDepartamento");
  const inpCiudad = $("#envioCiudad");
  const listaEl = $("#envioCiudadLista");
  const inpDir = $("#envioDireccion");
  const errorEl = $("#envioError");
  if (!selDepto || !inpCiudad || !listaEl || !inpDir) return;

  if (typeof COLOMBIA_UBICACIONES !== "undefined") {
    const deptos = Object.keys(COLOMBIA_UBICACIONES).sort((a, b) => a.localeCompare(b, "es"));
    deptos.forEach((d) => {
      const opt = document.createElement("option");
      opt.value = d;
      opt.textContent = d;
      selDepto.appendChild(opt);
    });
  }

  const catalogoUbicaciones = obtenerCatalogoUbicaciones();
  let indiceActivo = -1;
  let sugerenciasActuales = [];

  const limpiarError = () => {
    if (errorEl) errorEl.hidden = true;
    selDepto.classList.remove("envio-campo-error");
    inpCiudad.classList.remove("envio-campo-error");
    inpDir.classList.remove("envio-campo-error");
  };

  const cerrarLista = () => {
    listaEl.hidden = true;
    inpCiudad.setAttribute("aria-expanded", "false");
    indiceActivo = -1;
  };

  const aplicarUbicacion = (departamento, municipio) => {
    envioEstado.departamento = departamento;
    envioEstado.ciudad = municipio;
    selDepto.value = departamento;
    inpCiudad.value = municipio;
    cerrarLista();
    limpiarError();
    actualizarZonaBadge();
    pintarCarrito();
  };

  const buscarSugerencias = (queryRaw) => {
    const q = normalizarUbicacion(queryRaw);
    const deptoSel = selDepto.value;
    const normDeptoSel = normalizarUbicacion(deptoSel);

    let pool = normDeptoSel
      ? catalogoUbicaciones.filter((u) => u.normDepto === normDeptoSel)
      : catalogoUbicaciones;

    if (!q) {
      return pool.slice(0, 12);
    }

    const qAlias = ALIAS_ORIENTE[q] ? normalizarUbicacion(ALIAS_ORIENTE[q]) : q;
    const exactas = [];
    const prefijo = [];
    const contiene = [];

    pool.forEach((item) => {
      const m = item.normMuni;
      const combo = `${m} ${item.normDepto}`;
      if (m === q || m === qAlias) {
        exactas.push(item);
      } else if (m.startsWith(q) || m.startsWith(qAlias)) {
        prefijo.push(item);
      } else if (m.includes(q) || combo.includes(q)) {
        contiene.push(item);
      }
    });

    const resultados = [...exactas, ...prefijo, ...contiene].slice(0, 10);
    const yaExisteExacta = resultados.some((r) => r.normMuni === q && (!normDeptoSel || r.normDepto === normDeptoSel));
    if (!yaExisteExacta && queryRaw.trim().length >= 2 && deptoSel) {
      resultados.push({
        municipio: queryRaw.trim(),
        departamento: deptoSel,
        oriente: esOrienteAntioqueno(deptoSel, queryRaw.trim()),
        personalizada: true
      });
    }
    return resultados;
  };

  const renderLista = () => {
    sugerenciasActuales = buscarSugerencias(inpCiudad.value);
    indiceActivo = -1;

    if (!sugerenciasActuales.length) {
      listaEl.innerHTML = `<div class="envio-opcion"><div><span class="envio-opcion-nombre">Selecciona primero el departamento para usar un municipio personalizado</span></div></div>`;
      listaEl.hidden = false;
      inpCiudad.setAttribute("aria-expanded", "true");
      return;
    }

    listaEl.innerHTML = sugerenciasActuales.map((item, idx) => `
      <button type="button" class="envio-opcion" data-idx="${idx}" role="option">
        <div>
          <span class="envio-opcion-nombre">${item.personalizada ? `Usar "<strong>${esc(item.municipio)}</strong>"` : `<strong>${esc(item.municipio)}</strong>`}</span>
          <span class="envio-opcion-depto">${esc(item.departamento)}</span>
        </div>
      </button>
    `).join("");

    listaEl.hidden = false;
    inpCiudad.setAttribute("aria-expanded", "true");
  };

  selDepto.addEventListener("change", () => {
    envioEstado.departamento = selDepto.value;
    limpiarError();
    if (selDepto.value === "Bogotá D.C.") {
      aplicarUbicacion("Bogotá D.C.", "Bogotá D.C.");
      return;
    }
    if (inpCiudad.value.trim()) {
      envioEstado.ciudad = inpCiudad.value.trim();
    }
    actualizarZonaBadge();
    pintarCarrito();
    if (document.activeElement === selDepto && selDepto.value) {
      inpCiudad.focus();
      renderLista();
    }
  });

  inpCiudad.addEventListener("focus", () => {
    if (selDepto.value || inpCiudad.value.trim().length >= 1) {
      renderLista();
    }
  });

  inpCiudad.addEventListener("input", () => {
    limpiarError();
    const val = inpCiudad.value.trim();
    envioEstado.ciudad = val;

    // Si hay una coincidencia exacta única dentro del departamento (o en todo el país), actualizar cálculo al instante
    const normVal = normalizarUbicacion(val);
    const normResuelto = ALIAS_ORIENTE[normVal] ? normalizarUbicacion(ALIAS_ORIENTE[normVal]) : normVal;
    const normDepto = normalizarUbicacion(selDepto.value);
    const coincidenciasExactas = catalogoUbicaciones.filter((u) =>
      u.normMuni === normResuelto && (!normDepto || u.normDepto === normDepto)
    );
    if (coincidenciasExactas.length === 1) {
      envioEstado.departamento = coincidenciasExactas[0].departamento;
      envioEstado.ciudad = coincidenciasExactas[0].municipio;
      selDepto.value = coincidenciasExactas[0].departamento;
    }

    renderLista();
    actualizarZonaBadge();
    pintarCarrito();
  });

  inpCiudad.addEventListener("keydown", (e) => {
    if (listaEl.hidden || !sugerenciasActuales.length) return;
    const opciones = listaEl.querySelectorAll(".envio-opcion[data-idx]");
    if (!opciones.length) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      indiceActivo = (indiceActivo + 1) % opciones.length;
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      indiceActivo = (indiceActivo - 1 + opciones.length) % opciones.length;
    } else if (e.key === "Enter" && indiceActivo >= 0) {
      e.preventDefault();
      const sel = sugerenciasActuales[indiceActivo];
      if (sel) aplicarUbicacion(sel.departamento, sel.municipio);
      return;
    } else if (e.key === "Escape") {
      cerrarLista();
      return;
    } else {
      return;
    }

    opciones.forEach((el, i) => el.classList.toggle("activa", i === indiceActivo));
  });

  listaEl.addEventListener("mousedown", (e) => {
    const btn = e.target.closest(".envio-opcion[data-idx]");
    if (!btn) return;
    e.preventDefault();
    const sel = sugerenciasActuales[+btn.dataset.idx];
    if (sel) aplicarUbicacion(sel.departamento, sel.municipio);
  });

  inpDir.addEventListener("input", () => {
    limpiarError();
    envioEstado.direccion = inpDir.value;
    pintarCarrito();
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".envio-autocomplete-wrap")) {
      cerrarLista();
    }
  });
}

// ============ RENDERIZADO DEL CARRITO ============
function pintarCarrito() {
  const n = carrito.length;
  const contador = $("#contador");
  if (contador) contador.textContent = n;

  const promo = calcularPromociones();
  const envio = calcularEnvio();

  // 1. Lista de items
  const itemsEl = $("#items");
  if (itemsEl) {
    itemsEl.innerHTML = n ? carrito.map((it, i) => `<li>
      <div class="cart-item-info">
        <span class="cart-item-nombre">${esc(it.nombre)}</span>
        <span class="cart-item-pres">${esc(it.pres)}</span>
        <strong class="cart-item-precio">${cop(it.precio)}</strong>
      </div>
      <button class="cart-item-quitar" data-quitar="${i}" title="Eliminar del carrito" aria-label="Quitar">✕</button>
    </li>`).join("") : `<li class="carrito-vacio">
      <span>Tu carrito está vacío.</span>
    </li>`;
  }

  // Mostrar formulario de envío solo cuando hay productos
  const datosEnvioBox = $("#datosEnvioBox");
  if (datosEnvioBox) datosEnvioBox.hidden = n === 0;

  // 2. Desglose de totales
  const subtotalEl = $("#subtotalMonto");
  if (subtotalEl) subtotalEl.textContent = cop(promo.subtotal);

  // Envío (se coordina por WhatsApp)
  const envioLabel = $("#envioLabel");
  const envioMonto = $("#envioMonto");
  if (envioLabel && envioMonto) {
    envioLabel.textContent = "Envío";
    envioMonto.textContent = n === 0 ? "Por calcular" : "Se coordina por chat";
    envioMonto.className = n > 0 ? "envio-contraentrega-txt" : "";
  }

  // Total productos (sin sumar envío)
  const totalEl = $("#total");
  if (totalEl) totalEl.textContent = cop(n > 0 ? promo.totalFinal : 0);

  // Nota mayorista
  const notaEl = $("#nota");
  if (notaEl) {
    notaEl.textContent = (promo.frascos >= 4 || n >= 5)
      ? "✦ ¿Compras al por mayor para negocio? Escríbenos por WhatsApp y te damos lista especial de distribuidor."
      : "";
  }

  // Botón de WhatsApp con datos de entrega incluidos
  const btnPedir = $("#pedir");
  if (btnPedir) {
    if (n > 0) {
      const ciudadTexto = envioEstado.ciudad.trim() || "(Por definir)";
      const deptoTexto = envioEstado.departamento.trim() || "(Por definir)";
      const dirTexto = envioEstado.direccion.trim() || "(Por definir)";

      let msg = "Hola, quisiera confirmar el siguiente pedido en L-air:\n\n";
      msg += "*Productos:*\n";
      msg += carrito.map((it, idx) => `${idx + 1}. ${it.nombre} (${it.pres}) - ${cop(it.precio)}`).join("\n");
      msg += `\n\n------------\n`;
      msg += `*TOTAL PRODUCTOS: ${cop(promo.subtotal)}*\n`;
      msg += `Envío: Por coordinar según destino\n`;
      msg += `------------\n\n`;
      msg += `*Datos de entrega:*\n`;
      msg += `- Departamento: ${deptoTexto}\n`;
      msg += `- Ciudad / Municipio: ${ciudadTexto}\n`;
      msg += `- Dirección: ${dirTexto}\n`;
      msg += `- Nombre completo:\n`;
      msg += `- Teléfono:\n\n`;
      msg += `¿Me confirman disponibilidad, valor del envío y datos para pago?`;

      btnPedir.href = generarLinkWhatsApp(msg);
      btnPedir.hidden = false;
    } else {
      btnPedir.href = "#";
      btnPedir.hidden = true;
    }
  }
}

$("#abrirCarrito").addEventListener("click", () => abrirCarrito());
$("#cerrarCarrito").addEventListener("click", () => cerrarCarrito());
$("#pedir")?.addEventListener("click", (e) => {
  if (!carrito.length) return;
  const selDepto = $("#envioDepartamento");
  const inpCiudad = $("#envioCiudad");
  const inpDir = $("#envioDireccion");
  const errorEl = $("#envioError");

  const faltaDepto = !envioEstado.departamento.trim();
  const faltaCiudad = !envioEstado.ciudad.trim();
  const faltaDir = !envioEstado.direccion.trim();

  if (faltaDepto || faltaCiudad || faltaDir) {
    e.preventDefault();
    if (selDepto) selDepto.classList.toggle("envio-campo-error", faltaDepto);
    if (inpCiudad) inpCiudad.classList.toggle("envio-campo-error", faltaCiudad);
    if (inpDir) inpDir.classList.toggle("envio-campo-error", faltaDir);
    if (errorEl) {
      errorEl.textContent = "Completa tu departamento, municipio/ciudad y dirección de envío.";
      errorEl.hidden = false;
    }
    $("#datosEnvioBox")?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (faltaDepto && selDepto) selDepto.focus();
    else if (faltaCiudad && inpCiudad) inpCiudad.focus();
    else if (faltaDir && inpDir) inpDir.focus();
  }
});
$("#items").addEventListener("click", (e) => {
  const q = e.target.closest("[data-quitar]");
  if (q) {
    carrito.splice(+q.dataset.quitar, 1);
    pintarCarrito();
  }
});
$("#formClub").addEventListener("submit", (e) => {
  e.preventDefault();
  $("#msgClub").textContent = "Listo, te avisaremos de las novedades y lanzamientos exclusivos.";
  e.target.reset();
});

// Swipe táctil en galería de fotos del modal
let touchModalX = 0, touchModalY = 0;
document.addEventListener("touchstart", (e) => {
  const caja = e.target.closest("#modalFotoCaja");
  if (caja && e.touches && e.touches.length) {
    touchModalX = e.touches[0].clientX;
    touchModalY = e.touches[0].clientY;
  }
}, { passive: true });

document.addEventListener("touchend", (e) => {
  const caja = e.target.closest("#modalFotoCaja");
  if (caja && e.changedTouches && e.changedTouches.length) {
    const dx = e.changedTouches[0].clientX - touchModalX;
    const dy = e.changedTouches[0].clientY - touchModalY;
    if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) cambiarFotoModal(fotoActivaModalIdx + 1);
      else cambiarFotoModal(fotoActivaModalIdx - 1);
    }
  }
}, { passive: true });

// Precarga inteligente por visibilidad (vertical + horizontal) y warmup suave post-carga
function promoverImagen(img) {
  if (!img || img.dataset.promovida) return;
  img.dataset.promovida = "1";
  if (img.loading === "lazy") img.loading = "eager";
  if (img.complete && img.naturalWidth > 0) {
    if (typeof img.decode === "function") img.decode().catch(() => {});
  } else {
    img.addEventListener("load", () => {
      if (typeof img.decode === "function") img.decode().catch(() => {});
    }, { once: true });
  }
}

function precargarVentanaPista(pista, margenAdelante = 1100, margenAtras = 350, scrollRef = null) {
  if (!pista) return;
  const tarjetas = pista.querySelectorAll(".tarjeta");
  if (!tarjetas.length) return;

  const anchoVis = pista.clientWidth;
  if (!anchoVis) {
    for (let i = 0; i < Math.min(10, tarjetas.length); i++) {
      promoverImagen(tarjetas[i].querySelector(".foto img"));
    }
    return;
  }

  const baseScroll = scrollRef === null ? pista.scrollLeft : scrollRef;
  const minX = Math.max(0, baseScroll - margenAtras);
  const maxX = baseScroll + anchoVis + margenAdelante;
  for (let i = 0; i < tarjetas.length; i++) {
    const card = tarjetas[i];
    const left = card.offsetLeft;
    if (left + card.offsetWidth < minX) continue;
    if (left > maxX) break;
    promoverImagen(card.querySelector(".foto img"));
  }
}

function activarPrecargaCarruseles() {
  const pistas = Array.from(document.querySelectorAll(".carrusel-pista"));
  if (!pistas.length) return;

  const soportaIO = "IntersectionObserver" in window;

  // 1. Observador vertical: al acercarse un carrusel (900px antes), precarga su ventana inicial
  if (soportaIO) {
    const obsVertical = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        precargarVentanaPista(entry.target, 1100, 350);
        obsVertical.unobserve(entry.target);
      });
    }, { root: null, rootMargin: "900px 0px", threshold: 0.01 });

    pistas.forEach((pista) => obsVertical.observe(pista));
  }

  // 2. Observador horizontal + lookahead en scroll por cada carrusel
  pistas.forEach((pista) => {
    if (soportaIO) {
      const obsHorizontal = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          promoverImagen(entry.target.querySelector(".foto img"));
          obsHorizontal.unobserve(entry.target);
        });
      }, { root: pista, rootMargin: "0px 900px 0px 400px", threshold: 0.01 });

      pista.querySelectorAll(".tarjeta").forEach((card) => {
        const img = card.querySelector(".foto img");
        if (img && img.loading === "lazy") obsHorizontal.observe(card);
      });
    }

    let rafScroll = 0;
    const programarVentana = () => {
      if (rafScroll) return;
      rafScroll = requestAnimationFrame(() => {
        rafScroll = 0;
        precargarVentanaPista(pista, 1200, 400);
      });
    };
    pista.addEventListener("touchstart", programarVentana, { passive: true });
    pista.addEventListener("scroll", programarVentana, { passive: true });
    pista.addEventListener("mouseenter", programarVentana, { once: true, passive: true });
  });

  // 3. Warmup suave post-carga en round-robin (sin competir con la carga inicial ni gastar en Save-Data)
  const iniciarWarmup = () => {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn && (conn.saveData || conn.effectiveType === "slow-2g" || conn.effectiveType === "2g")) {
      return;
    }

    const colas = pistas.map((pista) =>
      Array.from(pista.querySelectorAll('img[loading="lazy"]')).slice(0, 12)
    );
    const ordenados = [];
    const maxLen = Math.max(0, ...colas.map((c) => c.length));
    for (let k = 0; k < maxLen; k++) {
      for (const cola of colas) {
        if (cola[k]) ordenados.push(cola[k]);
      }
    }

    let idx = 0;
    const paso = () => {
      let hechos = 0;
      while (idx < ordenados.length && hechos < 4) {
        const img = ordenados[idx++];
        if (!img.dataset.promovida) {
          promoverImagen(img);
          hechos++;
        }
      }
      if (idx < ordenados.length) {
        const programar = () => setTimeout(paso, 260);
        if ("requestIdleCallback" in window) {
          requestIdleCallback(programar, { timeout: 600 });
        } else {
          programar();
        }
      }
    };
    setTimeout(paso, 300);
  };

  if (document.readyState === "complete") {
    iniciarWarmup();
  } else {
    window.addEventListener("load", iniciarWarmup, { once: true });
  }
}

pintar();
activarPrecargaCarruseles();
inicializarSelectorEnvio();
pintarCarrito();
inicializarLinksWhatsApp();

// ============ MOBILE SWIPE INDICATORS ============
(function activarSwipeMobile() {
  document.querySelectorAll(".carrusel-wrap").forEach((wrap) => {
    const pista = wrap.querySelector(".carrusel-pista");
    if (!pista) return;

    // --- Scroll dots ---
    const dotsWrap = document.createElement("div");
    dotsWrap.className = "scroll-dots";
    wrap.after(dotsWrap);

    // --- Mensaje persistente para indicar que se puede deslizar ---
    const hint = document.createElement("div");
    hint.className = "swipe-hint";
    hint.innerHTML =
      '<svg class="flecha-izq" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>' +
      '<span>Desliza para ver más perfumes</span>' +
      '<svg class="flecha-der" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg>';
    dotsWrap.after(hint);

    const crearDots = () => {
      const tarjetas = pista.querySelectorAll(".tarjeta");
      const total = tarjetas.length;
      const numDots = Math.min(total, 7);
      dotsWrap.innerHTML = "";
      for (let i = 0; i < numDots; i++) {
        const dot = document.createElement("span");
        dot.className = "scroll-dot" + (i === 0 ? " activo" : "");
        dotsWrap.appendChild(dot);
      }
      return numDots;
    };

    let numDots = crearDots();

    const actualizarEstado = () => {
      const hayDesborde = pista.scrollWidth > pista.clientWidth + 4;
      dotsWrap.classList.toggle("sin-desborde", !hayDesborde);
      hint.classList.toggle("sin-desborde", !hayDesborde);
      if (!numDots || !hayDesborde) return;

      const maxScroll = pista.scrollWidth - pista.clientWidth;
      const progreso = maxScroll > 0 ? pista.scrollLeft / maxScroll : 0;
      const idxActivo = Math.round(progreso * (numDots - 1));
      dotsWrap.querySelectorAll(".scroll-dot").forEach((d, i) => {
        d.classList.toggle("activo", i === idxActivo);
      });
    };

    requestAnimationFrame(actualizarEstado);

    let rafDots = 0;
    pista.addEventListener("scroll", () => {
      if (rafDots) return;
      rafDots = requestAnimationFrame(() => {
        rafDots = 0;
        actualizarEstado();
      });
    }, { passive: true });

    window.addEventListener("resize", actualizarEstado, { passive: true });

    const obs = new MutationObserver(() => {
      numDots = crearDots();
      requestAnimationFrame(actualizarEstado);
    });
    obs.observe(pista, { childList: true });
  });
})();
