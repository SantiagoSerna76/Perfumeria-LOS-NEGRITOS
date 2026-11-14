// ============ CONFIGURACIÓN ============
const WHATSAPP = "570000000000"; // <-- tu número con indicativo (57 + celular)
const MARCAS_NICHO = ["Creed", "Xerjoff", "Parfums de Marly", "Maison Francis Kurkdjian"];

// Recargo por unidad según cuántos productos hay en el carrito
function recargo(unidades) {
  if (unidades > 10) return 25000;
  if (unidades > 5) return 30000;
  return 40000;
}

// ============ DATOS ============
const productos = CATALOGO.map(([marca, nombre, genero, p11, s], i) => {
  const pres = [{ n: "Frasco 100 ml", base: p11 }];
  if (s !== null) ["30 ml", "50 ml", "100 ml"].forEach((t, k) => pres.push({ n: "Single " + t, base: SINGLES[s][k] }));
  nombre = nombre.replace(/\s*\([^)]*\)/g, "").trim();
  const slug = (marca + "-" + nombre).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return { id: i, marca, nombre, genero, slug, pres, arabe: MARCAS_ARABES.includes(marca), nicho: MARCAS_NICHO.includes(marca) };
});

const categoria = { H: "todos", D: "todos" };
let texto = "";
let carrito = []; // { nombre, pres, base }
const elegida = {};

const $ = (s) => document.querySelector(s);
const cop = (n) => new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);
const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const frasco = `<svg viewBox="0 0 120 170" aria-hidden="true"><rect x="48" y="6" width="24" height="22" rx="3" fill="#d4af6a"/><rect x="53" y="28" width="14" height="10" fill="#a8812f"/><rect x="20" y="38" width="80" height="124" rx="12" fill="#1d1812" stroke="#d4af6a" stroke-width="2"/><rect x="32" y="84" width="56" height="34" fill="none" stroke="#d4af6a" stroke-opacity=".6"/></svg>`;

function cumple(p, cat) {
  if (cat === "arabe") return p.arabe;
  if (cat === "nicho") return p.nicho;
  if (cat === "disenador") return !p.arabe && !p.nicho;
  if (cat === "single") return p.pres.length > 1;
  return true;
}

// ============ CATÁLOGO ============
function tarjeta(p) {
  const t = elegida[p.id] ?? 0;
  const botones = p.pres.length > 1 ? p.pres.map((x, i) =>
    `<button class="talla ${i === t ? "activo" : ""}" data-id="${p.id}" data-t="${i}">${x.n.replace("Single ", "").replace("Frasco ", "")}</button>`).join("") : "";
  return `<article class="tarjeta">
    <div class="foto"><img src="images/${p.slug}.webp" alt="${esc(p.marca + " " + p.nombre)}" loading="lazy" onerror="this.remove()">${frasco}</div>
    <span class="marca">${esc(p.marca)}</span><h3>${esc(p.nombre)}</h3>
    <div class="tallas" role="group" aria-label="Presentación">${botones}</div>
    <span class="precio">${cop(p.pres[t].base + recargo(1))}</span>
    <button class="btn" data-add="${p.id}">Agregar al carrito</button></article>`;
}

function pintar() {
  const q = texto.toLowerCase();
  for (const g of ["H", "D"]) {
    const lista = productos.filter((p) => (p.genero === g || p.genero === "U") && cumple(p, categoria[g]) && (p.marca + " " + p.nombre).toLowerCase().includes(q));
    $("#grilla-" + g).innerHTML = lista.length ? lista.map(tarjeta).join("") : '<p class="vacio">No hay perfumes en esta selección.</p>';
  }
}

function elegirCategoria(g, cat) {
  categoria[g] = cat;
  document.querySelectorAll(`.chips[data-genero="${g}"] .chip`).forEach((c) => c.classList.toggle("activo", c.dataset.cat === cat));
  pintar();
}

document.querySelectorAll(".chips[data-genero]").forEach((box) =>
  box.addEventListener("click", (e) => {
    const c = e.target.closest(".chip");
    if (c) elegirCategoria(box.dataset.genero, c.dataset.cat);
  }));
document.querySelectorAll(".desplegable a").forEach((a) =>
  a.addEventListener("click", () => { elegirCategoria(a.dataset.genero, a.dataset.cat); document.activeElement.blur(); }));
$("#buscar").addEventListener("input", (e) => { texto = e.target.value; pintar(); });

document.querySelectorAll(".grilla").forEach((grilla) =>
  grilla.addEventListener("click", (e) => {
    const t = e.target.closest(".talla");
    if (t) { elegida[t.dataset.id] = +t.dataset.t; pintar(); return; }
    const a = e.target.closest("[data-add]");
    if (a) {
      const p = productos[+a.dataset.add], x = p.pres[elegida[p.id] ?? 0];
      carrito.push({ nombre: p.marca + " " + p.nombre, pres: x.n, base: x.base });
      pintarCarrito(); $("#panel").hidden = false;
    }
  }));

// ============ CARRITO ============
function pintarCarrito() {
  const n = carrito.length, r = recargo(n);
  $("#contador").textContent = n;
  $("#items").innerHTML = n ? carrito.map((it, i) => `<li>
    <span>${esc(it.nombre)} · ${it.pres}<br><strong>${cop(it.base + r)}</strong></span>
    <button data-quitar="${i}">Quitar</button></li>`).join("") : "<li>Tu carrito está vacío.</li>";
  const total = carrito.reduce((s, it) => s + it.base + r, 0);
  $("#total").textContent = cop(total);
  $("#nota").textContent = n > 10 ? "Mejor precio por volumen aplicado." : n > 5 ? "Precio por volumen aplicado. Con 11 o más baja aún más."
    : n ? "Con 6 o más productos baja el precio de cada uno." : "";
  const msg = "Hola L-air, quiero pedir:\n" + carrito.map((it) => `• ${it.nombre} (${it.pres}) ${cop(it.base + r)}`).join("\n") + `\nTotal: ${cop(total)}`;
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
