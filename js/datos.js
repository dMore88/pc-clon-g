// Carga los datos de /data. El catálogo, los niveles y los presets se editan
// en esos archivos JSON, sin tocar la interfaz. Los precios, en precios.csv.
import { preciosDesdeCSV } from "./precios.js";

const ARCHIVOS = {
  catalogo: "catalogo.json",
  niveles: "niveles.json",
  presets: "presets.json",
  juegos: "juegos.json",
};

// Arma el objeto que usa la app a partir de los JSON ya leídos.
export function armarDatos({ catalogo, niveles, presets, juegos, precios = "" }) {
  return {
    revisado: catalogo.revisado,
    CATS: catalogo.categorias,
    LEVELS: niveles,
    PRESETS: presets,
    GAMES: juegos,
    PRECIOS: preciosDesdeCSV(precios),
  };
}

// precios.csv es opcional: si no está o falla, la app sigue sin precios fijos.
async function leerPrecios(base) {
  try {
    const r = await fetch(base + "precios.csv", { cache: "no-cache" });
    return r.ok ? await r.text() : "";
  } catch (e) {
    return "";
  }
}

export async function cargarDatos(base = "data/") {
  const leidos = {};
  await Promise.all(
    Object.entries(ARCHIVOS).map(async ([clave, archivo]) => {
      const r = await fetch(base + archivo, { cache: "no-cache" });
      if (!r.ok) throw new Error(`No se pudo leer ${archivo} (${r.status})`);
      leidos[clave] = await r.json();
    }).concat(leerPrecios(base).then((t) => { leidos.precios = t; }))
  );
  return armarDatos(leidos);
}
