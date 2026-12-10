// Puente entre la app y el diagrama 3D del laboratorio (lab/diagrama.js).
// La app solo pasa datos: qué pieza hay, su estado, su gama y el formato del case.
// Cómo se ve, cómo gira y cómo muestra las etiquetas lo decide lab.
// Si el 3D no carga (navegador sin WebGL, error de red), queda el diagrama SVG de siempre.

const ESCRITORIO = matchMedia("(min-width:1100px)");
const ESTADO_3D = { ok: "ok", warn: "reservas", bad: "no", none: "vacio" };
// En escritorio el diagrama va de fondo y corrido a la izquierda, para no quedar detrás de la lista.
const centroX = () => (ESCRITORIO.matches ? 40 : 50);

let d = null, ultimo = null, pausado = false;

// usar3D(true|false) muestra el contenedor del 3D u oculta y deja el SVG.
// Se muestra antes de montar: el módulo mide el contenedor al arrancar.
export async function iniciar3D(contenedor, usar3D) {
  usar3D(true);
  try {
    const { montar, cargarConfig } = await import("../lab/diagrama.js");
    const config = await cargarConfig();
    d = montar(contenedor, { ...config, centroX: centroX() });
    ESCRITORIO.addEventListener("change", () => d && d.ponerVisual({ centroX: centroX() }));
    if (ultimo) aplicar(ultimo);
    if (pausado) d.pausar();
  } catch (e) {
    usar3D(false);
    console.warn("Diagrama 3D no disponible, queda el SVG:", e);
  }
}

// cats: categorías del catálogo; elegida(k): la pieza elegida o null; flags: estado de check().
export function pintar3D(cats, elegida, flags) {
  const tonos = {}, datos = {};
  cats.forEach(({ k }) => {
    const o = elegida(k);
    // "usar la integrada" no es una tarjeta: la GPU se ve vacía
    const hay = o && o.id !== "igpu";
    tonos[k] = { estado: ESTADO_3D[hay ? flags[k] : "none"], gama: hay ? o.gama || "" : "" };
    datos[k] = hay ? [o.n, o.sp].filter(Boolean) : [];
  });
  // El case mini-ITX (no le cabe una micro-ATX) es el SFF del diagrama; los demás, el regular.
  const caja = elegida("case");
  const formato = caja && caja.fits && !caja.fits.includes("mATX") ? "sff" : "regular";
  ultimo = { tonos, datos, formato };
  if (d) aplicar(ultimo);
}

function aplicar({ tonos, datos, formato }) {
  d.ponerFormato(formato);
  d.ponerTonos(tonos);
  d.ponerDatos(datos);
}

// Se detiene mientras hay una ventana flotante abierta (selector, ficha, ayuda).
export function pausa3D(si) {
  pausado = si;
  if (d) si ? d.pausar() : d.reanudar();
}
